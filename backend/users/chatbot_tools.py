"""Tools that let SettleBot query live SettleAU data.

These run in-process against the ORM (no internal HTTP hop). Every tool is
read-only and only ever exposes public, *active* listings — plus the requesting
user's own application data when they're authenticated. Each returns a plain
JSON-serialisable dict that the model summarises for the user.

The tool *specs* are provider-agnostic JSON-schema dicts so the layer stays
testable and isn't coupled to the Gemini SDK; the view converts them into the
provider's function-declaration format.
"""
from __future__ import annotations

import logging
from django.db.models import Q

logger = logging.getLogger(__name__)

# How many listings a single search returns. Keeps replies skimmable and the
# token budget tight.
MAX_RESULTS = 6
_HARD_CAP = 10

# Human phrasing -> DB code. The model is told to pass the friendly word, but we
# accept the codes too in case it echoes one back.
JOB_TYPE_CODES = {
    'full-time': 'FT', 'full time': 'FT', 'fulltime': 'FT', 'ft': 'FT',
    'part-time': 'PT', 'part time': 'PT', 'parttime': 'PT', 'pt': 'PT',
    'contract': 'CT', 'ct': 'CT',
    'casual': 'CS', 'cs': 'CS',
}
ROOM_TYPE_CODES = {
    'studio': 'ST', 'st': 'ST',
    'shared': 'SH', 'shared room': 'SH', 'sh': 'SH',
    'private': 'PR', 'private room': 'PR', 'pr': 'PR',
    'unit': 'UN', 'un': 'UN',
    'apartment': 'AP', 'apt': 'AP', 'ap': 'AP',
    'house': 'HO', 'ho': 'HO',
}


def _clamp(limit) -> int:
    try:
        return max(1, min(int(limit), _HARD_CAP))
    except (TypeError, ValueError):
        return MAX_RESULTS


def _clean(value) -> str:
    return value.strip() if isinstance(value, str) else ''


def _job_link(obj) -> str:
    return f"/listing/job/{obj.slug or obj.id}"


def _room_link(obj) -> str:
    return f"/listing/room/{obj.slug or obj.id}"


# --------------------------------------------------------------------------- #
# Executors
# --------------------------------------------------------------------------- #
def search_jobs(location=None, job_type=None, keyword=None, limit=MAX_RESULTS, **_):
    """Search active job listings."""
    from listings.models import JobListing

    qs = JobListing.objects.filter(is_active=True)
    location = _clean(location)
    keyword = _clean(keyword)
    if location:
        qs = qs.filter(location__icontains=location)
    if job_type:
        code = JOB_TYPE_CODES.get(_clean(job_type).lower())
        if code:
            qs = qs.filter(job_type=code)
    if keyword:
        qs = qs.filter(
            Q(title__icontains=keyword)
            | Q(description__icontains=keyword)
            | Q(requirements__icontains=keyword)
        )

    qs = qs.order_by('-created_at')[: _clamp(limit)]
    results = [{
        'title': j.title,
        'location': j.location,
        'salary_range': j.salary_range or 'Not specified',
        'job_type': j.get_job_type_display(),
        'link': _job_link(j),
    } for j in qs]
    return {
        'count': len(results),
        'results': results,
        'browse_link': '/?type=job' if not results else None,
    }


def search_rooms(location=None, room_type=None, max_price=None, keyword=None, limit=MAX_RESULTS, **_):
    """Search active room/rental listings."""
    from listings.models import RoomListing

    qs = RoomListing.objects.filter(is_active=True)
    location = _clean(location)
    keyword = _clean(keyword)
    if location:
        qs = qs.filter(location__icontains=location)
    if room_type:
        code = ROOM_TYPE_CODES.get(_clean(room_type).lower())
        if code:
            qs = qs.filter(room_type=code)
    if max_price not in (None, ''):
        try:
            qs = qs.filter(price_per_week__lte=float(max_price))
        except (TypeError, ValueError):
            pass
    if keyword:
        qs = qs.filter(Q(title__icontains=keyword) | Q(description__icontains=keyword))

    qs = qs.order_by('-created_at')[: _clamp(limit)]
    results = [{
        'title': r.title,
        'location': r.location,
        'price_per_week': f"${r.price_per_week:g}/week" if r.price_per_week is not None else 'Not specified',
        'room_type': r.get_room_type_display(),
        'link': _room_link(r),
    } for r in qs]
    return {
        'count': len(results),
        'results': results,
        'browse_link': '/?type=room' if not results else None,
    }


def get_listing_counts(**_):
    """How many active jobs and rooms exist right now, broken down by type."""
    from listings.models import JobListing, RoomListing

    jobs = JobListing.objects.filter(is_active=True)
    rooms = RoomListing.objects.filter(is_active=True)
    job_by_type = {
        label: jobs.filter(job_type=code).count()
        for code, label in JobListing.EMPLOYMENT_TYPES
    }
    room_by_type = {
        label: rooms.filter(room_type=code).count()
        for code, label in RoomListing.ROOM_TYPES
    }
    return {
        'total_jobs': jobs.count(),
        'total_rooms': rooms.count(),
        'jobs_by_type': job_by_type,
        'rooms_by_type': room_by_type,
    }


def get_my_applications(user=None, **_):
    """The signed-in user's own job & room applications (status + links)."""
    if user is None or not getattr(user, 'is_authenticated', False):
        return {'authenticated': False, 'message': 'User is not signed in.'}

    job_apps = (
        user.job_applications.select_related('job')
        .order_by('-applied_at')[:_HARD_CAP]
    )
    room_apps = (
        user.room_applications.select_related('room')
        .order_by('-applied_at')[:_HARD_CAP]
    )
    return {
        'authenticated': True,
        'job_applications': [{
            'title': a.job.title,
            'status': a.status,
            'link': _job_link(a.job),
        } for a in job_apps if a.job_id],
        'room_applications': [{
            'title': a.room.title,
            'status': a.status,
            'link': _room_link(a.room),
        } for a in room_apps if a.room_id],
        'dashboard_link': '/dashboard/applications',
    }


# --------------------------------------------------------------------------- #
# Registry + dispatch
# --------------------------------------------------------------------------- #
_EXECUTORS = {
    'search_jobs': search_jobs,
    'search_rooms': search_rooms,
    'get_listing_counts': get_listing_counts,
    'get_my_applications': get_my_applications,
}

# Tools only offered to authenticated users (they read the caller's own data).
_PERSONAL_TOOLS = {'get_my_applications'}


def tool_specs(include_personal: bool = False):
    """Provider-agnostic JSON-schema declarations for the available tools."""
    specs = [
        {
            'name': 'search_jobs',
            'description': (
                "Search live SettleAU job listings. Use whenever the user asks about "
                "available jobs, roles, or work in a place or field. Returns real titles, "
                "pay, and links — never invent jobs."
            ),
            'parameters': {
                'type': 'object',
                'properties': {
                    'location': {'type': 'string', 'description': 'Suburb, city or region, e.g. "Sydney" or "Darwin".'},
                    'job_type': {
                        'type': 'string',
                        'enum': ['full-time', 'part-time', 'contract', 'casual'],
                        'description': 'Employment type, if specified.',
                    },
                    'keyword': {'type': 'string', 'description': 'Role, industry or skill, e.g. "barista", "nursing", "forklift".'},
                },
            },
        },
        {
            'name': 'search_rooms',
            'description': (
                "Search live SettleAU room and rental listings. Use whenever the user asks "
                "about rooms, rentals, or places to live. Returns real titles, weekly price, "
                "and links — never invent rentals."
            ),
            'parameters': {
                'type': 'object',
                'properties': {
                    'location': {'type': 'string', 'description': 'Suburb, city or region.'},
                    'room_type': {
                        'type': 'string',
                        'enum': ['studio', 'shared', 'private', 'unit', 'apartment', 'house'],
                        'description': 'Type of accommodation, if specified.',
                    },
                    'max_price': {'type': 'number', 'description': 'Maximum weekly rent in AUD, if a budget is given.'},
                    'keyword': {'type': 'string', 'description': 'Any extra keyword, e.g. "furnished", "ensuite".'},
                },
            },
        },
        {
            'name': 'get_listing_counts',
            'description': (
                "Get how many active jobs and rooms are currently on SettleAU, broken down "
                "by type. Use for questions like 'how many jobs are there?' or 'what's available?'."
            ),
            'parameters': {'type': 'object', 'properties': {}},
        },
    ]
    if include_personal:
        specs.append({
            'name': 'get_my_applications',
            'description': (
                "Get the signed-in user's own job and room applications and their statuses. "
                "Use for 'what have I applied to?', 'check my applications', 'my application status'."
            ),
            'parameters': {'type': 'object', 'properties': {}},
        })
    return specs


def dispatch(name: str, args: dict, user=None) -> dict:
    """Run a tool by name with model-supplied args. Returns a JSON-safe dict."""
    fn = _EXECUTORS.get(name)
    if fn is None:
        return {'error': f'Unknown tool: {name}'}
    args = args or {}
    try:
        if name in _PERSONAL_TOOLS:
            return fn(user=user, **args)
        # Defensive: never let the model smuggle a `user` kwarg into public tools.
        args.pop('user', None)
        return fn(**args)
    except Exception:
        logger.exception('Chatbot tool %s failed', name)
        return {'error': 'That lookup failed. Please try again.'}
