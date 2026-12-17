import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  FileText,
  Mail,
  PencilLine,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  audiences,
  templates,
  composeNotice,
  extraLessonCharge,
  fieldShown,
  fieldValues,
  formatRM,
  writingChecks,
} from "./noticeTemplates";
import { copyText, formatDay, id, today } from "./studio";
import { requestWritingHelp } from "./supabaseClient";

export default function Announcements({
  data,
  change,
  signedIn,
  toast,
  newRequested,
  onDirtyChange,
}) {
  const [tab, setTab] = useState("compose");
  const [type, setType] = useState("reschedule");
  const [audience, setAudience] = useState(audiences[0]);
  const [fields, setFields] = useState({});
  const [draft, setDraft] = useState(null);
  const [recordId, setRecordId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [detailsChanged, setDetailsChanged] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  const version = useRef(0);
  const resultTitle = useRef(null);
  const template = templates.find((t) => t.id === type);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const mayDiscard = () =>
    !dirty ||
    window.confirm("Discard the unsaved changes to this announcement?");
  function reset() {
    if (!mayDiscard()) return;
    version.current++;
    setBusy(false);
    setDirty(false);
    setDetailsChanged(false);
    setDraft(null);
    setRecordId(null);
    setFields({});
    setError("");
    setTab("compose");
  }
  useEffect(() => {
    if (newRequested) reset();
  }, [newRequested]);
  function generate(event) {
    event.preventDefault();
    if (
      draft &&
      !window.confirm(
        "Replace the current draft with a new version from these details?",
      )
    )
      return;
    try {
      const next = composeNotice(type, audience, fields);
      version.current++;
      setDraft(next);
      setDetailsChanged(false);
      setDirty(true);
      setError("");
      requestAnimationFrame(() => resultTitle.current?.focus());
    } catch (e) {
      setError(e.message);
    }
  }
  function edit(notice) {
    if (!mayDiscard()) return;
    version.current++;
    setBusy(false);
    setRecordId(notice.id);
    setDraft({ title: notice.title || "", body: notice.body || "" });
    setType(notice.template || "general");
    setFields(
      notice.fields || {
        subject: notice.title || "",
        message: notice.body || "",
      },
    );
    setAudience(notice.audience || audiences[0]);
    setError("");
    setDirty(false);
    setDetailsChanged(false);
    setTab("compose");
  }
  function save() {
    if (!draft?.title.trim() || !draft.body.trim()) return;
    const now = today(),
      key = recordId || id();
    const item = {
      id: key,
      title: draft.title.trim(),
      body: draft.body.trim(),
      template: type,
      audience,
      fields,
      updatedAt: now,
    };
    change((old) => {
      const exists = old.notices.some((n) => n.id === key);
      const notices = exists
        ? old.notices.map((n) => (n.id === key ? { ...n, ...item } : n))
        : [{ ...item, date: now, keyPhrases: [] }, ...old.notices];
      return { ...old, notices };
    });
    setRecordId(key);
    setDirty(false);
    toast("Announcement added to saved drafts.");
  }
  function remove(notice) {
    if (
      !window.confirm(
        "Delete “" +
          (notice.title || "Untitled announcement") +
          "” from your saved drafts?",
      )
    )
      return;
    change((old) => ({
      ...old,
      notices: old.notices.filter((n) => n.id !== notice.id),
    }));
    if (recordId === notice.id) {
      version.current++;
      setDraft(null);
      setRecordId(null);
      setDirty(false);
      setFields({});
      setBusy(false);
    }
    toast("Draft deleted.");
  }
  async function polish() {
    const token = ++version.current;
    setBusy(true);
    setError("");
    try {
      const next = await requestWritingHelp("polish", {
        title: draft.title,
        body: draft.body,
      });
      if (version.current === token) {
        setDraft(next);
        setDirty(true);
        toast("Wording refined. Review the details before sharing.");
      }
    } catch (e) {
      if (version.current === token) setError(e.message);
    } finally {
      if (version.current === token) setBusy(false);
    }
  }
  async function copy(item) {
    try {
      await copyText(item.title + "\n\n" + item.body);
      toast("Announcement copied.");
    } catch (e) {
      setError(e.message);
    }
  }
  function markDetails() {
    setDirty(true);
    setDetailsChanged(!!draft);
    setError("");
  }
  function setDetails(fn) {
    setFields(fn);
    markDetails();
  }
  const values = fieldValues(template, fields);
  let charge = null,
    chargeError = "";
  if (type === "extra") {
    try {
      charge = extraLessonCharge(values);
    } catch (e) {
      chargeError = e.message;
    }
  }
  const checks = draft ? writingChecks(draft.body) : [];
  const originalPhrases =
    data.notices.find((n) => n.id === recordId)?.keyPhrases || [];
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Announcement writer</h1>
          <p>Prepare clear, formal messages for your studio community.</p>
        </div>
      </div>
      <div className="tabs">
        <button
          className={tab === "compose" ? "selected" : ""}
          onClick={() => setTab("compose")}
        >
          <PencilLine /> Compose
        </button>
        <button
          className={tab === "saved" ? "selected" : ""}
          onClick={() => setTab("saved")}
        >
          <BookOpen /> Saved drafts <span>{data.notices.length}</span>
        </button>
      </div>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {tab === "saved" ? (
        <div className="panel">
          <div className="section-head">
            <h2>Saved announcements</h2>
            <button className="text-btn" onClick={reset}>
              <Plus /> New draft
            </button>
          </div>
          {!data.notices.length ? (
            <div className="empty">
              <Mail />
              <h3>Your saved drafts will appear here</h3>
              <p>Choose a template and save your first announcement.</p>
              <button className="btn" onClick={() => setTab("compose")}>
                Write an announcement <ArrowRight />
              </button>
            </div>
          ) : (
            data.notices.map((n) => (
              <article className="draft-row" key={n.id}>
                <div>
                  <span className="meta">
                    {formatDay(n.updatedAt || n.date)}
                  </span>
                  <h3>{n.title || "Untitled announcement"}</h3>
                  <p>
                    {(n.body || "")
                      .split("\n")
                      .filter(Boolean)
                      .slice(0, 2)
                      .join(" ")}
                  </p>
                </div>
                <div className="actions">
                  <button
                    className="icon-btn"
                    aria-label={"Edit " + n.title}
                    onClick={() => edit(n)}
                  >
                    <PencilLine />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={"Copy " + n.title}
                    onClick={() => copy(n)}
                  >
                    <Copy />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={"Delete " + n.title}
                    onClick={() => remove(n)}
                  >
                    <Trash2 />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <div className="writer-grid">
          <form className="panel form-panel" onSubmit={generate}>
            <div className="section-head">
              <h2>Studio details</h2>
              <span className="icon-tile sky small">
                <FileText />
              </span>
            </div>
            <label>
              Announcement type
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  markDetails();
                }}
              >
                {templates.map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Audience
              <select
                value={audience}
                onChange={(e) => {
                  setAudience(e.target.value);
                  markDetails();
                }}
              >
                {audiences.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            {template.fields
              .filter((field) => fieldShown(field, values))
              .map(([key, label, input, placeholder, optional, opts = {}]) => (
                <label key={key}>
                  {label}
                  {input === "select" ? (
                    <select
                      value={values[key] || opts.choices[0][0]}
                      onChange={(e) =>
                        setDetails({ ...fields, [key]: e.target.value })
                      }
                    >
                      {opts.choices.map(([value, text]) => (
                        <option value={value} key={value}>
                          {text}
                        </option>
                      ))}
                    </select>
                  ) : input === "textarea" ? (
                    <textarea
                      required={!optional}
                      rows={4}
                      maxLength={3500}
                      value={fields[key] || ""}
                      placeholder={placeholder}
                      onChange={(e) =>
                        setDetails({ ...fields, [key]: e.target.value })
                      }
                    />
                  ) : (
                    <input
                      type={input}
                      required={!optional}
                      placeholder={placeholder}
                      maxLength={150}
                      min={input === "number" ? opts.min || "0.01" : undefined}
                      max={opts.max}
                      step={
                        input === "number" ? opts.step || "0.01" : undefined
                      }
                      value={fields[key] ?? template.defaults?.[key] ?? ""}
                      onChange={(e) =>
                        setDetails({ ...fields, [key]: e.target.value })
                      }
                    />
                  )}
                </label>
              ))}
            {type === "extra" && (
              <div className="fee-calc" aria-live="polite">
                <h3>Extra lesson calculator</h3>
                {charge ? (
                  <dl>
                    <div>
                      <dt>Monthly tuition fee</dt>
                      <dd>{formatRM(charge.monthlySen)}</dd>
                    </div>
                    <div>
                      <dt>
                        ÷ {charge.weeks} {charge.weeks === 1 ? "week" : "weeks"}
                      </dt>
                      <dd>{formatRM(charge.weeklySen)}</dd>
                    </div>
                    <div>
                      <dt>Less {charge.discount}%</dt>
                      <dd>−{formatRM(charge.discountSen)}</dd>
                    </div>
                    <div>
                      <dt>Per extra lesson</dt>
                      <dd>{formatRM(charge.rateSen)}</dd>
                    </div>
                    <div className="total">
                      <dt>
                        Total for {charge.lessons} extra{" "}
                        {charge.lessons === 1 ? "lesson" : "lessons"}
                      </dt>
                      <dd>{formatRM(charge.totalSen)}</dd>
                    </div>
                  </dl>
                ) : (
                  <p>{chargeError}</p>
                )}
              </div>
            )}
            <button className="btn" disabled={busy}>
              <PencilLine /> {draft ? "Regenerate draft" : "Generate draft"}
            </button>
          </form>
          <section className="panel paper">
            <div className="section-head">
              <h2>Your announcement</h2>
              {draft && (
                <button className="text-btn" onClick={reset}>
                  <Plus /> New
                </button>
              )}
            </div>
            {!draft ? (
              <div className="empty">
                <span className="icon-tile peach">
                  <Mail />
                </span>
                <h3>Ready for your studio details</h3>
                <p>
                  Generate a draft, then edit the wording before copying or
                  saving it.
                </p>
              </div>
            ) : (
              <div className="form-panel">
                {detailsChanged && (
                  <p className="alert" role="status">
                    Your studio details have changed. Regenerate the draft to
                    apply them.
                  </p>
                )}
                <label>
                  Title
                  <input
                    ref={resultTitle}
                    value={draft.title}
                    disabled={busy}
                    maxLength={250}
                    onChange={(e) => {
                      setDraft({ ...draft, title: e.target.value });
                      setDirty(true);
                    }}
                  />
                </label>
                <label>
                  Message
                  <textarea
                    rows={12}
                    value={draft.body}
                    disabled={busy}
                    maxLength={6000}
                    onChange={(e) => {
                      setDraft({ ...draft, body: e.target.value });
                      setDirty(true);
                    }}
                  />
                </label>
                <div className="actions">
                  <button
                    className="btn"
                    onClick={save}
                    disabled={
                      busy ||
                      detailsChanged ||
                      !draft.title.trim() ||
                      !draft.body.trim() ||
                      (!dirty && !!recordId)
                    }
                  >
                    {!dirty && recordId ? <Check /> : <Save />}
                    {!dirty && recordId ? "Saved" : "Save draft"}
                  </button>
                  <button
                    className="btn secondary"
                    disabled={detailsChanged || !draft.body.trim()}
                    onClick={() => copy(draft)}
                  >
                    <Copy /> Copy
                  </button>
                </div>
                <details
                  className="writing-checks"
                  open={checks.length ? true : undefined}
                >
                  <summary>
                    Writing checks
                    {checks.length ? " (" + checks.length + ")" : ""}
                  </summary>
                  {checks.length ? (
                    checks.map((c) => (
                      <div className="suggestion" key={c.index}>
                        <div>
                          <b>
                            {c.before} → {c.after}
                          </b>
                          <p>{c.reason}</p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          className="text-btn"
                          onClick={() => {
                            setDraft({
                              ...draft,
                              body:
                                draft.body.slice(0, c.index) +
                                c.after +
                                draft.body.slice(c.index + c.before.length),
                            });
                            setDirty(true);
                          }}
                        >
                          Apply
                        </button>
                      </div>
                    ))
                  ) : (
                    <p>
                      Review names, dates, times and amounts against your studio
                      records before sharing.
                    </p>
                  )}
                </details>
                {originalPhrases.length > 0 && (
                  <details>
                    <summary>Phrases from the original draft</summary>
                    {originalPhrases.map((phrase, i) => (
                      <p key={i}>
                        {phrase.en}
                        <br />
                        <span lang="zh">{phrase.zh}</span>
                      </p>
                    ))}
                  </details>
                )}
                {signedIn && (
                  <button
                    className="text-btn"
                    title="Send this draft to Anthropic for wording suggestions"
                    disabled={busy || detailsChanged || !draft.body.trim()}
                    onClick={polish}
                  >
                    <Sparkles />
                    {busy ? "Refining wording…" : "Refine wording with AI"}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
