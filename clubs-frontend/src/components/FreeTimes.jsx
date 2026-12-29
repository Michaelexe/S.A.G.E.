import { useState } from "react";
import { calendarAPI } from "../services/api";
import { useLoad } from "../lib/hooks";
import { addDays, dayKey } from "../lib/events";
import { SkeletonRows } from "../ui";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8);
const hourName = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

/* A typical week, used only until a real timetable has been loaded. */
const TYPICAL = [90, 260, 410, 440, 300, 380, 420, 330, 210, 120, 90, 60, 20];

/* Six steps of colour. They skip the middle tones, where neither dark nor
   light numbers are easy to read. */
function shade(share) {
  const [tint] = [[8, 0.15], [22, 0.35], [38, 0.55], [53, 0.75], [87, 0.9], [100, 1]].find(
    ([, upTo]) => share <= upTo
  );
  return {
    background: `color-mix(in srgb, var(--accent) ${tint}%, var(--bg))`,
    color: tint > 60 ? "var(--on-accent)" : "var(--ink)",
  };
}

function toGrid(slots) {
  const grid = {};
  DAYS.forEach((day, d) => {
    grid[day] = HOURS.map((hour, i) => {
      if (!slots.length) return Math.round(TYPICAL[i] * [0.95, 1.1, 1, 1.12, 0.6][d]);
      return slots
        .filter((s) => {
          const start = parseInt(s.start_time, 10);
          const [endHour, endMinute] = s.end_time.split(":").map(Number);
          return s.day === day && start <= hour && hour < endHour + (endMinute ? 1 : 0);
        })
        .reduce((n, s) => n + (s.total_students || 0), 0);
    });
  });
  return grid;
}

function nextDate(dayIndex, hour) {
  const now = new Date();
  let ahead = (dayIndex + 1 - now.getDay() + 7) % 7;
  if (ahead === 0 && hour <= now.getHours()) ahead = 7;
  return `${dayKey(addDays(now, ahead))}T${String(hour).padStart(2, "0")}:00`;
}

/* How many students are in class each hour. Picking a time fills in the form. */
export default function FreeTimes({ start, onPick }) {
  const { data, loading } = useLoad(
    () => calendarAPI.heatmap().then((r) => r.data.data || []).catch(() => []),
    "heatmap"
  );
  const [day, setDay] = useState(null);
  if (loading) return <SkeletonRows count={1} height={420} />;

  const sample = !data.length;
  const grid = toGrid(data);
  const top = Math.max(1, ...Object.values(grid).flat());
  const picked = start ? new Date(start) : null;
  const pickedDay = picked ? picked.getDay() - 1 : -1;
  const shownDay = day ?? (pickedDay >= 0 && pickedDay < 5 ? pickedDay : 0);

  return (
    <section className="free-times" aria-labelledby="free-times-title">
      <h2 id="free-times-title">When are students free?</h2>
      <p className="muted">
        {sample
          ? "This is a typical week, not your campus. Real numbers show once a course timetable is loaded."
          : "Students in class each hour. Pick a light square to start your event then."}
      </p>
      <div className="day-tabs segments" role="group" aria-label="Day">
        {DAYS.map((name, d) => (
          <button
            key={name}
            type="button"
            aria-pressed={shownDay === d}
            aria-label={name}
            onClick={() => setDay(d)}
          >
            {name.slice(0, 3)}
          </button>
        ))}
      </div>
      <div className="times">
        <span />
        {DAYS.map((name, d) => (
          <span key={name} className="times-day" data-shown={shownDay === d || undefined}>
            {name.slice(0, 3)}
          </span>
        ))}
        {HOURS.map((hour, h) => (
          <div key={hour} className="times-row">
            <span className="times-hour">{hourName(hour)}</span>
            {DAYS.map((name, d) => {
              const count = grid[name][h];
              const isPicked = pickedDay === d && picked.getHours() === hour;
              return (
                <button
                  key={name}
                  type="button"
                  data-shown={shownDay === d || undefined}
                  aria-pressed={isPicked}
                  aria-label={`${name} ${hourName(hour)}, ${count} students in class`}
                  style={shade(count / top)}
                  onClick={() => {
                    setDay(d);
                    onPick(nextDate(d, hour));
                  }}
                >
                  {count}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
