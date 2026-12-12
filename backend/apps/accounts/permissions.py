"""Role-based permission classes. Use them on any view, for example:

    permission_classes = [IsTutor]
    permission_classes = [IsTutor | IsMentor]   # either role is allowed
"""
from rest_framework.permissions import BasePermission

from .models import User


class HasRole(BasePermission):
    """Allows the request only if the user is logged in and has `role`.

    Not used directly: each subclass below sets `role`.
    """

    role = None
    message = "Your role is not allowed to do this."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == self.role)


class IsStudent(HasRole):
    role = User.Role.STUDENT


class IsEducator(HasRole):
    role = User.Role.EDUCATOR


class IsTutor(HasRole):
    role = User.Role.TUTOR


class IsMentor(HasRole):
    role = User.Role.MENTOR


class IsAdminRole(HasRole):
    """Admin role. A Django superuser (made with `createsuperuser`) also counts as admin."""

    role = User.Role.ADMIN

    def has_permission(self, request, view):
        if request.user and request.user.is_authenticated and request.user.is_superuser:
            return True
        return super().has_permission(request, view)
