from rest_framework.permissions import BasePermission


def is_superadmin(user):
    return bool(user and user.is_authenticated and (user.is_superuser or user.is_staff))


def is_approved_staff(user):
    if is_superadmin(user):
        return True
    if not user or not user.is_authenticated:
        return False
    profile = getattr(user, "staff_profile", None)
    return bool(profile and profile.approval_status == "approved")


class IsSuperAdmin(BasePermission):
    message = "Superadmin access is required."

    def has_permission(self, request, view):
        return is_superadmin(request.user)


class IsApprovedStaff(BasePermission):
    message = "An approved staff account is required."

    def has_permission(self, request, view):
        return is_approved_staff(request.user)
