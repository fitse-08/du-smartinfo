from django.contrib import admin

from .models import ChatLog, Document, StaffProfile

admin.site.register(Document)
admin.site.register(ChatLog)
admin.site.register(StaffProfile)
