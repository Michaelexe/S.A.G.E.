import { toDate } from "../lib/events";

const shortDay = (iso) =>
  toDate(`${iso}T12:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

/* One column per day. Hover or focus a day to read it. */
export function JoinsChart({ days }) {
  const top = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((n, d) => n + d.count, 0);
  if (!total) {
    return <p className="muted">Nobody new in the last 30 days.</p>;
  }
  return (
    <figure className="joins">
      <span className="joins-top muted small" aria-hidden="true">
        {top}
      </span>
      <ol className="joins-bars">
        {days.map((d) => {
          const text = `${shortDay(d.date)}: ${d.count} joined`;
          return (
            <li key={d.date} tabIndex={0} aria-label={text}>
              <i style={{ height: `${(d.count / top) * 100}%` }} />
              <span className="tip" aria-hidden="true">
                {text}
              </span>
            </li>
          );
        })}
      </ol>
      <figcaption className="muted small">
        <span>{shortDay(days[0].date)}</span>
        <span>{shortDay(days[Math.floor(days.length / 2)].date)}</span>
        <span>{shortDay(days[days.length - 1].date)}</span>
      </figcaption>
    </figure>
  );
}

/* Sign-ups for each event, on one shared scale. */
export function SignUpsChart({ events }) {
  const top = Math.max(1, ...events.map((e) => e.participant_count || 0));
  return (
    <ol className="sign-ups">
      {events.map((e) => (
        <li key={e.uid}>
          <span className="sign-ups-name">{e.name}</span>
          <span className="sign-ups-bar" aria-hidden="true">
            <i style={{ width: `${((e.participant_count || 0) / top) * 100}%` }} />
          </span>
          <b>{e.participant_count || 0}</b>
        </li>
      ))}
    </ol>
  );
}
