"""Dashboard data builder for the SettleAU admin index page.

Wired via UNFOLD["DASHBOARD_CALLBACK"]. Keep queries cheap — this runs on every
admin home page load.
"""
from __future__ import annotations

import os
import threading
import time
from datetime import timedelta

from django.apps import apps
from django.conf import settings as dj_settings
from django.db import connection
from django.db.models import Count, Q
from django.urls import reverse
from django.utils import timezone

# The dashboard is identical for every admin user (site-wide stats), so cache the
# fully-built payload in-process for a short window. This collapses the ~dozen
# queries + health probes down to ~zero on the (common) repeat loads. We cache in a
# module global rather than Django's cache framework because in production REDIS_URL
# is unset and the configured Redis cache is a silent no-op.
_DASHBOARD_TTL_SECONDS = 30
_dashboard_lock = threading.Lock()
_dashboard_cache: dict = {"expires": 0.0, "payload": None}


def _safe_count(model_label: str, **filters) -> int:
    """Return Model.objects.filter(**filters).count() or 0 if model unavailable."""
    try:
        Model = apps.get_model(model_label)
    except LookupError:
        return 0
    qs = Model.objects.all()
    if filters:
        qs = qs.filter(**filters)
    try:
        return qs.count()
    except Exception:  # nosec - defensive: never break the dashboard render
        return 0


def _safe_aggregate(model_label: str, **aggregates) -> dict:
    """Return Model.objects.aggregate(**aggregates) or {} if unavailable.

    Lets several related counts be fetched in a single query (conditional
    aggregation) instead of one round-trip per count.
    """
    try:
        Model = apps.get_model(model_label)
    except LookupError:
        return {}
    try:
        return Model.objects.aggregate(**aggregates)
    except Exception:  # nosec - defensive: never break the dashboard render
        return {}


def _delta(current: int, prior: int) -> dict:
    if prior == 0 and current == 0:
        return {"variant": "flat", "label": "no change", "value": 0}
    if prior == 0:
        return {"variant": "up", "label": f"+{current} new", "value": current}
    pct = round((current - prior) / prior * 100)
    if pct > 0:
        return {"variant": "up", "label": f"+{pct}% vs prior", "value": pct}
    if pct < 0:
        return {"variant": "down", "label": f"{pct}% vs prior", "value": pct}
    return {"variant": "flat", "label": "flat", "value": 0}


def _initial(value: str | None) -> str:
    if not value:
        return "?"
    return value.strip()[0].upper() if value.strip() else "?"


def _truncate(value: str | None, length: int = 60) -> str:
    if not value:
        return ""
    value = value.replace("\n", " ").strip()
    return value if len(value) <= length else value[: length - 1] + "…"


def _admin_url(viewname: str, *args) -> str:
    try:
        return reverse(viewname, args=args)
    except Exception:
        return "#"


def _system_health() -> dict:
    """Lightweight system probes for the dashboard health widget.

    Each probe must be fast (<50ms) and never raise — degraded subsystems are
    reported as items in the returned `items` list with their own status.
    """
    items = []
    overall = "ok"  # ok | warn | down

    # Database — time a SELECT 1
    db_ok, db_latency_ms = False, None
    try:
        t0 = time.perf_counter()
        with connection.cursor() as cur:
            cur.execute("SELECT 1")
            cur.fetchone()
        db_latency_ms = round((time.perf_counter() - t0) * 1000, 1)
        db_ok = True
    except Exception as e:
        import logging
        logging.getLogger(__name__).debug("DB health probe failed: %s", e)

    db_engine = dj_settings.DATABASES.get("default", {}).get("ENGINE", "").rsplit(".", 1)[-1]
    if db_ok:
        if db_latency_ms is not None and db_latency_ms > 200:
            status, variant = "Slow", "warning"
            overall = "warn" if overall == "ok" else overall
        else:
            status, variant = "Healthy", "success"
        detail = f"{db_engine} · {db_latency_ms} ms"
    else:
        status, variant, detail = "Unreachable", "danger", db_engine or "no connection"
        overall = "down"
    items.append({
        "label": "Database", "icon": "database",
        "status": status, "variant": variant, "detail": detail,
    })

    # Redis (cache) — best-effort PING via django_redis if available
    redis_url = os.environ.get("REDIS_URL")
    if redis_url:
        try:
            from django_redis import get_redis_connection  # type: ignore
            t0 = time.perf_counter()
            r = get_redis_connection("default")
            r.ping()
            ms = round((time.perf_counter() - t0) * 1000, 1)
            items.append({
                "label": "Redis", "icon": "memory",
                "status": "Healthy", "variant": "success",
                "detail": f"ping {ms} ms",
            })
        except Exception:
            items.append({
                "label": "Redis", "icon": "memory",
                "status": "Unreachable", "variant": "danger",
                "detail": "ping failed",
            })
            overall = "down"
    else:
        items.append({
            "label": "Redis", "icon": "memory",
            "status": "Not configured", "variant": "neutral",
            "detail": "REDIS_URL unset — using in-memory channel layer",
        })

    # Sentry
    if os.environ.get("SENTRY_DSN"):
        items.append({
            "label": "Sentry", "icon": "bug_report",
            "status": "Connected", "variant": "success",
            "detail": "errors are being reported",
        })
    else:
        items.append({
            "label": "Sentry", "icon": "bug_report",
            "status": "Not configured", "variant": "neutral",
            "detail": "SENTRY_DSN unset — errors are not being shipped",
        })
        if overall == "ok":
            overall = "warn"

    # Email backend
    backend = (dj_settings.EMAIL_BACKEND or "").rsplit(".", 1)[-1]
    if backend == "EmailBackend" and getattr(dj_settings, "EMAIL_HOST", "") == "smtp.sendgrid.net":
        items.append({
            "label": "Email", "icon": "outgoing_mail",
            "status": "SendGrid", "variant": "success",
            "detail": "SMTP via SendGrid",
        })
    elif "console" in backend.lower() or backend == "ConsoleEmailBackend":
        items.append({
            "label": "Email", "icon": "outgoing_mail",
            "status": "Console only", "variant": "warning",
            "detail": "outbound mail prints to stdout",
        })
        if overall == "ok":
            overall = "warn"
    else:
        items.append({
            "label": "Email", "icon": "outgoing_mail",
            "status": backend or "Unknown", "variant": "neutral",
            "detail": "non-SendGrid backend",
        })

    # Recent admin-side errors via LogEntry (deletions are surrogate "errors of intent")
    try:
        LogEntry = apps.get_model("admin.LogEntry")
        since = timezone.now() - timedelta(hours=24)
        recent_changes = LogEntry.objects.filter(action_time__gte=since).count()
        items.append({
            "label": "Admin Activity (24h)", "icon": "history",
            "status": f"{recent_changes} changes", "variant": "info" if recent_changes else "neutral",
            "detail": "tracked in audit log",
        })
    except LookupError:
        pass

    return {"items": items, "overall": overall}


def _build_dashboard_payload() -> dict:
    """Compute the KPI + activity panels. Cached by dashboard_callback().

    Counts are batched with conditional aggregation (one query per model instead
    of one per metric) to minimise DB round-trips.
    """
    now = timezone.now()
    week_ago = now - timedelta(days=7)
    two_weeks_ago = now - timedelta(days=14)

    # ── KPI cards ────────────────────────────────────────────────────
    # Users: total / new-this-week / prior-week / verified / staff in ONE query.
    u = _safe_aggregate(
        "users.CustomUser",
        total=Count("id"),
        week=Count("id", filter=Q(date_joined__gte=week_ago)),
        prior=Count("id", filter=Q(date_joined__gte=two_weeks_ago, date_joined__lt=week_ago)),
        verified=Count("id", filter=Q(is_verified=True)),
        staff=Count("id", filter=Q(is_staff=True)),
    )
    users_total = u.get("total") or 0
    users_week = u.get("week") or 0
    users_prior = u.get("prior") or 0
    users_verified = u.get("verified") or 0
    staff_total = u.get("staff") or 0

    # Listings: active + total per model in one query each.
    jl = _safe_aggregate("listings.JobListing", total=Count("id"), active=Count("id", filter=Q(is_active=True)))
    rl = _safe_aggregate("listings.RoomListing", total=Count("id"), active=Count("id", filter=Q(is_active=True)))
    job_active, job_total = jl.get("active") or 0, jl.get("total") or 0
    room_active, room_total = rl.get("active") or 0, rl.get("total") or 0

    listings_active = job_active + room_active
    listings_total = job_total + room_total

    job_apps_pending = _safe_count("listings.JobApplication", status__iexact="pending")
    room_apps_pending = _safe_count("listings.RoomApplication", status__iexact="pending")
    apps_pending = job_apps_pending + room_apps_pending

    reports_open = _safe_count("users.FeedPostReport", is_resolved=False)

    # Posts: this-week / prior-week / hidden in one query.
    p = _safe_aggregate(
        "users.FeedPost",
        week=Count("id", filter=Q(created_at__gte=week_ago)),
        prior=Count("id", filter=Q(created_at__gte=two_weeks_ago, created_at__lt=week_ago)),
        hidden=Count("id", filter=Q(is_hidden=True)),
    )
    posts_week = p.get("week") or 0
    posts_prior = p.get("prior") or 0
    posts_hidden = p.get("hidden") or 0

    # 2FA coverage among staff (staff_total already fetched above).
    staff_with_2fa = 0
    try:
        TOTPDevice = apps.get_model("otp_totp.TOTPDevice")
        staff_with_2fa = (
            TOTPDevice.objects.filter(confirmed=True, user__is_staff=True)
            .values("user_id")
            .distinct()
            .count()
        )
    except LookupError:
        pass
    coverage_pct = round(staff_with_2fa / staff_total * 100) if staff_total else 0
    coverage_meta = f"{staff_with_2fa} of {staff_total} staff" if staff_total else "n/a"

    kpis = [
        {
            "label": "Total Users",
            "icon": "people",
            "value": f"{users_total:,}",
            "delta": _delta(users_week, users_prior),
            "meta": f"{users_week} new this week",
            "href": _admin_url("admin:users_customuser_changelist"),
        },
        {
            "label": "Active Listings",
            "icon": "list_alt",
            "value": f"{listings_active:,}",
            "delta": {"variant": "flat", "label": f"{listings_total} all-time", "value": 0},
            "meta": f"{job_active} jobs · {room_active} rooms",
            "href": _admin_url("admin:listings_joblisting_changelist"),
        },
        {
            "label": "Pending Applications",
            "icon": "pending_actions",
            "value": f"{apps_pending:,}",
            "delta": {
                "variant": "warning" if apps_pending else "flat",
                "label": "needs review" if apps_pending else "all clear",
                "value": apps_pending,
            },
            "meta": f"{job_apps_pending} jobs · {room_apps_pending} rooms",
            "href": _admin_url("admin:listings_jobapplication_changelist"),
        },
        {
            "label": "Open Reports",
            "icon": "report",
            "value": f"{reports_open:,}",
            "delta": {
                "variant": "down" if reports_open == 0 else "up",
                "label": "queue empty" if reports_open == 0 else "moderation queue",
                "value": reports_open,
            },
            "meta": f"{posts_week} posts this week",
            "href": _admin_url("admin:users_feedpostreport_changelist"),
        },
    ]

    secondary_kpis = [
        {
            "label": "Staff 2FA Coverage",
            "icon": "encrypted",
            "value": f"{coverage_pct}%",
            "delta": {
                "variant": "up" if coverage_pct >= 80 else ("warning" if coverage_pct >= 50 else "down"),
                "label": "good" if coverage_pct >= 80 else "needs improvement",
                "value": coverage_pct,
            },
            "meta": coverage_meta,
            "href": _admin_url("admin:otp_totp_totpdevice_changelist"),
        },
        {
            "label": "Posts This Week",
            "icon": "rss_feed",
            "value": f"{posts_week:,}",
            "delta": _delta(posts_week, posts_prior),
            "meta": "community feed activity",
            "href": _admin_url("admin:users_feedpost_changelist"),
        },
        {
            "label": "Verified Users",
            "icon": "verified",
            "value": f"{users_verified:,}",
            "delta": {"variant": "flat", "label": "lifetime", "value": 0},
            "meta": "users with verified contact",
            "href": _admin_url("admin:users_customuser_changelist") + "?is_verified__exact=1",
        },
        {
            "label": "Hidden Posts",
            "icon": "visibility_off",
            "value": f"{posts_hidden:,}",
            "delta": {"variant": "flat", "label": "moderated", "value": 0},
            "meta": "currently hidden from feed",
            "href": _admin_url("admin:users_feedpost_changelist") + "?is_hidden__exact=1",
        },
    ]

    # ── Recent activity panels ───────────────────────────────────────
    recent_users = []
    try:
        CustomUser = apps.get_model("users.CustomUser")
        for u in CustomUser.objects.order_by("-date_joined")[:6]:
            recent_users.append({
                "initial": _initial(u.display_name or u.email),
                "title": u.display_name or u.email.split("@")[0],
                "sub": u.email,
                "time": timezone.localtime(u.date_joined).strftime("%b %d, %H:%M") if u.date_joined else "",
                "href": _admin_url("admin:users_customuser_change", u.pk),
            })
    except LookupError:
        pass

    recent_reports = []
    try:
        Report = apps.get_model("users.FeedPostReport")
        for r in Report.objects.select_related("reporter", "post").order_by("-created_at")[:6]:
            recent_reports.append({
                "initial": _initial(getattr(r.reporter, "display_name", None) or r.reporter.email),
                "title": _truncate(r.reason, 64) or "(no reason given)",
                "sub": f"by {r.reporter.email}" + (" · resolved" if r.is_resolved else ""),
                "time": timezone.localtime(r.created_at).strftime("%b %d, %H:%M"),
                "href": _admin_url("admin:users_feedpostreport_change", r.pk),
            })
    except LookupError:
        pass

    recent_applications = []
    try:
        JobApp = apps.get_model("listings.JobApplication")
        for a in JobApp.objects.select_related("applicant", "job").order_by("-applied_at")[:6]:
            recent_applications.append({
                "initial": _initial(getattr(a.applicant, "display_name", None) or a.applicant.email),
                "title": f"{a.applicant.email}",
                "sub": f"applied to {_truncate(getattr(a.job, 'title', '—'), 36)} · {a.status}",
                "time": timezone.localtime(a.applied_at).strftime("%b %d, %H:%M"),
                "href": _admin_url("admin:listings_jobapplication_change", a.pk),
            })
    except LookupError:
        pass

    return {
        "kpis": kpis,
        "secondary_kpis": secondary_kpis,
        "recent_users": recent_users,
        "recent_reports": recent_reports,
        "recent_applications": recent_applications,
        "system_health": _system_health(),
        "generated_at": timezone.localtime(now).strftime("%A %d %b %Y · %H:%M"),
    }


def dashboard_callback(request, context):
    """Inject the (short-lived cached) KPI + activity panels into the admin index.

    Wired via UNFOLD["DASHBOARD_CALLBACK"], this runs on every admin home load, so
    we serve a cached payload and only recompute it once per _DASHBOARD_TTL_SECONDS.
    """
    now_ts = time.time()
    payload = _dashboard_cache["payload"]
    if payload is None or now_ts >= _dashboard_cache["expires"]:
        # Double-checked locking so concurrent requests don't all rebuild at once.
        with _dashboard_lock:
            if _dashboard_cache["payload"] is None or time.time() >= _dashboard_cache["expires"]:
                try:
                    _dashboard_cache["payload"] = _build_dashboard_payload()
                except Exception:  # nosec - never let the dashboard break the admin home
                    _dashboard_cache["payload"] = _dashboard_cache["payload"] or {}
                _dashboard_cache["expires"] = time.time() + _DASHBOARD_TTL_SECONDS
            payload = _dashboard_cache["payload"]
    context["settleau_dashboard"] = payload
    return context


def environment_callback(request):
    """Return (label, css_class) shown as an env badge in the header.

    The CSS class is consumed by our custom admin/base.html via env-ribbon styles.
    Mapping to Unfold's expected tuple (label, tw-color-class) — we use neutral
    classes here and style via our CSS for finer control.
    """
    env = (os.environ.get("DJANGO_ENV") or "").lower()
    if not env:
        env = "production" if not dj_settings.DEBUG else "development"

    label = {
        "production": "Production",
        "staging": "Staging",
        "development": "Development",
    }.get(env, env.title() or "Local")

    # Unfold expects (label, css). We pass our own classes; base.html consumes them.
    css = {
        "production": "env-ribbon env-production",
        "staging": "env-ribbon env-staging",
        "development": "env-ribbon env-development",
    }.get(env, "env-ribbon env-development")
    return [label, css]
