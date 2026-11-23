import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabaseClient";
import { normalise } from "./studio";

const localKey = "tutu-desk.workspace.v1";
function readDevice() {
  const stored = localStorage.getItem(localKey);
  return normalise(stored ? JSON.parse(stored) : null);
}
async function readAccount(userId) {
  const { data, error } = await supabase
    .from("progress")
    .select("data,updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
function applyChanges(data, changes) {
  return changes.reduce((current, change) => change(current), data);
}
// Reapply queued edits to the latest row if another device saves first.
async function saveAccount(userId, changes) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await readAccount(userId);
    const data = applyChanges(normalise(row?.data), changes);
    const updated_at = new Date(
      Math.max(Date.now(), row ? Date.parse(row.updated_at) + 1 : 0),
    ).toISOString();
    const query = row
      ? supabase
          .from("progress")
          .update({ data, updated_at })
          .eq("user_id", userId)
          .eq("updated_at", row.updated_at)
      : supabase.from("progress").insert({ user_id: userId, data, updated_at });
    const result = await query.select("updated_at").maybeSingle();
    if (!result.error && result.data) return data;
    if (result.error && result.error.code !== "23505") throw result.error;
  }
  throw new Error(
    "Your workspace changed on another device. Please retry saving.",
  );
}

export default function useWorkspace(userId) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [revision, reload] = useState(0);
  const queue = useRef([]);
  const writing = useRef(false);
  const current = useRef(null);
  const editVersion = useRef(0);
  const live = useRef(false);
  const updateScreen = (next) => {
    current.current = next;
    if (live.current) setData(next);
  };
  useEffect(() => {
    let cancelled = false;
    live.current = true;
    setError("");
    let readNumber = 0;
    async function readLatest(background = false) {
      if (queue.current.length || writing.current) return;
      const request = ++readNumber;
      const version = editVersion.current;
      try {
        const loaded = userId
          ? normalise((await readAccount(userId))?.data)
          : readDevice();
        if (
          !cancelled &&
          request === readNumber &&
          version === editVersion.current
        ) {
          updateScreen(loaded);
          setError("");
        }
      } catch {
        if (!cancelled && !background && version === editVersion.current) {
          setError(
            "Your saved workspace could not be opened. Check storage access or your connection, then retry.",
          );
        }
      }
    }
    void readLatest();
    const onFocus = () => {
      if (userId && document.visibilityState === "visible")
        void readLatest(true);
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    const onStorage = (event) => {
      if (!userId && event.key === localKey && !queue.current.length) {
        try {
          updateScreen(readDevice());
        } catch {
          setError("The device workspace could not be read.");
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      live.current = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [userId, revision]);

  async function flush() {
    if (writing.current || !queue.current.length) return;
    writing.current = true;
    setStatus("Saving…");
    setError("");
    try {
      while (queue.current.length) {
        const changes = queue.current.slice();
        const saveDevice = () => {
          const next = applyChanges(readDevice(), changes);
          localStorage.setItem(localKey, JSON.stringify(next));
          return next;
        };
        const saved = userId
          ? await saveAccount(userId, changes)
          : navigator.locks
            ? await navigator.locks.request(localKey, saveDevice)
            : saveDevice();
        queue.current.splice(0, changes.length);
        updateScreen(applyChanges(saved, queue.current));
      }
      if (live.current) setStatus("");
    } catch {
      if (live.current) {
        setStatus("Unsaved changes");
        setError(
          "Your latest changes are still open here. Retry saving before you leave.",
        );
      }
    } finally {
      writing.current = false;
    }
  }
  function change(fn) {
    if (!current.current) return;
    editVersion.current++;
    queue.current.push(fn);
    updateScreen(fn(current.current));
    void flush();
  }
  return {
    data,
    change,
    status,
    error,
    refresh: () => {
      if (!queue.current.length && !writing.current) reload((v) => v + 1);
    },
    retry: () => (queue.current.length ? flush() : reload((v) => v + 1)),
  };
}
