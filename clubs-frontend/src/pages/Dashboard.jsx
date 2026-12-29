import { Link } from "react-router-dom";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { clubAPI, eventAPI } from "../services/api";
import { useClub } from "../contexts/ClubContext";
import { useLoad, useTitle } from "../lib/hooks";
import { splitEvents } from "../lib/events";
import { Avatar, Empty, LoadError, SkeletonRows } from "../ui";
import EventRow from "../components/EventRow";
import { JoinsChart, SignUpsChart } from "../components/Charts";

export default function Dashboard() {
  useTitle("Overview");
  const { club: { uid } } = useClub();
  const { data, error, loading, reload } = useLoad(async () => {
    const [club, members, events, stats] = await Promise.all([
      clubAPI.get(uid),
      clubAPI.getMembers(uid),
      eventAPI.getClubEvents(uid),
      clubAPI.getStats(uid),
    ]);
    return {
      club: club.data,
      members: members.data,
      events: events.data,
      stats: stats.data,
    };
  }, uid);

  if (loading) return <SkeletonRows count={4} height={150} />;
  if (error) return <LoadError onRetry={reload} />;

  const { club, members, events, stats } = data;
  const { coming, past } = splitEvents(events);
  const execs = members.filter((m) => m.type === "exec").length;
  const joined = stats.members_by_day.reduce((n, d) => n + d.count, 0);
  const signUps = [...coming.slice(0, 5), ...past.slice(0, 3)];
  const links = Object.entries(club.social_links || {});

  return (
    <>
      <header className="club-head">
        <Avatar name={club.name} src={club.icon_url} size={72} square />
        <div>
          <h1>{club.name}</h1>
          <p className="club-links">
            <Link to={`/clubs/${uid}/edit`}>
              <Pencil size={15} aria-hidden="true" />
              Edit club
            </Link>
            {links.map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer">
                {name[0].toUpperCase() + name.slice(1)}
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            ))}
          </p>
        </div>
        <Link to="/events/create" className="btn btn-main">
          <Plus size={18} aria-hidden="true" />
          New event
        </Link>
      </header>

      <div className="overview">
        <section className="panel">
          <h2>
            {members.length - execs} members
            {joined > 0 && <span className="tag tag-good">{joined} new this month</span>}
          </h2>
          <JoinsChart days={stats.members_by_day} />
          <Link to="/people">
            See members and {execs} {execs === 1 ? "executive" : "executives"}
          </Link>
        </section>
        <section className="panel">
          <h2>Sign-ups by event</h2>
          {signUps.length ? (
            <SignUpsChart events={signUps} />
          ) : (
            <p className="muted">Numbers show here once you add an event.</p>
          )}
        </section>
      </div>

      <section>
        <div className="section-head">
          <h2>Coming up</h2>
          <Link to="/events">All events</Link>
        </div>
        {coming.length ? (
          <ul>
            {coming.slice(0, 4).map((event) => (
              <EventRow key={event.uid} event={event} />
            ))}
          </ul>
        ) : (
          <Empty
            title="Nothing planned yet"
            action={
              <Link to="/events/create" className="btn btn-main">
                Plan an event
              </Link>
            }
          >
            Students see new events as soon as you add them.
          </Empty>
        )}
      </section>
    </>
  );
}
