import { addDays, dayKey, dayName, startOfWeek, toDate } from "../lib/events";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* Five weeks from today. The more events on a day, the stronger its colour. */
export default function HeatCalendar({ events, chosen, onChoose }) {
  const today = new Date();
  const first = startOfWeek(today);
  const counts = {};
  events.forEach((event) => {
    const start = toDate(event.start_datetime);
    if (start) counts[dayKey(start)] = (counts[dayKey(start)] || 0) + 1;
  });
  const days = Array.from({ length: 35 }, (_, i) => addDays(first, i));

  return (
    <div className="heat-calendar">
      <div className="heat-days" aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="heat-grid" role="group" aria-label="Choose a day">
        {days.map((day, i) => {
          const key = dayKey(day);
          const count = counts[key] || 0;
          const label = `${dayName(day)}, ${count || "no"} ${
            count === 1 ? "event" : "events"
          }`;
          return (
            <button
              key={key}
              type="button"
              className={`heat-day heat-${count ? Math.min(count + 1, 4) : 0}`}
              data-today={key === dayKey(today) || undefined}
              aria-label={label}
              aria-pressed={chosen === key}
              title={label}
              disabled={!count}
              onClick={() => onChoose(chosen === key ? null : key)}
            >
              {(i === 0 || day.getDate() === 1) && (
                <small>{day.toLocaleDateString("en-US", { month: "short" })}</small>
              )}
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
