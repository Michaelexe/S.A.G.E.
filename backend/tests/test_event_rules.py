from datetime import timedelta
from itertools import count

import pytest

from app.access import campus_now

people = count()


@pytest.fixture
def sign_up(client):
    def make(name='Student'):
        email = f'rules{next(people)}@example.com'
        data = client.post('/auth/register', json={'name': name, 'email': email, 'password': 'pw'}).get_json()
        return {'Authorization': f"Bearer {data['access_token']}"}, email, data['uid']
    return make


@pytest.fixture
def club(client, sign_up):
    founder, _, _ = sign_up('Founder')
    uid = client.post('/clubs/', json={'name': 'Rules Club'}, headers=founder).get_json()['uid']
    return uid, founder


def make_event(client, club, hours=2, length=2, **extra):
    uid, founder = club
    start = campus_now() + timedelta(hours=hours)
    body = {
        'name': 'Rules Event',
        'type': 'in-person',
        'club_uid': uid,
        'start_datetime': start.isoformat(),
        'end_datetime': (start + timedelta(hours=length)).isoformat(),
        **extra,
    }
    return client.post('/events/', json=body, headers=founder).get_json()['uid']


def member_of(client, club, sign_up):
    headers, _, _ = sign_up()
    client.post(f'/clubs/{club[0]}/join', headers=headers)
    return headers


def test_full_event_turns_people_away(client, club, sign_up):
    event = make_event(client, club, limit=1)
    first, second = member_of(client, club, sign_up), member_of(client, club, sign_up)
    assert client.post(f'/events/{event}/join', headers=first).status_code == 201
    assert client.post(f'/events/{event}/join', headers=second).status_code == 409
    client.post(f'/events/{event}/leave', headers=first)
    assert client.post(f'/events/{event}/join', headers=second).status_code == 201


def test_cancelled_event_says_so_and_takes_no_sign_ups(client, club, sign_up):
    event = make_event(client, club, status='cancelled')
    assert client.get(f'/events/{event}').get_json()['status'] == 'cancelled'
    student = member_of(client, club, sign_up)
    assert client.post(f'/events/{event}/join', headers=student).status_code == 403


def test_event_later_today_is_still_open(client, club, sign_up):
    # ends in 30 campus minutes: with UTC this looked finished hours early
    event = make_event(client, club, hours=-1, length=1.5)
    assert client.get(f'/events/{event}').get_json()['status'] == 'upcoming'
    student = member_of(client, club, sign_up)
    assert client.post(f'/events/{event}/join', headers=student).status_code == 201


def test_lists_know_who_is_asking(client, club, sign_up):
    event = make_event(client, club)
    student = member_of(client, club, sign_up)
    client.post(f'/events/{event}/join', headers=student)

    def find(path, uid, headers=None):
        return next(x for x in client.get(path, headers=headers).get_json() if x['uid'] == uid)

    assert find('/events/', event, student)['is_attending'] is True
    assert find('/events/', event)['is_attending'] is False
    assert find('/clubs/', club[0], student)['is_member'] is True
    assert find('/clubs/', club[0])['is_member'] is False
    assert client.get(f'/events/{event}').get_json()['participant_count'] == 1


def test_only_founder_and_president_choose_executives(client, club, sign_up):
    uid, founder = club
    treasurer, treasurer_email, treasurer_uid = sign_up('Treasurer')
    president, president_email, _ = sign_up('President')
    _, other_email, _ = sign_up('Other')
    path = f'/clubs/{uid}/execs'
    assert client.post(path, json={'email': treasurer_email, 'role': 'Treasurer'}, headers=founder).status_code == 201
    assert client.post(path, json={'email': president_email, 'role': 'President'}, headers=founder).status_code == 201
    assert client.post(path, json={'email': other_email, 'role': 'VP'}, headers=treasurer).status_code == 403
    assert client.post(path, json={'email': other_email, 'role': 'VP'}, headers=president).status_code == 201
    assert client.delete(f'{path}/{treasurer_uid}', headers=president).status_code == 200
