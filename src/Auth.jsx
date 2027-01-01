import React, { useState } from "react";
import { ArrowRight, Cloud, HardDrive, LogOut } from "lucide-react";
import { localRegistration, supabase } from "./supabaseClient";
import { defaultData, resetAllPractice } from "./studio";
import Backup from "./Backup";

const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
export default function Auth({
  session,
  data,
  change,
  status,
  toast,
  unsavedEditor,
}) {
  const [mode, setMode] = useState("signin"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const maySwitch = () =>
    !unsavedEditor ||
    window.confirm("Switch workspaces and discard unsaved editor changes?");
  async function submit(event) {
    event.preventDefault();
    if (!maySwitch()) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const credentials = { email: email.trim(), password };
      const result =
        mode === "signin"
          ? await supabase.auth.signInWithPassword(credentials)
          : await supabase.auth.signUp(credentials);
      if (result.error) throw result.error;
      if (result.data.session) {
        window.location.hash = "/overview";
        toast("Signed in to your account workspace.");
      } else {
        setMode("signin");
        setMessage("Check your inbox to confirm your email, then sign in.");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function signOut() {
    if (!maySwitch()) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      window.location.hash = "/overview";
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
          <h1>My workspace</h1>
          <p>Manage your studio drafts, name lists and learning progress.</p>
        </div>
      </div>
      <div className="lesson-grid workspace-grid">
        <div className="panel form-panel">
          <span className="icon-tile rose">
            {session ? <Cloud /> : <HardDrive />}
          </span>
          <h2>{session ? "Account workspace" : "Device workspace"}</h2>
          <p className="prose">
            {session
              ? "Your lessons, notes, drafts and name lists sync to " +
                session.user.email +
                "."
              : "Your lessons, notes, drafts and name lists are saved in this browser. Anyone using this browser profile can open them."}
          </p>
          <p className="muted">
            {plural(Object.keys(data.completedLessons).length, "lesson")}{" "}
            completed · {plural(data.notices.length, "saved draft")}
          </p>
          {session && (
            <button
              className="btn secondary"
              disabled={busy || !!status}
              onClick={signOut}
            >
              <LogOut /> Sign out
            </button>
          )}
          <button
            className="text-btn danger"
            disabled={!!status}
            onClick={() => {
              if (
                window.confirm(
                  "Erase all lessons, saved phrases, notes, drafts, name lists and calendar changes in this " +
                    (session ? "account" : "device") +
                    " workspace? This cannot be undone.",
                )
              ) {
                change(() => ({ ...defaultData }));
                resetAllPractice();
                toast("Workspace reset.");
              }
            }}
          >
            Reset this workspace
          </button>
        </div>
        <Backup data={data} change={change} status={status} toast={toast} />
        {!session && (
          <section className="panel form-panel">
            <h2>Account sync</h2>
            {supabase ? (
              <>
                <p className="muted">
                  Use the same admin account on your phone and laptop. Your
                  browser workspace stays separate.
                </p>
                {localRegistration && (
                  <div className="tabs">
                    <button
                      className={mode === "signin" ? "selected" : ""}
                      onClick={() => {
                        setMode("signin");
                        setError("");
                        setMessage("");
                      }}
                    >
                      Sign in
                    </button>
                    <button
                      className={mode === "signup" ? "selected" : ""}
                      onClick={() => {
                        setMode("signup");
                        setError("");
                        setMessage("");
                      }}
                    >
                      Create account
                    </button>
                  </div>
                )}
                <form className="form-panel" onSubmit={submit}>
                  <label>
                    Email address
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                      placeholder="you@example.com"
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
                      }
                      required
                      placeholder="At least 6 characters"
                    />
                  </label>
                  <button className="btn" disabled={busy || !!status}>
                    {busy
                      ? "Please wait…"
                      : mode === "signin"
                        ? "Sign in"
                        : "Create account"}{" "}
                    <ArrowRight />
                  </button>
                </form>
              </>
            ) : (
              <p className="prose">
                This edition saves your work on this device. To sync between
                your phone and laptop, sign in to the studio’s connected web
                edition on both.
              </p>
            )}
          </section>
        )}
      </div>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="feedback" role="status">
          {message}
        </p>
      )}
    </>
  );
}
