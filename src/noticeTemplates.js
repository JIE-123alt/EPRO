import { formatDay, studioName } from "./studio.js";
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
    name: "Fee reminder",
    fields: [
      ["group", "Class or term", "text", "e.g. Grade 2 Ballet, Term 3"],
      ["date", "Payment due date", "date"],
      ["amount", "Amount in RM (optional)", "number", "e.g. 180.00", true],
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
export function composeNotice(type, audience, values) {
  const f = Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, String(v).trim()]),
  );
  const template = templates.find((t) => t.id === type);
  if (!template || !audiences.includes(audience))
    throw new Error("Choose a template and an audience.");
  for (const [key, label, , , optional] of template.fields) {
    if (!optional && !f[key])
      throw new Error("Please complete the field “" + label + "”.");
  }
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
    title = "Studio closure for " + f.occasion;
    message =
      "In observance of " +
      f.occasion +
      ", the studio will be closed from " +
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
    title = "Fee reminder for " + f.group;
    const amount = f.amount
      ? " of RM" +
        Number(f.amount).toLocaleString("en-MY", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "";
    message =
      "This is a reminder that payment" +
      amount +
      " for " +
      f.group +
      " is due by " +
      date +
      ".\n\nIf you have already made payment, please disregard this reminder. Thank you for your attention.";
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
  return {
    title,
    body:
      "Dear " +
      audience.toLowerCase() +
      ",\n\n" +
      message +
      "\n\nKind regards,\n" +
      studioName,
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
