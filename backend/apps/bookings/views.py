from django.db import transaction
from django.db.models import Exists, OuterRef
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsMentor, IsTutor
from apps.accounts.views import OwnProfileView

from .models import ACTIVE_BOOKING_STATUSES, AvailabilitySlot, Booking, MentorProfile, TutorProfile, VerificationStatus
from .serializers import (
    MentorDetailSerializer,
    MentorListSerializer,
    MyMentorProfileSerializer,
    MySlotSerializer,
    MyTutorProfileSerializer,
    SlotCreateSerializer,
    TutorDetailSerializer,
    TutorListSerializer,
)


class TutorViewSet(viewsets.ReadOnlyModelViewSet):
    """GET /api/v1/tutors/ and /api/v1/tutors/<id>/ (public). Verified tutors only.

    List filters (optional): ?subject=<slug>  ?language=<en|uz|ru>
    Ordered by rating for now; the weighted matching score comes in Iteration 3.
    """

    permission_classes = [AllowAny]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return TutorDetailSerializer
        return TutorListSerializer

    def get_queryset(self):
        queryset = (
            TutorProfile.objects.filter(verification_status=VerificationStatus.VERIFIED)
            .select_related("user")
            .prefetch_related("tutor_subjects__subject")
            .order_by("-rating_avg", "user_id")
        )
        if self.action == "retrieve":
            return queryset

        params = self.request.query_params
        if params.get("subject"):
            # No duplicates: a tutor can list each subject only once (unique constraint).
            queryset = queryset.filter(tutor_subjects__subject__slug=params["subject"])
        if params.get("language"):
            # languages is a PostgreSQL array; __contains means "the array includes this code".
            queryset = queryset.filter(languages__contains=[params["language"]])
        return queryset


class MentorViewSet(viewsets.ReadOnlyModelViewSet):
    """GET /api/v1/mentors/ and /api/v1/mentors/<id>/ (public). Verified mentors only.

    List filters (optional): ?language=<en|uz|ru>  ?topic=<text>
    Mentors have no Subject link in the database (they give career/study advice),
    so they are filtered by a word in their topics instead.
    """

    permission_classes = [AllowAny]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return MentorDetailSerializer
        return MentorListSerializer

    def get_queryset(self):
        queryset = (
            MentorProfile.objects.filter(verification_status=VerificationStatus.VERIFIED)
            .select_related("user")
            .order_by("-rating_avg", "user_id")
        )
        if self.action == "retrieve":
            return queryset

        params = self.request.query_params
        if params.get("language"):
            queryset = queryset.filter(languages__contains=[params["language"]])
        if params.get("topic"):
            queryset = queryset.filter(topics__icontains=params["topic"])
        return queryset


# ---------- the host's own dashboard ----------

class MyTutorProfileView(OwnProfileView):
    """GET/PATCH /api/v1/me/tutor-profile/ (tutors only)."""

    permission_classes = [IsTutor]
    serializer_class = MyTutorProfileSerializer
    profile_model = TutorProfile


class MyMentorProfileView(OwnProfileView):
    """GET/PATCH /api/v1/me/mentor-profile/ (mentors only)."""

    permission_classes = [IsMentor]
    serializer_class = MyMentorProfileSerializer
    profile_model = MentorProfile


class MySlotViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, mixins.DestroyModelMixin,
                    viewsets.GenericViewSet):
    """/api/v1/me/slots/ for tutors and mentors: list, create and delete their OWN slots.

    The queryset only holds the logged-in host's slots, so another host's slot
    id gives 404: nobody can see or delete someone else's slots.
    """

    permission_classes = [IsTutor | IsMentor]
    serializer_class = MySlotSerializer

    def get_queryset(self):
        active_booking = Booking.objects.filter(slot=OuterRef("pk"), status__in=ACTIVE_BOOKING_STATUSES)
        return AvailabilitySlot.objects.filter(host=self.request.user, is_active=True).annotate(
            is_booked=Exists(active_booking)
        )

    def list(self, request):
        # Upcoming slots first (soonest first), then past ones (most recent first).
        now = timezone.now()
        slots = self.get_queryset()
        upcoming = slots.filter(starts_at__gte=now).order_by("starts_at")
        past = slots.filter(starts_at__lt=now).order_by("-starts_at")
        return Response(MySlotSerializer([*upcoming, *past], many=True).data)

    def create(self, request):
        serializer = SlotCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        slots = serializer.save()
        return Response(MySlotSerializer(slots, many=True).data, status=status.HTTP_201_CREATED)

    def destroy(self, request, pk=None):
        with transaction.atomic():
            # Lock the row so a booking can't be made between the check and the delete.
            slot = get_object_or_404(self.get_queryset().select_for_update(of=("self",)), pk=pk)
            if slot.bookings.filter(status__in=ACTIVE_BOOKING_STATUSES).exists():
                return Response(
                    {"detail": "This slot is booked, so it can't be deleted."},
                    status=status.HTTP_409_CONFLICT,
                )
            if slot.bookings.exists():
                # Only old declined/cancelled bookings: keep them as history and
                # withdraw the slot instead (Booking.slot is PROTECT).
                slot.is_active = False
                slot.save(update_fields=["is_active"])
            else:
                slot.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
