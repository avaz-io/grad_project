"""Tests for register, login, token refresh and /me/."""
import pytest
from rest_framework.test import APIClient
from rest_framework.throttling import ScopedRateThrottle

from apps.accounts.models import EducatorProfile, User
from apps.bookings.models import MentorProfile, TutorProfile, VerificationStatus

REGISTER_URL = "/api/v1/auth/register/"
LOGIN_URL = "/api/v1/auth/login/"
REFRESH_URL = "/api/v1/auth/refresh/"
ME_URL = "/api/v1/me/"
GOOD_PASSWORD = "Tashkent-River-2026"


def register(client, **overrides):
    data = {
        "email": "aziza@example.com",
        "password": GOOD_PASSWORD,
        "first_name": "Aziza",
        "last_name": "Karimova",
        "role": "student",
    }
    data.update(overrides)
    return client.post(REGISTER_URL, data, format="json")


def login(client, email="aziza@example.com", password=GOOD_PASSWORD):
    return client.post(LOGIN_URL, {"email": email, "password": password}, format="json")


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def logged_in_client(client):
    """A client that registered a student and sends its access token on every request."""
    register(client)
    token = login(client).json()["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


# ---------- Register ----------

@pytest.mark.django_db
@pytest.mark.parametrize("role", ["student", "educator", "tutor", "mentor"])
def test_register_each_role(client, role):
    response = register(client, role=role)

    assert response.status_code == 201
    body = response.json()
    assert body["role"] == role
    assert body["email"] == "aziza@example.com"
    assert "password" not in body  # never sent back

    user = User.objects.get(email="aziza@example.com")
    assert user.role == role
    assert user.check_password(GOOD_PASSWORD)  # stored as a hash that matches


@pytest.mark.django_db
def test_register_admin_role_rejected(client):
    response = register(client, role="admin")

    assert response.status_code == 400
    assert "role" in response.json()
    assert not User.objects.exists()


@pytest.mark.django_db
def test_register_duplicate_email_rejected(client):
    register(client)
    response = register(client, email="AZIZA@example.com")  # same e-mail, other case

    assert response.status_code == 400
    assert "email" in response.json()
    assert User.objects.count() == 1


@pytest.mark.django_db
@pytest.mark.parametrize("weak_password", ["12345678", "password", "short1", "aziza@example.com"])
def test_register_weak_password_rejected(client, weak_password):
    response = register(client, password=weak_password)

    assert response.status_code == 400
    assert "password" in response.json()
    assert not User.objects.exists()


@pytest.mark.django_db
def test_register_requires_names(client):
    response = register(client, first_name="", last_name="")

    assert response.status_code == 400
    assert {"first_name", "last_name"} <= response.json().keys()


@pytest.mark.django_db
def test_register_saves_email_in_lowercase(client):
    register(client, email="Aziza@Example.COM")
    assert User.objects.get().email == "aziza@example.com"


# ---------- Profiles created on register ----------

@pytest.mark.django_db
def test_student_gets_no_profile(client):
    register(client, role="student")
    user = User.objects.get()

    assert not EducatorProfile.objects.filter(user=user).exists()
    assert not TutorProfile.objects.filter(user=user).exists()
    assert not MentorProfile.objects.filter(user=user).exists()


@pytest.mark.django_db
def test_educator_gets_educator_profile(client):
    register(client, role="educator")
    user = User.objects.get()

    assert EducatorProfile.objects.filter(user=user).exists()
    assert not TutorProfile.objects.filter(user=user).exists()


@pytest.mark.django_db
def test_tutor_gets_pending_tutor_profile(client):
    register(client, role="tutor")
    profile = TutorProfile.objects.get(user__email="aziza@example.com")

    assert profile.verification_status == VerificationStatus.PENDING
    assert not MentorProfile.objects.exists()


@pytest.mark.django_db
def test_mentor_gets_pending_mentor_profile(client):
    register(client, role="mentor")
    profile = MentorProfile.objects.get(user__email="aziza@example.com")

    assert profile.verification_status == VerificationStatus.PENDING
    assert not TutorProfile.objects.exists()


@pytest.mark.django_db
def test_new_tutor_is_not_listed_publicly(client):
    register(client, role="tutor")
    assert APIClient().get("/api/v1/tutors/").json() == []


# ---------- Login and refresh ----------

@pytest.mark.django_db
def test_login_returns_access_and_refresh_tokens(client):
    register(client)
    response = login(client)

    assert response.status_code == 200
    assert {"access", "refresh"} <= response.json().keys()


@pytest.mark.django_db
def test_login_email_is_case_insensitive(client):
    register(client)
    assert login(client, email="AZIZA@EXAMPLE.COM").status_code == 200


@pytest.mark.django_db
def test_login_wrong_password_fails(client):
    register(client)
    response = login(client, password="Wrong-Password-99")

    assert response.status_code == 401
    assert "access" not in response.json()


@pytest.mark.django_db
def test_login_unknown_email_fails(client):
    assert login(client, email="nobody@example.com").status_code == 401


@pytest.mark.django_db
def test_refresh_gives_new_access_token(client):
    register(client)
    refresh = login(client).json()["refresh"]

    response = client.post(REFRESH_URL, {"refresh": refresh}, format="json")

    assert response.status_code == 200
    assert "access" in response.json()


@pytest.mark.django_db
def test_refresh_with_bad_token_fails(client):
    response = client.post(REFRESH_URL, {"refresh": "not-a-token"}, format="json")
    assert response.status_code == 401


# ---------- /me/ ----------

@pytest.mark.django_db
def test_me_requires_token(client):
    assert client.get(ME_URL).status_code == 401


@pytest.mark.django_db
def test_me_rejects_invalid_token(client):
    client.credentials(HTTP_AUTHORIZATION="Bearer not-a-real-token")
    assert client.get(ME_URL).status_code == 401


@pytest.mark.django_db
def test_me_returns_own_data(logged_in_client):
    response = logged_in_client.get(ME_URL)

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "aziza@example.com"
    assert body["first_name"] == "Aziza"
    assert body["last_name"] == "Karimova"
    assert body["role"] == "student"
    assert body["preferred_language"] == "en"


@pytest.mark.django_db
def test_me_patch_updates_name_and_language(logged_in_client):
    response = logged_in_client.patch(
        ME_URL, {"first_name": "Aziza-Opa", "preferred_language": "uz"}, format="json"
    )

    assert response.status_code == 200
    user = User.objects.get()
    assert user.first_name == "Aziza-Opa"
    assert user.preferred_language == "uz"


@pytest.mark.django_db
def test_me_cannot_change_role(logged_in_client):
    response = logged_in_client.patch(ME_URL, {"role": "admin"}, format="json")

    assert response.status_code == 200  # read-only fields are ignored, not saved
    assert response.json()["role"] == "student"
    assert User.objects.get().role == "student"


@pytest.mark.django_db
def test_me_cannot_change_email(logged_in_client):
    logged_in_client.patch(ME_URL, {"email": "hacker@example.com"}, format="json")
    assert User.objects.get().email == "aziza@example.com"


@pytest.mark.django_db
def test_me_put_not_allowed(logged_in_client):
    assert logged_in_client.put(ME_URL, {}, format="json").status_code == 405


# ---------- /me/ verification_status ----------

def log_in_as(client, role):
    """Register a user with this role and send their access token from now on."""
    register(client, role=role)
    token = login(client).json()["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return User.objects.get(email="aziza@example.com")


@pytest.mark.django_db
@pytest.mark.parametrize("role", ["tutor", "mentor"])
def test_me_shows_pending_for_new_tutor_and_mentor(client, role):
    log_in_as(client, role)

    assert client.get(ME_URL).json()["verification_status"] == "pending"


@pytest.mark.django_db
def test_me_shows_verified_after_admin_verifies_tutor(client):
    user = log_in_as(client, "tutor")
    TutorProfile.objects.filter(user=user).update(verification_status=VerificationStatus.VERIFIED)

    assert client.get(ME_URL).json()["verification_status"] == "verified"


@pytest.mark.django_db
def test_me_shows_verified_after_admin_verifies_mentor(client):
    user = log_in_as(client, "mentor")
    MentorProfile.objects.filter(user=user).update(verification_status=VerificationStatus.VERIFIED)

    assert client.get(ME_URL).json()["verification_status"] == "verified"


@pytest.mark.django_db
@pytest.mark.parametrize("role", ["student", "educator"])
def test_me_verification_status_is_null_for_other_roles(client, role):
    log_in_as(client, role)

    assert client.get(ME_URL).json()["verification_status"] is None


@pytest.mark.django_db
def test_me_verification_status_is_null_for_tutor_without_profile(client):
    # A tutor created outside the register API (e.g. in the Django admin) has no profile yet.
    user = log_in_as(client, "tutor")
    TutorProfile.objects.filter(user=user).delete()

    assert client.get(ME_URL).json()["verification_status"] is None


@pytest.mark.django_db
def test_me_cannot_verify_yourself(client):
    user = log_in_as(client, "tutor")

    response = client.patch(ME_URL, {"verification_status": "verified"}, format="json")

    assert response.status_code == 200  # read-only fields are ignored, not saved
    assert response.json()["verification_status"] == "pending"
    assert TutorProfile.objects.get(user=user).verification_status == "pending"


# ---------- Throttling ----------

@pytest.mark.django_db
def test_login_is_throttled_after_too_many_attempts(client, monkeypatch):
    # Use a limit of 3 per minute so the test is short. The real limit comes from settings/.env.
    monkeypatch.setattr(ScopedRateThrottle, "THROTTLE_RATES", {"login": "3/minute"})

    codes = [login(client, password="Wrong-Password-99").status_code for _ in range(4)]

    assert codes == [401, 401, 401, 429]  # 429 = Too Many Requests


@pytest.mark.django_db
def test_register_is_throttled(client, monkeypatch):
    monkeypatch.setattr(ScopedRateThrottle, "THROTTLE_RATES", {"register": "2/hour"})

    codes = [register(client, email=f"user{i}@example.com").status_code for i in range(3)]

    assert codes == [201, 201, 429]
