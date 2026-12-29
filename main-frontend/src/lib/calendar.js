import { toDate } from "./events";

const stamp = (date) =>
  date.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
const clean = (text = "") =>
  text.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");

/* Downloads an .ics file, which every calendar app can open. */
export function saveToCalendar(event) {
  const start = toDate(event.start_datetime);
  const end = toDate(event.end_datetime) || new Date(+start + 3600000);
  const file = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//S.A.G.E.//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.uid}@sage`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${clean(event.name)}`,
    `LOCATION:${clean(event.location || "")}`,
    `DESCRIPTION:${clean(event.description || "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
  link.download = `${event.name.replace(/[^\w ]+/g, "").trim() || "event"}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
