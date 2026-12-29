"""Small helpers shared by the route files."""
import os
from datetime import datetime
from zoneinfo import ZoneInfo

from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from .models import ClubMember


def campus_now():
    """The current time on campus, without a time zone.

    Event times are saved exactly as an executive typed them, in campus time,
    so they have to be compared with campus time and not UTC.
    """
    zone = ZoneInfo(os.environ.get('CAMPUS_TIMEZONE', 'America/Toronto'))
    return datetime.now(zone).replace(tzinfo=None)


def optional_user_uid():
    """The signed-in user's uid, or None for visitors."""
    try:
        verify_jwt_in_request(optional=True)
        return get_jwt_identity()
    except Exception:
        return None


def exec_membership(user_uid, club_uid):
    return ClubMember.query.filter_by(user_uid=user_uid, club_uid=club_uid, type='exec').first()


def is_club_exec(user_uid, club_uid):
    return exec_membership(user_uid, club_uid) is not None


def can_manage_execs(user_uid, club_uid):
    """Only the founder and the president choose who else is an executive."""
    membership = exec_membership(user_uid, club_uid)
    return membership is not None and (membership.role or '').lower() in ('founder', 'president')


def event_status(event):
    """What students see: an executive's decision first, then the clock."""
    if event.status in ('cancelled', 'completed'):
        return event.status
    if event.end_datetime and event.end_datetime < campus_now():
        return 'completed'
    return 'upcoming'
