from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("tutors", views.TutorViewSet, basename="tutor")
router.register("mentors", views.MentorViewSet, basename="mentor")
router.register("me/slots", views.MySlotViewSet, basename="my-slot")

urlpatterns = [
    path("me/tutor-profile/", views.MyTutorProfileView.as_view(), name="my-tutor-profile"),
    path("me/mentor-profile/", views.MyMentorProfileView.as_view(), name="my-mentor-profile"),
    *router.urls,
]
