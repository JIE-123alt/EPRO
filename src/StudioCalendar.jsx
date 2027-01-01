import React, { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Feather,
  List,
  PencilLine,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  checkEvent,
  dayInfo,
  formatMonth,
  formatRange,
  holidaysKnown,
  kinds,
  monthWeeks,
  publicHolidays,
  shiftMonth,
  studioEvents,
  unplannedHolidays,
  upcoming,
} from "./calendar";
import { formatDay, id, today } from "./studio";

const blank = { title: "", start: "", end: "", kind: "closed" };
const canWrite = (e) => e.kind === "closed" || e.kind === "break";

function KindTag({ kind }) {
  return (
    <span className={"cal-tag " + kind}>
      {kinds[kind]?.label || "Public holiday"}
    </span>
  );
}

// The next few dates, for the overview page.
export function ComingUp({ data }) {
  const items = upcoming(studioEvents(data), today(), 4);
  if (!items.length) return null;
  return (
    <section className="panel coming-up">
      <div className="section-head">
        <div className="section-name">
          <CalendarDays />
          <h2>Coming up</h2>
        </div>
        <a className="text-btn" href="#/calendar">
          Open calendar <ArrowRight />
        </a>
      </div>
      <ul>
        {items.map((e) => (
          <li key={e.id}>
            <span className={"cal-date " + e.kind}>
              <b>{formatDay(e.start, { day: "numeric" })}</b>
              {formatDay(e.start, { month: "short" })}
            </span>
            <div>
              <b>{e.title}</b>
              <small>{formatRange(e.start, e.end)}</small>
            </div>
            <KindTag kind={e.kind} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function StudioCalendar({ data, change, toast }) {
  const now = today();
  const [tab, setTab] = useState("month");
  const [month, setMonth] = useState(now.slice(0, 7));
  const [selected, setSelected] = useState(now);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const events = studioEvents(data);
  const unplanned = unplannedHolidays(events).filter((h) => h.date >= now);
  const day = dayInfo(events, selected);
  const inMonth = events.filter(
    (e) => e.start.slice(0, 7) <= month && e.end.slice(0, 7) >= month,
  );
  const monthHolidays = publicHolidays.filter((h) => h.date.startsWith(month));

  // The first edit copies the built-in calendar into the workspace.
  const update = (fn) =>
    change((old) => ({ ...old, calendar: fn(studioEvents(old)) }));

  function goTo(next) {
    setMonth(next);
    setSelected(now.startsWith(next) ? now : next + "-01");
  }
  function closeForm() {
    setForm(blank);
    setEditing(null);
    setError("");
  }
  function submit(event) {
    event.preventDefault();
    try {
      const entry = checkEvent(form);
      const key = editing || id();
      update((list) =>
        list.some((e) => e.id === key)
          ? list.map((e) =>
              e.id !== key
                ? e
                : e.start === entry.start && e.end === entry.end
                  ? { ...e, ...entry }
                  : { ...entry, id: key },
            )
          : [...list, { ...entry, id: key }],
      );
      toast(editing ? "Calendar entry updated." : "Added to the calendar.");
      closeForm();
    } catch (e) {
      setError(e.message);
    }
  }
  function edit(e) {
    setForm({ title: e.title, start: e.start, end: e.end, kind: e.kind });
    setEditing(e.id);
    setError("");
    setTab("list");
    requestAnimationFrame(() =>
      document.getElementById("calendar-title")?.focus(),
    );
  }
  function remove(e) {
    if (!window.confirm("Remove “" + e.title + "” from the studio calendar?"))
      return;
    update((list) => list.filter((x) => x.id !== e.id));
    if (editing === e.id) closeForm();
    toast("Calendar entry removed.");
  }
  function decide(holiday, kind) {
    const title = holiday.title.replace(/ \(replacement holiday\)$/, "");
    update((list) => [
      ...list,
      { id: id(), title, start: holiday.date, end: holiday.date, kind },
    ]);
    toast(
      formatRange(holiday.date) + ": " + kinds[kind].label.toLowerCase() + ".",
    );
  }

  const row = (e) => (
    <article className="draft-row cal-row" key={e.id}>
      <div>
        <span className="meta">{formatRange(e.start, e.end)}</span>
        <h3>
          {e.title} <KindTag kind={e.kind} />
        </h3>
        {e.note && <p>{e.note}</p>}
      </div>
      <div className="actions">
        {canWrite(e) && (
          <a
            className="icon-btn"
            title="Write a closure notice"
            aria-label={"Write a closure notice for " + e.title}
            href={"#/announcements/calendar-" + e.id}
          >
            <Feather />
          </a>
        )}
        <button
          className="icon-btn"
          aria-label={"Edit " + e.title}
          onClick={() => edit(e)}
        >
          <PencilLine />
        </button>
        <button
          className="icon-btn"
          aria-label={"Remove " + e.title}
          onClick={() => remove(e)}
        >
          <Trash2 />
        </button>
      </div>
    </article>
  );

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Studio calendar</h1>
          <p>Studio closures, term breaks and Penang public holidays.</p>
        </div>
      </div>
      {unplanned.length > 0 && (
        <section className="panel cal-check">
          <h2>Please decide</h2>
          <p className="muted">
            {unplanned.length === 1
              ? "This public holiday is"
              : "These public holidays are"}{" "}
            not on your studio calendar yet.
          </p>
          {unplanned.map((h) => (
            <div key={h.date}>
              <span>
                <b>{formatRange(h.date)}</b> {h.title}
              </span>
              <div className="actions">
                <button
                  className="btn secondary"
                  onClick={() => decide(h, "closed")}
                >
                  Studio closed
                </button>
                <button
                  className="btn secondary"
                  onClick={() => decide(h, "open")}
                >
                  Class as usual
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      <div className="tabs">
        <button
          className={tab === "month" ? "selected" : ""}
          onClick={() => setTab("month")}
        >
          <CalendarDays /> Month
        </button>
        <button
          className={tab === "list" ? "selected" : ""}
          onClick={() => setTab("list")}
        >
          <List /> All dates <span>{events.length}</span>
        </button>
      </div>
      {tab === "month" ? (
        <div className="cal-layout">
          <section className="panel">
            <div className="section-head">
              <h2 aria-live="polite">{formatMonth(month)}</h2>
              <div className="actions">
                <button
                  className="icon-btn"
                  aria-label="Previous month"
                  onClick={() => goTo(shiftMonth(month, -1))}
                >
                  <ChevronLeft />
                </button>
                <button
                  className="text-btn"
                  onClick={() => goTo(now.slice(0, 7))}
                >
                  Today
                </button>
                <button
                  className="icon-btn"
                  aria-label="Next month"
                  onClick={() => goTo(shiftMonth(month, 1))}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            <div className="cal-grid">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <span className="cal-head" key={d}>
                  {d}
                </span>
              ))}
              {monthWeeks(month)
                .flat()
                .map((date) => {
                  if (!date.startsWith(month)) return <span key={date} />;
                  const info = dayInfo(events, date);
                  const kind =
                    info.closure?.kind ||
                    info.studio.find((e) => e.kind === "open")?.kind ||
                    (info.unplanned.length ? "holiday" : "") ||
                    info.studio[0]?.kind ||
                    "";
                  const names = [
                    ...info.studio.map(
                      (e) => e.title + " (" + kinds[e.kind].label + ")",
                    ),
                    ...info.unplanned.map(
                      (h) => h.title + " (Public holiday)",
                    ),
                  ];
                  return (
                    <button
                      key={date}
                      className={
                        "cal-day " + kind + (date === now ? " today" : "")
                      }
                      aria-pressed={date === selected}
                      aria-label={[formatRange(date), ...names].join(", ")}
                      title={names.join("\n") || undefined}
                      onClick={() => setSelected(date)}
                    >
                      {Number(date.slice(8))}
                      {info.holidays.length > 0 && <i />}
                    </button>
                  );
                })}
            </div>
            <div className="cal-legend">
              {["closed", "break", "open"].map((k) => (
                <KindTag kind={k} key={k} />
              ))}
              <span>
                <i /> Public holiday
              </span>
            </div>
          </section>
          <section className="panel">
            <h2>{formatRange(selected)}</h2>
            <p className="muted">
              {day.closure
                ? "No classes: " + day.closure.title + "."
                : day.unplanned.length
                  ? "Public holiday: " +
                    day.unplanned[0].title +
                    ". Not on the studio calendar yet."
                  : "Classes run as usual."}
            </p>
            {inMonth.map(row)}
            {monthHolidays.length > 0 && (
              <div className="cal-holidays">
                <h3>Public holidays in Penang</h3>
                {monthHolidays.map((h) => (
                  <p key={h.date}>
                    <b>{formatRange(h.date)}</b> {h.title}
                  </p>
                ))}
              </div>
            )}
            {!inMonth.length && !monthHolidays.length && (
              <p className="muted">
                No closures or public holidays listed for this month.
              </p>
            )}
            {!holidaysKnown(month) && (
              <p className="cal-hint">
                Public holidays are included for 2027. Add dates for other
                years under All dates.
              </p>
            )}
          </section>
        </div>
      ) : (
        <div className="cal-layout list">
          <section className="panel">
            <div className="section-head">
              <h2>All dates</h2>
              {data.calendar && (
                <button
                  className="text-btn"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Replace your changes with the original 2027 studio calendar?",
                      )
                    ) {
                      change((old) => ({ ...old, calendar: null }));
                      closeForm();
                      toast("Original 2027 calendar restored.");
                    }
                  }}
                >
                  Restore original
                </button>
              )}
            </div>
            {events.length ? (
              events.map(row)
            ) : (
              <p className="muted">No dates yet. Add the first one.</p>
            )}
          </section>
          <form className="panel form-panel" onSubmit={submit}>
            <div className="section-head">
              <h2>{editing ? "Edit date" : "Add a date"}</h2>
            </div>
            {error && (
              <p className="alert" role="alert">
                {error}
              </p>
            )}
            <label>
              Name
              <input
                id="calendar-title"
                required
                maxLength={120}
                placeholder="e.g. RAD exam week"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label>
              First day
              <input
                type="date"
                required
                value={form.start}
                onChange={(e) => setForm({ ...form, start: e.target.value })}
              />
            </label>
            <label>
              Last day (optional)
              <input
                type="date"
                min={form.start || undefined}
                value={form.end}
                onChange={(e) => setForm({ ...form, end: e.target.value })}
              />
            </label>
            <label>
              Classes
              <select
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value })}
              >
                {Object.entries(kinds).map(([key, k]) => (
                  <option value={key} key={key}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="actions">
              <button className="btn">
                {editing ? <Save /> : <Plus />}
                {editing ? "Save changes" : "Add date"}
              </button>
              {editing && (
                <button
                  type="button"
                  className="btn secondary"
                  onClick={closeForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </>
  );
}
