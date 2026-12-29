import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, ChevronLeft, ExternalLink } from "lucide-react";
import { clubAPI, eventAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { useFeedback } from "../ui/feedback";
import { problemText, useLoad, useTitle } from "../lib/hooks";
import { splitEvents } from "../lib/events";
import { Avatar, Empty, LoadError, SkeletonRows } from "../ui";
import EventRow from "../components/EventRow";

const FIRST = 12;

export default function ClubView() {
  const { clubUid } = useParams();
  const { user } = useAuth();
  const { toast, ask } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [everyone, setEveryone] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const { data, error, loading, reload, setData } = useLoad(async () => {
    const [club, members, events] = await Promise.all([
      clubAPI.get(clubUid),
      clubAPI.getMembers(clubUid),
      eventAPI.getClubEvents(clubUid),
    ]);
    return {
      club: club.data,
      members: members.data || [],
      events: events.data || [],
    };
  }, clubUid);
  useTitle(data?.club.name || "Club");

  const back = (
    <Link to="/clubs" className="back">
      <ChevronLeft size={18} aria-hidden="true" />
      All clubs
    </Link>
  );
  if (loading) return <SkeletonRows count={5} height={90} />;
  if (error) {
    return (
      <>
        {back}
        {error.response?.status === 404 ? (
          <Empty title="We can't find that club">
            It may have been removed, or the link is incomplete.
          </Empty>
        ) : (
          <LoadError onRetry={reload} />
        )}
      </>
    );
  }

  const { club, members, events } = data;
  const mine = members.find((m) => m.user_uid === user?.uid);
  const execs = members.filter((m) => m.type === "exec");
  const others = members.filter((m) => m.type !== "exec");
  const { coming, past } = splitEvents(events);
  const links = Object.entries(club.social_links || {});

  const change = async () => {
    if (mine) {
      const sure = await ask({
        title: `Leave ${club.name}?`,
        text: "You won't be able to sign up for its events until you join again.",
        yes: "Leave club",
        no: "Stay",
        danger: true,
      });
      if (!sure) return;
    }
    setSaving(true);
    try {
      await (mine ? clubAPI.leave(clubUid) : clubAPI.join(clubUid));
      const fresh = await clubAPI.getMembers(clubUid);
      setData((d) => ({ ...d, members: fresh.data || [] }));
      toast(mine ? `You left ${club.name}` : `Welcome to ${club.name}`);
    } catch (err) {
      toast(problemText(err, "That didn't save. Try again."), "bad");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {back}
      <header className="club-head">
        <Avatar name={club.name} src={club.icon_url} size={92} square />
        <div>
          <h1>{club.name}</h1>
          {club.description && <p>{club.description}</p>}
          {links.length > 0 && (
            <p className="club-links">
              {links.map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer">
                  {name[0].toUpperCase() + name.slice(1)}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              ))}
            </p>
          )}
        </div>
        <div className="club-join">
          {mine?.type === "exec" ? (
            <span className="tag tag-good">You help run this club</span>
          ) : (
            <button
              type="button"
              className={`btn ${mine ? "" : "btn-main"}`}
              onClick={change}
              disabled={saving}
            >
              {mine && <Check size={18} aria-hidden="true" />}
              {saving ? "Saving" : mine ? "Joined" : "Join club"}
            </button>
          )}
        </div>
      </header>
      <div className="club-layout">
        <section>
          <h2>Coming up</h2>
          {coming.length ? (
            <ul>
              {coming.map((event) => (
                <EventRow key={event.uid} event={event} showClub={false} />
              ))}
            </ul>
          ) : (
            <Empty title="Nothing planned right now">
              {mine ? "New events will show here." : "Join to be ready for the next one."}
            </Empty>
          )}
          {past.length > 0 && (
            <>
              <button
                type="button"
                className="btn show-more"
                aria-expanded={showPast}
                onClick={() => setShowPast(!showPast)}
              >
                {showPast
                  ? "Hide past events"
                  : `Show ${past.length} past ${past.length === 1 ? "event" : "events"}`}
              </button>
              {showPast && (
                <ul>
                  {past.map((event) => (
                    <EventRow key={event.uid} event={event} showClub={false} />
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
        <aside>
          <h2>Who runs it</h2>
          <ul className="people">
            {execs.map((m) => (
              <li key={m.user_uid}>
                <Avatar name={m.user_name} />
                <span>
                  {m.user_name}
                  <span className="muted small role">{m.role}</span>
                </span>
              </li>
            ))}
          </ul>
          <h2>
            {others.length} {others.length === 1 ? "member" : "members"}
          </h2>
          <ul className="people compact">
            {(everyone ? others : others.slice(0, FIRST)).map((m) => (
              <li key={m.user_uid}>
                <Avatar name={m.user_name} size={30} />
                {m.user_name}
              </li>
            ))}
          </ul>
          {others.length > FIRST && (
            <button
              type="button"
              className="btn show-more"
              onClick={() => setEveryone(!everyone)}
            >
              {everyone ? "Show fewer" : `Show all ${others.length}`}
            </button>
          )}
        </aside>
      </div>
    </>
  );
}
