import React, { useState } from "react";
import {
  Bookmark,
  Copy,
  Languages,
  NotebookPen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  copyText,
  formatDay,
  id,
  phrases,
  recordDay,
  today,
  togglePhrase,
} from "./studio";

export function Phrasebook({ data, change, toast }) {
  const [search, setSearch] = useState(""),
    [group, setGroup] = useState("All situations"),
    [savedOnly, setSavedOnly] = useState(false);
  const groups = ["All situations", ...new Set(phrases.map((p) => p.group))];
  const list = phrases.filter(
    (p) =>
      (!savedOnly || data.savedPhrases.includes(p.id)) &&
      (group === groups[0] || p.group === group) &&
      (p.en + " " + p.bm).toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Studio phrasebook</h1>
          <p>
            Useful English expressions with Bahasa Melayu translations for the
            front desk.
          </p>
        </div>
      </div>
      <div className="tabs">
        <button
          className={!savedOnly ? "selected" : ""}
          onClick={() => setSavedOnly(false)}
        >
          <Languages /> All phrases
        </button>
        <button
          className={savedOnly ? "selected" : ""}
          onClick={() => setSavedOnly(true)}
        >
          <Bookmark /> Saved <span>{data.savedPhrases.length}</span>
        </button>
      </div>
      <div className="filters">
        <div className="search">
          <Search />
          <input
            aria-label="Search phrases"
            placeholder="Search in English or Bahasa Melayu"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Phrase situation"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>
      <div className="phrase-grid">
        {list.map((p) => {
          const saved = data.savedPhrases.includes(p.id);
          return (
            <article className="panel phrase" key={p.id}>
              <div className="section-head">
                <span className="kicker">{p.group}</span>
                <button
                  className={"icon-btn " + (saved ? "is-saved" : "")}
                  aria-label={(saved ? "Unsave" : "Save") + " phrase: " + p.en}
                  aria-pressed={saved}
                  onClick={() => change((v) => togglePhrase(v, p.id))}
                >
                  <Bookmark fill={saved ? "currentColor" : "none"} />
                </button>
              </div>
              <h3>{p.en}</h3>
              <p lang="ms">{p.bm}</p>
              <button
                className="text-btn"
                onClick={async () => {
                  try {
                    await copyText(p.en);
                    toast("English phrase copied.");
                  } catch (e) {
                    toast(e.message);
                  }
                }}
              >
                <Copy /> Copy phrase
              </button>
            </article>
          );
        })}
      </div>
      {!list.length && (
        <div className="panel empty">
          <Bookmark />
          <h3>
            {savedOnly && !data.savedPhrases.length
              ? "No saved phrases yet"
              : "No matching phrases"}
          </h3>
          <p>
            {savedOnly && !data.savedPhrases.length
              ? "Select the bookmark beside a phrase to keep it here."
              : "Try another search or situation."}
          </p>
        </div>
      )}
    </>
  );
}
export function Notebook({ data, change, toast }) {
  const [note, setNote] = useState(""),
    [filter, setFilter] = useState("all");
  function save(e) {
    e.preventDefault();
    if (!note.trim()) return;
    const date = today();
    const entry = { id: id(), date, type: "manual", text: note.trim() };
    change((p) => ({
      ...p,
      streak: recordDay(p.streak, date),
      activityLog: [entry, ...p.activityLog].slice(0, 300),
    }));
    setNote("");
    toast("Note added.");
  }
  function remove(entry) {
    if (!window.confirm("Delete this note from your notebook?")) return;
    change((p) => ({
      ...p,
      activityLog: p.activityLog.filter((e) => e.id !== entry.id),
    }));
    toast("Note deleted.");
  }
  const entries = data.activityLog.filter(
    (e) => filter === "all" || e.type === filter,
  );
  return (
    <>
      <div className="page-title">
        <div>
          <h1>My notebook</h1>
          <p>Keep useful wording and a record of your English practice.</p>
        </div>
      </div>
      <form className="panel form-panel" onSubmit={save}>
        <h2>Add a learning note</h2>
        <label>
          Your note
          <textarea
            rows={3}
            maxLength={2500}
            value={note}
            placeholder="What would you like to remember at the studio?"
            onChange={(e) => setNote(e.target.value)}
            required
          />
        </label>
        <button className="btn" disabled={!note.trim()}>
          <Plus /> Save note
        </button>
      </form>
      <div className="panel spaced">
        <div className="section-head">
          <h2>Notebook entries</h2>
          <select
            className="compact"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter notebook entries"
          >
            <option value="all">All entries</option>
            <option value="manual">Notes</option>
            <option value="lesson">Lessons</option>
            <option value="review">Reviews</option>
          </select>
        </div>
        {entries.length ? (
          entries.map((e) => (
            <article key={e.id} className="entry">
              <span className="icon-tile lavender small">
                <NotebookPen />
              </span>
              <div>
                <small>{formatDay(e.date)}</small>
                <p>{e.text}</p>
              </div>
              {e.type === "manual" && (
                <button
                  className="icon-btn"
                  aria-label={"Delete note: " + e.text.slice(0, 60)}
                  onClick={() => remove(e)}
                >
                  <Trash2 />
                </button>
              )}
            </article>
          ))
        ) : (
          <p className="muted intro">
            Your saved notes and completed activities will appear here.
          </p>
        )}
      </div>
    </>
  );
}
