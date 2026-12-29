import { describe, expect, it } from "vitest";
import { eventState, going, splitEvents, timeRange, weekLabel } from "./events";

const now = new Date("2026-03-10T18:00"); // a Tuesday
const event = (start, end, more = {}) => ({
  start_datetime: start,
  end_datetime: end,
  status: "scheduled",
  ...more,
});

describe("eventState", () => {
  it("follows the clock", () => {
    expect(eventState(event("2026-03-10T19:00", "2026-03-10T21:00"), now)).toBe("upcoming");
    expect(eventState(event("2026-03-10T17:00", "2026-03-10T21:00"), now)).toBe("ongoing");
    expect(eventState(event("2026-03-10T12:00", "2026-03-10T14:00"), now)).toBe("past");
  });

  it("lets an executive's choice win", () => {
    const later = ["2026-03-12T19:00", "2026-03-12T21:00"];
    expect(eventState(event(...later, { status: "cancelled" }), now)).toBe("cancelled");
    expect(eventState(event(...later, { status: "completed" }), now)).toBe("past");
  });

  it("copes without an end time", () => {
    expect(eventState(event("2026-03-10T17:00", null), now)).toBe("ongoing");
    expect(eventState(event("2026-03-10T10:00", null), now)).toBe("past");
  });
});

it("lists what is next first and what just finished first", () => {
  const all = ["2026-03-01T10:00", "2026-04-01T10:00", "2026-03-08T10:00", "2026-03-11T10:00"];
  const { coming, past } = splitEvents(all.map((s) => event(s, null)), now);
  expect(coming.map((e) => e.start_datetime)).toEqual([all[3], all[1]]);
  expect(past.map((e) => e.start_datetime)).toEqual([all[2], all[0]]);
});

it("reads times the way people say them", () => {
  expect(timeRange(event("2026-03-10T18:30", "2026-03-10T21:00"))).toBe("6:30 PM to 9 PM");
  expect(timeRange(event("2026-03-10T21:00", "2026-03-11T02:00"))).toBe("9 PM to 2 AM");
  expect(timeRange(event("2026-03-10T09:00", "2026-03-11T09:00"))).toBe("9 AM to Wed 9 AM");
});

it("groups by week, across a clock change", () => {
  expect(weekLabel("2026-03-14T10:00", new Date("2026-03-04T10:00"))).toBe("Next week");
  expect(weekLabel("2026-03-14T10:00", now)).toBe("This week");
});

it("counts spots", () => {
  expect(going({ participant_count: 3, limit: 10 })).toBe("3 of 10 going");
  expect(going({ participant_count: 0 })).toBe("0 going");
  expect(going({})).toBeNull();
});
