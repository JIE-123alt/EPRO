import test from "node:test";
import assert from "node:assert/strict";
import { lessons } from "../src/curriculum.js";
import {
  buildQuiz,
  completeLesson,
  dayAfter,
  greeting,
  normalise,
  recordDay,
} from "../src/studio.js";
import {
  composeNotice,
  extraLessonCharge,
  writingChecks,
} from "../src/noticeTemplates.js";
import handler from "../api/claude.js";

test("the personal greeting follows the time in Malaysia", () => {
  assert.equal(greeting(new Date("2026-11-29T03:59:00Z")), "Good morning");
  assert.equal(greeting(new Date("2026-11-29T04:00:00Z")), "Good afternoon");
  assert.equal(greeting(new Date("2026-11-29T10:00:00Z")), "Good evening");
  assert.equal(greeting(new Date("2026-11-29T16:00:00Z")), "Good morning");
});

test("all lessons have six answerable questions and explanations", () => {
  for (const lesson of lessons) {
    const quiz = buildQuiz(lesson);
    assert.equal(quiz.length, 6);
    for (const q of quiz) {
      assert.ok(q.explanation && q.options.includes(q.answer));
      assert.equal(q.options.length, new Set(q.options).size);
    }
    if (lesson.track === "admin") {
      assert.ok(lesson.grammar.bm);
      assert.equal(quiz.filter((q) => q.kind === "Grammar").length, 3);
    }
  }
});

test("existing work is retained and repeated practice updates the same lesson", () => {
  const old = {
    notices: [{ id: "legacy", title: "Old notice" }],
    activityLog: [],
    xp: 40,
  };
  const first = completeLesson(normalise(old), lessons[0], 5, 6, {
    id: "a",
    date: "2026-11-23",
  });
  const again = completeLesson(first, lessons[0], 4, 6, {
    id: "b",
    date: "2026-11-24",
  });
  assert.equal(again.completedLessons["beg-1"].attempts, 2);
  assert.equal(again.completedLessons["beg-1"].bestScore, 5);
  assert.equal(again.streak.current, 2);
  assert.equal(Object.keys(again.srs).length, lessons[0].vocab.length);
  assert.deepEqual(again.notices, old.notices);
  assert.equal(again.xp, 150);
  assert.equal(dayAfter("2026-12-31", 1), "2027-01-01");
  assert.equal(recordDay(again.streak, "2026-11-30").current, 1);
});

test("class notices preserve the supplied dates, time and venue", () => {
  const n = composeNotice("reschedule", "Parents and guardians", {
    group: "Grade 1 Ballet",
    original: "2026-12-04",
    date: "2026-12-02",
    time: "00:05",
    venue: "Studio B",
  });
  for (const fact of [
    "4 December 2026",
    "2 December 2026",
    "12.05 am",
    "Studio B",
    "Grade 1 Ballet",
  ])
    assert.ok(n.body.includes(fact));
});

test("closure dates must come in order, and the resume date is explicit", () => {
  assert.throws(
    () =>
      composeNotice("closure", "Dancers", {
        occasion: "Deepavali",
        date: "2026-11-12",
        resume: "2026-11-11",
      }),
    /after/,
  );
  const notice = composeNotice("closure", "Dancers", {
    occasion: "Deepavali",
    date: "2026-11-12",
    resume: "2026-11-14",
  });
  assert.ok(notice.body.includes("Classes will resume on 14 November 2026."));
});

test("fees preserve sen and omit the amount when it is unknown", () => {
  const fields = { group: "Term 3", date: "2026-11-30" };
  assert.ok(
    composeNotice("fees", "Parents and guardians", {
      ...fields,
      amount: "120.50",
    }).body.includes("RM120.50"),
  );
  assert.ok(
    !composeNotice("fees", "Parents and guardians", fields).body.includes("RM"),
  );
  assert.throws(() =>
    composeNotice("fees", "Parents and guardians", { ...fields, amount: "-1" }),
  );
});

test("extra lessons cost the monthly fee over the weeks, less the discount", () => {
  const four = extraLessonCharge({
    monthly: 150,
    weeks: 4,
    discount: 5,
    lessons: 1,
  });
  assert.equal(four.weeklySen, 3750);
  assert.equal(four.rateSen, 3563); // RM35.625 rounds to RM35.63
  const three = extraLessonCharge({
    monthly: "150",
    weeks: "3",
    discount: "5",
    lessons: "2",
  });
  assert.equal(three.rateSen, 4750);
  assert.equal(three.totalSen, 9500);
  for (const bad of [
    { monthly: 0, weeks: 4, discount: 5, lessons: 1 },
    { monthly: 150, weeks: 0, discount: 5, lessons: 1 },
    { monthly: 150, weeks: 3.5, discount: 5, lessons: 1 },
    { monthly: 150, weeks: 4, discount: 100, lessons: 1 },
    { monthly: 150, weeks: 4, discount: 5, lessons: 0 },
  ])
    assert.throws(() => extraLessonCharge(bad));
});

test("extra lesson notices state the rate, the discount and the total", () => {
  const pub = composeNotice("extra", "Parents and guardians", {
    group: "Grade 2 Ballet",
    date: "2026-11-30",
    lessons: "2",
  });
  assert.equal(pub.title, "Extra lesson charges for Grade 2 Ballet");
  for (const fact of [
    "RM35.63 per lesson",
    "RM150.00",
    "4 weekly lessons",
    "5%",
    "RM71.26",
    "30 November 2026",
  ])
    assert.ok(pub.body.includes(fact), fact);
  assert.ok(pub.body.startsWith("Dear parents and guardians,"));
  const priv = composeNotice("extra", "Parents and guardians", {
    scope: "private",
    student: "Aisyah",
    group: "Grade 2 Ballet",
    date: "2026-11-30",
    weeks: "3",
  });
  assert.equal(priv.title, "Extra lesson charges for Aisyah");
  assert.ok(priv.body.startsWith("Dear parent or guardian of Aisyah,"));
  assert.ok(priv.body.includes("personal tuition"));
  assert.ok(priv.body.includes("RM47.50"));
  assert.throws(
    () =>
      composeNotice("extra", "Dancers", {
        scope: "private",
        group: "Term 3",
        date: "2026-11-30",
      }),
    /Student name/,
  );
});

test("tuition fee reminders can go to a class or to one private student", () => {
  const fields = { group: "Term 3", date: "2026-11-30", amount: "150" };
  const pub = composeNotice("fees", "Parents and guardians", fields);
  assert.equal(pub.title, "Tuition fee reminder for Term 3");
  const priv = composeNotice("fees", "Dancers", {
    ...fields,
    scope: "private",
    student: "Aisyah",
  });
  assert.equal(priv.title, "Personal tuition fee reminder for Aisyah");
  assert.ok(priv.body.startsWith("Dear Aisyah,"));
  assert.ok(priv.body.includes("personal tuition fee of RM150.00"));
});

test("rehearsals and general notices use the supplied details", () => {
  const rehearsal = composeNotice("rehearsal", "Dancers", {
    event: "Dress rehearsal",
    date: "2026-11-25",
    time: "12:00",
    venue: "Main studio",
  });
  assert.ok(rehearsal.body.includes("12.00 pm"));
  assert.ok(rehearsal.body.includes("Main studio"));
  const note = composeNotice("general", "Teachers and staff", {
    subject: "Costume collection",
    message: "Please collect the costumes from reception.",
  });
  assert.equal(note.title, "Costume collection");
  assert.ok(note.body.startsWith("Dear teachers and staff,"));
  assert.ok(note.body.endsWith("Kind regards,\nStudio Administration"));
  assert.throws(() =>
    composeNotice("general", "Dancers", { subject: "  ", message: "Hello" }),
  );
});

test("writing suggestions target wording and leave numbers intact", () => {
  const body =
    "Pls note that the studio will be close on 24 December. The fee is RM180.50.";
  let changed = body;
  for (const c of writingChecks(body).toReversed())
    changed =
      changed.slice(0, c.index) +
      c.after +
      changed.slice(c.index + c.before.length);
  assert.equal(
    changed,
    "Please note that the studio will be closed on 24 December. The fee is RM180.50.",
  );
  assert.equal(writingChecks("Please close the door.").length, 0);
});

test("the writing API rejects arbitrary prompts and requires an account for supported tasks", async () => {
  const response = () => ({
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    json(data) {
      this.data = data;
      return this;
    },
  });
  const invalid = response(),
    guest = response();
  await handler(
    { method: "POST", headers: {}, body: { prompt: "unstructured" } },
    invalid,
  );
  await handler(
    {
      method: "POST",
      headers: {},
      body: { task: "polish", input: { title: "Trial", body: "Hello" } },
    },
    guest,
  );
  assert.equal(invalid.code, 400);
  assert.equal(guest.code, 401);
});

test("verified sessions receive a validated optional AI result", async (t) => {
  const names = [
    "VITE_SUPABASE_URL",
    "VITE_SUPABASE_ANON_KEY",
    "ANTHROPIC_API_KEY",
  ];
  const old = Object.fromEntries(names.map((k) => [k, process.env[k]]));
  t.after(() => {
    for (const k of names) {
      if (old[k] === undefined) delete process.env[k];
      else process.env[k] = old[k];
    }
  });
  Object.assign(process.env, {
    VITE_SUPABASE_URL: "https://studio.example.test",
    VITE_SUPABASE_ANON_KEY: "fixture-public",
    ANTHROPIC_API_KEY: "fixture-server",
  });
  const draft = { title: "Class update", body: "Please attend at 3.30 pm." };
  const destinations = [];
  t.mock.method(globalThis, "fetch", async (url, args) => {
    destinations.push(new URL(url).hostname);
    if (destinations.length === 1) {
      assert.equal(args.headers.Authorization, "Bearer fixture-session");
      return Response.json({ id: "local-test-user" });
    }
    return Response.json({
      content: [{ type: "text", text: JSON.stringify(draft) }],
    });
  });
  const res = {
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    json(data) {
      this.data = data;
      return this;
    },
  };
  await handler(
    {
      method: "POST",
      headers: { authorization: "Bearer fixture-session" },
      body: { task: "polish", input: draft },
    },
    res,
  );
  assert.equal(res.code, 200);
  assert.deepEqual(res.data.result, draft);
  assert.deepEqual(destinations, ["studio.example.test", "api.anthropic.com"]);
});
