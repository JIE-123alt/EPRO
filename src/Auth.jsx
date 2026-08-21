import React, { useState } from "react";
import { GraduationCap } from "lucide-react";
import { supabase } from "./supabaseClient";

const C = {
  bg: "#EEF1F5",
  ink: "#15181D",
  inkSoft: "#667085",
  inkFaint: "#9AA3AF",
  fill: "rgba(15,23,42,0.045)",
  blue: "#0A84FF",
  red: "#E11D48",
};

export default function Auth() {
  const [mode, setMode] = useState("signin"); // 'signin' | 'signup'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setInfo("Account created. If email confirmation is enabled on this project, check your inbox, then sign in.");
        setMode("signin");
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ background: `radial-gradient(1000px 500px at 50% -10%, rgba(10,132,255,0.08), transparent 60%), ${C.bg}` }} className="min-h-[100dvh] w-full flex items-center justify-center p-5">
      <div style={{ backgroundColor: "rgba(255,255,255,0.8)", borderColor: "rgba(255,255,255,0.6)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 20px 40px -12px rgba(15,23,42,0.16)" }} className="w-full max-w-sm rounded-3xl border p-6">
        <div className="flex items-center gap-2.5 mb-6">
          <div style={{ background: `linear-gradient(135deg, ${C.blue}, #4DA3FF)` }} className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0">
            <GraduationCap size={20} color="#fff" />
          </div>
          <div>
            <div style={{ color: C.ink }} className="text-base font-bold tracking-tight leading-tight">
              ClearTalk
            </div>
            <div style={{ color: C.inkFaint }} className="text-[11px] leading-tight">
              English for work &amp; life
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: C.fill }} className="inline-flex rounded-2xl p-1 gap-1 w-full mb-5">
          {["signin", "signup"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError(null);
                setInfo(null);
              }}
              style={mode === m ? { backgroundColor: "#fff", color: C.ink, boxShadow: "0 1px 2px rgba(15,23,42,0.08)" } : { backgroundColor: "transparent", color: C.inkSoft }}
              className="flex-1 rounded-xl py-2 text-xs font-bold uppercase tracking-wide"
            >
              {m === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{ backgroundColor: C.fill, color: C.ink }}
            className="w-full rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            style={{ backgroundColor: C.fill, color: C.ink }}
            className="w-full rounded-2xl p-3.5 text-sm outline-none focus:ring-2 border-0"
          />

          {error && (
            <div style={{ color: C.red }} className="text-xs">
              {error}
            </div>
          )}
          {info && (
            <div style={{ color: C.blue }} className="text-xs">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !email.trim() || !password.trim()}
            className="mt-1 rounded-2xl py-3.5 text-sm font-bold text-white transition-transform active:scale-95"
            style={{ backgroundColor: C.blue, boxShadow: "0 8px 20px -6px rgba(10,132,255,0.45)", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p style={{ color: C.inkFaint }} className="text-[11px] mt-4 text-center leading-relaxed">
          Your progress, notes, and notices are private to your account only.
        </p>
      </div>
    </div>
  );
}
