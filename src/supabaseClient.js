import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key) : null;
export const localRegistration = Boolean(
  supabase &&
    import.meta.env.DEV &&
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname),
);

export async function requestWritingHelp(task, input) {
  const { data } = supabase ? await supabase.auth.getSession() : { data: {} };
  if (!data.session)
    throw new Error(
      "Sign in to use AI assistance. Studio templates work on this device.",
    );
  const response = await fetch("/api/claude", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + data.session.access_token,
    },
    body: JSON.stringify({ task, input }),
    signal: AbortSignal.timeout(45000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.result)
    throw new Error(
      result.error || "AI assistance is unavailable. Please try again later.",
    );
  return result.result;
}
