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
export function questionBank(lesson) {
  return [...(lesson.questions || []), ...(extraQuestions[lesson.id] || [])];
}
// Pass `seen` to control the history yourself (tests). Without it, the quiz
// uses and updates this browser's saved history for the lesson.
export function buildQuiz(lesson, seen) {
  const remember = seen === undefined;
  if (remember) seen = loadSeen(lesson.id);
  const words = shuffled(lesson.vocab);
  const bank = questionBank(lesson);
  // Unseen questions first, then fill from already-seen ones if needed.
  const unseen = shuffled(bank.filter((q) => !seen.includes(q.question)));
  const used = shuffled(bank.filter((q) => seen.includes(q.question)));
  const grammar = shuffled(
    [...unseen, ...used].slice(0, GRAMMAR_PER_QUIZ),
  ).map((q) => ({
    ...q,
    options: shuffled(q.options),
    kind: "Grammar",
  }));
  const pool = [
    ...new Set([
      ...words.map((w) => w.word),
      ...lessons[0].vocab.map((w) => w.word),
    ]),
  ];
  const vocab = (
    grammar.length ? words.slice(0, 6 - grammar.length) : words
  ).map((w) => ({
    question: "Which word means “" + w.en + "”?",
    kind: "Vocabulary",
    answer: w.word,
    options: shuffled([
      w.word,
      ...shuffled(pool.filter((word) => word !== w.word)).slice(0, 3),
    ]),
    explanation: w.example,
  }));
  const quiz = [...grammar, ...vocab];
  if (remember) saveSeen(lesson.id, nextSeen(lesson, seen, quiz));
  return quiz;
}
// Remember which questions were shown; reset once the whole bank is used.
export function nextSeen(lesson, seen = [], quiz = []) {
  const shown = quiz.filter((q) => q.kind === "Grammar").map((q) => q.question);
  const merged = [...new Set([...seen, ...shown])];
  const all = questionBank(lesson).map((q) => q.question);
  return all.every((q) => merged.includes(q)) ? [] : merged;
}
// The seen list lives in this browser only; losing it just repeats questions.
const seenKey = (lessonId) => "cxe-seen-" + lessonId;
export function loadSeen(lessonId) {
  try {
    const list = JSON.parse(localStorage.getItem(seenKey(lessonId)) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
export function saveSeen(lessonId, list) {
  try {
    localStorage.setItem(seenKey(lessonId), JSON.stringify(list));
  } catch {
    /* storage unavailable: practice still works */
  }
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