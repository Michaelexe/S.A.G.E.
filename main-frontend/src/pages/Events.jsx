import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { eventAPI } from "../services/api";
import { useLoad, useTitle } from "../lib/hooks";
import { dayKey, dayName, splitEvents, toDate, weekLabel } from "../lib/events";
import { Empty, LoadError, SkeletonRows } from "../ui";
import EventRow from "../components/EventRow";
import HeatCalendar from "../components/HeatCalendar";

const VIEWS = {
  coming: "Coming up",
  going: "You're going",
  past: "Past",
};

export default function Events() {
  useTitle("Events");
  const { data, error, loading, reload } = useLoad(
    () => eventAPI.getAll().then((r) => r.data || []),
    "events"
  );
  const [view, setView] = useState("coming");
  const [day, setDay] = useState(null);
  const [text, setText] = useState("");

  const { coming, past } = useMemo(() => splitEvents(data || []), [data]);
  const base = {
    coming,
    past,
    going: coming.filter((e) => e.is_attending),
  }[view];

  const query = text.trim().toLowerCase();
  const shown = base.filter(
    (e) =>
      (!day || dayKey(toDate(e.start_datetime)) === day) &&
      (!query ||
        [e.name, e.club_name, e.location, e.description].some((field) =>
          field?.toLowerCase().includes(query)
        ))
  );

  const groups = [];
  shown.forEach((event) => {
    const label = day
      ? dayName(toDate(event.start_datetime))
      : view === "past"
      ? toDate(event.start_datetime).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })
      : weekLabel(event.start_datetime);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.events.push(event);
    else groups.push({ label, events: [event] });
  });

  const chooseView = (next) => {
    setView(next);
    setDay(null);
  };
  const clear = () => {
    setDay(null);
    setText("");
  };

  return (
    <>
      <h1>What's on</h1>
      <div className="events-layout">
        <aside className="events-side">
          <HeatCalendar
            events={coming}
            chosen={day}
            onChoose={(next) => {
              setView((v) => (v === "past" ? "coming" : v));
              setDay(next);
            }}
          />
          <p className="muted small">
            Darker days have more on. Pick one to see just that day.
          </p>
        </aside>
        <section className="events-main" aria-label="Events">
          <div className="toolbar">
            <div className="segments" role="group" aria-label="Which events">
              {Object.entries(VIEWS).map(([key, name]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={view === key}
                  onClick={() => chooseView(key)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                className="input"
                placeholder="Search events"
                aria-label="Search events"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          </div>
          {day && (
            <button type="button" className="btn day-filter" onClick={() => setDay(null)}>
              {dayName(new Date(`${day}T12:00`))}
              <X size={16} aria-hidden="true" />
              <span className="sr-only">Show every day</span>
            </button>
          )}
          {loading && <SkeletonRows count={6} height={88} />}
          {error && <LoadError onRetry={reload} />}
          {data && !shown.length && (
            <Nothing
              view={view}
              filtered={Boolean(day || query)}
              onClear={clear}
              onBrowse={() => chooseView("coming")}
            />
          )}
          {groups.map((group) => (
            <section key={group.label} className="event-group">
              <h2>{group.label}</h2>
              <ul>
                {group.events.map((event) => (
                  <EventRow key={event.uid} event={event} />
                ))}
              </ul>
            </section>
          ))}
        </section>
      </div>
    </>
  );
}

function Nothing({ view, filtered, onClear, onBrowse }) {
  if (filtered) {
    return (
      <Empty
        title="Nothing matches"
        action={
          <button type="button" className="btn" onClick={onClear}>
            Clear search and day
          </button>
        }
      >
        Try another word or another day.
      </Empty>
    );
  }
  if (view === "going") {
    return (
      <Empty
        title="No plans yet"
        action={
          <button type="button" className="btn btn-main" onClick={onBrowse}>
            See what's coming up
          </button>
        }
      >
        Events you sign up for show here.
      </Empty>
    );
  }
  return (
    <Empty title={view === "past" ? "No past events" : "Nothing planned yet"}>
      {view === "past"
        ? "Finished events are kept here."
        : "New events show here as soon as a club adds them."}
    </Empty>
  );
}
