from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone
from pgvector.django import VectorField

EMBEDDING_DIMENSIONS = 384  # must match the embedding model (multilingual-e5-small)


class StaffProfile(models.Model):
    APPROVAL_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="staff_profile",
    )
    full_name = models.CharField(max_length=150)
    department = models.CharField(max_length=120)
    staff_id = models.CharField(max_length=50, unique=True)
    approval_status = models.CharField(
        max_length=10, choices=APPROVAL_CHOICES, default="pending"
    )
    rejection_reason = models.TextField(blank=True, default="")
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_staff_profiles",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.full_name} ({self.staff_id}) - {self.approval_status}"


class DocumentQuerySet(models.QuerySet):
    def currently_available(self, today=None):
        """Return only approved documents whose availability window covers `today`."""
        current_date = today or timezone.localdate()
        return self.filter(status="approved").filter(
            Q(start_date__isnull=True) | Q(start_date__lte=current_date),
            Q(end_date__isnull=True) | Q(end_date__gte=current_date),
        )


class Document(models.Model):
    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("pending", "Pending"),
        ("approved", "Published"),
        ("rejected", "Rejected"),
        ("archived", "Archived"),
    ]
    CATEGORY_CHOICES = [
        ("News", "News"),
        ("Events", "Events"),
        ("Announcements", "Announcements"),
    ]

    title = models.CharField(max_length=200)
    unit = models.CharField(max_length=120)
    category = models.CharField(
        max_length=80, choices=CATEGORY_CHOICES, default="Announcements"
    )
    source_file = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="approved")
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    client_request_id = models.CharField(
        max_length=64, null=True, blank=True, unique=True
    )
    content_hash = models.CharField(max_length=64, blank=True, default="", db_index=True)
    rejection_reason = models.TextField(blank=True, default="")
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="submitted_documents",
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_documents",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = DocumentQuerySet.as_manager()

    def is_currently_valid(self, today=None):
        current_date = today or timezone.localdate()
        if self.status != "approved":
            return False
        if self.start_date and self.start_date > current_date:
            return False
        if self.end_date and self.end_date < current_date:
            return False
        return True

    def __str__(self):
        return f"{self.title} ({self.unit})"


class Chunk(models.Model):
    document = models.ForeignKey(
        Document, on_delete=models.CASCADE, related_name="chunks"
    )
    position = models.PositiveIntegerField()
    text = models.TextField()
    embedding = VectorField(dimensions=EMBEDDING_DIMENSIONS)


class ChatLog(models.Model):
    question = models.CharField(max_length=500)
    status = models.CharField(max_length=12)
    best_score = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)
