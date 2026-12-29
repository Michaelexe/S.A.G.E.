from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from .. import db
from ..models import Club, ClubMember, User, Event, EventParticipant
from ..access import campus_now, can_manage_execs, is_club_exec, optional_user_uid
from datetime import datetime

bp = Blueprint('clubs', __name__, url_prefix='/clubs')


@bp.route('/', methods=['GET'])
def list_clubs():
    """Get all clubs"""
    clubs = Club.query.all()
    uid = optional_user_uid()
    joined = {m.club_uid for m in ClubMember.query.filter_by(user_uid=uid)} if uid else set()
    result = []
    for club in clubs:
        member_count = ClubMember.query.filter_by(club_uid=club.uid).count()
        result.append({
            'uid': club.uid,
            'name': club.name,
            'description': club.description,
            'budget': str(club.budget),
            'social_links': club.social_links,
            'status': club.status,
            'member_count': member_count,
            'is_member': club.uid in joined,
            'icon_url': club.icon_url,
        })
    return jsonify(result), 200


@bp.route('/', methods=['POST'])
@jwt_required()
def create_club():
    data = request.get_json() or {}
    name = data.get('name')
    description = data.get('description')
    budget = data.get('budget', 500)
    icon_url = data.get('icon_url')
    social_links = data.get('social_links')
    if not name:
        return jsonify({'msg': 'name required'}), 400

    club = Club(name=name, description=description, budget=budget, social_links=social_links, icon_url=icon_url)
    db.session.add(club)
    db.session.commit()

    # make creator an exec
    uid = get_jwt_identity()
    member = ClubMember(user_uid=uid, club_uid=club.uid, type='exec', role='founder', joined_at=datetime.utcnow())
    db.session.add(member)
    db.session.commit()

    return jsonify({'uid': club.uid, 'name': club.name}), 201


@bp.route('/<club_uid>', methods=['GET'])
def get_club(club_uid):
    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404
    return jsonify({'uid': club.uid, 'name': club.name, 'description': club.description, 'budget': str(club.budget), 'social_links': club.social_links, 'icon_url': club.icon_url}), 200


@bp.route('/<club_uid>', methods=['PUT'])
@jwt_required()
def update_club(club_uid):
    uid = get_jwt_identity()
    if not is_club_exec(uid, club_uid):
        return jsonify({'msg': 'only club execs can edit club info'}), 403

    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404
    data = request.get_json() or {}
    club.name = data.get('name', club.name)
    club.description = data.get('description', club.description)
    club.budget = data.get('budget', club.budget)
    club.social_links = data.get('social_links', club.social_links)
    if 'icon_url' in data:
        club.icon_url = data.get('icon_url')
    db.session.commit()
    return jsonify({'msg': 'updated'}), 200


@bp.route('/<club_uid>/join', methods=['POST'])
@jwt_required()
def join_club(club_uid):
    uid = get_jwt_identity()
    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404

    # don't duplicate membership
    existing = ClubMember.query.filter_by(user_uid=uid, club_uid=club_uid).first()
    if existing:
        return jsonify({'msg': 'already a member'}), 400

    member = ClubMember(user_uid=uid, club_uid=club_uid, type='member')
    db.session.add(member)
    db.session.commit()
    return jsonify({'msg': 'joined'}), 201


@bp.route('/<club_uid>/leave', methods=['POST'])
@jwt_required()
def leave_club(club_uid):
    uid = get_jwt_identity()
    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404

    # find membership
    membership = ClubMember.query.filter_by(user_uid=uid, club_uid=club_uid).first()
    if not membership:
        return jsonify({'msg': 'not a member'}), 400

    # prevent execs from leaving (they should transfer ownership first)
    if membership.type == 'exec':
        return jsonify({'msg': 'executives cannot leave. please transfer ownership first'}), 403

    db.session.delete(membership)
    db.session.commit()
    return jsonify({'msg': 'left club'}), 200


@bp.route('/<club_uid>/members', methods=['GET'])
def club_members(club_uid):
    members = ClubMember.query.filter_by(club_uid=club_uid).all()
    out = []
    for m in members:
        user = User.query.get(m.user_uid)
        out.append({'user_uid': m.user_uid, 'user_name': user.name if user else None, 'type': m.type, 'role': m.role})
    return jsonify(out), 200


@bp.route('/<club_uid>/stats', methods=['GET'])
def club_stats(club_uid):
    """Return aggregated statistics for a club useful for dashboards/charts."""
    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404

    # Total members and execs
    total_members = ClubMember.query.filter_by(club_uid=club_uid).count()
    exec_count = ClubMember.query.filter_by(club_uid=club_uid, type='exec').count()

    # Members joined per day for the last 30 days
    from datetime import datetime, timedelta

    today = datetime.utcnow().date()
    days = []
    members_by_day = []
    for i in range(29, -1, -1):
        d = today - timedelta(days=i)
        days.append(d.isoformat())
        count = ClubMember.query.filter(
            ClubMember.club_uid == club_uid,
            db.func.date(ClubMember.joined_at) == d
        ).count()
        members_by_day.append({'date': d.isoformat(), 'count': count})

    # Recent events and attendance
    events = Event.query.filter_by(club_uid=club_uid).order_by(Event.start_datetime.desc()).limit(10).all()
    recent_events = []
    attendance_by_event = []
    event_type_counts = {}
    upcoming_events_count = Event.query.filter(Event.club_uid == club_uid, Event.start_datetime >= campus_now()).count()

    for e in events:
        participant_count = EventParticipant.query.filter_by(event_uid=e.uid).count()
        recent_events.append({
            'uid': e.uid,
            'name': e.name,
            'start_datetime': e.start_datetime.isoformat() if e.start_datetime else None,
            'participant_count': participant_count
        })
        attendance_by_event.append({'name': e.name, 'count': participant_count})
        event_type_counts[e.type] = event_type_counts.get(e.type, 0) + 1

    stats = {
        'club_uid': club_uid,
        'club_name': club.name,
        'total_members': total_members,
        'exec_count': exec_count,
        'members_by_day': members_by_day,
        'recent_events': recent_events,
        'attendance_by_event': attendance_by_event,
        'event_type_counts': event_type_counts,
        'upcoming_events_count': upcoming_events_count,
    }

    return jsonify(stats), 200


@bp.route('/my-clubs', methods=['GET'])
@jwt_required()
def get_my_clubs():
    """Get all clubs where the current user is an executive"""
    uid = get_jwt_identity()
    memberships = ClubMember.query.filter_by(user_uid=uid, type='exec').all()
    
    clubs = []
    for membership in memberships:
        club = Club.query.get(membership.club_uid)
        if club:
            clubs.append({
                'uid': club.uid,
                'name': club.name,
                'role': membership.role,
                'budget': str(club.budget),
                'icon_url': club.icon_url,
            })
    
    return jsonify(clubs), 200


@bp.route('/<club_uid>/execs', methods=['POST'])
@jwt_required()
def add_exec(club_uid):
    """Add a new executive to the club by email"""
    uid = get_jwt_identity()
    
    if not can_manage_execs(uid, club_uid):
        return jsonify({'msg': 'only the founder and president can add executives'}), 403
    
    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404
    
    data = request.get_json() or {}
    email = data.get('email')
    role = data.get('role', 'executive')
    
    if not email:
        return jsonify({'msg': 'email is required'}), 400
    
    # Find user by email
    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'msg': 'user not found with that email'}), 404
    
    # Check if already a member
    existing = ClubMember.query.filter_by(user_uid=user.uid, club_uid=club_uid).first()
    if existing:
        if existing.type == 'exec':
            return jsonify({'msg': 'user is already an executive'}), 400
        # Promote member to exec
        existing.type = 'exec'
        existing.role = role
        db.session.commit()
        return jsonify({'msg': 'member promoted to executive', 'user_uid': user.uid, 'user_name': user.name, 'role': role}), 200
    
    # Add as new exec
    member = ClubMember(user_uid=user.uid, club_uid=club_uid, type='exec', role=role, joined_at=datetime.utcnow())
    db.session.add(member)
    db.session.commit()
    
    return jsonify({'msg': 'executive added', 'user_uid': user.uid, 'user_name': user.name, 'role': role}), 201


@bp.route('/<club_uid>/execs/<user_uid>', methods=['DELETE'])
@jwt_required()
def remove_exec(club_uid, user_uid):
    """Remove an executive (demote to member or remove entirely)"""
    uid = get_jwt_identity()
    
    if not can_manage_execs(uid, club_uid):
        return jsonify({'msg': 'only the founder and president can remove executives'}), 403
    
    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404
    
    # Find the exec membership
    membership = ClubMember.query.filter_by(user_uid=user_uid, club_uid=club_uid, type='exec').first()
    if not membership:
        return jsonify({'msg': 'user is not an executive of this club'}), 404
    
    # Prevent removing founder
    if membership.role == 'founder':
        return jsonify({'msg': 'cannot remove founder'}), 403
    
    # Demote to regular member
    membership.type = 'member'
    membership.role = None
    db.session.commit()
    
    return jsonify({'msg': 'executive removed'}), 200
