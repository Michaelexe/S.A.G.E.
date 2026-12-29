import { useState } from "react";
import { Link } from "react-router-dom";
import { eventAPI } from "../services/api";
import { useLoad, useTitle } from "../lib/hooks";
import { dayKey, dayName, splitEvents, toDate } from "../lib/events";
import { SkeletonRows } from "../ui";
import EventRow from "../components/EventRow";
import HeatCalendar from "../components/HeatCalendar";

const PORTAL = import.meta.env.VITE_PORTAL_URL || "https://sage-clubs.vercel.app";

export default function Landing() {
  useTitle("");
  const { data, loading } = useLoad(
    () => eventAPI.getAll().then((r) => r.data || []),
    "landing"
  );
  const [day, setDay] = useState(null);
  const { coming } = splitEvents(data || []);
  const shown = day
    ? coming.filter((e) => dayKey(toDate(e.start_datetime)) === day)
    : coming.slice(0, 4);

  return (
    <div className="landing">
      <section className="hero">
        <div>
          <h1>Every club and event on campus, on one calendar</h1>
          <p>
            See what's on, join the clubs behind it and save your spot. Questions
            get answered right on the event.
          </p>
          <div className="form-actions">
            <Link to="/register" className="btn btn-main">
              Create account
            </Link>
            <Link to="/login" className="btn">
              Sign in
            </Link>
          </div>
        </div>
        <HeatCalendar events={coming} chosen={day} onChoose={setDay} />
      </section>
      {loading && <SkeletonRows count={3} height={88} />}
      {shown.length > 0 && (
        <section>
          <h2>{day ? dayName(new Date(`${day}T12:00`)) : "Next on campus"}</h2>
          <ul>
            {shown.map((event) => (
              <EventRow key={event.uid} event={event} />
            ))}
          </ul>
        </section>
      )}
      <p className="portal-link">
        Do you run a club? <a href={PORTAL}>Open the executives portal</a>
      </p>
    </div>
  );
}
