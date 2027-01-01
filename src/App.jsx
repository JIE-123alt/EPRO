import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookMarked,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Crown,
  Feather,
  ScanLine,
  Layers,
  LayoutDashboard,
  NotebookPen,
  PanelLeft,
  Plus,
  Quote,
  Smartphone,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { lessons } from "./curriculum";
import { appName, dailyPhrase, formatDay, greeting, togglePhrase } from "./studio";
import { supabase } from "./supabaseClient";
import useWorkspace from "./useWorkspace";
import Auth from "./Auth";
import Announcements from "./Announcements";
import PhotoRoster from "./PhotoRoster";
import StudioCalendar, { ComingUp } from "./StudioCalendar";
import { Grammar, Lesson, LessonRow, Review } from "./Learning";
import { Notebook, Phrasebook } from "./Library";
import PhoneApp, { hasPhoneApp, PhoneShortcut, usePhoneApp } from "./PhoneApp";
import pointeShoes from "/art/pointe-shoes.webp?url";
import appIcon from "/icon-192.png?url";

const workspaceNav = [
  { path: "overview", label: "Overview", icon: LayoutDashboard },
  { path: "grammar", label: "Grammar studio", icon: BookOpen },
  { path: "announcements", label: "Announcement writer", icon: Feather },
  { path: "calendar", label: "Studio calendar", icon: CalendarDays },
  { path: "rosters", label: "Photo to Excel", icon: ScanLine },
];
const libraryNav = [
  { path: "phrases", label: "Studio phrasebook", icon: BookMarked },
  { path: "review", label: "Vocabulary review", icon: Layers },
  { path: "notebook", label: "My notebook", icon: NotebookPen },
  ...(hasPhoneApp
    ? [{ path: "iphone", label: "iPhone app", icon: Smartphone }]
    : []),
];
const areas = [
  ...workspaceNav,
  ...libraryNav,
  { path: "account", label: "My workspace", icon: UserRound },
];
function getRoute() {
  const [path, item] = window.location.hash.replace(/^#\/?/, "").split("/");
  return { page: areas.some((a) => a.path === path) ? path : "overview", item };
}
function Brand() {
  return (
    <a href="#/overview" className="brand" aria-label={appName + " overview"}>
      <img className="brand-icon" src={appIcon} width="48" height="48" alt="" />
      <span className="wordmark">{appName}</span>
    </a>
  );
}
function Navigation({ page, onClose, open, signedIn }) {
  return (
    <>
      <button
        aria-label="Close navigation"
        className={"scrim " + (open ? "visible" : "")}
        onClick={onClose}
      />
      <aside className={"sidebar " + (open ? "open" : "")}>
        <Brand />
        <button
          className="mobile-close icon-btn"
          onClick={onClose}
          aria-label="Close menu"
        >
          <X />
        </button>
        <nav aria-label="Main navigation">
          {[
            [workspaceNav, "Workspace"],
            [libraryNav, "My library"],
          ].map(([items, title]) => (
            <div className="nav-group" key={title}>
              <p>{title}</p>
              {items.map(({ path, label, icon: Icon }) => (
                <a
                  key={path}
                  aria-label={label}
                  title={label}
                  className={page === path ? "active" : ""}
                  aria-current={page === path ? "page" : undefined}
                  href={"#/" + path}
                  onClick={onClose}
                >
                  <Icon />
                  <span>{label}</span>
                  {page === path && <i />}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <a
          className="sidebar-bottom"
          href="#/account"
          onClick={onClose}
          aria-label="My workspace settings"
        >
          <span className="profile-icon">
            <UserRound />
          </span>
          <div>
            <b>My workspace</b>
            <small>{signedIn ? "Account workspace" : "Saved on this device"}</small>
          </div>
        </a>
      </aside>
    </>
  );
}
const tools = [
  {
    path: "grammar",
    title: "Grammar studio",
    description: "Build your grammar with practical, studio-based lessons.",
    icon: BookOpen,
    colour: "rose",
  },
  {
    path: "announcements",
    title: "Announcement writer",
    description: "Turn studio details into polished, parent-ready notices.",
    icon: Feather,
    colour: "sky",
  },
  {
    path: "phrases",
    title: "Studio phrasebook",
    description: "Find useful English phrases with Bahasa Melayu translations.",
    icon: BookMarked,
    colour: "lavender",
  },
  {
    path: "rosters",
    title: "Photo to Excel",
    description:
      "Read a roster photo, check the names and export an Excel list.",
    icon: ScanLine,
    colour: "sky",
  },
];
function Overview({ data, change, phone, now }) {
  const studioLessons = lessons.filter((l) => l.track === "admin");
  const next = studioLessons.find((l) => !data.completedLessons[l.id]);
  const done = studioLessons.filter((l) => data.completedLessons[l.id]).length;
  const phrase = dailyPhrase(),
    saved = data.savedPhrases.includes(phrase.id);
  const path = next
    ? [
        next,
        ...studioLessons.filter(
          (l) => l !== next && !data.completedLessons[l.id],
        ),
      ].slice(0, 2)
    : studioLessons.slice(0, 2);
  return (
    <>
      <div className="page-title dashboard-title">
        <div>
          <h1>
            {greeting(now)}, <em>Princess</em>
          </h1>
          <p>Practise English, write to parents and prepare your class lists.</p>
        </div>
        <a className="btn secondary new-notice" href="#/announcements/new">
          <Plus /> New announcement
        </a>
      </div>
      <PhoneShortcut phone={phone} />
      <section className="hero">
        <img
          className="hero-art"
          src={pointeShoes}
          alt=""
          fetchPriority="high"
        />
        <div className="hero-content">
          <h2>
            English for the <em>ballet studio.</em>
          </h2>
          <p>
            Practise the grammar behind parent enquiries, class updates and
            everyday studio conversations.
          </p>
          <a
            className="btn hero-btn"
            href={next ? "#/grammar/" + next.id : "#/grammar"}
          >
            <BookOpen />
            {next
              ? done
                ? "Continue learning"
                : "Start learning"
              : "Review lessons"}
            <ArrowRight />
          </a>
        </div>
      </section>
      <ComingUp data={data} />
      <section className="tool-section">
        <div className="section-head">
          <h2>Studio toolkit</h2>
          <span className="section-rule" />
        </div>
        <div className="tool-grid">
          {tools.map(({ path, title, description, icon: Icon, colour }) => (
            <a className={"tool-card " + colour} key={path} href={"#/" + path}>
              <div className="tool-top">
                <span className={"icon-tile " + colour}>
                  <Icon />
                </span>
                <ArrowUpRight className="tool-arrow" />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </a>
          ))}
        </div>
      </section>
      <div className="overview-lower">
        <section className="panel path-panel">
          <div className="section-head">
            <div className="section-name">
              <BookOpen />
              <h2>Your learning path</h2>
            </div>
            <a className="text-btn" href="#/grammar">
              View all <ArrowRight />
            </a>
          </div>
          <div className="progress-label">
            <span>Studio English</span>
            <span>
              {done} of {studioLessons.length} lessons
            </span>
          </div>
          <progress value={done} max={studioLessons.length} />
          {path.map((l, i) => (
            <LessonRow
              key={l.id}
              lesson={l}
              index={i}
              complete={!!data.completedLessons[l.id]}
            />
          ))}
        </section>
        <section className="daily-card">
          <div className="daily-head">
            <span className="kicker">
              <Sparkles /> Phrase of the day
            </span>
            <Quote />
          </div>
          <h2>“{phrase.en}”</h2>
          <p lang="ms">{phrase.bm}</p>
          <button
            onClick={() => change((p) => togglePhrase(p, phrase.id))}
            aria-pressed={saved}
          >
            {saved ? <Check /> : <Bookmark />}
            {saved ? "Phrase saved" : "Save phrase"}
          </button>
        </section>
      </div>
    </>
  );
}
function Workspace({ session, toast, phone }) {
  const { data, change, status, error, retry, refresh } = useWorkspace(
    session?.user.id,
  );
  const [route, setRoute] = useState(getRoute),
    [open, setOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [unsavedAnnouncement, setUnsavedAnnouncement] = useState(false);
  const [unsavedRoster, setUnsavedRoster] = useState(false);
  const main = useRef(null),
    menuButton = useRef(null),
    first = useRef(true);
  useEffect(() => {
    function navigate() {
      setRoute(getRoute());
      setOpen(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    const updateClock = () => setNow(new Date());
    const timer = setInterval(updateClock, 60000);
    document.addEventListener("visibilitychange", updateClock);
    return () => {
      window.removeEventListener("hashchange", navigate);
      document.removeEventListener("visibilitychange", updateClock);
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    main.current?.focus({ preventScroll: true });
  }, [route.page, route.item]);
  useEffect(() => {
    if (!open) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const nav = document.querySelector(".sidebar");
    const links = nav.querySelectorAll("a,button");
    links[0]?.focus();
    function key(e) {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
      if (e.key === "Tab") {
        const first = links[0],
          last = links[links.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  useEffect(() => {
    if (!status) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);
  const { page, item } = route;
  const name = areas.find((n) => n.path === page)?.label;
  useEffect(() => {
    document.title = name + " · " + appName;
  }, [name]);
  const selected =
    item &&
    [...lessons, ...(data?.customLessons || [])].find((l) => l.id === item);
  return (
    <div className={"app-shell " + (collapsed ? "collapsed" : "")}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <Navigation
        page={page}
        open={open}
        onClose={() => setOpen(false)}
        signedIn={!!session}
      />
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-btn menu-toggle"
              ref={menuButton}
              aria-label="Toggle navigation"
              aria-expanded={window.innerWidth < 900 ? open : !collapsed}
              onClick={() =>
                window.innerWidth < 900
                  ? setOpen((v) => !v)
                  : setCollapsed((v) => !v)
              }
            >
              <PanelLeft />
            </button>
            <span className="desktop-crumb">Workspace</span>
            <a className="mobile-brand" href="#/overview" aria-label={appName + " overview"}>
              <img src={appIcon} width="24" height="24" alt="" />
              {appName}
            </a>
            <ChevronRight />
            <b>{name}</b>
          </div>
          <div className="top-right">
            <a
              className="header-date"
              href="#/calendar"
              title="Open the studio calendar"
            >
              <CalendarDays />
              {formatDay(now, {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </a>
            <a
              href="#/account"
              className="avatar"
              title={
                session
                  ? "Account workspace"
                  : "Device workspace · saved in this browser"
              }
              aria-label="Open my workspace"
            >
              <Crown aria-hidden="true" />
            </a>
          </div>
        </header>
        <main id="main" tabIndex={-1} ref={main}>
          <div className="content">
            {error && (
              <div className="alert" role="alert">
                {error} <button onClick={retry}>Retry</button>
                {!data && session && (
                  <button onClick={() => supabase.auth.signOut()}>
                    Sign out
                  </button>
                )}
              </div>
            )}
            {!data ? (
              !error && <p className="muted">Opening your workspace…</p>
            ) : (
              <>
                {page === "overview" && (
                  <Overview data={data} change={change} phone={phone} now={now} />
                )}
                {page === "iphone" && <PhoneApp phone={phone} />}
                {page === "grammar" &&
                  (!item ? (
                    <Grammar data={data} change={change} signedIn={!!session} />
                  ) : selected ? (
                    <Lesson
                      key={selected.id}
                      lesson={selected}
                      record={data.completedLessons[selected.id]}
                      change={change}
                    />
                  ) : (
                    <div className="panel empty">
                      <h2>Lesson unavailable</h2>
                      <a className="btn" href="#/grammar">
                        Browse lessons
                      </a>
                    </div>
                  ))}
                <div hidden={page !== "announcements"}>
                  <Announcements
                    data={data}
                    change={change}
                    signedIn={!!session}
                    toast={toast}
                    onDirtyChange={setUnsavedAnnouncement}
                    newRequested={page === "announcements" && item === "new"}
                    calendarRequest={
                      page === "announcements" && item?.startsWith("calendar-")
                        ? route
                        : null
                    }
                  />
                </div>
                {page === "calendar" && (
                  <StudioCalendar data={data} change={change} toast={toast} />
                )}
                <div hidden={page !== "rosters"}>
                  <PhotoRoster
                    refresh={refresh}
                    data={data}
                    change={change}
                    signedIn={!!session}
                    onDirtyChange={setUnsavedRoster}
                    toast={toast}
                  />
                </div>
                {page === "phrases" && (
                  <Phrasebook data={data} change={change} toast={toast} />
                )}
                {page === "review" && <Review data={data} change={change} />}
                {page === "notebook" && (
                  <Notebook data={data} change={change} toast={toast} />
                )}
                {page === "account" && (
                  <Auth
                    unsavedEditor={unsavedAnnouncement || unsavedRoster}
                    data={data}
                    change={change}
                    session={session}
                    status={status}
                    toast={toast}
                  />
                )}
              </>
            )}
          </div>
        </main>
        {status && (
          <div className="save-status" role="status">
            {status}
          </div>
        )}
      </div>
    </div>
  );
}
export default function App() {
  const phone = usePhoneApp();
  const [session, setSession] = useState(supabase ? undefined : null),
    [notice, setNotice] = useState("");
  const timer = useRef();
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, value) => {
      if (active) setSession(value);
    });
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active)
          setSession((current) =>
            current === undefined ? data.session : current,
          );
      })
      .catch(() => {
        if (active)
          setSession((current) => (current === undefined ? null : current));
      });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  function toast(message) {
    setNotice(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3200);
  }
  return (
    <>
      {session === undefined ? (
        <div className="loading">
          <Brand />
          <p>Opening your workspace…</p>
        </div>
      ) : (
        <Workspace
          key={session?.user.id || "device"}
          session={session}
          toast={toast}
          phone={phone}
        />
      )}
      <div className={"toast " + (notice ? "show" : "")} role="status">
        {notice && (
          <>
            <Check />
            {notice}
          </>
        )}
      </div>
    </>
  );
}
