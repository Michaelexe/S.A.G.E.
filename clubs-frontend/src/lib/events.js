/* Event times arrive without a time zone and mean campus time. */
export function toDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

const HOUR = 3600000;

/* "upcoming", "ongoing", "past" or "cancelled" */
export function eventState(event, now = new Date()) {
  if (event.status === "cancelled") return "cancelled";
  if (event.status === "completed") return "past";
  const start = toDate(event.start_datetime);
  if (!start) return "upcoming";
  // with no end time, count an event as over three hours after it starts
  const end = toDate(event.end_datetime) || new Date(+start + 3 * HOUR);
  if (end < now) return "past";
  if (start <= now || event.status === "ongoing") return "ongoing";
  return "upcoming";
}

const byStart = (a, b) => toDate(a.start_datetime) - toDate(b.start_datetime);

/* Soonest first for what is coming, most recent first for what is over. */
export function splitEvents(events, now = new Date()) {
  const over = (e) => {
    const state = eventState(e, now);
    if (state !== "cancelled") return state === "past";
    return eventState({ ...e, status: "" }, now) === "past";
  };
  return {
    coming: events.filter((e) => !over(e)).sort(byStart),
    past: events.filter(over).sort((a, b) => byStart(b, a)),
  };
}

const clock = (date) =>
  date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: date.getMinutes() ? "2-digit" : undefined,
  });

export function sameDay(a, b) {
  return a.toDateString() === b.toDateString();
}

export function dayName(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function timeRange(event) {
  const start = toDate(event.start_datetime);
  const end = toDate(event.end_datetime);
  if (!start) return "Time to be decided";
  if (!end) return clock(start);
  // an event that runs past midnight still reads as one evening
  if (sameDay(start, end) || end - start < 12 * HOUR)
    return `${clock(start)} to ${clock(end)}`;
  return `${clock(start)} to ${end.toLocaleDateString("en-US", {
    weekday: "short",
  })} ${clock(end)}`;
}

export function dayKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function startOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - d.getDay());
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function weekLabel(iso, now = new Date()) {
  const start = startOfWeek(toDate(iso) || now);
  const weeks = Math.round((start - startOfWeek(now)) / (7 * 24 * HOUR));
  if (weeks <= 0) return "This week";
  if (weeks === 1) return "Next week";
  return `Week of ${start.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  })}`;
}

export function going(event) {
  const count = event.participant_count;
  if (count == null) return null;
  if (event.limit) return `${count} of ${event.limit} going`;
  return `${count} going`;
}
