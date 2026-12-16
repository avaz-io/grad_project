"""/api/v1/me/slots/: tutors and mentors manage their own time slots."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.test import APIClient

from apps.bookings.models import AvailabilitySlot, Booking, MentorProfile, TutorProfile
from conftest import make_user

URL = "/api/v1/me/slots/"
TASHKENT = ZoneInfo("Asia/Tashkent")


def client_for(user):
    client = APIClient()
    client.force_authenticate(user)
    return client


def tomorrow_at(hour, minute=0):
    """A Tashkent wall-clock time tomorrow, as an aware datetime."""
    day = timezone.localdate() + timedelta(days=1)
    return datetime(day.year, day.month, day.day, hour, minute, tzinfo=TASHKENT)


def new_slot(client, start, minutes=60, **extra):
    return client.post(URL, {"starts_at": start.isoformat(), "duration_minutes": minutes, **extra}, format="json")


@pytest.fixture
def tutor():
    user = make_user("tutor1", "tutor")
    TutorProfile.objects.create(user=user, hourly_rate="20.00")
    return user


@pytest.fixture
def mentor():
    user = make_user("mentor1", "mentor")
    MentorProfile.objects.create(user=user, default_price="0")
    return user


# ---------- roles ----------

@pytest.mark.django_db
@pytest.mark.parametrize("role", ["student", "educator", "admin"])
def test_wrong_role_gets_403(role):
    client = client_for(make_user(f"{role}1", role))

    assert client.get(URL).status_code == 403
    assert new_slot(client, tomorrow_at(10)).status_code == 403


@pytest.mark.django_db
def test_login_required():
    assert APIClient().get(URL).status_code == 401


# ---------- creating ----------

@pytest.mark.django_db
def test_tutor_creates_slot_with_price_from_hourly_rate(tutor):
    response = new_slot(client_for(tutor), tomorrow_at(10), minutes=90)

    assert response.status_code == 201, response.json()
    [slot] = response.json()
    assert slot["duration_minutes"] == 90
    assert slot["price"] == "30.00"  # 20.00 per hour x 1.5 hours
    assert slot["is_booked"] is False


@pytest.mark.django_db
def test_mentor_slot_uses_default_price_unless_one_is_given(mentor):
    client = client_for(mentor)

    assert new_slot(client, tomorrow_at(10)).json()[0]["price"] == "0.00"  # free
    assert new_slot(client, tomorrow_at(12), price="15").json()[0]["price"] == "15.00"


@pytest.mark.django_db
def test_times_are_stored_in_utc_and_shown_in_tashkent_time(tutor):
    response = new_slot(client_for(tutor), tomorrow_at(10))

    slot = AvailabilitySlot.objects.get()
    assert slot.starts_at.astimezone(ZoneInfo("UTC")).hour == 5  # 10:00 in Tashkent = 05:00 UTC
    assert response.json()[0]["starts_at"].endswith("T10:00:00+05:00")


@pytest.mark.django_db
def test_start_without_offset_is_read_as_tashkent_time(tutor):
    naive = tomorrow_at(9).replace(tzinfo=None).isoformat()  # "2026-12-17T09:00:00"
    response = client_for(tutor).post(URL, {"starts_at": naive, "duration_minutes": 60}, format="json")

    assert response.json()[0]["starts_at"].endswith("T09:00:00+05:00")


@pytest.mark.django_db
def test_past_slot_is_rejected(tutor):
    response = new_slot(client_for(tutor), timezone.now() - timedelta(minutes=5))

    assert response.status_code == 400
    assert "future" in response.json()["starts_at"][0]


@pytest.mark.django_db
@pytest.mark.parametrize("minutes, ok", [(29, False), (30, True), (120, True), (121, False)])
def test_slot_length_must_be_30_to_120_minutes(tutor, minutes, ok):
    response = new_slot(client_for(tutor), tomorrow_at(10), minutes=minutes)

    assert response.status_code == (201 if ok else 400)
    if not ok:
        assert "duration_minutes" in response.json()


@pytest.mark.django_db
def test_negative_price_is_rejected(mentor):
    response = new_slot(client_for(mentor), tomorrow_at(10), price="-1")

    assert response.status_code == 400
    assert "price" in response.json()


# ---------- overlaps ----------

@pytest.mark.django_db
@pytest.mark.parametrize(
    "hour, minute, minutes",
    [(10, 0, 60), (10, 30, 60), (9, 30, 60), (9, 0, 120), (10, 15, 30)],  # all touch 10:00-11:00
)
def test_overlapping_slot_is_rejected(tutor, hour, minute, minutes):
    client = client_for(tutor)
    new_slot(client, tomorrow_at(10), minutes=60)

    response = new_slot(client, tomorrow_at(hour, minute), minutes=minutes)

    assert response.status_code == 400
    assert "overlaps" in response.json()["starts_at"][0]
    assert AvailabilitySlot.objects.count() == 1


@pytest.mark.django_db
def test_back_to_back_slots_are_fine(tutor):
    client = client_for(tutor)
    new_slot(client, tomorrow_at(10), minutes=60)

    assert new_slot(client, tomorrow_at(11), minutes=60).status_code == 201  # starts when the other ends
    assert new_slot(client, tomorrow_at(9), minutes=60).status_code == 201  # ends when the other starts


@pytest.mark.django_db
def test_two_hosts_can_use_the_same_time(tutor, mentor):
    assert new_slot(client_for(tutor), tomorrow_at(10)).status_code == 201
    assert new_slot(client_for(mentor), tomorrow_at(10)).status_code == 201


@pytest.mark.django_db
def test_database_rejects_overlap_even_without_the_api(tutor):
    # The exclusion constraint protects the data even if the serializer check is skipped
    # (for example two requests at the same moment).
    AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(10), ends_at=tomorrow_at(11))

    with pytest.raises(IntegrityError), transaction.atomic():
        AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(10, 30), ends_at=tomorrow_at(11, 30))


@pytest.mark.django_db
def test_withdrawn_slot_does_not_block_the_time(tutor):
    AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(10), ends_at=tomorrow_at(11), is_active=False)

    assert new_slot(client_for(tutor), tomorrow_at(10)).status_code == 201


# ---------- weekly repeat ----------

@pytest.mark.django_db
def test_weekly_repeat_creates_one_slot_per_week(tutor):
    response = new_slot(client_for(tutor), tomorrow_at(18), minutes=45, repeat_weeks=4)

    assert response.status_code == 201
    starts = [slot.starts_at for slot in AvailabilitySlot.objects.order_by("starts_at")]
    assert len(starts) == 4
    assert all(later - earlier == timedelta(weeks=1) for earlier, later in zip(starts, starts[1:]))
    assert all(start.astimezone(TASHKENT).strftime("%H:%M") == "18:00" for start in starts)
    assert all(s["duration_minutes"] == 45 for s in response.json())


@pytest.mark.django_db
def test_weekly_repeat_is_all_or_nothing(tutor):
    client = client_for(tutor)
    new_slot(client, tomorrow_at(18) + timedelta(weeks=2))  # week 3 is already taken

    response = new_slot(client, tomorrow_at(18), repeat_weeks=4)

    assert response.status_code == 400
    assert AvailabilitySlot.objects.count() == 1  # none of the 4 were added


@pytest.mark.django_db
@pytest.mark.parametrize("weeks", [0, 9])
def test_weekly_repeat_is_limited_to_1_to_8_weeks(tutor, weeks):
    response = new_slot(client_for(tutor), tomorrow_at(10), repeat_weeks=weeks)

    assert response.status_code == 400
    assert "repeat_weeks" in response.json()


# ---------- listing ----------

@pytest.mark.django_db
def test_list_shows_own_slots_upcoming_first(tutor, mentor):
    now = timezone.now()
    past = AvailabilitySlot.objects.create(host=tutor, starts_at=now - timedelta(days=2), ends_at=now - timedelta(days=2) + timedelta(hours=1))
    later = AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(15), ends_at=tomorrow_at(16))
    sooner = AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(9), ends_at=tomorrow_at(10))
    AvailabilitySlot.objects.create(host=mentor, starts_at=tomorrow_at(12), ends_at=tomorrow_at(13))  # not mine

    ids = [slot["id"] for slot in client_for(tutor).get(URL).json()]

    assert ids == [sooner.id, later.id, past.id]


@pytest.mark.django_db
def test_list_marks_booked_slots(tutor, student):
    slot = AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(9), ends_at=tomorrow_at(10))
    Booking.objects.create(slot=slot, student=student, booking_type="tutor_lesson", status="pending")

    assert client_for(tutor).get(URL).json()[0]["is_booked"] is True


# ---------- deleting ----------

@pytest.mark.django_db
def test_host_deletes_free_slot(tutor):
    slot = AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(9), ends_at=tomorrow_at(10))

    assert client_for(tutor).delete(f"{URL}{slot.id}/").status_code == 204
    assert not AvailabilitySlot.objects.filter(pk=slot.pk).exists()


@pytest.mark.django_db
def test_slot_with_active_booking_cannot_be_deleted(tutor, student):
    slot = AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(9), ends_at=tomorrow_at(10))
    Booking.objects.create(slot=slot, student=student, booking_type="tutor_lesson", status="confirmed")

    response = client_for(tutor).delete(f"{URL}{slot.id}/")

    assert response.status_code == 409
    assert "booked" in response.json()["detail"]
    assert AvailabilitySlot.objects.get(pk=slot.pk).is_active


@pytest.mark.django_db
def test_slot_with_only_cancelled_bookings_is_withdrawn(tutor, student):
    slot = AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(9), ends_at=tomorrow_at(10))
    Booking.objects.create(slot=slot, student=student, booking_type="tutor_lesson", status="cancelled")

    assert client_for(tutor).delete(f"{URL}{slot.id}/").status_code == 204
    slot.refresh_from_db()
    assert slot.is_active is False  # kept for the booking history, but gone from the lists
    assert client_for(tutor).get(URL).json() == []


@pytest.mark.django_db
def test_cannot_delete_someone_elses_slot(tutor, mentor):
    others = AvailabilitySlot.objects.create(host=mentor, starts_at=tomorrow_at(9), ends_at=tomorrow_at(10))

    response = client_for(tutor).delete(f"{URL}{others.id}/")

    assert response.status_code == 404  # for this tutor, the slot does not exist
    assert AvailabilitySlot.objects.filter(pk=others.pk).exists()


@pytest.mark.django_db
def test_slots_cannot_be_edited(tutor):
    slot = AvailabilitySlot.objects.create(host=tutor, starts_at=tomorrow_at(9), ends_at=tomorrow_at(10))

    # Only list, create and delete exist: a slot is changed by deleting and adding it again.
    assert client_for(tutor).patch(f"{URL}{slot.id}/", {"price": "1"}, format="json").status_code == 405
