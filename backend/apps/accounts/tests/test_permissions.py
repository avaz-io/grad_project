"""Tests for the role permission classes in apps/accounts/permissions.py."""
import pytest
from django.contrib.auth.models import AnonymousUser
from rest_framework.test import APIClient, APIRequestFactory

from apps.accounts.permissions import IsAdminRole, IsEducator, IsMentor, IsStudent, IsTutor
from conftest import make_user

PERMISSION_FOR_ROLE = {
    "student": IsStudent,
    "educator": IsEducator,
    "tutor": IsTutor,
    "mentor": IsMentor,
    "admin": IsAdminRole,
}


def allowed(permission_class, user):
    request = APIRequestFactory().get("/")
    request.user = user
    return permission_class().has_permission(request, view=None)


@pytest.mark.django_db
@pytest.mark.parametrize("role", PERMISSION_FOR_ROLE.keys())
def test_each_permission_allows_only_its_own_role(role):
    user = make_user(f"{role}-user", role)

    for other_role, permission_class in PERMISSION_FOR_ROLE.items():
        assert allowed(permission_class, user) == (other_role == role)


@pytest.mark.parametrize("permission_class", PERMISSION_FOR_ROLE.values())
def test_anonymous_user_is_never_allowed(permission_class):
    assert not allowed(permission_class, AnonymousUser())


@pytest.mark.django_db
def test_superuser_counts_as_admin():
    superuser = make_user("boss", "student")
    superuser.is_superuser = True
    superuser.save()

    assert allowed(IsAdminRole, superuser)


@pytest.mark.django_db
def test_permissions_can_be_combined_with_or():
    either = IsTutor | IsMentor  # DRF supports | and & on permission classes

    assert allowed(either, make_user("t", "tutor"))
    assert allowed(either, make_user("m", "mentor"))
    assert not allowed(either, make_user("s", "student"))


@pytest.mark.django_db
@pytest.mark.parametrize(
    "url", ["/api/v1/courses/", "/api/v1/subjects/", "/api/v1/lectures/",
            "/api/v1/tutors/", "/api/v1/mentors/", "/api/v1/health/"],
)
def test_public_listing_endpoints_stay_public(url):
    assert APIClient().get(url).status_code == 200
