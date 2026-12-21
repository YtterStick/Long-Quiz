import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.routers.auth import (  # noqa: E402
    _extract_student_number_from_ms,
    _is_microsoft_faculty_email,
)


class TestMicrosoftRoleDetection(unittest.TestCase):
    def test_faculty_email_detected_as_teacher(self):
        email = "andrei.dilag@fairview.sti.edu.ph"
        me = {"mail": email, "userPrincipalName": email, "displayName": "Andrei Dilag"}
        self.assertIsNone(_extract_student_number_from_ms(me))
        self.assertTrue(_is_microsoft_faculty_email(email, me))

    def test_student_email_extracts_six_digit_id(self):
        email = "dilag.282222@fairview.sti.edu.ph"
        me = {"mail": email, "userPrincipalName": email, "displayName": "Mark Dilag"}
        self.assertEqual(_extract_student_number_from_ms(me), 282222)
        self.assertFalse(_is_microsoft_faculty_email(email, me))

    def test_personal_email_is_neither_faculty_nor_student_id(self):
        email = "personal.user@gmail.com"
        me = {"mail": email, "userPrincipalName": email, "displayName": "Personal User"}
        self.assertIsNone(_extract_student_number_from_ms(me))
        self.assertFalse(_is_microsoft_faculty_email(email, me))


if __name__ == "__main__":
    unittest.main()
