import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  GraduationCap,
  Flame,
  Languages,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { lessons } from "./curriculum";
import {
  activeStreak,
  buildQuiz,
  lessonProgress,
  recordAnswer,
  completeLesson,
  dayAfter,
  id,
  levels,
  recordDay,
  shuffled,
  today,
} from "./studio";
import { requestWritingHelp } from "./supabaseClient";

export function LessonRow({ lesson, index }) {
  const p = lessonProgress(lesson);
  const started = p.fresh < p.total;
  const allMastered = p.total > 0 && p.mastered === p.total;
  const strong = p.total > 0 && p.mastered / p.total >= 0.8;
  let tag = lesson.level || "Custom";
  let tagClass = lesson.level || "custom";
  if (allMastered) {
    tag = "Mastered";
    tagClass = "mastered";
  } else if (started && p.due > 0) {
    tag = p.due + " due";
    tagClass = "due";
  } else if (started) {
    tag = Math.round((p.mastered / p.total) * 100) + "% mastered";
    tagClass = "learning";
  }
  return (
    <a href={"#/grammar/" + lesson.id} className="lesson-row">
      <span
        className={
          "lesson-icon " +
          (strong ? "sage" : ["rose", "lavender", "peach"][index % 3])
        }
      >
        {strong ? <Check /> : <BookOpen />}
      </span>
      <span className="row-main">
        <b>{lesson.title}</b>
        <small>{lesson.grammarTopic || "Vocabulary practice"}</small>
      </span>
      <span className={"level " + tagClass}>{tag}</span>
      <ChevronRight className="row-arrow" />
    </a>
  );
}

export function Grammar({ data, change, signedIn }) {
  const [level, setLevel] = useState("all");
  const [search, setSearch] = useState("");
  const [custom, setCustom] = useState(false);
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = lessons.filter(
    (l) =>
      l.track === data.track &&
      (level === "all" || l.level === level) &&
      (l.title + " " + l.grammarTopic)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  async function createTopic(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const vocab = await requestWritingHelp("vocabulary", {
        topic: topic.trim(),
      });
      const key = "custom-" + id();
      const label = topic.trim();
      const date = today();
      const entry = {
        id: key,
        title: label,
        isCustom: true,
        topic: label,
        createdDate: date,
        vocab: vocab.map((v, i) => ({ ...v, id: key + "-" + i })),
      };
      change((prev) => {
        const srs = { ...prev.srs };
        entry.vocab.forEach((w) => {
          srs[w.id] = { interval: 1, reps: 0, nextReview: dayAfter(date, 1) };
        });
        return { ...prev, customLessons: [entry, ...prev.customLessons], srs };
      });
      setTopic("");
      window.location.hash = "/grammar/" + key;
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Grammar studio</h1>
          <p>
            Practise useful English for the conversations you have at the
            studio.
          </p>
        </div>
        <div className="study-stats">
          <span>
            <Flame />
            {activeStreak(data.streak)}-day streak
          </span>
          <span>
            <Trophy />
            {data.xp} XP
          </span>
        </div>
      </div>
      <div className="tabs">
        <button
          onClick={() => {
            setCustom(false);
            change((p) => ({ ...p, track: "admin" }));
          }}
          className={!custom && data.track === "admin" ? "selected" : ""}
        >
          <BookOpen /> Studio English
        </button>
        <button
          onClick={() => {
            setCustom(false);
            change((p) => ({ ...p, track: "general" }));
          }}
          className={!custom && data.track === "general" ? "selected" : ""}
        >
          Everyday English
        </button>
        <button
          onClick={() => setCustom(true)}
          className={custom ? "selected" : ""}
        >
          Custom topics
        </button>
      </div>
      {custom ? (
        <div className="panel">
          <h2>Custom vocabulary topics</h2>
          <p className="muted intro">
            Build a vocabulary set around a studio situation, then practise it
            in a quiz.
          </p>
          {signedIn ? (
            <form className="inline-form" onSubmit={createTopic}>
              <label>
                Topic
                <input
                  maxLength={120}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. ballet costume fittings"
                  required
                />
              </label>
              <button className="btn" disabled={busy || !topic.trim()}>
                <Sparkles />
                {busy ? "Generating…" : "Generate topic"}
              </button>
            </form>
          ) : (
            <a className="btn secondary" href="#/account">
              Sign in for AI topics <ArrowRight />
            </a>
          )}
          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}
          {data.customLessons.map((l, i) => (
            <LessonRow
              key={l.id}
              lesson={l}
              index={i}
              complete={!!data.completedLessons[l.id]}
            />
          ))}
        </div>
      ) : (
        <div className="panel">
          <div className="section-head">
            <h2>Lesson library</h2>
            <span className="meta">
              {list.length} {list.length === 1 ? "lesson" : "lessons"}
            </span>
          </div>
          <div className="filters">
            <div className="search">
              <Search />
              <input
                aria-label="Search lessons"
                placeholder="Search lessons"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Lesson level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="all">All levels</option>
              {levels.map((v) => (
                <option key={v} value={v}>
                  {v[0].toUpperCase() + v.slice(1)}
                </option>
              ))}
            </select>
          </div>
          {list.map((l, i) => (
            <LessonRow
              key={l.id}
              lesson={l}
              index={i}
              complete={!!data.completedLessons[l.id]}
            />
          ))}
          {!list.length && (
            <p className="empty">No lessons match your search.</p>
          )}
        </div>
      )}
    </>
  );
}

export function Lesson({ lesson, change, record }) {
  const [quiz, setQuiz] = useState(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [missed, setMissed] = useState([]);
  function start() {
    setQuiz(buildQuiz(lesson));
    setIndex(0);
    setAnswer(null);
    setScore(0);
    setMissed([]);
    setFinished(false);
  }
  function advance() {
    if (answer === null) return;
    if (index + 1 < quiz.length) {
      setIndex(index + 1);
      setAnswer(null);
      return;
    }
    const entry = {
      id: id(),
      date: today(),
      type: "lesson",
      text:
        "Completed “" +
        lesson.title +
        "” with a score of " +
        score +
        "/" +
        quiz.length +
        ".",
      lessonId: lesson.id,
    };
    change((prev) => completeLesson(prev, lesson, score, quiz.length, entry));
    setFinished(true);
  }
  const q = quiz?.[index];
  const progress = lessonProgress(lesson);
  return (
    <>
      <a href="#/grammar" className="back">
        <ArrowLeft /> Grammar studio
      </a>
      <div className="page-title">
        <div>
          <div className="kicker">
            <BookOpen />
            {lesson.level || "Custom topic"} lesson
          </div>
          <h1>{lesson.title}</h1>
          <p>
            {lesson.situation ||
              lesson.grammarTopic ||
              "Practise your custom vocabulary."}
          </p>
        </div>
      </div>
      {finished ? (
        <div className="panel result">
          <span className="icon-tile amber">
            <Trophy />
          </span>
          <h2>Round complete</h2>
          <strong>
            {score} / {quiz.length}
          </strong>
          <p>
            {missed.length
              ? missed.length + " to review. They are due again today."
              : "Perfect round. Your next review is due tomorrow."}
          </p>
          {missed.length > 0 && (
            <ul className="missed-list">
              {missed.map((m) => (
                <li key={m.question}>
                  <span>{m.question}</span>
                  <b>{m.answer}</b>
                </li>
              ))}
            </ul>
          )}
          <p className="meta">
            Your score is saved and your vocabulary is in the review deck.
          </p>
          <div className="actions">
            <a className="btn" href="#/grammar">
              Back to lessons <ArrowRight />
            </a>
            <button className="btn secondary" onClick={start}>
              <RotateCcw /> Try again
            </button>
          </div>
        </div>
      ) : quiz ? (
        <div className="panel quiz">
          <div className="section-head">
            <span className="kicker">
              {q.from ? "Review · " + q.from : q.kind + " practice"}
            </span>
            <span className="meta">
              Question {index + 1} of {quiz.length}
            </span>
          </div>
          <progress
            value={index + (answer !== null ? 1 : 0)}
            max={quiz.length}
          />
          <h2>{q.question}</h2>
          <div className="quiz-options">
            {q.options.map((opt, i) => (
              <button
                key={opt}
                disabled={answer !== null}
                className={
                  answer !== null && opt === q.answer
                    ? "correct"
                    : answer === opt
                      ? "incorrect"
                      : ""
                }
                onClick={() => {
                  if (answer !== null) return;
                  setAnswer(opt);
                  recordAnswer(lesson.id, q, opt === q.answer);
                  if (opt === q.answer) setScore((s) => s + 1);
                  else
                    setMissed((m) => [
                      ...m,
                      { question: q.question, answer: q.answer },
                    ]);
                }}
              >
                <span>{String.fromCharCode(65 + i)}</span>
                {opt}
                {answer !== null && opt === q.answer && <Check />}
                {answer === opt && opt !== q.answer && <X />}
              </button>
            ))}
          </div>
          {answer !== null && (
            <div className="feedback" aria-live="polite">
              <b>
                {answer === q.answer
                  ? "That’s correct."
                  : "The correct answer is “" + q.answer + "”."}
              </b>
              <p>{q.explanation}</p>
              <button className="btn" onClick={advance}>
                {index + 1 === quiz.length ? "See results" : "Next question"}{" "}
                <ArrowRight />
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="lesson-grid">
            <section className="panel">
              <div className="kicker">
                <GraduationCap />{" "}
                {lesson.isCustom ? "Custom topic" : "Grammar focus"}
              </div>
              <h2>{lesson.grammarTopic || lesson.title}</h2>
              {lesson.grammar && <p className="prose">{lesson.grammar.en}</p>}
              {lesson.example && <blockquote>{lesson.example}</blockquote>}
              {lesson.grammar?.bm && (
                <details>
                  <summary>
                    <Languages /> Bahasa Melayu note
                  </summary>
                  <p lang="ms">{lesson.grammar.bm}</p>
                </details>
              )}
              {lesson.grammar?.zh && (
                <details>
                  <summary>
                    <Languages /> 中文说明
                  </summary>
                  <p lang="zh">{lesson.grammar.zh}</p>
                </details>
              )}
            </section>
            <aside className="panel lesson-practice">
              <span className="icon-tile rose">
                <GraduationCap />
              </span>
              <h2>Put it into practice</h2>
              {record && (
                <p className="meta">
                  Last score {record.score}/{record.total} ·{" "}
                  {record.attempts || 1}{" "}
                  {(record.attempts || 1) === 1 ? "attempt" : "attempts"}
                </p>
              )}
              {progress.total > 0 && (
                <div className="mastery">
                  <div
                    className="mastery-bar"
                    role="img"
                    aria-label={
                      progress.mastered +
                      " mastered, " +
                      progress.learning +
                      " learning, " +
                      progress.fresh +
                      " new"
                    }
                  >
                    <i
                      className="done"
                      style={{ width: (progress.mastered / progress.total) * 100 + "%" }}
                    />
                    <i
                      className="learn"
                      style={{ width: (progress.learning / progress.total) * 100 + "%" }}
                    />
                  </div>
                  <p className="mastery-text">
                    <b>{progress.mastered}</b> mastered ·{" "}
                    <b>{progress.learning}</b> learning · <b>{progress.fresh}</b>{" "}
                    new
                  </p>
                  {progress.due > 0 && (
                    <span className="due-pill">
                      {progress.due} due for review today
                    </span>
                  )}
                </div>
              )}
              <p>
                Answer {lesson.isCustom ? lesson.vocab.length : 6} questions and
                get feedback as you go.
              </p>
              <button className="btn" onClick={start}>
                Start practice <ArrowRight />
              </button>
            </aside>
          </div>
          <section className="panel spaced">
            <div className="section-head">
              <h2>Studio vocabulary</h2>
              <span className="meta">{lesson.vocab.length} words</span>
            </div>
            <div className="word-grid">
              {lesson.vocab.map((w) => (
                <article key={w.id}>
                  <b>{w.word}</b> <small>{w.pos}</small>
                  <p>{w.en}</p>
                  <i>{w.example}</i>
                  {w.zh && <small lang="zh">{w.zh}</small>}
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}

export function Review({ data, change }) {
  const [cards, setCards] = useState(null),
    [index, setIndex] = useState(0),
    [flipped, setFlipped] = useState(false);
  const words = new Map(
    [...lessons, ...data.customLessons]
      .flatMap((l) => l.vocab)
      .map((w) => [w.id, w]),
  );
  const learned = Object.keys(data.srs)
    .map((key) => words.get(key))
    .filter(Boolean);
  const due = learned.filter((w) => data.srs[w.id].nextReview <= today());
  function begin(list) {
    setCards(shuffled(list));
    setIndex(0);
    setFlipped(false);
  }
  function rate(quality) {
    const word = cards[index],
      date = today(),
      last = index + 1 === cards.length;
    const entry = {
      id: id(),
      date,
      type: "review",
      text:
        "Reviewed " +
        cards.length +
        " vocabulary " +
        (cards.length === 1 ? "card." : "cards."),
    };
    change((p) => {
      const old = p.srs[word.id] || { interval: 1, reps: 0 };
      const interval =
        quality === "Again"
          ? 1
          : Math.max(
              quality === "Good" ? 2 : 3,
              Math.round(old.interval * (quality === "Good" ? 2 : 3)),
            );
      const srs = {
        ...p.srs,
        [word.id]: {
          interval,
          reps: quality === "Again" ? 0 : old.reps + 1,
          nextReview: dayAfter(date, interval),
        },
      };
      return last
        ? {
            ...p,
            srs,
            streak: recordDay(p.streak, date),
            activityLog: [entry, ...p.activityLog].slice(0, 300),
          }
        : { ...p, srs };
    });
    setIndex(index + 1);
    setFlipped(false);
  }
  const word = cards?.[index];
  return (
    <>
      <div className="page-title">
        <div>
          <h1>Vocabulary review</h1>
          <p>Revisit the words from your lessons with spaced practice.</p>
        </div>
      </div>
      <section className="panel result">
        <span className="icon-tile lavender">
          <Layers />
        </span>
        {cards && !word ? (
          <>
            <h2>Review complete</h2>
            <p>Your next review dates have been updated.</p>
            <button className="btn secondary" onClick={() => setCards(null)}>
              Back to review
            </button>
          </>
        ) : word ? (
          <>
            <span className="kicker">
              Card {index + 1} of {cards.length}
            </span>
            <h2>{word.word}</h2>
            {flipped ? (
              <>
                <p>{word.en}</p>
                <blockquote>{word.example}</blockquote>
                <small>{word.zh}</small>
                <p>How easily did you remember it?</p>
                <div className="actions">
                  {["Again", "Good", "Easy"].map((q) => (
                    <button
                      className="btn secondary"
                      key={q}
                      onClick={() => rate(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <button
                className="btn secondary"
                onClick={() => setFlipped(true)}
              >
                Reveal meaning
              </button>
            )}
          </>
        ) : (
          <>
            <h2>
              {due.length
                ? due.length +
                  (due.length === 1 ? " word" : " words") +
                  " due today"
                : learned.length
                  ? "You’re up to date"
                  : "Your review deck starts here"}
            </h2>
            <p>
              {learned.length
                ? learned.length +
                  (learned.length === 1 ? " word" : " words") +
                  " in your review deck."
                : "Complete a lesson to add its vocabulary to your deck."}
            </p>
            {learned.length ? (
              <button
                className="btn"
                onClick={() => begin(due.length ? due : learned)}
              >
                {due.length ? "Review due words" : "Practise now"}{" "}
                <ArrowRight />
              </button>
            ) : (
              <a className="btn" href="#/grammar">
                Explore lessons <ArrowRight />
              </a>
            )}
          </>
        )}
      </section>
    </>
  );
}