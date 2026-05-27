"""Reusable admin actions and mixins for the SettleAU admin."""
from __future__ import annotations

import csv
from datetime import datetime

from django.contrib import admin
from django.http import HttpResponse


class CSVExportMixin:
    """Adds an `export_as_csv` admin action that exports the selected rows.

    Override `csv_export_fields` on the ModelAdmin to control which fields are
    included; otherwise all concrete fields are exported.
    """

    csv_export_fields: tuple[str, ...] | None = None

    def get_csv_export_fields(self, request, queryset):
        if self.csv_export_fields:
            return list(self.csv_export_fields)
        # Default: every concrete (non-relation) field by name.
        return [f.name for f in queryset.model._meta.fields]

    @admin.action(description="Export selected rows as CSV")
    def export_as_csv(self, request, queryset):
        fields = self.get_csv_export_fields(request, queryset)
        opts = queryset.model._meta
        filename = f"{opts.app_label}-{opts.model_name}-{datetime.utcnow():%Y%m%d-%H%M%S}.csv"

        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="{filename}"'

        writer = csv.writer(response)
        writer.writerow(fields)

        for obj in queryset.iterator():
            row = []
            for name in fields:
                value = obj
                for part in name.split("__"):
                    value = getattr(value, part, "") if value is not None else ""
                if callable(value):
                    try:
                        value = value()
                    except Exception:
                        value = ""
                row.append("" if value is None else str(value))
            writer.writerow(row)

        return response

    def get_actions(self, request):  # type: ignore[override]
        actions = super().get_actions(request)
        if "export_as_csv" not in actions:
            actions["export_as_csv"] = self.get_action("export_as_csv")
        return actions
