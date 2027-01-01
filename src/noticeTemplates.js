import { formatDay } from "./studio.js";
// A field is [key, label, input, placeholder, optional, options]. options may
// list choices for a select, input limits, or the scope it belongs to.
const scopeField = [
  "scope",
  "Notice for",
  "select",
  "",
  false,
  {
    choices: [
      ["public", "Public class"],
      ["private", "Private (personal tuition)"],
    ],
  },
];
const studentField = [
  "student",
  "Student name",
  "text",
  "e.g. Aisyah Rahman",
  false,
  { scope: "private" },
];
export const templates = [
  {
    id: "reschedule",
    name: "Class rescheduling",
    fields: [
      ["group", "Class or group", "text", "e.g. Grade 1 Ballet"],
      ["original", "Original class date", "date"],
      ["date", "New class date", "date"],
      ["time", "New time (MYT)", "time"],
      ["venue", "Venue (optional)", "text", "e.g. Studio B", true],
    ],
  },
  {
    id: "closure",
    name: "Holiday closure",
    fields: [
      ["occasion", "Holiday or occasion", "text", "e.g. Hari Raya Aidilfitri"],
      ["date", "First day of closure", "date"],
      ["resume", "Classes resume on", "date"],
    ],
  },
  {
    id: "fees",
    name: "Tuition fee reminder",
    defaults: { scope: "public" },
    fields: [
      scopeField,
      studentField,
      ["group", "Class or term", "text", "e.g. Grade 2 Ballet, Term 3"],
      ["date", "Payment due date", "date"],
      ["amount", "Amount in RM (optional)", "number", "e.g. 150.00", true],
    ],
  },
  {
    id: "extra",
    name: "Extra lesson charges",
    defaults: {
      scope: "public",
      monthly: "150",
      weeks: "4",
      discount: "5",
      lessons: "1",
    },
    fields: [
      scopeField,
      studentField,
      ["group", "Class or term", "text", "e.g. Grade 2 Ballet, Term 3"],
      ["monthly", "Monthly tuition fee (RM)", "number", "e.g. 150.00"],
      [
        "weeks",
        "Weekly lessons this month",
        "number",
        "e.g. 4",
        false,
        { min: "1", max: "6", step: "1" },
      ],
      [
        "discount",
        "Extra lesson discount (%)",
        "number",
        "e.g. 5",
        false,
        { min: "0", max: "99", step: "0.5" },
      ],
      [
        "lessons",
        "Number of extra lessons",
        "number",
        "e.g. 2",
        false,
        { min: "1", max: "50", step: "1" },
      ],
      ["date", "Payment due date", "date"],
    ],
  },
  {
    id: "rehearsal",
    name: "Rehearsal invitation",
    fields: [
      ["event", "Rehearsal or performance", "text", "e.g. Year-end recital"],
      ["date", "Rehearsal date", "date"],
      ["time", "Start time (MYT)", "time"],
      ["venue", "Rehearsal venue", "text", "e.g. Main studio"],
    ],
  },
  {
    id: "general",
    name: "General announcement",
    fields: [
      ["subject", "Subject", "text", "e.g. Costume collection arrangements"],
      [
        "message",
        "Message for your audience",
        "textarea",
        "Enter the details you want to communicate.",
      ],
    ],
  },
];
export const audiences = [
  "Parents and guardians",
  "Dancers",
  "Teachers and staff",
];
function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return (
    (hours % 12 || 12) +
    "." +
    String(minutes).padStart(2, "0") +
    (hours < 12 ? " am" : " pm")
  );
}
export function formatRM(sen) {
  return (
    "RM" +
    (sen / 100).toLocaleString("en-MY", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}
// Values the writer shows and uses: saved details over the template defaults.
export function fieldValues(template, values = {}) {
  const merged = { ...template.defaults, ...values };
  return Object.fromEntries(
    Object.entries(merged).map(([k, v]) => [k, String(v ?? "").trim()]),
  );
}
// Whether a field applies to the chosen notice scope (public or private).
export function fieldShown(field, values) {
  const scope = field[5]?.scope;
  return !scope || (values.scope || "public") === scope;
}
// Extra lesson rate: the monthly fee spread over the weekly lessons in the
// month, less the extra lesson discount. Amounts are kept in sen and the
// per-lesson rate is rounded once, so the total is always rate × lessons.
export function extraLessonCharge({ monthly, weeks, discount, lessons }) {
  const fee = Number(monthly),
    w = Number(weeks),
    d = Number(discount),
    n = Number(lessons);
  if (!(fee > 0) || !Number.isFinite(fee))
    throw new Error("Enter a monthly tuition fee greater than zero.");
  if (!Number.isInteger(w) || w < 1 || w > 6)
    throw new Error(
      "Enter the weekly lessons this month as a whole number from 1 to 6.",
    );
  if (!Number.isFinite(d) || d < 0 || d >= 100)
    throw new Error("Enter a discount from 0 up to (but not including) 100%.");
  if (!Number.isInteger(n) || n < 1)
    throw new Error(
      "Enter the number of extra lessons as a whole number of at least 1.",
    );
  const sen = (x) => Math.round(Number(x.toFixed(6)));
  const monthlySen = sen(fee * 100);
  const weeklySen = sen(monthlySen / w);
  const rateSen = sen((monthlySen * (100 - d)) / (w * 100));
  return {
    monthlySen,
    weeks: w,
    discount: d,
    lessons: n,
    weeklySen,
    discountSen: weeklySen - rateSen,
    rateSen,
    totalSen: rateSen * n,
  };
}
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
export function composeNotice(type, audience, values) {
  const template = templates.find((t) => t.id === type);
  if (!template || !audiences.includes(audience))
    throw new Error("Choose a template and an audience.");
  const f = fieldValues(template, values);
  for (const field of template.fields) {
    const [key, label, , , optional] = field;
    if (!optional && fieldShown(field, f) && !f[key])
      throw new Error("Please complete the field “" + label + "”.");
  }
  const personal = template.defaults?.scope && f.scope === "private";
  let title, message;
  const date = formatDay(f.date);
  if (type === "reschedule") {
    title = "Revised class arrangements for " + f.group;
    message =
      "Please note the following change to the timetable for " +
      f.group +
      ". The class originally scheduled for " +
      formatDay(f.original) +
      " will now take place on " +
      date +
      " at " +
      formatTime(f.time) +
      (f.venue ? " (" + f.venue + ")" : "") +
      ".\n\nPlease let us know if you have any questions about the revised arrangements.";
  } else if (type === "closure") {
    if (f.resume <= f.date)
      throw new Error(
        "The resumption date must be after the first day of closure.",
      );
    // A term break is taken, not observed like a holiday.
    const isBreak = /\bbreak\b/i.test(f.occasion);
    const occasion = isBreak
      ? "the " +
        f.occasion.replace(/^the\s+/i, "").replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())
      : f.occasion;
    title = "Studio closure for " + occasion;
    message =
      (isBreak
        ? "The studio will be closed for " + occasion + " from "
        : "In observance of " +
          occasion +
          ", the studio will be closed from ") +
      date +
      ". Classes will resume on " +
      formatDay(f.resume) +
      ".\n\nThank you for taking note of these arrangements.";
  } else if (type === "fees") {
    if (
      f.amount &&
      (!Number.isFinite(Number(f.amount)) || Number(f.amount) <= 0)
    )
      throw new Error("Enter an amount greater than zero or leave it blank.");
    const amount = f.amount
      ? " of " + formatRM(Math.round(Number(f.amount) * 100))
      : "";
    if (personal) {
      title = "Personal tuition fee reminder for " + f.student;
      message =
        "This is a reminder that the personal tuition fee" +
        amount +
        " for " +
        f.student +
        " (" +
        f.group +
        ") is due by " +
        date +
        ".";
    } else {
      title = "Tuition fee reminder for " + f.group;
      message =
        "This is a reminder that the tuition fee" +
        amount +
        " for " +
        f.group +
        " is due by " +
        date +
        ".";
    }
    message +=
      "\n\nIf you have already made payment, please disregard this reminder. Thank you for your attention.";
  } else if (type === "extra") {
    const c = extraLessonCharge(f);
    const who = personal
      ? f.student + "’s personal tuition (" + f.group + ")"
      : f.group;
    title = "Extra lesson charges for " + (personal ? f.student : f.group);
    message =
      "Extra lessons for " +
      who +
      " are charged at " +
      formatRM(c.rateSen) +
      " per lesson. This is the monthly tuition fee of " +
      formatRM(c.monthlySen) +
      " divided by " +
      plural(c.weeks, "weekly lesson", "weekly lessons") +
      " this month (" +
      formatRM(c.weeklySen) +
      " per lesson), less a " +
      c.discount +
      "% extra lesson discount.\n\nThe total for " +
      plural(c.lessons, "extra lesson", "extra lessons") +
      " is " +
      formatRM(c.totalSen) +
      ", due by " +
      date +
      ".\n\nIf you have already made payment, please disregard this notice. Thank you for your attention.";
  } else if (type === "rehearsal") {
    title = "Rehearsal arrangements for " + f.event;
    message =
      "The rehearsal for " +
      f.event +
      " will take place on " +
      date +
      " at " +
      formatTime(f.time) +
      ". The venue is " +
      f.venue +
      ".\n\nKindly confirm your availability with the studio office.";
  } else {
    title = f.subject;
    message = f.message;
  }
  const greeting = !personal
    ? audience.toLowerCase()
    : audience === "Dancers"
      ? f.student
      : audience === "Parents and guardians"
        ? "parent or guardian of " + f.student
        : audience.toLowerCase();
  return {
    title,
    body:
      "Dear " +
      greeting +
      ",\n\n" +
      message +
      "\n\nKind regards,\nStudio Administration",
  };
}

// Deliberately narrow edits leave names, dates, quantities and policies with the writer.
const writingRules = [
  [/\b(?:pls|plz)\b/i, "please", "Spell out text-message abbreviations."],
  [/\bthx\b/i, "thank you", "Use the full expression in a formal notice."],
  [
    /\bas per discuss\b/i,
    "as discussed",
    "Use the past participle after “as”.",
  ],
  [/\bkindly to\b/i, "kindly", "Use the base verb directly after “kindly”."],
  [
    /\bwould like to informed\b/i,
    "would like to inform",
    "Use the base verb after “to”.",
  ],
  [
    /\bwill be close(?=\s+(?:on|from|for|until|during)\b)/i,
    "will be closed",
    "Use “closed” to describe the state of the studio.",
  ],
  [
    /\bhas been postpone\b/i,
    "has been postponed",
    "Use a past participle after “has been”.",
  ],
  [/\bdiscuss about\b/i, "discuss", "Use “discuss” directly before the topic."],
  [/\binformations\b/i, "information", "“Information” is an uncountable noun."],
  [/\brehearsel\b/i, "rehearsal", "Check the spelling of “rehearsal”."],
  [
    /\benrollment\b/i,
    "enrolment",
    "Use the British spelling common in Malaysia.",
  ],
  [
    /\bcenter\b/i,
    "centre",
    "Consider British spelling unless this is an official name.",
  ],
];
export function writingChecks(text) {
  return writingRules.flatMap(([pattern, replacement, reason]) => {
    const match = pattern.exec(text);
    if (!match) return [];
    const before = match[0];
    const startOfSentence = /(?:^|[.!?]\s*|\n\s*)$/.test(
      text.slice(0, match.index),
    );
    const after =
      /^[A-Z]/.test(before) || startOfSentence
        ? replacement[0].toUpperCase() + replacement.slice(1)
        : replacement;
    return [{ before, after, reason, index: match.index }];
  });
}
