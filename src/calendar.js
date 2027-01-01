import { dayAfter, formatDay } from "./studio.js";

// What a studio calendar entry means for classes.
export const kinds = {
  closed: { label: "Studio closed", colour: "rose" },
  break: { label: "Studio break", colour: "lavender" },
  open: { label: "Class as usual", colour: "sky" },
  note: { label: "Studio note", colour: "sage" },
};
const stops = (e) => e.kind === "closed" || e.kind === "break";

// The studio's own 2027 annual calendar. Weekdays are worked out from the
// dates, so they are always right. The administrator can edit this list in
// the app; edits are saved in the workspace as data.calendar.
export const studioCalendar = [
  [
    "2027-01-01",
    "2027-01-03",
    "Year-end break",
    "break",
    "Classes resume on Monday, 4 January 2027.",
  ],
  ["2027-01-04", "2027-01-04", "Classes resume", "note"],
  ["2027-01-01", "2027-01-01", "New Year", "closed"],
  ["2027-01-22", "2027-01-22", "Thaipusam", "open"],
  ["2027-02-05", "2027-02-11", "Chinese New Year", "closed"],
  ["2027-02-24", "2027-02-24", "Nuzul Al-Quran", "open"],
  ["2027-03-08", "2027-03-12", "Hari Raya Aidilfitri", "closed"],
  ["2027-05-01", "2027-05-01", "Labour Day", "closed"],
  ["2027-05-17", "2027-05-18", "Hari Raya Haji", "closed"],
  ["2027-05-20", "2027-05-20", "Wesak Day", "open"],
  ["2027-06-01", "2027-06-07", "Mid-term break", "break"],
  [
    "2027-06-07",
    "2027-06-07",
    "Birthday of the Yang di-Pertuan Agong",
    "closed",
  ],
  ["2027-07-07", "2027-07-07", "George Town World Heritage City Day", "closed"],
  ["2027-07-10", "2027-07-10", "Penang Governor’s Birthday", "closed"],
  ["2027-08-15", "2027-08-15", "Prophet Muhammad’s Birthday", "closed"],
  ["2027-08-30", "2027-09-05", "Second term break", "break"],
  ["2027-08-31", "2027-08-31", "National Day", "closed"],
  ["2027-09-16", "2027-09-16", "Malaysia Day", "closed"],
  ["2027-10-28", "2027-10-28", "Deepavali", "closed"],
  ["2027-12-24", "2027-12-31", "Year-end break", "break"],
].map(([start, end, title, kind, note]) => ({
  id: "studio-" + start + "-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  start,
  end,
  title,
  kind,
  ...(note ? { note } : {}),
}));

// Malaysian public holidays observed in Penang in 2027, including replacement
// days, from publicholidays.com.my (citing kabinet.gov.my) and cross-checked
// with officeholidays.com. Check the state's official list for late changes.
export const publicHolidays = [
  ["2027-01-01", "New Year’s Day"],
  ["2027-01-22", "Thaipusam"],
  ["2027-02-06", "Chinese New Year"],
  ["2027-02-07", "Chinese New Year (second day)"],
  ["2027-02-08", "Chinese New Year (replacement holiday)"],
  ["2027-02-24", "Nuzul Al-Quran"],
  ["2027-03-10", "Hari Raya Aidilfitri"],
  ["2027-03-11", "Hari Raya Aidilfitri (second day)"],
  ["2027-05-01", "Labour Day"],
  ["2027-05-17", "Hari Raya Haji"],
  ["2027-05-20", "Wesak Day"],
  ["2027-06-06", "Awal Muharram"],
  ["2027-06-07", "Birthday of the Yang di-Pertuan Agong"],
  ["2027-06-08", "Awal Muharram (replacement holiday)"],
  ["2027-07-07", "George Town World Heritage City Day"],
  ["2027-07-10", "Penang Governor’s Birthday"],
  ["2027-08-15", "Prophet Muhammad’s Birthday"],
  ["2027-08-16", "Prophet Muhammad’s Birthday (replacement holiday)"],
  ["2027-08-31", "National Day"],
  ["2027-09-16", "Malaysia Day"],
  ["2027-10-28", "Deepavali"],
  ["2027-12-25", "Christmas Day"],
].map(([date, title]) => ({ date, title }));

export const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
export const weekdayOf = (date) => new Date(date + "T12:00:00Z").getUTCDay();
const byStart = (a, b) =>
  a.start.localeCompare(b.start) || a.end.localeCompare(b.end);

export function studioEvents(data) {
  const list = Array.isArray(data?.calendar) ? data.calendar : studioCalendar;
  return [...list].sort(byStart);
}
export const covers = (event, date) =>
  event.start <= date && date <= (event.end || event.start);

// Whether public holidays are included for the year of a month or date.
export const holidaysKnown = (date) =>
  publicHolidays.some((h) => h.date.slice(0, 4) === date.slice(0, 4));

// Everything the calendar knows about one day.
export function dayInfo(events, date) {
  const studio = events.filter((e) => covers(e, date));
  const holidays = publicHolidays.filter((h) => h.date === date);
  const closure = studio.find((e) => e.kind === "closed") || studio.find(stops);
  const decided = studio.some((e) => e.kind !== "note");
  return {
    date,
    studio,
    holidays,
    closure,
    // A public holiday that the studio calendar says nothing about.
    unplanned: decided ? [] : holidays,
  };
}

// Public holidays that the studio has not yet marked as closed, a break or
// class as usual.
export function unplannedHolidays(events) {
  return publicHolidays.filter((h) => dayInfo(events, h.date).unplanned.length);
}

// Lessons on one weekday in a month, leaving out studio closures and breaks.
export function countClasses(events, month, weekday) {
  if (!/^\d{4}-\d{2}$/.test(month)) throw new Error("Choose a month.");
  const held = [],
    skipped = [],
    holidays = [];
  for (
    let date = month + "-01";
    date.startsWith(month);
    date = dayAfter(date, 1)
  ) {
    if (weekdayOf(date) !== Number(weekday)) continue;
    const info = dayInfo(events, date);
    if (info.closure) skipped.push({ date, event: info.closure });
    else {
      held.push(date);
      if (info.unplanned.length)
        holidays.push({ date, holiday: info.unplanned[0] });
    }
  }
  return { held, skipped, holidays };
}

// Studio entries and unplanned public holidays from a date onwards.
export function upcoming(events, from, limit = 4) {
  const studio = events
    .filter((e) => (e.end || e.start) >= from)
    .map((e) => ({ ...e, source: "studio" }));
  const unplanned = unplannedHolidays(events)
    .filter((h) => h.date >= from)
    .map((h) => ({
      id: "holiday-" + h.date,
      start: h.date,
      end: h.date,
      title: h.title,
      kind: "holiday",
      source: "holiday",
    }));
  return [...studio, ...unplanned].sort(byStart).slice(0, limit);
}

// Weeks (Monday first) covering a month, as ISO dates.
export function monthWeeks(month) {
  let date = month + "-01";
  date = dayAfter(date, -((weekdayOf(date) + 6) % 7));
  const weeks = [];
  while (weeks.length < 6 && (weeks.length === 0 || date.startsWith(month))) {
    const week = [];
    for (let i = 0; i < 7; i++, date = dayAfter(date, 1)) week.push(date);
    weeks.push(week);
  }
  return weeks;
}
export function shiftMonth(month, by) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}
export const formatMonth = (month) =>
  formatDay(month + "-01", { month: "long", year: "numeric" });

export function formatRange(start, end = start) {
  const day = (d, year) =>
    formatDay(d, { weekday: "short" }) +
    ", " +
    formatDay(d, { day: "numeric", month: "short" }) +
    (year ? " " + d.slice(0, 4) : "");
  return end === start
    ? day(start, true)
    : day(start, start.slice(0, 4) !== end.slice(0, 4)) +
        " – " +
        day(end, true);
}

// Details for the holiday closure announcement template. Classes resume on the
// first day that no other closure or break covers.
export function closurePreset(event, events) {
  let resume = dayAfter(event.end, 1);
  while (dayInfo(events, resume).closure) resume = dayAfter(resume, 1);
  return { occasion: event.title, date: event.start, resume };
}

export function checkEvent({ title, start, end, kind }) {
  const clean = String(title || "").trim();
  if (!clean) throw new Error("Enter a name for the calendar entry.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start || ""))
    throw new Error("Choose the first day.");
  const last = end || start;
  if (last < start)
    throw new Error("The last day cannot be before the first day.");
  if (!kinds[kind]) throw new Error("Choose what happens to classes.");
  return { title: clean.slice(0, 120), start, end: last, kind };
}
