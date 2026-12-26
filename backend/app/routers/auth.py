"""Authentication routes: login, password change."""

import asyncio
import json
import logging
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import joinedload
from app.database import get_db
from app.models import User, Student, Teacher, Role, PasswordResetRequest, ResetRequestStatus
from app.schemas import (
    LoginRequest,
    TokenResponse,
    PasswordChangeRequest,
    StudentResetRequestBody,
    MicrosoftCallbackRequest,
    MicrosoftCompleteRequest,
)
from typing import Optional
from pydantic import BaseModel
from app.auth import (
    verify_password,
    hash_password,
    create_access_token,
    decode_access_token,
    burn_password_check,
)
from app.config import get_settings
from app.deps import get_current_user
from app.security import RateLimiter, get_client_ip, mask_name
from app.utils import clean_student_omr_number, generate_student_username, generate_teacher_username

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
logger = logging.getLogger("app.security.auth")
settings = get_settings()

_login_ip_limiter = RateLimiter(settings.LOGIN_RATE_LIMIT_PER_IP, settings.LOGIN_RATE_LIMIT_WINDOW_SECONDS)
_reset_ip_limiter = RateLimiter(5, 600)  # 5 reset requests / 10 min / IP

_INVALID_CREDENTIALS = "Incorrect username or password"


def issue_token(user: User) -> str:
    return create_access_token(
        data={"sub": user.id, "role": user.role.value, "tv": user.token_version or 0}
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    body: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """Authenticate user and return JWT token."""
    client_ip = get_client_ip(request)
    _login_ip_limiter.hit(client_ip)

    input_username = body.username.strip()[:150]
    result = await db.execute(select(User).where(func.lower(User.username) == input_username.lower()))
    user = result.scalar_one_or_none()

    if user is None:
        # Check if the input is a Student ID, numerical OMR ID, or {name}.{student_number}
        try:
            from app.models import Student
            st_num = clean_student_omr_number(input_username)
            student_res = await db.execute(
                select(Student).where(Student.student_number == st_num)
            )
            student = student_res.scalar_one_or_none()
            if student:
                user_res = await db.execute(select(User).where(User.id == student.user_id))
                user = user_res.scalar_one_or_none()
        except (ValueError, Exception):
            pass

    if user is None:
        burn_password_check()  # equalise timing so usernames can't be probed
        logger.warning("Failed login (unknown user) ip=%s", client_ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=_INVALID_CREDENTIALS,
        )

    now = datetime.now(timezone.utc)
    if user.locked_until and user.locked_until > now:
        burn_password_check()
        minutes = max(1, int((user.locked_until - now).total_seconds() // 60) + 1)
        logger.warning("Login attempt on locked account user=%s ip=%s", user.id, client_ip)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many failed attempts. Account temporarily locked. Try again in {minutes} minute(s).",
        )

    if not verify_password(body.password, user.password_hash):
        user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
        if user.failed_login_attempts >= settings.LOGIN_MAX_FAILED_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
            user.failed_login_attempts = 0
            logger.warning("Account locked after repeated failures user=%s ip=%s", user.id, client_ip)
        else:
            logger.warning("Failed login user=%s ip=%s", user.id, client_ip)
        # Commit the counter even though we raise (get_db rolls back on exceptions)
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=_INVALID_CREDENTIALS,
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account has been deactivated",
        )

    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    # Single active session enforcement: bumps token_version on login so only one active session exists at a time
    user.token_version = (user.token_version or 0) + 1
    token = issue_token(user)
    logger.info("Successful login user=%s role=%s ip=%s", user.id, user.role.value, client_ip)

    # Set secure HttpOnly cookie for web browsers alongside Bearer token return
    max_age_sec = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    is_secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(
        key="access_token",
        value=token,
        max_age=max_age_sec,
        httponly=True,
        secure=is_secure,
        samesite="lax",
        path="/",
    )

    return TokenResponse(
        access_token=token,
        role=user.role,
        must_change_password=user.must_change_password,
        user_id=user.id,
    )


@router.post("/change-password")
async def change_password(
    body: PasswordChangeRequest,
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Change user password. Required on first login if must_change_password is True."""
    if not verify_password(body.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect password",
        )

    if body.current_password == body.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password",
        )

    if body.new_password.lower() == current_user.username.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must not be the same as your username",
        )

    # Setting password_hash bumps token_version -> all other sessions are signed out
    current_user.password_hash = hash_password(body.new_password)
    current_user.must_change_password = False
    await db.flush()
    logger.info("Password changed user=%s", current_user.id)

    # Hand the current device a fresh token so it stays logged in
    fresh_token = issue_token(current_user)
    max_age_sec = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    is_secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(
        key="access_token",
        value=fresh_token,
        max_age=max_age_sec,
        httponly=True,
        secure=is_secure,
        samesite="lax",
        path="/",
    )
    return {"message": "Password changed successfully", "access_token": fresh_token}


@router.post("/logout")
async def logout(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Log out user, invalidate all existing tokens across devices by incrementing token_version."""
    current_user.token_version = (current_user.token_version or 0) + 1
    await db.flush()
    response.delete_cookie(key="access_token", path="/")
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=dict)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current user info."""
    return {
        "id": current_user.id,
        "username": current_user.username,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "role": current_user.role.value,
        "must_change_password": current_user.must_change_password,
        "microsoft_email": current_user.microsoft_email,
        "avatar_url": current_user.avatar_url,
    }


@router.post("/student-reset-request")
async def request_student_password_reset(
    body: StudentResetRequestBody,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """
    Allow students to request a password reset from their teachers.
    Accepts 6-digit OMR ID, 02000-prefixed ID, or username.
    Creates or updates a pending PasswordResetRequest.
    """
    _reset_ip_limiter.hit(get_client_ip(request))
    ident = body.identifier.strip()[:150]
    if not ident:
        raise HTTPException(status_code=400, detail="Please enter your Student ID or username.")

    student = None

    # 1. Try finding by student number / OMR ID
    try:
        omr_id = clean_student_omr_number(ident)
        res = await db.execute(
            select(Student)
            .options(joinedload(Student.user), joinedload(Student.section))
            .where(Student.student_number == omr_id)
        )
        student = res.scalar_one_or_none()
    except ValueError:
        pass

    # 2. Try finding by username
    if student is None:
        user_res = await db.execute(select(User).where(User.username.ilike(ident)))
        user = user_res.scalar_one_or_none()
        if user:
            st_res = await db.execute(
                select(Student)
                .options(joinedload(Student.user), joinedload(Student.section))
                .where(Student.user_id == user.id)
            )
            student = st_res.scalar_one_or_none()

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="No student record found with the provided Student ID or username.",
        )

    # Anonymous endpoint: only reveal initials so it can't be used to harvest student names
    student_name = mask_name(student.user.first_name, student.user.last_name) if student.user else "Student"

    # Check for existing pending request
    req_res = await db.execute(
        select(PasswordResetRequest).where(
            PasswordResetRequest.student_id == student.id,
            PasswordResetRequest.status == ResetRequestStatus.PENDING,
        )
    )
    existing_req = req_res.scalar_one_or_none()

    if existing_req:
        existing_req.created_at = datetime.now(timezone.utc)
        await db.flush()
        return {
            "message": "Password reset request updated! Your instructor has been notified.",
            "student_name": student_name,
            "student_id": f"02000{student.student_number:06d}",
        }

    new_req = PasswordResetRequest(
        student_id=student.id,
        status=ResetRequestStatus.PENDING,
        created_at=datetime.now(timezone.utc),
    )
    db.add(new_req)
    await db.flush()

    return {
        "message": "Password reset request sent successfully! Your instructor has been notified.",
        "student_name": student_name,
        "student_id": f"02000{student.student_number:06d}",
    }


# ─── Microsoft Entra ID (OAuth 2.0 / OIDC) Sign-In ───────────


def _validate_ms_redirect_uri(redirect_uri: str) -> str:
    cleaned = redirect_uri.strip().rstrip("/")
    if settings.MICROSOFT_REDIRECT_URI and cleaned == settings.MICROSOFT_REDIRECT_URI.strip().rstrip("/"):
        return cleaned
    parsed = urllib.parse.urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise HTTPException(status_code=400, detail="Invalid Microsoft redirect URI.")
    origin = f"{parsed.scheme}://{parsed.netloc}".lower()
    allowed_origins = {
        settings.FRONTEND_URL.strip().rstrip("/").lower(),
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://evalo-edu.pages.dev",
    }
    is_pages_preview = parsed.netloc.lower().endswith(".evalo-edu.pages.dev")
    if (origin not in allowed_origins and not is_pages_preview) or parsed.path != "/auth/microsoft/callback":
        raise HTTPException(status_code=400, detail="Untrusted Microsoft redirect URI.")
    return cleaned


def _ms_http_post_form(url: str, data: dict[str, str]) -> dict:
    encoded = urllib.parse.urlencode(data).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=encoded,
        headers={"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body_str = exc.read().decode("utf-8", errors="ignore")
        logger.warning("Microsoft token exchange HTTP %s: %s", exc.code, body_str[:300])
        raise HTTPException(status_code=401, detail="Microsoft sign-in failed or code expired. Please try again.")
    except Exception as exc:
        logger.warning("Microsoft token exchange error: %s", exc)
        raise HTTPException(status_code=502, detail="Unable to reach Microsoft authentication servers.")


def _ms_http_get_json(url: str, access_token: str) -> dict:
    req = urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {access_token}", "Accept": "application/json"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        logger.warning("Microsoft Graph /me HTTP %s", exc.code)
        raise HTTPException(status_code=401, detail="Unable to verify your Microsoft profile.")
    except Exception as exc:
        logger.warning("Microsoft Graph /me error: %s", exc)
        raise HTTPException(status_code=502, detail="Unable to reach Microsoft Graph API.")


def _extract_ms_names(me: dict) -> tuple[str, str, str]:
    display_raw = (me.get("displayName") or "").strip()
    # Strip trailing parenthetical ID like "Dela Cruz, Juan (02000227872)"
    display_clean = re.sub(r"\s*\(\d{6,12}\)\s*$", "", display_raw).strip()

    first = (me.get("givenName") or "").strip()
    last = (me.get("surname") or "").strip()

    if (not first or not last) and display_clean:
        if "," in display_clean:
            parts = [p.strip() for p in display_clean.split(",", 1)]
            last = last or parts[0]
            first = first or (parts[1] if len(parts) > 1 else parts[0])
        else:
            parts = display_clean.split()
            if len(parts) >= 2:
                first = first or " ".join(parts[:-1])
                last = last or parts[-1]
            elif len(parts) == 1:
                first = first or parts[0]
                last = last or parts[0]

    first = first or "Evalo"
    last = last or "User"
    return first, last, display_clean or f"{first} {last}".strip()


def _extract_student_number_from_ms(me: dict) -> Optional[int]:
    candidates: list[str] = []
    emp_id = (me.get("employeeId") or "").strip()
    if emp_id:
        candidates.append(emp_id)

    ms_email = (me.get("mail") or me.get("userPrincipalName") or "").strip()
    if "@" in ms_email:
        local_part = ms_email.split("@", 1)[0]
        candidates.extend(re.findall(r"\d{6,12}", local_part))

    display_raw = (me.get("displayName") or "").strip()
    candidates.extend(re.findall(r"\d{6,12}", display_raw))

    for raw in candidates:
        try:
            num = clean_student_omr_number(raw)
            if 100000 <= num <= 999999:
                return num
        except ValueError:
            continue
    return None


def _finalize_ms_user_login(
    user: User,
    request: Request,
    response: Response,
) -> TokenResponse:
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account has been deactivated",
        )

    now = datetime.now(timezone.utc)
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    user.token_version = (user.token_version or 0) + 1
    token = issue_token(user)

    max_age_sec = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    is_secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(
        key="access_token",
        value=token,
        max_age=max_age_sec,
        httponly=True,
        secure=is_secure,
        samesite="lax",
        path="/",
    )

    return TokenResponse(
        access_token=token,
        role=user.role,
        must_change_password=user.must_change_password,
        user_id=user.id,
    )


def _is_microsoft_faculty_email(ms_email: str, me: dict) -> bool:
    """
    Detect faculty/teacher Microsoft accounts (e.g. andrei.dilag@fairview.sti.edu.ph).
    Students carry a 6-digit ID in the email local part (e.g. dilag.282222@fairview.sti.edu.ph)
    or in employeeId. Institutional emails without a student ID resolve to TEACHER.
    """
    if not ms_email or "@" not in ms_email:
        return False
    local, domain = ms_email.lower().split("@", 1)
    if re.search(r"\d{6,}", local):
        return False
    if (me.get("employeeId") or "").strip():
        return False
    return "sti.edu" in domain or domain.endswith(".edu") or ".edu." in domain


async def _create_unique_ms_teacher_username(
    db: AsyncSession,
    first_name: str,
    last_name: str,
    ms_email: str = "",
) -> str:
    email_local = ms_email.split("@", 1)[0].strip().lower() if "@" in ms_email else ""
    email_base = re.sub(r"[^a-z0-9._-]", "", email_local)
    suffix = 0
    while True:
        if email_base:
            candidate = email_base if suffix == 0 else f"{email_base}{suffix}"
        else:
            candidate = generate_teacher_username(first_name, last_name, suffix=suffix)
        existing = await db.execute(select(User.id).where(func.lower(User.username) == candidate.lower()))
        if existing.scalar_one_or_none() is None:
            return candidate
        suffix += 1


async def _create_unique_ms_student_username(db: AsyncSession, last_name: str, student_number: int) -> str:
    base = generate_student_username(last_name, student_number)
    candidate = base
    suffix = 1
    while True:
        existing = await db.execute(select(User.id).where(func.lower(User.username) == candidate.lower()))
        if existing.scalar_one_or_none() is None:
            return candidate
        suffix += 1
        candidate = f"{base}.{suffix}"


@router.get("/microsoft/config")
async def get_microsoft_auth_config(
    redirect_uri: Optional[str] = Query(default=None),
):
    """Return Microsoft Entra ID sign-in configuration and authorize URL."""
    client_id = settings.MICROSOFT_CLIENT_ID.strip()
    client_secret = settings.MICROSOFT_CLIENT_SECRET.strip()
    tenant = (settings.MICROSOFT_TENANT_ID or "common").strip()

    if not client_id or not client_secret:
        return {"configured": False, "auth_url": None}

    resolved_redirect = (
        _validate_ms_redirect_uri(redirect_uri)
        if redirect_uri
        else (settings.MICROSOFT_REDIRECT_URI.strip().rstrip("/") or f"{settings.FRONTEND_URL.strip().rstrip('/')}/auth/microsoft/callback")
    )

    query = urllib.parse.urlencode({
        "client_id": client_id,
        "response_type": "code",
        "redirect_uri": resolved_redirect,
        "response_mode": "query",
        "scope": "openid profile email User.Read",
        "prompt": "select_account",
    })
    auth_url = f"https://login.microsoftonline.com/{urllib.parse.quote(tenant)}/oauth2/v2.0/authorize?{query}"
    return {"configured": True, "auth_url": auth_url}


@router.post("/microsoft/callback")
async def microsoft_auth_callback(
    body: MicrosoftCallbackRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """Exchange Microsoft OAuth code, resolve user profile/ID, and sign in or prompt for missing Student ID."""
    client_ip = get_client_ip(request)
    _login_ip_limiter.hit(client_ip)

    client_id = settings.MICROSOFT_CLIENT_ID.strip()
    client_secret = settings.MICROSOFT_CLIENT_SECRET.strip()
    tenant = (settings.MICROSOFT_TENANT_ID or "common").strip()
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=503,
            detail="Microsoft Sign-In is not configured on the server yet.",
        )

    redirect_uri = _validate_ms_redirect_uri(body.redirect_uri)
    token_url = f"https://login.microsoftonline.com/{urllib.parse.quote(tenant)}/oauth2/v2.0/token"

    token_data = await asyncio.to_thread(
        _ms_http_post_form,
        token_url,
        {
            "client_id": client_id,
            "client_secret": client_secret,
            "code": body.code,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
            "scope": "openid profile email User.Read",
        },
    )

    ms_access_token = token_data.get("access_token")
    if not ms_access_token:
        raise HTTPException(status_code=401, detail="Microsoft did not return an access token.")

    me = await asyncio.to_thread(
        _ms_http_get_json,
        "https://graph.microsoft.com/v1.0/me?$select=id,displayName,givenName,surname,mail,userPrincipalName,employeeId",
        ms_access_token,
    )

    def _fetch_ms_photo_data_uri(token: str) -> Optional[str]:
        import base64
        import urllib.request
        req = urllib.request.Request(
            "https://graph.microsoft.com/v1.0/me/photo/$value",
            headers={"Authorization": f"Bearer {token}"},
        )
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                if resp.status == 200:
                    raw = resp.read()
                    if raw and len(raw) <= 512 * 1024:
                        ctype = resp.headers.get("Content-Type", "image/jpeg").split(";")[0].strip()
                        return f"data:{ctype};base64,{base64.b64encode(raw).decode('ascii')}"
        except Exception:
            return None
        return None

    ms_photo_uri = await asyncio.to_thread(_fetch_ms_photo_data_uri, ms_access_token)

    ms_oid = (me.get("id") or "").strip()
    ms_email = (me.get("mail") or me.get("userPrincipalName") or "").strip().lower()
    if not ms_oid:
        raise HTTPException(status_code=401, detail="Microsoft account ID was missing.")

    first_name, last_name, display_name = _extract_ms_names(me)
    extracted_student_num = _extract_student_number_from_ms(me)

    # 1. Lookup by Microsoft OID
    user_res = await db.execute(select(User).where(User.microsoft_oid == ms_oid))
    user = user_res.scalar_one_or_none()

    # 2. Fallback lookup by Microsoft email / username
    if user is None and ms_email:
        user_res = await db.execute(
            select(User).where(
                (func.lower(User.microsoft_email) == ms_email)
                | (func.lower(User.username) == ms_email)
            )
        )
        user = user_res.scalar_one_or_none()

    # 3. Fallback lookup by extracted Student ID (links pre-enrolled student accounts seamlessly)
    if user is None and extracted_student_num is not None:
        st_res = await db.execute(
            select(Student).options(joinedload(Student.user)).where(Student.student_number == extracted_student_num)
        )
        existing_student = st_res.scalar_one_or_none()
        if existing_student and existing_student.user:
            user = existing_student.user

    if user is not None:
        if user.microsoft_oid and user.microsoft_oid != ms_oid:
            raise HTTPException(
                status_code=409,
                detail="This Evalo account is already linked to a different Microsoft account.",
            )
        user.microsoft_oid = ms_oid
        if ms_email:
            user.microsoft_email = ms_email
        # Sync account name if user was auto-created or placeholder
        if first_name and (not user.first_name or user.first_name == "Student"):
            user.first_name = first_name
        if last_name and (not user.last_name or user.last_name == "Student"):
            user.last_name = last_name
        if ms_photo_uri:
            user.avatar_url = ms_photo_uri

        token_res = _finalize_ms_user_login(user, request, response)
        await db.commit()
        logger.info("Microsoft login user=%s role=%s ip=%s", user.id, user.role.value, client_ip)
        return token_res

    # 4. No existing user found -> auto-create Student if ID was extracted,
    #    auto-create Teacher if institutional faculty email (no 6-digit ID), else ask for Student ID
    if extracted_student_num is None:
        if _is_microsoft_faculty_email(ms_email, me):
            username = await _create_unique_ms_teacher_username(db, first_name, last_name, ms_email=ms_email)
            user = User(
                username=username,
                password_hash=hash_password(secrets.token_urlsafe(32)),
                role=Role.TEACHER,
                first_name=first_name,
                last_name=last_name,
                must_change_password=False,
                is_active=True,
                microsoft_oid=ms_oid,
                microsoft_email=ms_email or None,
                avatar_url=ms_photo_uri,
            )
            db.add(user)
            await db.flush()

            teacher = Teacher(user_id=user.id)
            db.add(teacher)
            await db.flush()

            token_res = _finalize_ms_user_login(user, request, response)
            await db.commit()
            logger.info("Microsoft auto-registered teacher user=%s email=%s ip=%s", user.id, ms_email, client_ip)
            return token_res

        pending_token = create_access_token(
            data={
                "purpose": "ms_complete",
                "oid": ms_oid,
                "email": ms_email,
                "first_name": first_name,
                "last_name": last_name,
                "display_name": display_name,
            },
            expires_delta=timedelta(minutes=10),
        )
        return {
            "needs_student_id": True,
            "pending_token": pending_token,
            "microsoft_profile": {
                "email": ms_email,
                "name": display_name,
                "first_name": first_name,
                "last_name": last_name,
            },
        }

    username = await _create_unique_ms_student_username(db, last_name, extracted_student_num)
    user = User(
        username=username,
        password_hash=hash_password(secrets.token_urlsafe(32)),
        role=Role.STUDENT,
        first_name=first_name,
        last_name=last_name,
        must_change_password=False,
        is_active=True,
        microsoft_oid=ms_oid,
        microsoft_email=ms_email or None,
        avatar_url=ms_photo_uri,
    )
    db.add(user)
    await db.flush()

    student = Student(
        user_id=user.id,
        student_number=extracted_student_num,
        is_profile_setup=False,
    )
    db.add(student)
    await db.flush()

    token_res = _finalize_ms_user_login(user, request, response)
    await db.commit()
    logger.info("Microsoft auto-registered student user=%s num=%s ip=%s", user.id, extracted_student_num, client_ip)
    return token_res


@router.post("/microsoft/complete", response_model=TokenResponse)
async def complete_microsoft_student_signin(
    body: MicrosoftCompleteRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """Complete Microsoft sign-in when Student ID could not be auto-extracted from Microsoft profile/email."""
    client_ip = get_client_ip(request)
    payload = decode_access_token(body.pending_token)
    if not payload or payload.get("purpose") != "ms_complete":
        raise HTTPException(
            status_code=401,
            detail="Microsoft sign-in session expired. Please sign in with Microsoft again.",
        )

    ms_oid = (payload.get("oid") or "").strip()
    ms_email = (payload.get("email") or "").strip().lower()
    first_name = (payload.get("first_name") or "Evalo").strip()
    last_name = (payload.get("last_name") or "Student").strip()
    if not ms_oid:
        raise HTTPException(status_code=401, detail="Invalid Microsoft sign-in session.")

    try:
        st_num = clean_student_omr_number(body.student_number)
    except ValueError:
        raise HTTPException(status_code=400, detail="Please enter a valid 6-digit or 11-digit (02000...) Student ID.")
    if not (100000 <= st_num <= 999999):
        raise HTTPException(status_code=400, detail="Student ID must contain a valid 6-digit student number.")

    st_res = await db.execute(
        select(Student).options(joinedload(Student.user)).where(Student.student_number == st_num)
    )
    existing_student = st_res.scalar_one_or_none()

    if existing_student and existing_student.user:
        user = existing_student.user
        if user.microsoft_oid and user.microsoft_oid != ms_oid:
            raise HTTPException(
                status_code=409,
                detail="This Student ID is already linked to a different Microsoft account.",
            )
        user.microsoft_oid = ms_oid
        if ms_email:
            user.microsoft_email = ms_email
    else:
        username = await _create_unique_ms_student_username(db, last_name, st_num)
        user = User(
            username=username,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            role=Role.STUDENT,
            first_name=first_name,
            last_name=last_name,
            must_change_password=False,
            is_active=True,
            microsoft_oid=ms_oid,
            microsoft_email=ms_email or None,
        )
        db.add(user)
        await db.flush()

        student = Student(
            user_id=user.id,
            student_number=st_num,
            is_profile_setup=False,
        )
        db.add(student)
        await db.flush()

    token_res = _finalize_ms_user_login(user, request, response)
    await db.commit()
    logger.info("Microsoft completed student user=%s num=%s ip=%s", user.id, st_num, client_ip)
    return token_res
