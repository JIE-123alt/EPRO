import { lessons } from "./curriculum.js";
import { extraQuestions } from "./extraQuestions.js";

export const appName = "CXE";
export const levels = ["beginner", "intermediate", "advanced"];
export const defaultData = {
  completedLessons: {},
  streak: { current: 0, longest: 0, lastDate: null },
  xp: 0,
  srs: {},
  activityLog: [],
  notices: [],
  customLessons: [],
  savedPhrases: [],
  rosters: [],
  track: "admin",
};
export const id = () =>
  globalThis.crypto?.randomUUID?.() ||
  Math.random().toString(36).slice(2) + Date.now().toString(36);
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function dayAfter(date, days) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function formatDay(
  date,
  options = { day: "numeric", month: "long", year: "numeric" },
) {
  if (!date) return "";
  const d = new Date(date.length === 10 ? date + "T12:00:00Z" : date);
  return Number.isNaN(d.getTime())
    ? date
    : new Intl.DateTimeFormat("en-GB", {
        ...options,
        timeZone: "Asia/Kuala_Lumpur",
      }).format(d);
}
export function greeting(date) {
  const hour = Number(formatDay(date, { hour: "numeric", hourCycle: "h23" }));
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}
export function normalise(raw) {
  const data = { ...defaultData, ...raw };
  for (const key of [
    "activityLog",
    "notices",
    "customLessons",
    "savedPhrases",
    "rosters",
  ]) {
    if (!Array.isArray(data[key])) data[key] = [];
  }
  for (const key of ["completedLessons", "srs"]) {
    if (!data[key] || typeof data[key] !== "object" || Array.isArray(data[key]))
      data[key] = {};
  }
  data.streak = { ...defaultData.streak, ...raw?.streak };
  data.track = data.track === "general" ? "general" : "admin";
  if (!Number.isFinite(data.xp)) data.xp = 0;
  return data;
}
export function activeStreak(streak) {
  return [today(), dayAfter(today(), -1)].includes(streak.lastDate)
    ? streak.current
    : 0;
}
export function recordDay(streak, date) {
  if (streak.lastDate === date) return streak;
  const current =
    streak.lastDate === dayAfter(date, -1) ? streak.current + 1 : 1;
  return {
    lastDate: date,
    current,
    longest: Math.max(current, streak.longest || 0),
  };
}
export function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
const GRAMMAR_PER_QUIZ = 3;
const STORE_KEY = "cxe-practice-v1";
export function questionBank(lesson) {
  return [...(lesson.questions || []), ...(extraQuestions[lesson.id] || [])];
}

// ---- Practice history (saved in this browser, per lesson) -----------------
// lesson history = { round, last: [keys shown last round], items: { key: {
//   shown, lastRound, right, wrong, lastCorrect, streak } } }
function readStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}
function writeStore(store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable: practice still works, just without memory */
  }
}
export function loadHistory(lessonId) {
  const h = readStore()[lessonId];
  return {
    round: Number(h?.round) || 0,
    last: Array.isArray(h?.last) ? h.last : [],
    items: h?.items && typeof h.items === "object" ? h.items : {},
  };
}
function saveHistory(lessonId, history) {
  const store = readStore();
  store[lessonId] = history;
  writeStore(store);
}
export function resetPractice(lessonId) {
  const store = readStore();
  delete store[lessonId];
  writeStore(store);
}
// Call this each time the learner answers a question.
export function recordAnswer(lessonId, question, correct) {
  if (!question?.key) return;
  const history = loadHistory(lessonId);
  const e = history.items[question.key] || {};
  history.items[question.key] = {
    ...e,
    right: (e.right || 0) + (correct ? 1 : 0),
    wrong: (e.wrong || 0) + (correct ? 0 : 1),
    lastCorrect: Boolean(correct),
    streak: correct ? (e.streak || 0) + 1 : 0,
  };
  saveHistory(lessonId, history);
}

// ---- Choosing questions ----------------------------------------------------
// 0 = missed last time, 1 = new, 2+ = answered correctly (more correct in a
// row means it comes back later).
function rank(entry) {
  if (!entry || (!entry.right && !entry.wrong)) return 1;
  if (entry.lastCorrect === false) return 0;
  return 2 + Math.min(entry.streak || 1, 4);
}
function pickItems(items, history, count) {
  const last = new Set(history.last);
  const order = (list) =>
    shuffled(list).sort(
      (a, b) =>
        rank(history.items[a.key]) - rank(history.items[b.key]) ||
        (history.items[a.key]?.lastRound || 0) -
          (history.items[b.key]?.lastRound || 0),
    );
  // Questions from the previous round only come back if nothing else is left.
  const ordered = order(items.filter((i) => !last.has(i.key)));
  const missed = ordered.filter((i) => rank(history.items[i.key]) === 0);
  const picked = [
    ...missed.slice(0, 2), // up to 2 of every 3 are revisits of missed ones
    ...ordered.filter((i) => rank(history.items[i.key]) !== 0),
    ...missed.slice(2),
    ...order(items.filter((i) => last.has(i.key))),
  ];
  return picked.slice(0, count);
}
function vocabQuestion(word, lesson, format) {
  const others = shuffled(
    [...lesson.vocab, ...lessons[0].vocab].filter((w) => w.word !== word.word),
  );
  const base = { key: "v:" + word.word, kind: "Vocabulary" };
  if (format === 1) {
    const meanings = [...new Set(others.map((w) => w.en))].filter(
      (m) => m !== word.en,
    );
    return {
      ...base,
      question: "What does “" + word.word + "” mean?",
      answer: word.en,
      options: shuffled([word.en, ...meanings.slice(0, 3)]),
      explanation: word.example,
    };
  }
  const names = [...new Set(others.map((w) => w.word))];
  return {
    ...base,
    question: "Which word means “" + word.en + "”?",
    answer: word.word,
    options: shuffled([word.word, ...names.slice(0, 3)]),
    explanation: word.example,
  };
}
// Pass `history` to control it yourself (tests). Without it, the quiz reads
// this browser's saved results and records what it shows.
export function buildQuiz(lesson, history) {
  const remember = history === undefined;
  if (remember) history = loadHistory(lesson.id);
  const grammarItems = questionBank(lesson).map((q) => ({
    ...q,
    key: "g:" + q.question,
    kind: "Grammar",
  }));
  const grammar = pickItems(grammarItems, history, GRAMMAR_PER_QUIZ).map(
    (q) => ({ ...q, options: shuffled(q.options) }),
  );
  const wordItems = lesson.vocab.map((w) => ({ ...w, key: "v:" + w.word }));
  const wordCount = grammar.length ? 6 - grammar.length : wordItems.length;
  const vocab = pickItems(wordItems, history, wordCount).map((w) =>
    // alternate the question style each time a word comes back
    vocabQuestion(w, lesson, (history.items[w.key]?.shown || 0) % 2),
  );
  const quiz = shuffled([...grammar, ...vocab]);
  if (remember) {
    const round = history.round + 1;
    for (const q of quiz) {
      const e = history.items[q.key] || {};
      history.items[q.key] = { ...e, shown: (e.shown || 0) + 1, lastRound: round };
    }
    history.round = round;
    history.last = quiz.map((q) => q.key);
    saveHistory(lesson.id, history);
  }
  return quiz;
}
export function completeLesson(data, lesson, score, total, entry) {
  const prev = data.completedLessons[lesson.id];
  const srs = { ...data.srs };
  for (const word of lesson.vocab) {
    srs[word.id] ??= {
      interval: 1,
      reps: 0,
      nextReview: dayAfter(entry.date, 1),
    };
  }
  return {
    ...data,
    srs,
    streak: recordDay(data.streak, entry.date),
    completedLessons: {
      ...data.completedLessons,
      [lesson.id]: {
        score,
        total,
        date: entry.date,
        attempts: (prev?.attempts || 0) + 1,
        bestScore: Math.max(score, prev?.bestScore || 0),
      },
    },
    xp: data.xp + score * 10 + (prev ? 0 : 20),
    activityLog: [entry, ...data.activityLog].slice(0, 300),
  };
}
export const phrases = [
  {
    id: "attendance",
    group: "Parent enquiries",
    en: "Could you please confirm your child’s attendance?",
    bm: "Bolehkah tuan/puan mengesahkan kehadiran anak tuan/puan?",
  },
  {
    id: "trial",
    group: "Parent enquiries",
    en: "May I help you find a suitable trial class?",
    bm: "Bolehkah saya membantu tuan/puan mencari kelas percubaan yang sesuai?",
  },
  {
    id: "check",
    group: "Parent enquiries",
    en: "Let me check the timetable for you.",
    bm: "Izinkan saya menyemak jadual untuk tuan/puan.",
  },
  {
    id: "patience",
    group: "Parent enquiries",
    en: "Thank you for your patience while we confirm the arrangements.",
    bm: "Terima kasih atas kesabaran tuan/puan sementara kami mengesahkan aturan tersebut.",
  },
  {
    id: "reschedule",
    group: "Class updates",
    en: "Please note that the class has been rescheduled.",
    bm: "Untuk makluman, kelas tersebut telah dijadualkan semula.",
  },
  {
    id: "resume",
    group: "Class updates",
    en: "Classes will resume according to the usual timetable.",
    bm: "Kelas akan disambung semula mengikut jadual biasa.",
  },
  {
    id: "suitable",
    group: "Class updates",
    en: "Please let us know whether the new time is convenient.",
    bm: "Sila maklumkan kepada kami sama ada waktu baharu itu sesuai.",
  },
  {
    id: "fees",
    group: "Fees and payments",
    en: "This is a friendly reminder that the term fee is due soon.",
    bm: "Ini ialah peringatan mesra bahawa tarikh akhir bayaran yuran penggal semakin hampir.",
  },
  {
    id: "receipt",
    group: "Fees and payments",
    en: "Thank you for your payment. Your receipt is attached.",
    bm: "Terima kasih atas bayaran tuan/puan. Resit dilampirkan.",
  },
  {
    id: "rehearsal",
    group: "Rehearsals",
    en: "Please arrive in time to change before rehearsal.",
    bm: "Sila datang lebih awal supaya sempat menukar pakaian sebelum latihan.",
  },
  {
    id: "costume",
    group: "Rehearsals",
    en: "Kindly bring your costume and ballet shoes to the fitting.",
    bm: "Sila bawa kostum dan kasut balet untuk sesi mencuba kostum.",
  },
  {
    id: "enquiries",
    group: "Parent enquiries",
    en: "Should you have any questions, please contact the studio office.",
    bm: "Sekiranya ada pertanyaan, sila hubungi pejabat studio.",
  },
  {
    id: "absence-follow-up",
    group: "Parent enquiries",
    en: "We missed your child in class today. Would you like to arrange a replacement lesson?",
    bm: "Anak tuan/puan tidak hadir ke kelas hari ini. Adakah tuan/puan ingin mengatur kelas ganti?",
  },
  {
    id: "check-payment",
    group: "Fees and payments",
    en: "I’ll check the payment in OClass and send you the receipt.",
    bm: "Saya akan menyemak bayaran dalam OClass dan menghantar resit kepada tuan/puan.",
  },
  {
    id: "teacher-replacement",
    group: "Class updates",
    en: "Could you confirm which studio is available for the replacement lesson?",
    bm: "Bolehkah tuan/puan mengesahkan studio yang tersedia untuk kelas ganti?",
  },
  {
    id: "rad-exam-name",
    group: "RAD examinations",
    en: "Please check that the name on the examination form matches your child’s identification document.",
    bm: "Sila pastikan nama pada borang peperiksaan sama seperti yang tertera pada dokumen pengenalan anak tuan/puan.",
  },
  {
    id: "competition-costume",
    group: "Competitions and events",
    en: "Please let us know who will collect your child’s competition costume.",
    bm: "Sila maklumkan kepada kami siapa yang akan mengambil kostum pertandingan anak tuan/puan.",
  },
  {
    id: "supplier-delivery",
    group: "Office administration",
    en: "Could you confirm when the office supplies will be delivered?",
    bm: "Bolehkah tuan/puan mengesahkan bila bekalan pejabat akan dihantar?",
  },
];
export const dailyPhrase = () =>
  phrases[
    Math.floor(Date.parse(today() + "T12:00:00Z") / 86400000) % phrases.length
  ];
export function togglePhrase(data, phraseId) {
  return {
    ...data,
    savedPhrases: data.savedPhrases.includes(phraseId)
      ? data.savedPhrases.filter((p) => p !== phraseId)
      : [...data.savedPhrases, phraseId],
  };
}
export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      /* Try the local copy command. */
    }
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.style.cssText = "position:fixed;left:-9999px;top:0";
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand("copy");
  field.remove();
  if (!ok)
    throw new Error(
      "Copy is unavailable in this browser. Select the text and copy it manually.",
    );
}