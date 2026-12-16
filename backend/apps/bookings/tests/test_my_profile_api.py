"""GET/PATCH /api/v1/me/tutor-profile/, /me/mentor-profile/ and /me/educator-profile/."""
import pytest
from rest_framework.test import APIClient

from apps.bookings.models import MentorProfile, TutorProfile
from apps.courses.models import Subject
from conftest import make_user

TUTOR_URL = "/api/v1/me/tutor-profile/"
MENTOR_URL = "/api/v1/me/mentor-profile/"
EDUCATOR_URL = "/api/v1/me/educator-profile/"


def client_for(user):
    client = APIClient()
    client.force_authenticate(user)
    return client


@pytest.fixture
def english():
    return Subject.objects.create(slug="english", name_en="English", name_uz="Ingliz tili", uses_cefr=True)


@pytest.fixture
def math():
    return Subject.objects.create(slug="math", name_en="Mathematics", name_uz="Matematika")


# ---------- who may use which endpoint ----------

@pytest.mark.django_db
@pytest.mark.parametrize(
    "url, allowed_role",
    [(TUTOR_URL, "tutor"), (MENTOR_URL, "mentor"), (EDUCATOR_URL, "educator")],
)
@pytest.mark.parametrize("role", ["student", "educator", "tutor", "mentor", "admin"])
def test_only_the_matching_role_can_use_a_profile_endpoint(url, allowed_role, role):
    response = client_for(make_user(f"{role}1", role)).get(url)

    assert response.status_code == (200 if role == allowed_role else 403)


@pytest.mark.django_db
def test_profile_endpoints_need_login():
    for url in (TUTOR_URL, MENTOR_URL, EDUCATOR_URL):
        assert APIClient().get(url).status_code == 401


# ---------- tutor ----------

@pytest.mark.django_db
def test_tutor_updates_profile_and_subjects(english, math):
    tutor = make_user("tutor1", "tutor")
    client = client_for(tutor)

    response = client.patch(TUTOR_URL, {
        "bio": "I teach English and maths.",
        "hourly_rate": "12.50",
        "languages": ["uz", "en", "uz"],  # the repeated "uz" is dropped
        "subjects": [
            {"subject": "english", "min_level": "a2", "max_level": "c1"},
            {"subject": "math", "min_level": "beginner", "max_level": "intermediate"},
        ],
    }, format="json")

    assert response.status_code == 200, response.json()
    profile = TutorProfile.objects.get(user=tutor)
    assert profile.bio == "I teach English and maths."
    assert str(profile.hourly_rate) == "12.50"
    assert profile.languages == ["uz", "en"]
    assert {(s.subject.slug, s.min_level, s.max_level) for s in profile.tutor_subjects.all()} == {
        ("english", "a2", "c1"), ("math", "beginner", "intermediate"),
    }
    assert response.json()["subjects"][0]["name_en"] in {"English", "Mathematics"}


@pytest.mark.django_db
def test_sending_subjects_replaces_the_old_list(english, math):
    client = client_for(make_user("tutor1", "tutor"))
    client.patch(TUTOR_URL, {"subjects": [{"subject": "math", "min_level": "beginner", "max_level": "advanced"}]}, format="json")

    client.patch(TUTOR_URL, {"subjects": [{"subject": "english", "min_level": "a1", "max_level": "b1"}]}, format="json")

    assert [s["subject"] for s in client.get(TUTOR_URL).json()["subjects"]] == ["english"]


@pytest.mark.django_db
@pytest.mark.parametrize(
    "subject, min_level, max_level, bad_field",
    [
        ("math", "c1", "c2", "min_level"),          # CEFR levels on a non-CEFR subject
        ("english", "beginner", "b2", "min_level"),  # general level on English
        ("math", "advanced", "beginner", "max_level"),  # range upside down
    ],
)
def test_tutor_subject_levels_are_checked(english, math, subject, min_level, max_level, bad_field):
    client = client_for(make_user("tutor1", "tutor"))

    response = client.patch(TUTOR_URL, {
        "subjects": [{"subject": subject, "min_level": min_level, "max_level": max_level}],
    }, format="json")

    assert response.status_code == 400
    # On PATCH, DRF lists the errors of a nested list by item number: {"subjects": {"0": {...}}}
    assert bad_field in response.json()["subjects"]["0"]


@pytest.mark.django_db
def test_tutor_cannot_list_a_subject_twice(math):
    item = {"subject": "math", "min_level": "beginner", "max_level": "advanced"}
    response = client_for(make_user("tutor1", "tutor")).patch(TUTOR_URL, {"subjects": [item, item]}, format="json")

    assert response.status_code == 400


@pytest.mark.django_db
def test_hourly_rate_cannot_be_negative():
    response = client_for(make_user("tutor1", "tutor")).patch(TUTOR_URL, {"hourly_rate": "-5"}, format="json")

    assert response.status_code == 400
    assert "hourly_rate" in response.json()


# ---------- verification_status can't be self-approved ----------

@pytest.mark.django_db
@pytest.mark.parametrize("url, role, model", [(TUTOR_URL, "tutor", TutorProfile), (MENTOR_URL, "mentor", MentorProfile)])
def test_user_cannot_change_own_verification_status(url, role, model):
    user = make_user("host1", role)
    client = client_for(user)

    response = client.patch(url, {"verification_status": "verified", "bio": "Hi"}, format="json")

    assert response.status_code == 200
    assert response.json()["verification_status"] == "pending"
    assert model.objects.get(user=user).verification_status == "pending"


# ---------- mentor and educator ----------

@pytest.mark.django_db
def test_mentor_updates_profile():
    mentor = make_user("mentor1", "mentor")

    response = client_for(mentor).patch(MENTOR_URL, {
        "bio": "Ten years in IT.", "topics": "career, CVs", "default_price": "0", "languages": ["en"],
    }, format="json")

    assert response.status_code == 200
    profile = MentorProfile.objects.get(user=mentor)
    assert (profile.topics, str(profile.default_price), profile.languages) == ("career, CVs", "0.00", ["en"])


@pytest.mark.django_db
def test_mentor_price_cannot_be_negative():
    response = client_for(make_user("mentor1", "mentor")).patch(MENTOR_URL, {"default_price": "-1"}, format="json")

    assert response.status_code == 400


@pytest.mark.django_db
def test_educator_updates_profile():
    educator = make_user("educator1", "educator")

    response = client_for(educator).patch(EDUCATOR_URL, {"bio": "Physics teacher", "expertise": "Physics"}, format="json")

    assert response.status_code == 200
    assert response.json() == {"bio": "Physics teacher", "expertise": "Physics"}
    assert educator.educator_profile.expertise == "Physics"


@pytest.mark.django_db
def test_missing_profile_is_created_on_first_visit():
    # e.g. a tutor created in the Django admin, without the register API
    tutor = make_user("tutor1", "tutor")
    assert not TutorProfile.objects.filter(user=tutor).exists()

    assert client_for(tutor).get(TUTOR_URL).status_code == 200
    assert TutorProfile.objects.filter(user=tutor).exists()


@pytest.mark.django_db
def test_put_is_not_allowed():
    assert client_for(make_user("tutor1", "tutor")).put(TUTOR_URL, {}, format="json").status_code == 405
