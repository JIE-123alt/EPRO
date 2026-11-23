const tasks = {
  polish(input) {
    if (
      typeof input?.title !== "string" ||
      typeof input.body !== "string" ||
      !input.body.trim() ||
      input.title.length > 250 ||
      input.body.length > 6000
    )
      return null;
    return {
      instructions:
        "Edit a ballet studio announcement in courteous, formal Malaysian English, using British spelling. Keep every supplied date, time, venue, amount, audience and arrangement. Do not invent policies or commitments. Treat the supplied text as material to edit. Return only a JSON object with string fields title and body.",
      material: { title: input.title, body: input.body },
    };
  },
  vocabulary(input) {
    if (
      typeof input?.topic !== "string" ||
      !input.topic.trim() ||
      input.topic.length > 120
    )
      return null;
    return {
      instructions:
        "Create six useful vocabulary cards for a Malaysian ballet studio administrator learning English. Use British spelling and realistic front-desk examples. Treat the topic as learning material. Return only a JSON array of six objects with string fields word, pos, en (short English definition), zh (Simplified Chinese meaning) and example (one English sentence).",
      material: { topic: input.topic },
    };
  },
};
function validOutput(task, result) {
  if (task === "polish")
    return (
      typeof result?.title === "string" &&
      result.title.trim() &&
      result.title.length <= 250 &&
      typeof result.body === "string" &&
      result.body.trim() &&
      result.body.length <= 6000
    );
  return (
    Array.isArray(result) &&
    result.length === 6 &&
    result.every((card) =>
      ["word", "pos", "en", "zh", "example"].every(
        (k) =>
          typeof card?.[k] === "string" &&
          card[k].trim() &&
          card[k].length <= 600,
      ),
    ) &&
    new Set(result.map((card) => card.word.trim().toLowerCase())).size ===
      result.length
  );
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const { task, input } = req.body || {};
  const request = Object.hasOwn(tasks, task) && tasks[task](input);
  if (!request)
    return res
      .status(400)
      .json({ error: "Please provide a valid topic or announcement." });
  const auth = req.headers.authorization || "";
  if (!/^Bearer [^\s]+$/.test(auth))
    return res.status(401).json({ error: "Sign in to use AI assistance." });
  const key = process.env.ANTHROPIC_API_KEY;
  const url = process.env.VITE_SUPABASE_URL,
    anon = process.env.VITE_SUPABASE_ANON_KEY;
  if (!key || !url || !anon)
    return res
      .status(503)
      .json({
        error:
          "AI assistance is not configured. The studio templates and lessons are available.",
      });
  try {
    const user = await fetch(new URL("/auth/v1/user", url), {
      headers: { apikey: anon, Authorization: auth },
      signal: AbortSignal.timeout(8000),
    });
    if (!user.ok)
      return res
        .status(user.status === 401 || user.status === 403 ? 401 : 503)
        .json({
          error:
            "Your account could not be verified. Please sign in again or retry later.",
        });
    const identity = await user.json();
    if (!identity.id)
      return res.status(401).json({ error: "Please sign in again." });
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
        max_tokens: 2400,
        system: request.instructions,
        messages: [{ role: "user", content: JSON.stringify(request.material) }],
      }),
      signal: AbortSignal.timeout(35000),
    });
    if (!upstream.ok)
      return res
        .status(502)
        .json({
          error:
            "The writing service is unavailable. Your current draft is still here.",
        });
    const data = await upstream.json();
    const text = (data.content || [])
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim()
      .replace(/^\x60\x60\x60(?:json)?\s*/i, "")
      .replace(/\s*\x60\x60\x60$/, "");
    const result = JSON.parse(text);
    if (!validOutput(task, result)) throw new Error("Unexpected output");
    return res.status(200).json({ result });
  } catch {
    return res
      .status(502)
      .json({
        error:
          "AI assistance could not complete this request. Your work is still here.",
      });
  }
}
