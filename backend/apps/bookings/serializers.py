from datetime import timedelta
from decimal import Decimal

from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers

from apps.courses.models import Level, Subject

from .models import ACTIVE_BOOKING_STATUSES, AvailabilitySlot, MentorProfile, TutorProfile, TutorSubject


class TutorSubjectSerializer(serializers.ModelSerializer):
    slug = serializers.CharField(source="subject.slug", read_only=True)
    name_en = serializers.CharField(source="subject.name_en", read_only=True)
    name_uz = serializers.CharField(source="subject.name_uz", read_only=True)

    class Meta:
        model = TutorSubject
        fields = ["slug", "name_en", "name_uz", "min_level", "max_level"]


class FreeSlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvailabilitySlot
        fields = ["id", "starts_at", "ends_at", "price"]


def free_slots_of(user):
    """Future, active slots of a host that nobody has booked yet.

    A slot with only declined/cancelled bookings counts as free again.
    """
    return (
        AvailabilitySlot.objects.filter(host=user, is_active=True, starts_at__gt=timezone.now())
        .exclude(bookings__status__in=ACTIVE_BOOKING_STATUSES)
        .order_by("starts_at")
    )


# ---------- tutors ----------

class TutorListSerializer(serializers.ModelSerializer):
    # The profile's primary key is the user id, so it is also the tutor's id in the API.
    id = serializers.IntegerField(source="user_id", read_only=True)
    name = serializers.CharField(source="user.get_full_name", read_only=True)
    subjects = TutorSubjectSerializer(source="tutor_subjects", many=True, read_only=True)

    class Meta:
        model = TutorProfile
        fields = ["id", "name", "hourly_rate", "languages", "subjects", "rating_avg", "rating_count"]


class TutorDetailSerializer(TutorListSerializer):
    free_slots = serializers.SerializerMethodField()

    class Meta(TutorListSerializer.Meta):
        fields = TutorListSerializer.Meta.fields + ["bio", "free_slots"]

    def get_free_slots(self, profile):
        return FreeSlotSerializer(free_slots_of(profile.user), many=True).data


# ---------- mentors ----------

class MentorListSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source="user_id", read_only=True)
    name = serializers.CharField(source="user.get_full_name", read_only=True)

    class Meta:
        model = MentorProfile
        fields = ["id", "name", "topics", "default_price", "languages", "rating_avg", "rating_count"]


class MentorDetailSerializer(MentorListSerializer):
    free_slots = serializers.SerializerMethodField()

    class Meta(MentorListSerializer.Meta):
        fields = MentorListSerializer.Meta.fields + ["bio", "free_slots"]

    def get_free_slots(self, profile):
        return FreeSlotSerializer(free_slots_of(profile.user), many=True).data


# =====================================================================
# The host's own dashboard: /me/tutor-profile/, /me/mentor-profile/, /me/slots/
# =====================================================================

# The two level scales, easiest first. A subject uses one of them (Subject.uses_cefr).
GENERAL_LEVELS = [Level.BEGINNER, Level.INTERMEDIATE, Level.ADVANCED]
CEFR_LEVELS = [Level.A1, Level.A2, Level.B1, Level.B2, Level.C1, Level.C2]


def unique_in_order(values):
    """["en", "uz", "en"] -> ["en", "uz"]"""
    return list(dict.fromkeys(values))


class MyTutorSubjectSerializer(serializers.ModelSerializer):
    """One subject a tutor teaches, with a level range. Written with the subject's slug."""

    subject = serializers.SlugRelatedField(slug_field="slug", queryset=Subject.objects.all())
    name_en = serializers.CharField(source="subject.name_en", read_only=True)
    name_uz = serializers.CharField(source="subject.name_uz", read_only=True)

    class Meta:
        model = TutorSubject
        fields = ["subject", "name_en", "name_uz", "min_level", "max_level"]

    def validate(self, attrs):
        scale = CEFR_LEVELS if attrs["subject"].uses_cefr else GENERAL_LEVELS
        for field in ("min_level", "max_level"):
            if attrs[field] not in scale:
                names = ", ".join(level.label for level in scale)
                raise serializers.ValidationError({field: f"Use one of these levels for this subject: {names}."})
        if scale.index(attrs["min_level"]) > scale.index(attrs["max_level"]):
            raise serializers.ValidationError({"max_level": "The highest level must not be below the lowest level."})
        return attrs


class MyTutorProfileSerializer(serializers.ModelSerializer):
    """GET/PATCH /api/v1/me/tutor-profile/. `subjects`, when sent, replaces the whole list."""

    subjects = MyTutorSubjectSerializer(source="tutor_subjects", many=True, required=False)

    class Meta:
        model = TutorProfile
        fields = ["bio", "hourly_rate", "languages", "subjects", "verification_status"]
        # Only an admin may verify a profile: a value sent here is ignored.
        read_only_fields = ["verification_status"]
        extra_kwargs = {"hourly_rate": {"min_value": Decimal("0")}}

    def validate_languages(self, value):
        return unique_in_order(value)

    def validate_subjects(self, value):
        slugs = [item["subject"].slug for item in value]
        if len(slugs) != len(set(slugs)):
            raise serializers.ValidationError("Each subject can be listed only once.")
        return value

    @transaction.atomic  # profile and subject list are saved together, or not at all
    def update(self, profile, validated_data):
        subjects = validated_data.pop("tutor_subjects", None)
        profile = super().update(profile, validated_data)
        if subjects is not None:
            profile.tutor_subjects.all().delete()
            TutorSubject.objects.bulk_create(TutorSubject(tutor=profile, **item) for item in subjects)
        return profile


class MyMentorProfileSerializer(serializers.ModelSerializer):
    """GET/PATCH /api/v1/me/mentor-profile/. default_price 0 means free sessions."""

    class Meta:
        model = MentorProfile
        fields = ["bio", "topics", "default_price", "languages", "verification_status"]
        read_only_fields = ["verification_status"]
        extra_kwargs = {"default_price": {"min_value": Decimal("0")}}

    def validate_languages(self, value):
        return unique_in_order(value)


# ---------- time slots ----------

MIN_SLOT_MINUTES = 30
MAX_SLOT_MINUTES = 120
MAX_REPEAT_WEEKS = 8
OVERLAP_MESSAGE = "This time overlaps one of your other slots."


class MySlotSerializer(serializers.ModelSerializer):
    """A slot as the host sees it on the dashboard (read-only).

    Times are stored in UTC; DRF writes them in TIME_ZONE (Asia/Tashkent),
    e.g. "2026-12-20T10:00:00+05:00".
    """

    duration_minutes = serializers.SerializerMethodField()
    is_booked = serializers.SerializerMethodField()

    class Meta:
        model = AvailabilitySlot
        fields = ["id", "starts_at", "ends_at", "duration_minutes", "price", "is_booked"]

    def get_duration_minutes(self, slot):
        return int((slot.ends_at - slot.starts_at).total_seconds() // 60)

    def get_is_booked(self, slot):
        # Set by the view's queryset annotation; a slot that was just created has no bookings.
        return getattr(slot, "is_booked", False)


def default_slot_price(host, minutes):
    """Tutors: their hourly rate for the slot's length. Mentors: their default session price."""
    if host.role == "tutor":
        profile = TutorProfile.objects.filter(user=host).first()
        rate = profile.hourly_rate if profile else Decimal("0")
        return (rate * minutes / 60).quantize(Decimal("0.01"))
    profile = MentorProfile.objects.filter(user=host).first()
    return profile.default_price if profile else Decimal("0")


def overlapping_slot(host, starts_at, ends_at):
    """The host's first active slot that overlaps [starts_at, ends_at), or None.

    Two time ranges overlap when each one starts before the other one ends.
    """
    return AvailabilitySlot.objects.filter(
        host=host, is_active=True, starts_at__lt=ends_at, ends_at__gt=starts_at
    ).first()


class SlotCreateSerializer(serializers.Serializer):
    """POST /api/v1/me/slots/. Creates one slot, or the same time on `repeat_weeks` weeks.

    A start time without a UTC offset is read as Asia/Tashkent time.
    """

    starts_at = serializers.DateTimeField()
    duration_minutes = serializers.IntegerField(
        min_value=MIN_SLOT_MINUTES,
        max_value=MAX_SLOT_MINUTES,
        error_messages={
            "min_value": f"A slot must be at least {MIN_SLOT_MINUTES} minutes long.",
            "max_value": f"A slot can be at most {MAX_SLOT_MINUTES} minutes long.",
        },
    )
    price = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False,
        min_value=Decimal("0"), error_messages={"min_value": "The price cannot be negative."},
    )
    repeat_weeks = serializers.IntegerField(
        min_value=1, max_value=MAX_REPEAT_WEEKS, default=1,
        error_messages={"max_value": f"You can repeat a slot for at most {MAX_REPEAT_WEEKS} weeks."},
    )

    def validate_starts_at(self, value):
        if value <= timezone.now():
            raise serializers.ValidationError("The start time must be in the future.")
        return value

    def validate(self, attrs):
        # Every week's start and end: week 0 is the date picked, then +7 days each time.
        length = timedelta(minutes=attrs["duration_minutes"])
        attrs["times"] = [
            (start, start + length)
            for start in (attrs["starts_at"] + timedelta(weeks=week) for week in range(attrs["repeat_weeks"]))
        ]
        host = self.context["request"].user
        for start, end in attrs["times"]:
            # Checked here for a clear message; the database constraint is the real guarantee.
            if overlapping_slot(host, start, end):
                raise serializers.ValidationError({"starts_at": OVERLAP_MESSAGE})
        return attrs

    def create(self, validated_data):
        host = self.context["request"].user
        price = validated_data.get("price")
        if price is None:
            price = default_slot_price(host, validated_data["duration_minutes"])
        try:
            # All weeks are saved together, or none of them.
            with transaction.atomic():
                return [
                    AvailabilitySlot.objects.create(host=host, starts_at=start, ends_at=end, price=price)
                    for start, end in validated_data["times"]
                ]
        except IntegrityError as error:
            # Two requests at the same moment can both pass the check in validate();
            # the exclusion constraint then rejects the second one here.
            if "no_overlapping_slots_per_host" in str(error):
                raise serializers.ValidationError({"starts_at": OVERLAP_MESSAGE})
            raise
