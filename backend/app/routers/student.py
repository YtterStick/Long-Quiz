"""Student routes: dashboard, grades, reviewer, exam results."""

import asyncio
from datetime import datetime, timezone
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Body
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from sqlalchemy.orm import selectinload
from app.database import get_db
from app.models import (
    User, Student, Section, ExamSubmission, Exam, ExamAnswerKey, ExamQuestion,
    Role, Teacher, SubmissionAnswer, SectionExam, ExamLobbyEntry,
    Friendship, FriendshipStatus, FriendSharedDeck, CustomStudentDeck, StudentSection
)
from app.schemas import (
    GradeItem, SubmissionAnswerOut, AnswerKeyOut, QuestionOut, ExamOut,
    StudentAvailableExamOut, StudentExamTakeDetailOut, StudentExamSubmitRequest, StudentExamQuestionOut
)
from app.deps import require_role
from app.utils import format_full_student_id, STATIC_STUDENT_PREFIX
from app.reviewer_generator import extract_text_from_pdf, parse_and_generate_reviewer

class GenerateReviewerTextRequest(BaseModel):
    raw_text: str
    title: Optional[str] = None


from app.content_filter import validate_motto

class StudentProfileUpdateRequest(BaseModel):
    avatar_config: Optional[str] = None
    bio: Optional[str] = None

router = APIRouter(prefix="/api/student", tags=["Student"])


async def _get_student(user: User, db: AsyncSession) -> Student:
    result = await db.execute(
        select(Student)
        .options(selectinload(Student.section))
        .where(Student.user_id == user.id)
    )
    student = result.scalar_one_or_none()
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return student


async def _get_student_enrolled_section_ids(student: Student, db: AsyncSession) -> list[str]:
    """Return all section IDs the student belongs to across all teachers/courses."""
    ids = set()
    if student.section_id:
        ids.add(student.section_id)
    res = await db.execute(
        select(StudentSection.section_id).where(StudentSection.student_id == student.id)
    )
    for sid in res.scalars().all():
        if sid:
            ids.add(sid)
    return list(ids)


async def _get_student_enrolled_courses(student: Student, db: AsyncSession) -> list[dict]:
    """Return all course memberships (section + subject + teacher) for the student."""
    sec_ids = await _get_student_enrolled_section_ids(student, db)
    if not sec_ids:
        return []
    res = await db.execute(
        select(Section)
        .options(selectinload(Section.teacher).selectinload(Teacher.user))
        .where(Section.id.in_(sec_ids))
        .order_by(Section.name)
    )
    courses = []
    for sec in res.scalars().all():
        t_name = "Teacher"
        if sec.teacher and sec.teacher.user:
            t_name = f"{sec.teacher.user.first_name} {sec.teacher.user.last_name}".strip() or sec.teacher.user.username
        courses.append({
            "section_id": sec.id,
            "section_name": sec.name,
            "subject": sec.subject or "",
            "teacher_name": t_name,
        })
    return courses


@router.get("/profile")
async def get_student_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Retrieve full student profile, avatar customization config, and study bio."""
    student = await _get_student(current_user, db)
    enrolled_courses = await _get_student_enrolled_courses(student, db)
    return {
        "student_number": student.student_number,
        "full_student_id": format_full_student_id(student.student_number),
        "static_prefix": STATIC_STUDENT_PREFIX,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "username": current_user.username,
        "section_id": None,
        "section_name": None,
        "enrolled_courses": enrolled_courses,
        "avatar_config": student.avatar_config,
        "bio": student.bio,
        "is_profile_setup": student.is_profile_setup,
    }


@router.put("/profile")
async def update_student_profile(
    payload: StudentProfileUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Save or update student avatar character creation, closet look, and study bio. Names/usernames are non-editable."""
    student = await _get_student(current_user, db)
    if payload.avatar_config is not None:
        student.avatar_config = payload.avatar_config
    if payload.bio is not None:
        student.bio = validate_motto(payload.bio)
    student.is_profile_setup = True
    await db.commit()
    await db.refresh(student)
    return {
        "ok": True,
        "avatar_config": student.avatar_config,
        "bio": student.bio,
        "section_name": None,
        "is_profile_setup": student.is_profile_setup,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
    }


@router.get("/dashboard")
async def get_student_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Get student dashboard info: only counts exams where grades have been published by teacher."""
    student = await _get_student(current_user, db)
    sec_ids = await _get_student_enrolled_section_ids(student, db)
    enrolled_courses = await _get_student_enrolled_courses(student, db)

    # Get student's released section exams across all enrolled courses
    released_exam_ids = set()
    if sec_ids:
        se_res = await db.execute(
            select(SectionExam.exam_id).where(
                SectionExam.section_id.in_(sec_ids),
                SectionExam.is_grades_released == True,
            )
        )
        released_exam_ids = set(se_res.scalars().all())

    clauses = [ExamSubmission.is_published == True, Exam.is_grades_released == True]
    if released_exam_ids:
        clauses.append(ExamSubmission.exam_id.in_(released_exam_ids))

    result = await db.execute(
        select(ExamSubmission)
        .join(Exam, ExamSubmission.exam_id == Exam.id)
        .where(
            ExamSubmission.student_id == student.id,
            or_(*clauses),
        )
    )
    submissions = result.scalars().all()

    graded_subs = [
        s for s in submissions
        if (s.total_score or 0) > 0 or bool(s.scanned_image_url)
    ]

    return {
        "student_number": student.student_number,
        "full_student_id": format_full_student_id(student.student_number),
        "static_prefix": STATIC_STUDENT_PREFIX,
        "section_id": None,
        "section_name": None,
        "enrolled_courses": enrolled_courses,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "total_exams": len(submissions),
        "avatar_config": student.avatar_config,
        "bio": student.bio,
        "is_profile_setup": student.is_profile_setup,
        "average_percentage": round(
            sum(s.total_score / s.max_score * 100 for s in graded_subs if s.max_score) / len(graded_subs), 1
        ) if graded_subs else None,
    }


def get_student_exam_permutation(
    student_id: str,
    exam_id: str,
    attempt_number: int,
    questions: list,
    answer_keys: list,
    shuffle_questions: bool,
    shuffle_options: bool,
):
    """
    Deterministically permutes exam questions and/or answer choices per student attempt.
    Survives page refreshes, and ensures 100% accurate grading against the student's randomized answer keys.
    """
    import random
    valid_qs = sorted(
        [q for q in questions if (q.question_text and q.question_text.strip()) or q.option_a],
        key=lambda x: x.question_number,
    )
    if not valid_qs and answer_keys:
        class StubQ:
            def __init__(self, qnum):
                self.id = str(qnum)
                self.question_number = qnum
                self.question_text = f"Question {qnum}"
                self.option_a = "Option A"
                self.option_b = "Option B"
                self.option_c = "Option C"
                self.option_d = "Option D"
                self.explanation = None
        valid_qs = [StubQ(k.question_number) for k in sorted(answer_keys, key=lambda x: x.question_number)]

    orig_keys_map = {k.question_number: k.correct_option.upper().strip() for k in answer_keys}

    seed_str = f"{student_id}_{exam_id}_att{attempt_number}"
    rng = random.Random(seed_str)

    ordered_qs = list(valid_qs)
    if shuffle_questions and len(ordered_qs) > 1:
        rng.shuffle(ordered_qs)

    student_questions = []
    student_key_map = {}
    orig_map = {}

    for idx, orig_q in enumerate(ordered_qs, start=1):
        orig_num = orig_q.question_number
        orig_map[idx] = orig_num
        orig_correct = orig_keys_map.get(orig_num, "A")

        orig_options = {
            "A": orig_q.option_a,
            "B": orig_q.option_b,
            "C": orig_q.option_c,
            "D": orig_q.option_d,
        }

        # Shuffle choices whenever options scrambling OR question rumbling is enabled
        should_shuffle_options = shuffle_options or shuffle_questions

        if should_shuffle_options:
            available_letters = [
                L for L in ["A", "B", "C", "D"]
                if orig_options.get(L) is not None and str(orig_options[L]).strip() != ""
            ]
            if len(available_letters) >= 2:
                perm = list(available_letters)
                rng.shuffle(perm)

                new_options = dict(orig_options)
                new_correct = orig_correct
                for target_letter, source_letter in zip(available_letters, perm):
                    new_options[target_letter] = orig_options[source_letter]
                    if source_letter == orig_correct:
                        new_correct = target_letter

                student_key_map[idx] = new_correct
                q_out = StudentExamQuestionOut(
                    question_number=idx,
                    question_text=orig_q.question_text or f"Question {idx}",
                    option_a=new_options.get("A"),
                    option_b=new_options.get("B"),
                    option_c=new_options.get("C"),
                    option_d=new_options.get("D"),
                )
            else:
                student_key_map[idx] = orig_correct
                q_out = StudentExamQuestionOut(
                    question_number=idx,
                    question_text=orig_q.question_text or f"Question {idx}",
                    option_a=orig_options.get("A"),
                    option_b=orig_options.get("B"),
                    option_c=orig_options.get("C"),
                    option_d=orig_options.get("D"),
                )
            if hasattr(orig_q, "explanation"):
                setattr(q_out, "explanation", orig_q.explanation)
            student_questions.append(q_out)
        else:
            student_key_map[idx] = orig_correct
            q_out = StudentExamQuestionOut(
                question_number=idx,
                question_text=orig_q.question_text or f"Question {idx}",
                option_a=orig_options["A"],
                option_b=orig_options["B"],
                option_c=orig_options["C"],
                option_d=orig_options["D"],
            )
            if hasattr(orig_q, "explanation"):
                setattr(q_out, "explanation", orig_q.explanation)
            student_questions.append(q_out)

    return student_questions, student_key_map, orig_map


def _build_complete_answers_out(
    sub: ExamSubmission,
    disp_questions: list,
    disp_keys: list,
) -> list[SubmissionAnswerOut]:
    """Return sorted answers for all questions in the exam, filling blanks for unanswered items."""
    existing_by_q = {a.question_number: a for a in (sub.answers or [])}
    all_q_nums = (
        {q.question_number for q in disp_questions}
        | {k.question_number for k in disp_keys}
        | set(existing_by_q.keys())
    )
    expected_total = sub.max_score or ((sub.exam.total_questions or 0) if sub.exam else 0)
    if expected_total > 0 and len(all_q_nums) < expected_total:
        all_q_nums |= set(range(1, expected_total + 1))

    complete_answers: list[SubmissionAnswerOut] = []
    for q_num in sorted(all_q_nums):
        if q_num in existing_by_q:
            complete_answers.append(SubmissionAnswerOut.model_validate(existing_by_q[q_num]))
        else:
            complete_answers.append(
                SubmissionAnswerOut(
                    id=f"unanswered-{sub.id}-{q_num}",
                    question_number=q_num,
                    shaded_option=None,
                    is_correct=False,
                )
            )
    return complete_answers


@router.get("/grades", response_model=list[GradeItem])
async def get_grades(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Get all released exam grades for the authenticated student.
    Strictly private: students only see exams whose grades the teacher has released for their class.
    Includes score, shaded answers, correct answer keys, and questionnaire reviewer.
    """
    student = await _get_student(current_user, db)
    sec_ids = await _get_student_enrolled_section_ids(student, db)

    # Get section-level grade release and shuffle settings across all enrolled courses
    section_exam_status = {}
    section_release_mode = {}
    section_exam_by_id: dict[str, SectionExam] = {}
    if sec_ids:
        se_res = await db.execute(
            select(SectionExam)
            .options(selectinload(SectionExam.section))
            .where(SectionExam.section_id.in_(sec_ids))
        )
        for se in se_res.scalars().all():
            section_exam_status[se.exam_id] = bool(section_exam_status.get(se.exam_id, False) or se.is_grades_released)
            if se.is_grades_released:
                section_release_mode[se.exam_id] = se.release_mode or "FULL"
                section_exam_by_id[se.exam_id] = se
            elif se.exam_id not in section_release_mode:
                section_release_mode[se.exam_id] = se.release_mode or "FULL"
                section_exam_by_id[se.exam_id] = se

    light_res = await db.execute(
        select(ExamSubmission)
        .join(Exam, ExamSubmission.exam_id == Exam.id)
        .options(selectinload(ExamSubmission.exam))
        .where(ExamSubmission.student_id == student.id)
        .order_by(ExamSubmission.scanned_at.desc())
    )
    all_subs = light_res.scalars().all()

    released_sub_ids = []
    for sub in all_subs:
        if not sub.exam:
            continue
        if sec_ids:
            is_rel = section_exam_status.get(sub.exam_id, False) or sub.is_published
        else:
            is_rel = sub.is_published or sub.exam.is_grades_released
        if is_rel:
            released_sub_ids.append(sub.id)

    if not released_sub_ids:
        return []

    result = await db.execute(
        select(ExamSubmission)
        .options(
            selectinload(ExamSubmission.answers),
            selectinload(ExamSubmission.exam).selectinload(Exam.answer_keys),
            selectinload(ExamSubmission.exam).selectinload(Exam.questions),
        )
        .where(ExamSubmission.id.in_(released_sub_ids))
        .order_by(ExamSubmission.scanned_at.desc())
    )
    submissions = result.scalars().all()

    grades = []
    for sub in submissions:
        if not sub.exam:
            continue

        release_mode = section_release_mode.get(sub.exam_id, "FULL")
        full = release_mode != "SCORES_ONLY"

        disp_answers = []
        disp_keys = []
        disp_questions = []

        if full:
            se_cfg = section_exam_by_id.get(sub.exam_id)
            if sub.scanned_image_url:
                shuffle_q = False
                shuffle_opt = False
            else:
                shuffle_q = (
                    se_cfg.shuffle_questions
                    if (se_cfg and se_cfg.shuffle_questions is not None)
                    else bool(sub.exam.shuffle_questions)
                )
                shuffle_opt = (
                    se_cfg.shuffle_options
                    if (se_cfg and se_cfg.shuffle_options is not None)
                    else bool(sub.exam.shuffle_options)
                )
            if shuffle_q or shuffle_opt:
                perm_qs, perm_keys_map, _ = get_student_exam_permutation(
                    student_id=student.id,
                    exam_id=sub.exam.id,
                    attempt_number=sub.attempt_number or 1,
                    questions=sub.exam.questions,
                    answer_keys=sub.exam.answer_keys,
                    shuffle_questions=shuffle_q,
                    shuffle_options=shuffle_opt,
                )
                disp_questions = [QuestionOut(
                    id=f"perm-{q.question_number}",
                    question_number=q.question_number,
                    question_text=q.question_text,
                    option_a=q.option_a,
                    option_b=q.option_b,
                    option_c=q.option_c,
                    option_d=q.option_d,
                    explanation=getattr(q, "explanation", None),
                ) for q in perm_qs]
                disp_keys = [AnswerKeyOut(
                    id=f"perm-k-{q_num}",
                    question_number=q_num,
                    correct_option=opt,
                ) for q_num, opt in sorted(perm_keys_map.items())]
            else:
                disp_questions = sorted(
                    [QuestionOut.model_validate(q) for q in sub.exam.questions],
                    key=lambda x: x.question_number,
                )
                disp_keys = sorted(
                    [AnswerKeyOut.model_validate(k) for k in sub.exam.answer_keys],
                    key=lambda x: x.question_number,
                )
            disp_answers = _build_complete_answers_out(sub, disp_questions, disp_keys)

        se_meta = section_exam_by_id.get(sub.exam_id)
        sec_name = se_meta.section.name if (se_meta and se_meta.section) else None
        sec_subj = se_meta.section.subject if (se_meta and se_meta.section) else None

        grades.append(GradeItem(
            exam_id=sub.exam.id,
            exam_title=sub.exam.title,
            section_name=sec_name,
            subject=sec_subj,
            total_score=sub.total_score,
            max_score=sub.max_score,
            percentage=round(sub.total_score / sub.max_score * 100, 1) if sub.max_score else 0,
            scanned_image_url=sub.scanned_image_url if full else None,
            is_published=True,
            is_public=True,
            is_grades_released=True,
            release_mode=release_mode,
            scanned_at=sub.scanned_at,
            answers=disp_answers,
            answer_keys=disp_keys,
            questions=disp_questions,
        ))
    return grades


@router.get("/reviewer/public-exams", response_model=list[ExamOut])
async def list_public_exam_reviewers(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    List all exams made available by teachers for students to use as study reviewers.
    Only shows exams where grades and reviewer have been explicitly released for student's class.
    """
    student = await _get_student(current_user, db)
    sec_ids = await _get_student_enrolled_section_ids(student, db)

    released_exam_ids = set()
    if sec_ids:
        se_res = await db.execute(
            select(SectionExam.exam_id).where(
                SectionExam.section_id.in_(sec_ids),
                SectionExam.is_grades_released == True,
                # Scores-only releases do not expose the questionnaire / answer key
                SectionExam.release_mode != "SCORES_ONLY",
            )
        )
        released_exam_ids = set(se_res.scalars().all())
        if not released_exam_ids:
            return []
        query = (
            select(Exam)
            .options(
                selectinload(Exam.answer_keys),
                selectinload(Exam.questions)
            )
            .where(Exam.id.in_(released_exam_ids))
            .order_by(Exam.created_at.desc())
        )
    else:
        query = (
            select(Exam)
            .options(
                selectinload(Exam.answer_keys),
                selectinload(Exam.questions)
            )
            .where(Exam.is_grades_released == True)
            .order_by(Exam.created_at.desc())
        )

    result = await db.execute(query)
    exams = result.scalars().all()
    return [ExamOut.model_validate(e) for e in exams]


@router.get("/available-exams", response_model=list[StudentAvailableExamOut])
async def list_available_exams(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    List all exams that the teacher has activated for online web taking inside this student's class.
    Scores and percentages remain hidden unless the teacher has released grades for this class.
    """
    student = await _get_student(current_user, db)
    sec_ids = await _get_student_enrolled_section_ids(student, db)

    # Section-level active online exams for this student across all enrolled courses
    exam_online_map = {}
    exam_grades_map = {}

    if sec_ids:
        se_res = await db.execute(
            select(SectionExam)
            .options(
                selectinload(SectionExam.section),
                selectinload(SectionExam.exam).selectinload(Exam.teacher).selectinload(Teacher.user),
            )
            .where(
                SectionExam.section_id.in_(sec_ids),
                SectionExam.is_online_active == True,
            )
            .order_by(SectionExam.created_at.desc())
        )
        section_exams = se_res.scalars().all()
        seen_exam_ids = set()
        exams = []
        se_map = {}
        for se in section_exams:
            if se.exam and se.exam.id not in seen_exam_ids:
                seen_exam_ids.add(se.exam.id)
                exams.append(se.exam)
                se_map[se.exam.id] = se
            if se.exam:
                exam_online_map[se.exam.id] = bool(exam_online_map.get(se.exam.id, False) or se.is_online_active)
                exam_grades_map[se.exam.id] = bool(exam_grades_map.get(se.exam.id, False) or se.is_grades_released)
    else:
        # Fallback for unassigned students
        result = await db.execute(
            select(Exam)
            .options(
                selectinload(Exam.teacher).selectinload(Teacher.user),
            )
            .where(Exam.is_online_active == True)
            .order_by(Exam.created_at.desc())
        )
        exams = result.scalars().all()
        se_map = {}
        for e in exams:
            exam_online_map[e.id] = e.is_online_active
            exam_grades_map[e.id] = e.is_grades_released

    # Get student's submissions
    subs_result = await db.execute(
        select(ExamSubmission).where(ExamSubmission.student_id == student.id)
    )
    submissions = {s.exam_id: s for s in subs_result.scalars().all()}

    output = []
    for exam in exams:
        teacher_name = "Teacher"
        if exam.teacher and exam.teacher.user:
            teacher_name = f"{exam.teacher.user.first_name} {exam.teacher.user.last_name}"

        sub = submissions.get(exam.id)
        has_sub = sub is not None
        grades_released_for_class = exam_grades_map.get(exam.id, exam.is_grades_released)
        show_grades = has_sub and (grades_released_for_class or (sub and sub.is_published))

        se_item = se_map.get(exam.id)
        sq = se_item.shuffle_questions if se_item and se_item.shuffle_questions is not None else (exam.shuffle_questions or False)
        so = se_item.shuffle_options if se_item and se_item.shuffle_options is not None else (exam.shuffle_options or False)
        htl = se_item.has_time_limit if se_item and se_item.has_time_limit is not None else (exam.has_time_limit or False)
        tlm = se_item.time_limit_minutes if se_item and se_item.time_limit_minutes is not None else (exam.time_limit_minutes or 60)

        output.append(StudentAvailableExamOut(
            id=exam.id,
            title=exam.title,
            total_questions=exam.total_questions,
            is_public=exam.is_public,
            is_online_active=exam_online_map.get(exam.id, exam.is_online_active),
            is_grades_released=grades_released_for_class,
            shuffle_questions=sq,
            shuffle_options=so,
            has_time_limit=htl,
            time_limit_minutes=tlm,
            created_at=exam.created_at,
            teacher_name=teacher_name,
            section_name=se_item.section.name if (se_item and se_item.section) else None,
            subject=se_item.section.subject if (se_item and se_item.section) else None,
            question_count=exam.total_questions or 50,
            has_submitted=has_sub,
            submission_id=sub.id if sub else None,
            total_score=sub.total_score if (show_grades and sub) else None,
            max_score=sub.max_score if (show_grades and sub) else None,
            percentage=round(sub.total_score / sub.max_score * 100, 1) if (show_grades and sub and sub.max_score) else None,
            submitted_at=sub.scanned_at if sub else None,
        ))

    return output


@router.get("/exams/{exam_id}", response_model=StudentExamTakeDetailOut)
async def get_exam_for_taking(
    exam_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Get exam questions and multiple choice options for taking the exam online.
    Requires that the teacher has activated online quiz mode for this exam in this class.
    Permutes questions and option keys deterministically if shuffling is configured.
    Initializes student timer and calculates remaining seconds.
    Does not leak answer keys or explanations.
    """
    student = await _get_student(current_user, db)
    sec_ids = await _get_student_enrolled_section_ids(student, db)

    # Check online active status across student's enrolled classes
    is_active = False
    is_grades_rel = False
    se = None
    if sec_ids:
        se_res = await db.execute(
            select(SectionExam).where(
                SectionExam.section_id.in_(sec_ids),
                SectionExam.exam_id == exam_id,
            )
        )
        se_list = se_res.scalars().all()
        se = next((item for item in se_list if item.is_online_active), se_list[0] if se_list else None)
        if se:
            is_active = se.is_online_active
            is_grades_rel = se.is_grades_released
            if se.is_online_active and not se.is_started:
                raise HTTPException(
                    status_code=403,
                    detail="Your teacher hasn't started this exam yet. Please wait in the lobby.",
                )
            if getattr(se, "is_lobby_locked", False):
                entry_check = await db.execute(
                    select(ExamLobbyEntry.id).where(
                        ExamLobbyEntry.section_exam_id == se.id,
                        ExamLobbyEntry.student_id == student.id,
                    )
                )
                if not entry_check.first():
                    raise HTTPException(
                        status_code=403,
                        detail="The exam lobby has been locked by your teacher. Late entry is not permitted.",
                    )

    # Fallback check on Exam table directly
    if not is_active:
        ex_check = await db.execute(select(Exam).where(Exam.id == exam_id))
        exam_obj = ex_check.scalar_one_or_none()
        if exam_obj and exam_obj.is_online_active:
            is_active = True
            is_grades_rel = exam_obj.is_grades_released

    if not is_active:
        raise HTTPException(
            status_code=404,
            detail="Exam not found or is not currently open for online taking in your class"
        )

    result = await db.execute(
        select(Exam)
        .options(
            selectinload(Exam.questions),
            selectinload(Exam.answer_keys),
            selectinload(Exam.teacher).selectinload(Teacher.user),
        )
        .where(Exam.id == exam_id)
    )
    exam = result.scalar_one_or_none()
    if not exam:
        raise HTTPException(
            status_code=404,
            detail="Exam not found"
        )

    sub_res = await db.execute(
        select(ExamSubmission).where(
            ExamSubmission.exam_id == exam.id,
            ExamSubmission.student_id == student.id,
        )
    )
    sub = sub_res.scalar_one_or_none()
    if sub:
        raise HTTPException(
            status_code=400,
            detail="You have already submitted this exam. Each exam can only be taken once."
        )

    teacher_name = "Teacher"
    if exam.teacher and exam.teacher.user:
        teacher_name = f"{exam.teacher.user.first_name} {exam.teacher.user.last_name}"

    # Determine quiz configurations (with section override support)
    shuffle_q = se.shuffle_questions if se and se.shuffle_questions is not None else (exam.shuffle_questions or False)
    shuffle_opt = se.shuffle_options if se and se.shuffle_options is not None else (exam.shuffle_options or False)
    has_timer = se.has_time_limit if se and se.has_time_limit is not None else (exam.has_time_limit or False)
    timer_mins = se.time_limit_minutes if se and se.time_limit_minutes is not None else (exam.time_limit_minutes or 60)

    section_exam_id = se.id if se else None
    attempt_number = 1
    time_remaining_seconds = None

    if section_exam_id:
        entry_res = await db.execute(
            select(ExamLobbyEntry).where(
                ExamLobbyEntry.section_exam_id == section_exam_id,
                ExamLobbyEntry.student_id == student.id,
            )
        )
        entry = entry_res.scalar_one_or_none()
        if entry:
            attempt_number = (entry.retakes_granted or 0) + 1
            now = datetime.now(timezone.utc)
            if entry.started_exam_at is None:
                entry.started_exam_at = now
                await db.commit()
            if has_timer and timer_mins and entry.started_exam_at is not None:
                elapsed = (now - entry.started_exam_at).total_seconds()
                time_remaining_seconds = max(0, int(timer_mins * 60 - elapsed))
    elif has_timer and timer_mins:
        time_remaining_seconds = timer_mins * 60

    # Deterministic permutation: questions order and/or option keys scrambled per student
    perm_questions, student_key_map, _ = get_student_exam_permutation(
        student_id=student.id,
        exam_id=exam.id,
        attempt_number=attempt_number,
        questions=exam.questions,
        answer_keys=exam.answer_keys,
        shuffle_questions=shuffle_q,
        shuffle_options=shuffle_opt,
    )

    return StudentExamTakeDetailOut(
        id=exam.id,
        title=exam.title,
        total_questions=exam.total_questions,
        is_public=exam.is_public,
        is_online_active=True,
        is_grades_released=is_grades_rel,
        shuffle_questions=shuffle_q,
        shuffle_options=shuffle_opt,
        has_time_limit=has_timer,
        time_limit_minutes=timer_mins,
        time_remaining_seconds=time_remaining_seconds,
        created_at=exam.created_at,
        teacher_name=teacher_name,
        has_submitted=False,
        submission_id=None,
        total_score=None,
        max_score=None,
        percentage=None,
        questions=perm_questions,
    )


@router.post("/exams/{exam_id}/submit")
async def submit_exam_online(
    exam_id: str,
    body: StudentExamSubmitRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Submit online multiple choice answers for an exam.
    Automatically grades against the student's personalized answer key.
    Grades remain private and are NOT returned to the student until the teacher releases them for this class.
    """
    student = await _get_student(current_user, db)
    sec_ids = await _get_student_enrolled_section_ids(student, db)

    # Check online active status across student's enrolled classes
    is_active = False
    is_grades_rel = False
    section_exam_id = None
    se = None
    has_lobby_session = False
    if sec_ids:
        se_res = await db.execute(
            select(SectionExam).where(
                SectionExam.section_id.in_(sec_ids),
                SectionExam.exam_id == exam_id,
            )
        )
        se_list = se_res.scalars().all()
        se = next((item for item in se_list if item.is_online_active), se_list[0] if se_list else None)
        if se:
            section_exam_id = se.id
            is_active = se.is_online_active
            is_grades_rel = se.is_grades_released

            # Check if this student already joined/started this exam session in the lobby
            lobby_check = await db.execute(
                select(ExamLobbyEntry).where(
                    ExamLobbyEntry.section_exam_id == se.id,
                    ExamLobbyEntry.student_id == student.id,
                )
            )
            lobby_entry_existing = lobby_check.scalar_one_or_none()
            if lobby_entry_existing is not None:
                has_lobby_session = True

            # Allow submission if the exam is active OR if the student was already taking the exam
            # when the timer expired / teacher just ended the session.
            if se.is_online_active and not se.is_started and not has_lobby_session and not body.auto_submitted:
                raise HTTPException(
                    status_code=403,
                    detail="Your teacher hasn't started this exam yet.",
                )
            if has_lobby_session or body.auto_submitted:
                is_active = True

    # Fallback check on Exam table directly
    if not is_active:
        ex_check = await db.execute(select(Exam).where(Exam.id == exam_id))
        exam_obj = ex_check.scalar_one_or_none()
        if exam_obj and (exam_obj.is_online_active or body.auto_submitted):
            is_active = True
            is_grades_rel = exam_obj.is_grades_released

    if not is_active:
        raise HTTPException(
            status_code=404,
            detail="Exam not found or is not currently open for online taking in your class"
        )

    result = await db.execute(
        select(Exam)
        .options(
            selectinload(Exam.answer_keys),
            selectinload(Exam.questions),
        )
        .where(Exam.id == exam_id)
    )
    exam = result.scalar_one_or_none()
    if not exam:
        raise HTTPException(
            status_code=404,
            detail="Exam not found"
        )

    # Prevent duplicate submission
    sub_res = await db.execute(
        select(ExamSubmission).where(
            ExamSubmission.exam_id == exam.id,
            ExamSubmission.student_id == student.id,
        )
    )
    existing_sub = sub_res.scalar_one_or_none()
    if existing_sub:
        raise HTTPException(
            status_code=400,
            detail="You have already submitted this exam. Each exam can only be submitted once."
        )

    # Snapshot proctoring counters so they survive the lobby being closed
    tab_switches = 0
    fullscreen_exits = 0
    attempt_number = 1
    if section_exam_id:
        entry_res = await db.execute(
            select(ExamLobbyEntry).where(
                ExamLobbyEntry.section_exam_id == section_exam_id,
                ExamLobbyEntry.student_id == student.id,
            )
        )
        entry = entry_res.scalar_one_or_none()
        if entry:
            tab_switches = entry.tab_switches or 0
            fullscreen_exits = entry.fullscreen_exits or 0
            attempt_number = (entry.retakes_granted or 0) + 1

    shuffle_q = se.shuffle_questions if se and se.shuffle_questions is not None else (exam.shuffle_questions or False)
    shuffle_opt = se.shuffle_options if se and se.shuffle_options is not None else (exam.shuffle_options or False)

    # Deterministic permutation for this student's attempt
    _, student_key_map, _ = get_student_exam_permutation(
        student_id=student.id,
        exam_id=exam.id,
        attempt_number=attempt_number,
        questions=exam.questions,
        answer_keys=exam.answer_keys,
        shuffle_questions=shuffle_q,
        shuffle_options=shuffle_opt,
    )

    total_score = 0
    student_answers_to_create = []
    seen_q_nums = set()

    for item in body.answers:
        q_num = item.question_number
        if q_num in seen_q_nums:
            continue
        seen_q_nums.add(q_num)

        # Ensure question exists in the exam permutation map if map is non-empty
        if student_key_map and q_num not in student_key_map:
            continue

        chosen = (item.selected_option or "").upper().strip() or None
        correct_key = student_key_map.get(q_num)
        is_correct = bool(chosen and correct_key and chosen == correct_key)
        if is_correct:
            total_score += 1
        student_answers_to_create.append({
            "question_number": q_num,
            "shaded_option": chosen,
            "is_correct": is_correct,
        })

    expected_q_nums = (
        sorted(student_key_map.keys())
        if student_key_map
        else list(range(1, (exam.total_questions or len(seen_q_nums)) + 1))
    )
    for q_num in expected_q_nums:
        if q_num not in seen_q_nums:
            seen_q_nums.add(q_num)
            student_answers_to_create.append({
                "question_number": q_num,
                "shaded_option": None,
                "is_correct": False,
            })

    student_answers_to_create.sort(key=lambda a: a["question_number"])
    max_score = len(student_key_map) if len(student_key_map) > 0 else (exam.total_questions or len(student_answers_to_create))
    total_score = min(total_score, max_score)

    submission = ExamSubmission(
        exam_id=exam.id,
        student_id=student.id,
        total_score=total_score,
        max_score=max_score,
        scanned_image_url=None,
        is_published=is_grades_rel,
        tab_switches=tab_switches,
        fullscreen_exits=fullscreen_exits,
        attempt_number=attempt_number,
        auto_submitted=body.auto_submitted,
        scanned_at=datetime.now(timezone.utc),
    )
    db.add(submission)
    await db.flush()

    for ans in student_answers_to_create:
        db.add(SubmissionAnswer(
            submission_id=submission.id,
            question_number=ans["question_number"],
            shaded_option=ans["shaded_option"],
            is_correct=ans["is_correct"],
        ))

    await db.commit()

    try:
        from app.routers.lobby import lobby_manager
        await lobby_manager.broadcast_monitor_for_exam(exam.id)
    except Exception:
        pass

    return {
        "message": "Exam submitted successfully! Your answers have been recorded.",
        "submission_id": submission.id,
        "exam_id": exam.id,
        "exam_title": exam.title,
        "has_submitted": True,
        "is_grades_released": is_grades_rel,
        "total_score": total_score if is_grades_rel else None,
        "max_score": max_score if is_grades_rel else None,
        "percentage": round(total_score / max_score * 100, 1) if (is_grades_rel and max_score) else None,
        "scanned_at": submission.scanned_at.isoformat(),
    }


import json
from datetime import datetime, timezone, timedelta
from app.models import SharedReviewerDeck, StudentGenerationLog
from app.reviewer_generator import (
    extract_text_from_pdf, parse_and_generate_reviewer, distill_handout_text, compute_content_hash, clean_and_repair_deck
)

MAX_MONTHLY_HANDOUT_GENERATIONS = 10
_student_reviewer_semaphore = asyncio.Semaphore(2)


async def _get_monthly_usage(student_id: str, db: AsyncSession) -> int:
    one_month_ago = datetime.now(timezone.utc) - timedelta(days=30)
    res = await db.execute(
        select(StudentGenerationLog)
        .where(
            StudentGenerationLog.student_id == student_id,
            StudentGenerationLog.created_at >= one_month_ago,
        )
    )
    return len(res.scalars().all())


async def _save_to_student_cloud_deck(student_id: str, deck_dict: dict, db: AsyncSession) -> str:
    """Persists or updates a reviewer deck in the student's cloud storage so it is available on any device."""
    title = str(deck_dict.get("title") or "Study Reviewer").strip()
    deck_id = deck_dict.get("id")

    existing = None
    if deck_id:
        existing = (await db.execute(
            select(CustomStudentDeck).where(
                CustomStudentDeck.id == deck_id,
                CustomStudentDeck.student_id == student_id,
            )
        )).scalar_one_or_none()

    if not existing:
        existing = (await db.execute(
            select(CustomStudentDeck).where(
                CustomStudentDeck.title == title,
                CustomStudentDeck.student_id == student_id,
            )
        )).scalar_one_or_none()

    if existing:
        deck_dict["id"] = existing.id
        deck_dict["cloud_id"] = existing.id
        existing.deck_data = json.dumps(deck_dict)
        existing.updated_at = datetime.now(timezone.utc)
        return existing.id

    new_deck = CustomStudentDeck(
        student_id=student_id,
        title=title,
        description=f"Generated Reviewer • {len(deck_dict.get('flashcards', []))} cards",
        deck_data=json.dumps(deck_dict),
    )
    db.add(new_deck)
    await db.flush()
    deck_dict["id"] = new_deck.id
    deck_dict["cloud_id"] = new_deck.id
    new_deck.deck_data = json.dumps(deck_dict)
    return new_deck.id


@router.get("/reviewer-quota")
async def get_reviewer_quota(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Returns student's monthly AI handout generation quota status (max 10 per month)."""
    student = await _get_student(current_user, db)
    used = await _get_monthly_usage(student.id, db)
    return {
        "limit": MAX_MONTHLY_HANDOUT_GENERATIONS,
        "used": used,
        "remaining": max(0, MAX_MONTHLY_HANDOUT_GENERATIONS - used),
        "period": "monthly",
        "description": "Each student is allocated 10 new handout generations per month. Cached section decks and saved decks do not consume quota."
    }


@router.get("/shared-decks")
async def get_shared_decks(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Class-wide shared study decks are currently disabled."""
    return []


@router.post("/generate-reviewer-from-text")
async def generate_reviewer_from_text(
    payload: GenerateReviewerTextRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Parses raw text/notes and generates structured review pointers, 3D flashcards, and MCQ quiz practice.
    Includes smart text distillation, section-level deck caching, and a 10 handouts/week quota guard.
    """
    if not payload.raw_text or len(payload.raw_text.strip()) < 30:
        raise HTTPException(
            status_code=400,
            detail="Please provide at least a few sentences or paragraphs of lesson notes to generate a reviewer."
        )

    student = await _get_student(current_user, db)
    distilled = distill_handout_text(payload.raw_text)
    content_hash = compute_content_hash(distilled or payload.raw_text)

    # 1. Section-Level Shared Repository Cache Lookup
    cached_res = await db.execute(
        select(SharedReviewerDeck).where(SharedReviewerDeck.content_hash == content_hash)
    )
    cached_deck = cached_res.scalar_one_or_none()
    used = await _get_monthly_usage(student.id, db)

    if cached_deck:
        deck_data = clean_and_repair_deck(json.loads(cached_deck.deck_data))
        if deck_data.get("is_ai_powered", False) or len(deck_data.get("flashcards", [])) >= 5:
            cached_deck.usage_count += 1
            cached_deck.deck_data = json.dumps(deck_data)
            if not deck_data.get("source_text"):
                deck_data["source_text"] = distilled or payload.raw_text
            deck_data["cached"] = True
            deck_data["quota_used"] = used
            deck_data["quota_remaining"] = max(0, MAX_MONTHLY_HANDOUT_GENERATIONS - used)
            # Ensure saved in this student's cloud storage
            await _save_to_student_cloud_deck(student.id, deck_data, db)
            await db.commit()
            return deck_data
        else:
            await db.delete(cached_deck)
            await db.flush()

    # 2. Check 10 handouts per month limit
    if used >= MAX_MONTHLY_HANDOUT_GENERATIONS:
        raise HTTPException(
            status_code=429,
            detail="The AI Reviewer generator is currently unavailable and taking a rest for this monthly cycle. You can still access all saved decks and section-shared reviewers without any limit!"
        )

    # 3. Generate New Deck with Smart Distillation (offloaded to worker thread so event loop never freezes)
    try:
        async with _student_reviewer_semaphore:
            result = await asyncio.to_thread(
                parse_and_generate_reviewer,
                distilled or payload.raw_text,
                custom_title=payload.title,
            )
        result["source_text"] = distilled or payload.raw_text
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to generate reviewer: {str(e)}")

    # 4. Save to Section Shared Repository & Record Student Quota Log
    new_shared_deck = SharedReviewerDeck(
        content_hash=content_hash,
        title=result["title"],
        section_id=student.section_id,
        created_by_user_id=current_user.id,
        deck_data=json.dumps(result),
    )
    db.add(new_shared_deck)

    log_entry = StudentGenerationLog(
        student_id=student.id,
        content_hash=content_hash,
        title=result["title"],
    )
    db.add(log_entry)

    # Persist to student's personal cloud decks in DB so it's always accessible on phone or desktop
    await _save_to_student_cloud_deck(student.id, result, db)
    await db.commit()

    result["cached"] = False
    result["quota_used"] = used + 1
    result["quota_remaining"] = max(0, MAX_MONTHLY_HANDOUT_GENERATIONS - (used + 1))
    return result


@router.post("/generate-reviewer-from-file")
async def generate_reviewer_from_file(
    files: Optional[list[UploadFile]] = File(None),
    file: Optional[UploadFile] = File(None),
    title: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Uploads 1 to 3 PDF/TXT/MD/DOCX handouts and auto-generates pointers to review,
    cards, and practice quiz cards combined into a single unified reviewer deck.
    """
    upload_list: list[UploadFile] = []
    if files:
        upload_list.extend([f for f in files if f and f.filename])
    if file and file.filename and all(f.filename != file.filename for f in upload_list):
        upload_list.append(file)

    if not upload_list:
        raise HTTPException(status_code=400, detail="Please upload at least 1 handout file.")
    if len(upload_list) > 3:
        raise HTTPException(status_code=400, detail="You can upload a maximum of 3 handout files per reviewer.")

    extracted_parts: list[str] = []
    file_names: list[str] = []

    for idx, up_file in enumerate(upload_list, start=1):
        raw_name = up_file.filename or f"Handout_{idx}"
        filename = raw_name.lower()
        if not (filename.endswith(".pdf") or filename.endswith(".txt") or filename.endswith(".docx") or filename.endswith(".md")):
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file format for '{raw_name}'. Please upload PDF (.pdf), Text (.txt), or Markdown (.md)."
            )

        content_bytes = await up_file.read()
        if not content_bytes:
            raise HTTPException(status_code=400, detail=f"Uploaded file '{raw_name}' is empty.")

        part_text = ""
        if filename.endswith(".pdf"):
            try:
                part_text = await asyncio.to_thread(extract_text_from_pdf, content_bytes)
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Could not read PDF '{raw_name}': {str(e)}")
        else:
            try:
                raw_content = content_bytes.decode("utf-8", errors="replace")
                part_text = await asyncio.to_thread(distill_handout_text, raw_content)
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"Could not decode text file '{raw_name}': {str(e)}")

        if part_text and len(part_text.strip()) >= 15:
            file_names.append(raw_name)
            if len(upload_list) > 1:
                extracted_parts.append(f"=== Handout {idx}: {raw_name} ===\n{part_text.strip()}")
            else:
                extracted_parts.append(part_text.strip())

    extracted_text = "\n\n".join(extracted_parts)
    if not extracted_text or len(extracted_text.strip()) < 30:
        raise HTTPException(
            status_code=400,
            detail="The uploaded document(s) do not contain enough readable text to generate study materials."
        )

    joined_file_names = ", ".join(file_names)
    student = await _get_student(current_user, db)
    content_hash = compute_content_hash(extracted_text)

    # 1. Section-Level Shared Repository Cache Lookup
    cached_res = await db.execute(
        select(SharedReviewerDeck).where(SharedReviewerDeck.content_hash == content_hash)
    )
    cached_deck = cached_res.scalar_one_or_none()
    used = await _get_monthly_usage(student.id, db)

    if cached_deck:
        deck_data = clean_and_repair_deck(json.loads(cached_deck.deck_data))
        if deck_data.get("is_ai_powered", False) or len(deck_data.get("flashcards", [])) >= 5:
            cached_deck.usage_count += 1
            cached_deck.deck_data = json.dumps(deck_data)
            if not deck_data.get("source_text"):
                deck_data["source_text"] = extracted_text
            if not deck_data.get("file_name") and joined_file_names:
                deck_data["file_name"] = joined_file_names
            deck_data["cached"] = True
            deck_data["quota_used"] = used
            deck_data["quota_remaining"] = max(0, MAX_MONTHLY_HANDOUT_GENERATIONS - used)
            # Ensure saved in this student's cloud storage
            await _save_to_student_cloud_deck(student.id, deck_data, db)
            await db.commit()
            return deck_data
        else:
            await db.delete(cached_deck)
            await db.flush()

    # 2. Check 10 handouts per month limit
    if used >= MAX_MONTHLY_HANDOUT_GENERATIONS:
        raise HTTPException(
            status_code=429,
            detail="The AI Reviewer generator is currently unavailable and taking a rest for this monthly cycle. You can still access all saved decks and section-shared reviewers without any limit!"
        )

    cleaned_stems = [
        fn.rsplit(".", 1)[0].replace("_", " ").replace("-", " ").title()
        for fn in file_names
    ]
    clean_file_title = title or (" + ".join(cleaned_stems) if cleaned_stems else "Handout Reviewer")

    # 3. Generate New Deck (offloaded to worker thread so event loop never freezes)
    try:
        async with _student_reviewer_semaphore:
            result = await asyncio.to_thread(
                parse_and_generate_reviewer,
                extracted_text,
                custom_title=clean_file_title,
            )
        result["source_text"] = extracted_text
        result["file_name"] = joined_file_names
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to generate reviewer from file: {str(e)}")

    # 4. Save to Shared Repository & Record Student Quota
    new_shared_deck = SharedReviewerDeck(
        content_hash=content_hash,
        title=result["title"],
        file_name=joined_file_names,
        section_id=student.section_id,
        created_by_user_id=current_user.id,
        deck_data=json.dumps(result),
    )
    db.add(new_shared_deck)

    log_entry = StudentGenerationLog(
        student_id=student.id,
        content_hash=content_hash,
        title=result["title"],
    )
    db.add(log_entry)

    # Persist to student's personal cloud decks in DB so it's always accessible on phone or desktop
    await _save_to_student_cloud_deck(student.id, result, db)
    await db.commit()

    result["cached"] = False
    result["quota_used"] = used + 1
    result["quota_remaining"] = max(0, MAX_MONTHLY_HANDOUT_GENERATIONS - (used + 1))
    return result


class GenerateFreshQuizSetRequest(BaseModel):
    source_text: str
    exclude_stems: list[str] = []
    question_count: int = 10
    title: Optional[str] = None


@router.post("/reviewer/generate-quiz-set")
async def generate_fresh_quiz_set(
    payload: GenerateFreshQuizSetRequest,
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Generates a fresh set of practice quiz questions from a deck's saved source_text,
    excluding all existing question stems so questions do not repeat.
    """
    src = (payload.source_text or "").strip()
    if len(src) < 30:
        raise HTTPException(
            status_code=400,
            detail="This deck does not have enough saved handout text to generate new questions.",
        )

    import re
    from app.services.gemini_service import generate_exam_from_handout

    def _norm(text: str) -> str:
        return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", "", (text or "").lower())).strip()

    excluded = {_norm(s) for s in payload.exclude_stems if s and s.strip()}
    exclude_note = ""
    if payload.exclude_stems:
        sample_excluded = "\n".join(f"- {s.strip()[:140]}" for s in payload.exclude_stems[:25])
        exclude_note = (
            "\n\nCRITICAL INSTRUCTION: Do NOT repeat, reword, or reuse any of these existing questions:\n"
            + sample_excluded
        )

    target_count = max(5, min(25, payload.question_count or 10))
    prompt_text = src[:12000] + exclude_note

    try:
        async with _student_reviewer_semaphore:
            exam_res = await asyncio.to_thread(
                generate_exam_from_handout,
                prompt_text,
                question_count=min(30, target_count + 8),
                custom_title=payload.title or "Fresh Practice Quiz",
            )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to generate fresh quiz set: {str(e)}")

    raw_qs = exam_res.get("questions", []) or []
    key_map = {k["question_number"]: k["correct_option"] for k in exam_res.get("answer_keys", [])}
    fresh_quiz = []
    seen = set(excluded)

    for q in raw_qs:
        q_text = str(q.get("question_text") or "").strip()
        n_stem = _norm(q_text)
        if not q_text or not n_stem or n_stem in seen:
            continue
        seen.add(n_stem)
        q_num = q.get("question_number")
        c_opt = key_map.get(q_num, "A")
        fresh_quiz.append({
            "question_number": len(fresh_quiz) + 1,
            "question_text": q_text,
            "options": {
                "A": str(q.get("option_a") or "Option A"),
                "B": str(q.get("option_b") or "Option B"),
                "C": str(q.get("option_c") or "Option C"),
                "D": str(q.get("option_d") or "Option D"),
            },
            "correct_option": c_opt if c_opt in ("A", "B", "C", "D") else "A",
            "explanation": str(q.get("explanation") or ""),
        })
        if len(fresh_quiz) >= target_count:
            break

    return {"quiz_questions": fresh_quiz}


# ─── Friends & Study Circle Schemas ──────────────────────────────────────────

class FriendRequestCreate(BaseModel):
    target_student_id: str


class FriendRequestAction(BaseModel):
    action: str  # "ACCEPT" or "DECLINE"


class ShareDeckRequest(BaseModel):
    receiver_student_id: Optional[str] = None
    receiver_student_ids: Optional[List[str]] = None
    title: str
    deck_data: dict
    note: Optional[str] = None


class CustomDeckCreate(BaseModel):
    title: str
    description: Optional[str] = None
    deck_data: dict


class CustomDeckUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    deck_data: Optional[dict] = None


def _serialize_student_card(st: Student) -> dict:
    return {
        "student_id": st.id,
        "student_number": st.student_number,
        "full_student_id": format_full_student_id(st.student_number),
        "first_name": st.user.first_name if st.user else "",
        "last_name": st.user.last_name if st.user else "",
        "full_name": f"{st.user.first_name} {st.user.last_name}" if st.user else "",
        "username": st.user.username if st.user else "",
        "avatar_config": st.avatar_config,
        "bio": st.bio,
        "section_id": None,
        "section_name": None,
    }


# ─── Friends Endpoints ────────────────────────────────────────────────────────

@router.get("/friends")
async def get_student_friends(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Returns accepted friends, pending incoming requests, sent outgoing requests,
    and same-course classmates for quick connecting.
    """
    student = await _get_student(current_user, db)
    sec_ids = await _get_student_enrolled_section_ids(student, db)

    # 1. Fetch all friendships involving the student
    friendships_res = await db.execute(
        select(Friendship)
        .options(
            selectinload(Friendship.sender).selectinload(Student.user),
            selectinload(Friendship.sender).selectinload(Student.section),
            selectinload(Friendship.receiver).selectinload(Student.user),
            selectinload(Friendship.receiver).selectinload(Student.section),
        )
        .where(
            or_(
                Friendship.sender_student_id == student.id,
                Friendship.receiver_student_id == student.id,
            )
        )
    )
    friendships = friendships_res.scalars().all()

    friends_list = []
    incoming_requests = []
    outgoing_requests = []
    connected_student_ids = {student.id}

    for f in friendships:
        if f.status == FriendshipStatus.ACCEPTED:
            partner = f.receiver if f.sender_student_id == student.id else f.sender
            if partner and partner.user:
                connected_student_ids.add(partner.id)
                card = _serialize_student_card(partner)
                card["friendship_id"] = f.id
                card["since"] = f.created_at.isoformat()
                friends_list.append(card)
        elif f.status == FriendshipStatus.PENDING:
            if f.receiver_student_id == student.id and f.sender and f.sender.user:
                connected_student_ids.add(f.sender.id)
                card = _serialize_student_card(f.sender)
                card["request_id"] = f.id
                card["requested_at"] = f.created_at.isoformat()
                incoming_requests.append(card)
            elif f.sender_student_id == student.id and f.receiver and f.receiver.user:
                connected_student_ids.add(f.receiver.id)
                card = _serialize_student_card(f.receiver)
                card["request_id"] = f.id
                card["requested_at"] = f.created_at.isoformat()
                outgoing_requests.append(card)

    # 2. Course Classmates (Quick Connect suggestions across all enrolled courses)
    classmates = []
    if sec_ids:
        cm_enroll_res = await db.execute(
            select(StudentSection.student_id).where(StudentSection.section_id.in_(sec_ids))
        )
        cm_ids = set(cm_enroll_res.scalars().all())
        cm_cond = Student.section_id.in_(sec_ids)
        if cm_ids:
            cm_cond = or_(cm_cond, Student.id.in_(cm_ids))

        classmates_res = await db.execute(
            select(Student)
            .options(
                selectinload(Student.user),
                selectinload(Student.section),
            )
            .where(
                cm_cond,
                Student.id.not_in(connected_student_ids),
            )
            .limit(20)
        )
        raw_classmates = classmates_res.scalars().all()
        for cm in raw_classmates:
            if cm.user:
                classmates.append(_serialize_student_card(cm))

    return {
        "friends": friends_list,
        "incoming_requests": incoming_requests,
        "outgoing_requests": outgoing_requests,
        "classmates": classmates,
    }


@router.get("/friends/search")
async def search_students(
    q: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Search students by full name, username, or student number.
    Returns relationship status: 'FRIEND', 'PENDING_INCOMING', 'PENDING_OUTGOING', or 'NONE'.
    """
    query_str = q.strip()
    if not query_str or len(query_str) < 2:
        return []

    student = await _get_student(current_user, db)

    # Search students
    search_conds: list = [
        User.first_name.ilike(f"%{query_str}%"),
        User.last_name.ilike(f"%{query_str}%"),
        User.username.ilike(f"%{query_str}%"),
    ]
    if query_str.isdigit():
        search_conds.append(Student.student_number == int(query_str))

    res = await db.execute(
        select(Student)
        .join(User, Student.user_id == User.id)
        .options(selectinload(Student.user), selectinload(Student.section))
        .where(
            Student.id != student.id,
            or_(*search_conds),
        )
        .limit(15)
    )
    candidates = res.scalars().all()

    # Get friendship statuses with these candidates
    candidate_ids = [c.id for c in candidates]
    if not candidate_ids:
        return []

    f_res = await db.execute(
        select(Friendship).where(
            or_(
                and_(Friendship.sender_student_id == student.id, Friendship.receiver_student_id.in_(candidate_ids)),
                and_(Friendship.receiver_student_id == student.id, Friendship.sender_student_id.in_(candidate_ids)),
            )
        )
    )
    friendships = f_res.scalars().all()
    status_map = {}
    for f in friendships:
        other_id = f.receiver_student_id if f.sender_student_id == student.id else f.sender_student_id
        if f.status == FriendshipStatus.ACCEPTED:
            status_map[other_id] = "FRIEND"
        elif f.status == FriendshipStatus.PENDING:
            if f.sender_student_id == student.id:
                status_map[other_id] = "PENDING_OUTGOING"
            else:
                status_map[other_id] = "PENDING_INCOMING"

    results = []
    for c in candidates:
        if c.user:
            item = _serialize_student_card(c)
            item["relationship_status"] = status_map.get(c.id, "NONE")
            results.append(item)

    return results


@router.post("/friends/request")
async def send_friend_request(
    payload: FriendRequestCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Sends a friend request to another student."""
    student = await _get_student(current_user, db)
    if payload.target_student_id == student.id:
        raise HTTPException(status_code=400, detail="You cannot add yourself as a friend.")

    target_res = await db.execute(select(Student).where(Student.id == payload.target_student_id))
    target = target_res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Student not found.")

    # Check existing relationship
    f_res = await db.execute(
        select(Friendship).where(
            or_(
                and_(Friendship.sender_student_id == student.id, Friendship.receiver_student_id == target.id),
                and_(Friendship.receiver_student_id == student.id, Friendship.sender_student_id == target.id),
            )
        )
    )
    existing = f_res.scalar_one_or_none()
    if existing:
        if existing.status == FriendshipStatus.ACCEPTED:
            raise HTTPException(status_code=400, detail="You are already friends.")
        elif existing.status == FriendshipStatus.PENDING:
            if existing.sender_student_id == student.id:
                raise HTTPException(status_code=400, detail="Friend request already sent.")
            else:
                # Target already sent us a request, auto-accept it!
                existing.status = FriendshipStatus.ACCEPTED
                await db.commit()
                return {"ok": True, "message": "Mutual friend request accepted!"}
        elif existing.status == FriendshipStatus.DECLINED:
            # Reopen as pending
            existing.sender_student_id = student.id
            existing.receiver_student_id = target.id
            existing.status = FriendshipStatus.PENDING
            await db.commit()
            return {"ok": True, "message": "Friend request sent."}

    new_friendship = Friendship(
        sender_student_id=student.id,
        receiver_student_id=target.id,
        status=FriendshipStatus.PENDING,
    )
    db.add(new_friendship)
    await db.commit()
    return {"ok": True, "message": "Friend request sent."}


@router.put("/friends/request/{request_id}")
async def handle_friend_request(
    request_id: str,
    payload: FriendRequestAction,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Accepts or declines an incoming friend request."""
    student = await _get_student(current_user, db)
    f_res = await db.execute(
        select(Friendship).where(
            Friendship.id == request_id,
            Friendship.receiver_student_id == student.id,
        )
    )
    friendship = f_res.scalar_one_or_none()
    if not friendship:
        raise HTTPException(status_code=404, detail="Friend request not found.")

    if payload.action.upper() == "ACCEPT":
        friendship.status = FriendshipStatus.ACCEPTED
        await db.commit()
        return {"ok": True, "message": "Friend request accepted."}
    elif payload.action.upper() == "DECLINE":
        await db.delete(friendship)
        await db.commit()
        return {"ok": True, "message": "Friend request declined."}
    else:
        raise HTTPException(status_code=400, detail="Invalid action. Use ACCEPT or DECLINE.")


@router.delete("/friends/{friend_student_id}")
async def remove_friend(
    friend_student_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Removes a friend or cancels a pending request."""
    student = await _get_student(current_user, db)
    f_res = await db.execute(
        select(Friendship).where(
            or_(
                and_(Friendship.sender_student_id == student.id, Friendship.receiver_student_id == friend_student_id),
                and_(Friendship.receiver_student_id == student.id, Friendship.sender_student_id == friend_student_id),
            )
        )
    )
    friendship = f_res.scalar_one_or_none()
    if not friendship:
        raise HTTPException(status_code=404, detail="Friendship not found.")

    await db.delete(friendship)
    await db.commit()
    return {"ok": True, "message": "Friend removed."}


# ─── Deck Sharing with Friends ────────────────────────────────────────────────

@router.post("/reviewer/share")
async def share_deck_with_friend(
    payload: ShareDeckRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Shares an AI reviewer or custom deck with one or more accepted friends in one request."""
    student = await _get_student(current_user, db)

    target_ids: list[str] = []
    if payload.receiver_student_ids:
        target_ids.extend([tid.strip() for tid in payload.receiver_student_ids if tid and tid.strip()])
    if payload.receiver_student_id and payload.receiver_student_id.strip():
        target_ids.append(payload.receiver_student_id.strip())
    # Deduplicate preserving order
    target_ids = list(dict.fromkeys(target_ids))

    if not target_ids:
        raise HTTPException(status_code=400, detail="Please select at least one study friend to share with.")

    # Verify all selected recipients are accepted friends in a single query
    f_res = await db.execute(
        select(Friendship).where(
            Friendship.status == FriendshipStatus.ACCEPTED,
            or_(
                and_(Friendship.sender_student_id == student.id, Friendship.receiver_student_id.in_(target_ids)),
                and_(Friendship.receiver_student_id == student.id, Friendship.sender_student_id.in_(target_ids)),
            )
        )
    )
    accepted_friend_ids = {
        (f.receiver_student_id if f.sender_student_id == student.id else f.sender_student_id)
        for f in f_res.scalars().all()
    }
    if any(tid not in accepted_friend_ids for tid in target_ids):
        raise HTTPException(status_code=403, detail="You can only share decks with accepted study friends.")

    deck_json = json.dumps(payload.deck_data)
    for rid in target_ids:
        db.add(FriendSharedDeck(
            sender_student_id=student.id,
            receiver_student_id=rid,
            title=payload.title,
            deck_data=deck_json,
            note=payload.note,
        ))
    await db.commit()

    count = len(target_ids)
    msg = (
        f"Successfully shared '{payload.title}' with your friend."
        if count == 1
        else f"Successfully shared '{payload.title}' with {count} friends."
    )
    return {"ok": True, "shared_count": count, "message": msg}


@router.get("/reviewer/shared-with-me")
async def get_decks_shared_with_me(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Retrieves all decks shared directly with current student by friends."""
    student = await _get_student(current_user, db)
    res = await db.execute(
        select(FriendSharedDeck)
        .options(
            selectinload(FriendSharedDeck.sender).selectinload(Student.user),
            selectinload(FriendSharedDeck.sender).selectinload(Student.section),
        )
        .where(FriendSharedDeck.receiver_student_id == student.id)
        .order_by(FriendSharedDeck.created_at.desc())
    )
    items = res.scalars().all()

    out = []
    for item in items:
        sender_card = _serialize_student_card(item.sender) if item.sender else None
        try:
            deck_parsed = clean_and_repair_deck(json.loads(item.deck_data))
        except Exception:
            deck_parsed = {}
        out.append({
            "id": item.id,
            "title": item.title,
            "note": item.note,
            "created_at": item.created_at.isoformat(),
            "sender": sender_card,
            "deck": deck_parsed,
        })
    return out


@router.delete("/reviewer/shared-with-me/{share_id}")
async def dismiss_shared_deck(
    share_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Dismisses/deletes a deck shared with the current student."""
    student = await _get_student(current_user, db)
    res = await db.execute(
        select(FriendSharedDeck).where(
            FriendSharedDeck.id == share_id,
            FriendSharedDeck.receiver_student_id == student.id,
        )
    )
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Shared deck not found.")

    await db.delete(item)
    await db.commit()
    return {"ok": True, "message": "Shared deck dismissed."}


# ─── Custom & Cloud Saved Decks ──────────────────────────────────────────────

@router.get("/reviewer/custom-decks")
async def get_custom_decks(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Lists student's custom created or saved study decks, automatically recovering historical generated reviewers."""
    student = await _get_student(current_user, db)
    res = await db.execute(
        select(CustomStudentDeck)
        .where(CustomStudentDeck.student_id == student.id)
        .order_by(CustomStudentDeck.updated_at.desc())
    )
    decks = list(res.scalars().all())
    existing_titles = {d.title.strip().lower() for d in decks if d.title}

    # Automatically recover all historical reviewers previously generated by this student
    # from shared_reviewer_decks and student_generation_logs
    try:
        subq_hashes = select(StudentGenerationLog.content_hash).where(StudentGenerationLog.student_id == student.id)
        old_res = await db.execute(
            select(SharedReviewerDeck)
            .where(
                (SharedReviewerDeck.created_by_user_id == current_user.id) |
                (SharedReviewerDeck.content_hash.in_(subq_hashes))
            )
            .order_by(SharedReviewerDeck.created_at.desc())
        )
        old_shared = old_res.scalars().all()

        new_backfilled = False
        for sd in old_shared:
            sd_title = (sd.title or "Study Reviewer").strip()
            if sd_title.lower() not in existing_titles:
                existing_titles.add(sd_title.lower())
                new_custom = CustomStudentDeck(
                    student_id=student.id,
                    title=sd_title,
                    description=f"Generated Reviewer • {sd.file_name or 'Handout'}",
                    deck_data=sd.deck_data,
                    created_at=sd.created_at,
                    updated_at=sd.created_at,
                )
                db.add(new_custom)
                decks.append(new_custom)
                new_backfilled = True

        if new_backfilled:
            await db.commit()
            for d in decks:
                try:
                    await db.refresh(d)
                except Exception:
                    pass
    except Exception as exc:
        logger.warning("Failed auto-recovering old generated decks for student %s: %s", student.id, exc)

    out = []
    for d in decks:
        try:
            deck_parsed = clean_and_repair_deck(json.loads(d.deck_data))
        except Exception:
            deck_parsed = {}
        if isinstance(deck_parsed, dict):
            deck_parsed["id"] = d.id
            deck_parsed["cloud_id"] = d.id
            if "title" not in deck_parsed or not deck_parsed["title"]:
                deck_parsed["title"] = d.title
        out.append({
            "id": d.id,
            "title": d.title,
            "description": d.description,
            "created_at": d.created_at.isoformat() if hasattr(d.created_at, "isoformat") else str(d.created_at),
            "updated_at": d.updated_at.isoformat() if hasattr(d.updated_at, "isoformat") else str(d.updated_at),
            "deck": deck_parsed,
        })
    return out


@router.post("/reviewer/custom-decks")
async def create_custom_deck(
    payload: CustomDeckCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Creates or updates a student flashcard/reviewer deck in cloud storage."""
    student = await _get_student(current_user, db)
    clean_title = payload.title.strip() or "Custom Study Deck"
    deck_id = payload.deck_data.get("id") if isinstance(payload.deck_data, dict) else None

    # Check if deck already exists by id or title for this student (upsert)
    existing = None
    if deck_id:
        existing = (await db.execute(
            select(CustomStudentDeck).where(
                CustomStudentDeck.id == deck_id,
                CustomStudentDeck.student_id == student.id,
            )
        )).scalar_one_or_none()

    if not existing:
        existing = (await db.execute(
            select(CustomStudentDeck).where(
                CustomStudentDeck.title == clean_title,
                CustomStudentDeck.student_id == student.id,
            )
        )).scalar_one_or_none()

    if existing:
        existing.title = clean_title
        if payload.description is not None:
            existing.description = payload.description.strip()
        if isinstance(payload.deck_data, dict):
            payload.deck_data["id"] = existing.id
            payload.deck_data["cloud_id"] = existing.id
        existing.deck_data = json.dumps(payload.deck_data)
        existing.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(existing)
        return {
            "id": existing.id,
            "title": existing.title,
            "description": existing.description,
            "created_at": existing.created_at.isoformat(),
            "updated_at": existing.updated_at.isoformat(),
            "deck": payload.deck_data,
        }

    new_deck = CustomStudentDeck(
        student_id=student.id,
        title=clean_title,
        description=payload.description.strip() if payload.description else None,
        deck_data=json.dumps(payload.deck_data),
    )
    db.add(new_deck)
    await db.flush()

    if isinstance(payload.deck_data, dict):
        payload.deck_data["id"] = new_deck.id
        payload.deck_data["cloud_id"] = new_deck.id
        new_deck.deck_data = json.dumps(payload.deck_data)

    await db.commit()
    await db.refresh(new_deck)

    return {
        "id": new_deck.id,
        "title": new_deck.title,
        "description": new_deck.description,
        "created_at": new_deck.created_at.isoformat(),
        "updated_at": new_deck.updated_at.isoformat(),
        "deck": payload.deck_data,
    }


@router.put("/reviewer/custom-decks/{deck_id}")
async def update_custom_deck(
    deck_id: str,
    payload: CustomDeckUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Updates an existing custom student deck."""
    student = await _get_student(current_user, db)
    res = await db.execute(
        select(CustomStudentDeck).where(
            CustomStudentDeck.id == deck_id,
            CustomStudentDeck.student_id == student.id,
        )
    )
    deck = res.scalar_one_or_none()
    if not deck:
        raise HTTPException(status_code=404, detail="Custom deck not found.")

    if payload.title is not None:
        deck.title = payload.title.strip()
    if payload.description is not None:
        deck.description = payload.description.strip()
    if payload.deck_data is not None:
        if isinstance(payload.deck_data, dict):
            payload.deck_data["id"] = deck.id
            payload.deck_data["cloud_id"] = deck.id
        deck.deck_data = json.dumps(payload.deck_data)

    deck.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(deck)

    try:
        parsed = json.loads(deck.deck_data)
    except Exception:
        parsed = {}

    return {
        "id": deck.id,
        "title": deck.title,
        "description": deck.description,
        "created_at": deck.created_at.isoformat(),
        "updated_at": deck.updated_at.isoformat(),
        "deck": parsed,
    }


@router.delete("/reviewer/custom-decks/{deck_id}")
async def delete_custom_deck(
    deck_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """Deletes a custom student deck by id or title."""
    from sqlalchemy import func
    student = await _get_student(current_user, db)
    res = await db.execute(
        select(CustomStudentDeck).where(
            (CustomStudentDeck.id == deck_id) | (CustomStudentDeck.title == deck_id),
            CustomStudentDeck.student_id == student.id,
        )
    )
    deck = res.scalar_one_or_none()
    if not deck:
        res_ci = await db.execute(
            select(CustomStudentDeck).where(
                func.lower(CustomStudentDeck.title) == deck_id.lower(),
                CustomStudentDeck.student_id == student.id,
            )
        )
        deck = res_ci.scalar_one_or_none()

    if not deck:
        return {"ok": True, "message": "Deck already removed or not found."}

    await db.delete(deck)
    await db.commit()
    return {"ok": True, "message": "Custom deck deleted from cloud storage."}


@router.get("/notifications")
async def get_student_notifications(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(Role.STUDENT)),
):
    """
    Returns aggregated notifications for current student:
    - Pending incoming friend requests
    - Reviewer decks shared by friends
    - Available online exams ready to take
    - Newly released grades
    """
    student = await _get_student(current_user, db)
    notifications: list[dict] = []

    # 1. Incoming friend requests (pending and accepted)
    friend_requests_res = await db.execute(
        select(Friendship)
        .options(
            selectinload(Friendship.sender).selectinload(Student.user),
            selectinload(Friendship.sender).selectinload(Student.section),
        )
        .where(
            Friendship.receiver_student_id == student.id,
            Friendship.status.in_([FriendshipStatus.PENDING, FriendshipStatus.ACCEPTED]),
        )
        .order_by(Friendship.created_at.desc())
        .limit(15)
    )
    friendships = friend_requests_res.scalars().all()
    for f in friendships:
        sender_user = f.sender.user if f.sender else None
        sender_name = f"{sender_user.first_name} {sender_user.last_name}" if sender_user else "A student"
        sender_id_formatted = format_full_student_id(f.sender.student_number) if f.sender else ""
        section_name = f.sender.section.name if f.sender and f.sender.section else None
        is_accepted = f.status == FriendshipStatus.ACCEPTED
        notifications.append({
            "id": f"friend_req_{f.id}",
            "type": "FRIEND_REQUEST",
            "title": "Friend Request Accepted" if is_accepted else "Friend Request",
            "message": f"You and {sender_name} are now study circle friends." if is_accepted else f"{sender_name} sent you a study circle friend request.",
            "created_at": f.created_at.isoformat(),
            "is_done": is_accepted,
            "data": {
                "request_id": f.id,
                "status": f.status.value,
                "sender_student_id": f.sender_student_id,
                "sender_name": sender_name,
                "sender_full_student_id": sender_id_formatted,
                "section_name": section_name,
                "avatar_config": f.sender.avatar_config if f.sender else None,
            },
        })

    # 2. Decks shared directly with me by friends
    shared_decks_res = await db.execute(
        select(FriendSharedDeck)
        .options(
            selectinload(FriendSharedDeck.sender).selectinload(Student.user),
        )
        .where(FriendSharedDeck.receiver_student_id == student.id)
        .order_by(FriendSharedDeck.created_at.desc())
        .limit(10)
    )
    shared_decks = shared_decks_res.scalars().all()
    for sd in shared_decks:
        sender_user = sd.sender.user if sd.sender else None
        sender_name = f"{sender_user.first_name} {sender_user.last_name}" if sender_user else "A friend"
        notifications.append({
            "id": f"deck_shared_{sd.id}",
            "type": "SHARED_DECK",
            "title": "Study Deck Shared",
            "message": f"{sender_name} shared '{sd.title}' with you.",
            "created_at": sd.created_at.isoformat(),
            "is_done": False,
            "data": {
                "deck_id": sd.id,
                "title": sd.title,
                "note": sd.note,
                "sender_name": sender_name,
                "avatar_config": sd.sender.avatar_config if sd.sender else None,
            },
        })

    # 3. Active Online Exams available across this student's enrolled sections
    exam_online_map = {}
    enrolled_sec_ids = await _get_student_enrolled_section_ids(student, db)
    if enrolled_sec_ids:
        se_res = await db.execute(
            select(SectionExam)
            .options(selectinload(SectionExam.exam))
            .where(
                SectionExam.section_id.in_(enrolled_sec_ids),
                SectionExam.is_online_active == True,
            )
            .order_by(SectionExam.created_at.desc())
        )
        for se in se_res.scalars().all():
            if se.exam:
                exam_online_map[se.exam.id] = se.exam
    else:
        e_res = await db.execute(
            select(Exam)
            .where(Exam.is_online_active == True)
            .order_by(Exam.created_at.desc())
        )
        for e in e_res.scalars().all():
            exam_online_map[e.id] = e

    if exam_online_map:
        subs_res = await db.execute(
            select(ExamSubmission.exam_id).where(
                ExamSubmission.student_id == student.id,
                ExamSubmission.exam_id.in_(list(exam_online_map.keys())),
            )
        )
        submitted_exam_ids = set(subs_res.scalars().all())

        for exam_id, exam in exam_online_map.items():
            is_submitted = exam_id in submitted_exam_ids
            notifications.append({
                "id": f"exam_avail_{exam.id}",
                "type": "EXAM_AVAILABLE",
                "title": "Online Quiz Completed" if is_submitted else "Online Quiz Active",
                "message": f"'{exam.title}' - Completed and submitted." if is_submitted else f"'{exam.title}' ({exam.total_questions} questions) is currently open for your section.",
                "created_at": exam.created_at.isoformat(),
                "is_done": is_submitted,
                "data": {
                    "exam_id": exam.id,
                    "title": exam.title,
                    "total_questions": exam.total_questions,
                    "is_submitted": is_submitted,
                },
            })

    # 4. Released Exam Grades
    grades_res = await db.execute(
        select(ExamSubmission)
        .join(Exam, ExamSubmission.exam_id == Exam.id)
        .options(selectinload(ExamSubmission.exam))
        .where(
            ExamSubmission.student_id == student.id,
            or_(
                ExamSubmission.is_published == True,
                Exam.is_grades_released == True,
            ),
        )
        .order_by(ExamSubmission.scanned_at.desc())
        .limit(5)
    )
    released_submissions = grades_res.scalars().all()
    for sub in released_submissions:
        if sub.exam:
            pct = round((sub.total_score / sub.max_score * 100) if sub.max_score > 0 else 0.0, 1)
            time_val = sub.scanned_at.isoformat() if sub.scanned_at else datetime.now(timezone.utc).isoformat()
            notifications.append({
                "id": f"grade_rel_{sub.id}",
                "type": "GRADE_RELEASED",
                "title": "Exam Results Released",
                "message": f"Grades for '{sub.exam.title}' are published: {pct}% ({sub.total_score}/{sub.max_score}).",
                "created_at": time_val,
                "is_done": False,
                "data": {
                    "exam_id": sub.exam_id,
                    "title": sub.exam.title,
                    "percentage": pct,
                    "total_score": sub.total_score,
                    "max_score": sub.max_score,
                },
            })

    # Sort notifications by created_at descending
    notifications.sort(key=lambda x: str(x.get("created_at", "")), reverse=True)
    return notifications




