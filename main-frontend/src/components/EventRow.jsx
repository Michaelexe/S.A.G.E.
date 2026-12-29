import { Link } from "react-router-dom";
import { Check, Clock, MapPin, Users } from "lucide-react";
import { DateTile, EventTag } from "../ui";
import { eventState, going, timeRange } from "../lib/events";

export default function EventRow({ event, showClub = true }) {
  const state = eventState(event);
  const over = state === "past" || state === "cancelled";
  const count = going(event);
  return (
    <li className="event-row">
      <DateTile iso={event.start_datetime} quiet={over} />
      <div className="event-row-text">
        <h3>
          <Link to={`/event/${event.uid}`}>{event.name}</Link>
        </h3>
        {showClub && event.club_name && <p>{event.club_name}</p>}
        <div className="facts">
          <span>
            <Clock size={15} aria-hidden="true" />
            {timeRange(event)}
          </span>
          <span>
            <MapPin size={15} aria-hidden="true" />
            {event.location || (event.type === "online" ? "Online" : "Place to be decided")}
          </span>
          {count && (
            <span>
              <Users size={15} aria-hidden="true" />
              {count}
            </span>
          )}
        </div>
      </div>
      <div className="event-row-side">
        {event.is_attending && !over && (
          <span className="tag tag-good">
            <Check size={14} aria-hidden="true" />
            You're going
          </span>
        )}
        <EventTag event={event} />
        {event.banner_url && (
          <img src={event.banner_url} alt="" loading="lazy" className="thumb" />
        )}
      </div>
    </li>
  );
}
