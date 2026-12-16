from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers
from rest_framework.validators import UniqueValidator
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.bookings.models import MentorProfile, TutorProfile

from .models import EducatorProfile, User

# Roles a person can pick when they sign up. Admins are created by staff only (FR-ACC-01).
SELF_REGISTER_ROLES = [
    (value, label) for value, label in User.Role.choices if value != User.Role.ADMIN
]


class RegisterSerializer(serializers.ModelSerializer):
    """Creates a new user (POST /api/v1/auth/register/)."""

    # max_length 150 because the e-mail is also stored as the username (150 chars max).
    email = serializers.EmailField(
        max_length=150,
        validators=[
            UniqueValidator(
                queryset=User.objects.all(),
                lookup="iexact",  # Ali@Mail.com and ali@mail.com are the same person
                message="A user with this email already exists.",
            )
        ],
    )
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    role = serializers.ChoiceField(choices=SELF_REGISTER_ROLES)

    class Meta:
        model = User
        fields = ["id", "email", "password", "first_name", "last_name", "role", "preferred_language"]
        extra_kwargs = {
            "first_name": {"required": True, "allow_blank": False},
            "last_name": {"required": True, "allow_blank": False},
        }

    def validate_email(self, value):
        return value.lower()

    def validate(self, attrs):
        # Run Django's password validators (min length, too common, all digits,
        # too similar to the name/e-mail). An unsaved user is passed so the
        # "too similar" check can compare against the name and e-mail.
        user = User(
            email=attrs["email"], first_name=attrs["first_name"], last_name=attrs["last_name"]
        )
        try:
            validate_password(attrs["password"], user=user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})
        return attrs

    @transaction.atomic  # user and profile are saved together, or not at all
    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(username=validated_data["email"], **validated_data)
        user.set_password(password)  # stores a hash, never the plain password
        user.save()
        create_role_profile(user)
        return user


def create_role_profile(user):
    """Give educators, tutors and mentors their empty profile.

    Tutor and mentor profiles start with verification_status "pending" (the model
    default), so they are not listed publicly until an admin verifies them.
    """
    if user.role == User.Role.EDUCATOR:
        EducatorProfile.objects.create(user=user)
    elif user.role == User.Role.TUTOR:
        TutorProfile.objects.create(user=user)
    elif user.role == User.Role.MENTOR:
        MentorProfile.objects.create(user=user)


class LoginSerializer(TokenObtainPairSerializer):
    """Checks e-mail + password and returns access and refresh tokens.

    simplejwt already uses our USERNAME_FIELD (email); we only make the e-mail
    case-insensitive, the same way it is saved at registration.
    """

    def validate(self, attrs):
        attrs[self.username_field] = attrs[self.username_field].lower()
        return super().validate(attrs)


class MeSerializer(serializers.ModelSerializer):
    """The logged-in user's own data (GET/PATCH /api/v1/me/)."""

    # A method field is always read-only: only an admin can verify someone.
    verification_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "email", "first_name", "last_name", "role", "preferred_language",
            "verification_status",
        ]
        # Changing the role would let anyone make themselves a tutor or admin,
        # and the e-mail is the login name, so both are read-only here.
        read_only_fields = ["id", "email", "role"]
        extra_kwargs = {
            "first_name": {"allow_blank": False},
            "last_name": {"allow_blank": False},
        }

    def get_verification_status(self, user):
        """Return "pending" or "verified" for tutors and mentors, None for other roles.

        Also None if a tutor or mentor has no profile yet (e.g. a user created
        in the Django admin instead of through the register API).
        """
        profile_names = {User.Role.TUTOR: "tutor_profile", User.Role.MENTOR: "mentor_profile"}
        name = profile_names.get(user.role)
        profile = getattr(user, name, None) if name else None
        return profile.verification_status if profile else None


class EducatorProfileSerializer(serializers.ModelSerializer):
    """GET/PATCH /api/v1/me/educator-profile/."""

    class Meta:
        model = EducatorProfile
        fields = ["bio", "expertise"]
