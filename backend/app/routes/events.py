from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from .. import db
from ..models import Event, EventParticipant, ClubMember, Club
from ..access import event_status, is_club_exec, optional_user_uid
from datetime import datetime

bp = Blueprint('events', __name__, url_prefix='/events')


@bp.route('/', methods=['GET'])
def get_all_events():
    events = Event.query.order_by(Event.start_datetime.desc()).all()
    result = []
    uid = optional_user_uid()
    attending = {p.event_uid for p in EventParticipant.query.filter_by(user_uid=uid)} if uid else set()
    for event in events:
        participant_count = EventParticipant.query.filter_by(event_uid=event.uid).count()
        club_name = None
        if event.club_uid:
            club = Club.query.get(event.club_uid)
            club_name = club.name if club else None
        result.append({
            'uid': event.uid,
            'name': event.name,
            'description': event.description,
            'start_datetime': event.start_datetime.isoformat() if event.start_datetime else None,
            'end_datetime': event.end_datetime.isoformat() if event.end_datetime else None,
            'location': event.location,
            'limit': event.limit,
            'type': event.type,
            'status': event_status(event),
            'club_uid': event.club_uid,
            'club_name': club_name,
            'participant_count': participant_count,
            'is_attending': event.uid in attending,
            'banner_url': event.banner_url
        })
    return jsonify(result), 200


@bp.route('/', methods=['POST'])
@jwt_required()
def create_event():
    data = request.get_json() or {}
    name = data.get('name')
    start = data.get('start_datetime')
    end = data.get('end_datetime')
    event_type = data.get('type')
    status = data.get('status', 'scheduled')
    club_uid = data.get('club_uid')
    banner_url = data.get('banner_url')

    if not name or not start or not event_type:
        return jsonify({'msg': 'name, start_datetime and type are required'}), 400

    # If event belongs to a club, only execs can create
    uid = get_jwt_identity()
    if club_uid:
        club = Club.query.get(club_uid)
        if not club:
            return jsonify({'msg': 'club not found'}), 404
        if not is_club_exec(uid, club_uid):
            return jsonify({'msg': 'only club execs can create events for this club'}), 403

    try:
        start_dt = datetime.fromisoformat(start)
        end_dt = datetime.fromisoformat(end) if end else None
    except Exception:
        return jsonify({'msg': 'invalid datetime format, use ISO format'}), 400

    event = Event(name=name, start_datetime=start_dt, end_datetime=end_dt, description=data.get('description'), location=data.get('location'), limit=data.get('limit'), type=event_type, status=status, club_uid=club_uid, banner_url=banner_url)
    db.session.add(event)
    db.session.commit()
    return jsonify({'uid': event.uid, 'name': event.name}), 201


@bp.route('/<event_uid>', methods=['GET'])
def get_event(event_uid):
    event = Event.query.get(event_uid)
    if not event:
        return jsonify({'msg': 'event not found'}), 404
    club_name = None
    club_icon = None
    if event.club_uid:
        c = Club.query.get(event.club_uid)
        if c:
            club_name = c.name
            club_icon = c.icon_url

    current_user_uid = optional_user_uid()
    participant_count = EventParticipant.query.filter_by(event_uid=event_uid).count()

    # Check if current user is attending
    is_attending = False
    if current_user_uid:
        is_attending = EventParticipant.query.filter_by(
            event_uid=event_uid, 
            user_uid=current_user_uid
        ).first() is not None

    return jsonify({'uid': event.uid, 'name': event.name, 'start_datetime': event.start_datetime.isoformat(), 'end_datetime': event.end_datetime.isoformat() if event.end_datetime else None, 'description': event.description, 'location': event.location, 'limit': event.limit, 'type': event.type, 'status': event_status(event), 'saved_status': event.status, 'participant_count': participant_count, 'club_uid': event.club_uid, 'club_name': club_name, 'club_icon': club_icon, 'banner_url': event.banner_url, 'is_attending': is_attending}), 200


@bp.route('/<event_uid>', methods=['PUT'])
@jwt_required()
def update_event(event_uid):
    uid = get_jwt_identity()
    event = Event.query.get(event_uid)
    if not event:
        return jsonify({'msg': 'event not found'}), 404

    if event.club_uid and not is_club_exec(uid, event.club_uid):
        return jsonify({'msg': 'only club execs can edit this event'}), 403

    data = request.get_json() or {}
    if 'name' in data:
        event.name = data.get('name')
    if 'start_datetime' in data:
        try:
            event.start_datetime = datetime.fromisoformat(data.get('start_datetime'))
        except Exception:
            return jsonify({'msg': 'invalid start_datetime format'}), 400
    if 'end_datetime' in data:
        try:
            event.end_datetime = datetime.fromisoformat(data.get('end_datetime')) if data.get('end_datetime') else None
        except Exception:
            return jsonify({'msg': 'invalid end_datetime format'}), 400
    for fld in ('description', 'location', 'limit', 'type', 'status'):
        if fld in data:
            setattr(event, fld, data.get(fld))
    if 'banner_url' in data:
        event.banner_url = data.get('banner_url')
    db.session.commit()
    return jsonify({'msg': 'updated'}), 200


@bp.route('/<event_uid>/join', methods=['POST'])
@jwt_required()
def join_event(event_uid):
    uid = get_jwt_identity()
    event = Event.query.get(event_uid)
    if not event:
        return jsonify({'msg': 'event not found'}), 404

    # If event linked to a club, only club members can join
    if event.club_uid:
        membership = ClubMember.query.filter_by(user_uid=uid, club_uid=event.club_uid).first()
        if not membership:
            return jsonify({'msg': 'must be a club member to join this event'}), 403

    existing = EventParticipant.query.filter_by(user_uid=uid, event_uid=event_uid).first()
    if existing:
        return jsonify({'msg': 'already joined'}), 400

    # Only allow joining if event is upcoming
    if event.status == 'cancelled':
        return jsonify({'msg': 'this event was cancelled'}), 403
    if event_status(event) == 'completed':
        return jsonify({'msg': 'cannot join a completed event'}), 403

    if event.limit:
        taken = EventParticipant.query.filter_by(event_uid=event_uid).count()
        if taken >= event.limit:
            return jsonify({'msg': 'this event is full'}), 409

    participant = EventParticipant(user_uid=uid, event_uid=event_uid, type='inperson' if event.type == 'in-person' else 'online')
    db.session.add(participant)
    db.session.commit()
    return jsonify({'msg': 'joined'}), 201


@bp.route('/<event_uid>/leave', methods=['POST'])
@jwt_required()
def leave_event(event_uid):
    uid = get_jwt_identity()
    event = Event.query.get(event_uid)
    if not event:
        return jsonify({'msg': 'event not found'}), 404

    # Find participation
    participation = EventParticipant.query.filter_by(user_uid=uid, event_uid=event_uid).first()
    if not participation:
        return jsonify({'msg': 'not registered for this event'}), 400

    db.session.delete(participation)
    db.session.commit()
    return jsonify({'msg': 'left event'}), 200


@bp.route('/<event_uid>', methods=['DELETE'])
@jwt_required()
def delete_event(event_uid):
    uid = get_jwt_identity()
    event = Event.query.get(event_uid)
    if not event:
        return jsonify({'msg': 'event not found'}), 404

    if event.club_uid and not is_club_exec(uid, event.club_uid):
        return jsonify({'msg': 'only club execs can delete this event'}), 403

    # Delete all participants first (cascade will handle this if configured, but being explicit)
    EventParticipant.query.filter_by(event_uid=event_uid).delete()
    db.session.delete(event)
    db.session.commit()
    return jsonify({'msg': 'deleted'}), 200


@bp.route('/club/<club_uid>', methods=['GET'])
def get_club_events(club_uid):
    """Get all events for a specific club"""
    club = Club.query.get(club_uid)
    if not club:
        return jsonify({'msg': 'club not found'}), 404
    
    events = Event.query.filter_by(club_uid=club_uid).order_by(Event.start_datetime.desc()).all()
    
    current_user_uid = optional_user_uid()
    result = []
    for event in events:
        # Count participants
        participant_count = EventParticipant.query.filter_by(event_uid=event.uid).count()
        
        # Check if current user is attending
        is_attending = False
        if current_user_uid:
            is_attending = EventParticipant.query.filter_by(
                event_uid=event.uid, 
                user_uid=current_user_uid
            ).first() is not None
        
        result.append({
            'uid': event.uid,
            'name': event.name,
            'start_datetime': event.start_datetime.isoformat(),
            'end_datetime': event.end_datetime.isoformat() if event.end_datetime else None,
            'description': event.description,
            'location': event.location,
            'limit': event.limit,
            'type': event.type,
            'status': event.status,
            'club_uid': event.club_uid,
            'participant_count': participant_count,
            'banner_url': event.banner_url,
            'is_attending': is_attending
        })
    
    return jsonify(result), 200
