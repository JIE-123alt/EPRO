import test from "node:test";
import assert from "node:assert/strict";
import {
  checkEvent,
  closurePreset,
  countClasses,
  dayInfo,
  formatRange,
  monthWeeks,
  publicHolidays,
  studioCalendar,
  studioEvents,
  unplannedHolidays,
  upcoming,
} from "../src/calendar.js";
import { composeNotice } from "../src/noticeTemplates.js";
import { normalise } from "../src/studio.js";

test("calendar entries are well formed and in 2027", () => {
  for (const e of [
    ...studioCalendar,
    ...publicHolidays.map((h) => ({ start: h.date, end: h.date })),
  ]) {
    assert.match(e.start, /^2027-\d{2}-\d{2}$/);
    assert.ok(e.start <= e.end);
  }
  assert.equal(
    new Set(studioCalendar.map((e) => e.id)).size,
    studioCalendar.length,
  );
});

test("weekdays come from the dates, not the flyer", () => {
  assert.equal(formatRange("2027-01-01"), "Fri, 1 Jan 2027");
  assert.equal(formatRange("2027-08-31"), "Tue, 31 Aug 2027");
  assert.equal(
    formatRange("2027-02-05", "2027-02-11"),
    "Fri, 5 Feb – Thu, 11 Feb 2027",
  );
  assert.equal(
    formatRange("2026-12-24", "2027-01-03"),
    "Thu, 24 Dec 2026 – Sun, 3 Jan 2027",
  );
});

test("lesson counts skip closures and breaks but keep class-as-usual holidays", () => {
  const events = studioEvents({});
  const jan = countClasses(events, "2027-01", 6); // Saturdays
  assert.deepEqual(jan.held, [
    "2027-01-09",
    "2027-01-16",
    "2027-01-23",
    "2027-01-30",
  ]);
  assert.equal(jan.skipped[0].date, "2027-01-02");
  const janFri = countClasses(events, "2027-01", 5);
  assert.ok(janFri.held.includes("2027-01-22")); // Thaipusam: class as usual
  assert.equal(countClasses(events, "2027-02", 5).held.length, 3); // CNY Friday off
  const june = countClasses(events, "2027-06", 2); // Tuesdays
  assert.deepEqual(
    june.skipped.map((s) => s.date),
    ["2027-06-01"],
  );
  assert.deepEqual(
    june.holidays.map((h) => h.date),
    ["2027-06-08"],
  );
  assert.throws(() => countClasses(events, "", 1));
});

test("public holidays missing from the studio calendar are flagged", () => {
  const events = studioEvents({});
  assert.deepEqual(
    unplannedHolidays(events).map((h) => h.date),
    ["2027-06-08", "2027-08-16"],
  );
  const marked = [
    ...events,
    {
      id: "x",
      start: "2027-06-08",
      end: "2027-06-08",
      title: "Awal Muharram",
      kind: "open",
    },
  ];
  assert.deepEqual(
    unplannedHolidays(marked).map((h) => h.date),
    ["2027-08-16"],
  );
  assert.equal(
    dayInfo(events, "2027-03-10").closure.title,
    "Hari Raya Aidilfitri",
  );
  assert.equal(dayInfo(events, "2027-06-07").closure.kind, "closed");
});

test("upcoming lists studio entries and unplanned holidays in order", () => {
  const events = studioEvents({});
  assert.deepEqual(
    upcoming(events, "2027-01-02", 3).map((e) => e.title),
    ["Year-end break", "Classes resume", "Thaipusam"],
  );
  assert.equal(upcoming(events, "2027-06-08", 1)[0].kind, "holiday");
});

test("closure notices resume on the first day with classes", () => {
  const events = studioEvents({});
  const resume = (title) =>
    closurePreset(events.find((e) => e.title === title), events).resume;
  assert.equal(resume("New Year"), "2027-01-04"); // the break runs to 3 January
  assert.equal(resume("National Day"), "2027-09-06"); // inside the term break
  const cny = studioCalendar.find((e) => e.title === "Chinese New Year");
  assert.deepEqual(closurePreset(cny, events), {
    occasion: "Chinese New Year",
    date: "2027-02-05",
    resume: "2027-02-12",
  });
});

test("breaks are not announced as observances", () => {
  const notice = composeNotice("closure", "Parents and guardians", {
    occasion: "Mid-term break",
    date: "2027-06-01",
    resume: "2027-06-08",
  });
  assert.equal(notice.title, "Studio closure for the mid-term break");
  assert.ok(
    notice.body.includes(
      "The studio will be closed for the mid-term break from 1 June 2027. Classes will resume on 8 June 2027.",
    ),
  );
});

test("month grids start on Monday and cover the month", () => {
  const weeks = monthWeeks("2027-01");
  assert.equal(weeks[0][0], "2026-12-28");
  assert.equal(weeks.at(-1).at(-1), "2027-01-31");
  assert.equal(monthWeeks("2027-02").length, 4);
  assert.equal(monthWeeks("2027-05").length, 6);
});

test("new entries are checked, and saved calendars survive normalising", () => {
  assert.throws(() =>
    checkEvent({ title: " ", start: "2027-01-01", kind: "closed" }),
  );
  assert.throws(() =>
    checkEvent({
      title: "Trip",
      start: "2027-01-05",
      end: "2027-01-04",
      kind: "closed",
    }),
  );
  assert.deepEqual(
    checkEvent({ title: " Trip ", start: "2027-01-05", kind: "break" }),
    {
      title: "Trip",
      start: "2027-01-05",
      end: "2027-01-05",
      kind: "break",
    },
  );
  assert.equal(normalise({}).calendar, null);
  assert.equal(normalise({ calendar: "bad" }).calendar, null);
  assert.equal(normalise({ calendar: [] }).calendar.length, 0);
});
