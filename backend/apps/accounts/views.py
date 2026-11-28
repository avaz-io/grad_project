from rest_framework import generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .serializers import LoginSerializer, MeSerializer, RegisterSerializer


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    """Public endpoint used to check that the API is running."""
    return Response({"status": "ok"})


class RegisterView(generics.CreateAPIView):
    """POST /api/v1/auth/register/ (public). Rate-limited by the "register" throttle."""

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    authentication_classes = []  # a stale/invalid token must not block signing up
    throttle_scope = "register"


class LoginView(TokenObtainPairView):
    """POST /api/v1/auth/login/ with email + password -> {"access", "refresh"}.

    Rate-limited by the "login" throttle to slow down password guessing.
    """

    serializer_class = LoginSerializer
    throttle_scope = "login"


class MeView(generics.RetrieveUpdateAPIView):
    """GET and PATCH /api/v1/me/: the logged-in user's own account."""

    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]  # no PUT: only partial updates

    def get_object(self):
        return self.request.user
