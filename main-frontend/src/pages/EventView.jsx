import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarPlus, Check, ChevronLeft, Clock, MapPin, Monitor, Users } from "lucide-react";
import { clubAPI, commentAPI, eventAPI } from "../services/api";
import { useFeedback } from "../ui/feedback";
import { problemText, useLoad, useTitle } from "../lib/hooks";
import { dayName, eventState, timeRange, toDate } from "../lib/events";
import { saveToCalendar } from "../lib/calendar";
import { DateTile, Empty, EventTag, LoadError, Meter, SkeletonRows } from "../ui";
import Discussion from "../components/Discussion";

export default function EventView() {
  const { eventUid } = useParams();
  const { data, error, loading, reload, setData } = useLoad(async () => {
    const [event, comments] = await Promise.all([
      eventAPI.get(eventUid),
      commentAPI.getEventComments(eventUid),
    ]);
    return { event: event.data, comments: comments.data || [] };
  }, eventUid);
  useTitle(data?.event.name || "Event");

  const back = (
    <Link to="/home" className="back">
      <ChevronLeft size={18} aria-hidden="true" />
      All events
    </Link>
  );
  if (loading) return <SkeletonRows count={4} height={130} />;
  if (error) {
    return (
      <>
        {back}
        {error.response?.status === 404 ? (
          <Empty title="We can't find that event">
            It may have been deleted, or the link is incomplete.
          </Empty>
        ) : (
          <LoadError onRetry={reload} />
        )}
      </>
    );
  }

  const { event, comments } = data;
  return (
    <>
      {back}
      <div className="event-layout">
        <div className="event-intro">
          {event.banner_url && (
            <img src={event.banner_url} alt="" className="banner" />
          )}
          <h1>{event.name}</h1>
          <p className="event-host">
            {event.club_uid && (
              <>
                Hosted by{" "}
                <Link to={`/club/${event.club_uid}`}>{event.club_name}</Link>
              </>
            )}
            <EventTag event={event} />
          </p>
          {event.description && (
            <p className="event-about">{event.description}</p>
          )}
        </div>
        <SignUp
          event={event}
          onChange={(fresh) => setData((d) => ({ ...d, event: fresh }))}
        />
        <Discussion
          eventUid={eventUid}
          comments={comments}
          onChange={(change) =>
            setData((d) => ({ ...d, comments: change(d.comments) }))
          }
        />
      </div>
    </>
  );
}

function SignUp({ event, onChange }) {
  const { toast, ask } = useFeedback();
  const [saving, setSaving] = useState(false);
  const state = eventState(event);
  const open = state === "upcoming" || state === "ongoing";
  const count = event.participant_count;
  const full = event.limit && count >= event.limit;
  const start = toDate(event.start_datetime);

  const run = async (action, done) => {
    setSaving(true);
    try {
      await action();
      const fresh = await eventAPI.get(event.uid);
      onChange(fresh.data);
      toast(done);
    } catch (err) {
      const message = err.response?.data?.msg || "";
      if (message.includes("club member")) {
        const join = await ask({
          title: `This one is for ${event.club_name} members`,
          text: "Joining is free and takes one tap. We'll sign you up for the event too.",
          yes: "Join club and sign up",
          no: "Not now",
        });
        if (join) {
          await run(async () => {
            await clubAPI.join(event.club_uid);
            await eventAPI.join(event.uid);
          }, `You joined ${event.club_name} and you're going`);
        }
      } else {
        toast(problemText(err, "That didn't save. Try again."), "bad");
      }
    } finally {
      setSaving(false);
    }
  };

  const signUp = () =>
    run(() => eventAPI.join(event.uid), "You're going. See you there");
  const cancel = async () => {
    const sure = await ask({
      title: "Give up your spot?",
      text: "You can sign up again while there is room.",
      yes: "Give up my spot",
      no: "Keep it",
      danger: true,
    });
    if (sure) run(() => eventAPI.leave(event.uid), "Your spot is free for someone else");
  };

  return (
    <aside className="sign-up" aria-label="Date, place and sign-up">
      <div className="when">
        <DateTile iso={event.start_datetime} quiet={!open} />
        <div>
          <strong>{start ? dayName(start) : "Date to be decided"}</strong>
          <span className="muted">{timeRange(event)}</span>
        </div>
      </div>
      <ul className="sign-up-facts">
        <li>
          <MapPin size={18} aria-hidden="true" />
          {event.location || (event.type === "online" ? "Online" : "Place to be decided")}
        </li>
        {event.type === "online" && event.location?.toLowerCase() !== "online" && (
          <li>
            <Monitor size={18} aria-hidden="true" />
            Online event
          </li>
        )}
        {count != null ? (
          <li>
            <Users size={18} aria-hidden="true" />
            {event.limit
              ? full
                ? `Full, ${count} going`
                : `${count} going, ${event.limit - count} spots left`
              : `${count} going`}
          </li>
        ) : (
          event.limit && (
            <li>
              <Users size={18} aria-hidden="true" />
              Room for {event.limit}
            </li>
          )
        )}
      </ul>
      {event.limit && count != null && (
        <Meter value={count} max={event.limit} label="Spots taken" />
      )}
      {open ? (
        <>
          {event.is_attending ? (
            <>
              <p className="going">
                <Check size={18} aria-hidden="true" />
                You're going
              </p>
              <button type="button" className="btn btn-wide" onClick={cancel} disabled={saving}>
                {saving ? "Saving" : "Give up my spot"}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-main btn-wide"
              onClick={signUp}
              disabled={saving || Boolean(full)}
            >
              {saving ? "Saving" : full ? "This event is full" : "Sign up"}
            </button>
          )}
          {start && (
            <button
              type="button"
              className="btn btn-quiet btn-wide"
              onClick={() => saveToCalendar(event)}
            >
              <CalendarPlus size={18} aria-hidden="true" />
              Add to my calendar
            </button>
          )}
        </>
      ) : (
        <p className="muted closed">
          <Clock size={18} aria-hidden="true" />
          {state === "cancelled"
            ? "This event was cancelled."
            : event.is_attending
            ? "This event is over. You had signed up."
            : "This event is over."}
        </p>
      )}
    </aside>
  );
}
