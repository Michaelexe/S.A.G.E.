import { Link } from "react-router-dom";
import { Clock, MapPin } from "lucide-react";
import { DateTile, EventTag, Meter } from "../ui";
import { eventState, going, timeRange } from "../lib/events";

export default function EventRow({ event, children }) {
  const state = eventState(event);
  const over = state === "past" || state === "cancelled";
  return (
    <li className="event-row">
      <DateTile iso={event.start_datetime} quiet={over} />
      <div className="event-row-text">
        <h3>
          <Link to={`/events/${event.uid}/edit`}>{event.name}</Link>
          <EventTag event={event} />
        </h3>
        <div className="facts">
          <span>
            <Clock size={15} aria-hidden="true" />
            {timeRange(event)}
          </span>
          <span>
            <MapPin size={15} aria-hidden="true" />
            {event.location || (event.type === "online" ? "Online" : "No place set")}
          </span>
        </div>
      </div>
      <div className="taken">
        <span className="small">{going(event)}</span>
        {event.limit && (
          <Meter
            value={event.participant_count}
            max={event.limit}
            label={`Spots taken for ${event.name}`}
          />
        )}
      </div>
      {children}
    </li>
  );
}
