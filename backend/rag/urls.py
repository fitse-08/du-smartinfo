from django.urls import path

from . import views

urlpatterns = [
    path("auth/csrf/", views.csrf_token),
    path("auth/me/", views.auth_me),
    path("auth/register/", views.auth_register),
    path("auth/login/", views.auth_login),
    path("auth/logout/", views.auth_logout),
    path("admin/staff-requests/", views.staff_requests_list),
    path("admin/staff-requests/<int:pk>/", views.staff_request_detail),
    path("public/documents/", views.public_documents),
    path("public/units/", views.public_units),
    path("chat/", views.chat),
    path("rag/status/", views.rag_status),
    path("rag/documents/", views.documents),
]
