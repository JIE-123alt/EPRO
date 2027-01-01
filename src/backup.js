import { checkEvent } from "./calendar.js";
import { defaultData, normalise, readPractice } from "./studio.js";

const format = "cxe-backup";
const version = 1;
export const maxBackupSize = 20 * 1024 * 1024;

const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const isText = (v) => v == null || ["string", "number"].includes(typeof v);
const textFields = (item, keys) =>
  isObject(item) && keys.every((key) => isText(item[key]));

// What the pages need from each saved item in order to open it safely.
const itemChecks = {
  activityLog: (e) => textFields(e, ["id", "date", "type", "text"]),
  notices: (n) =>
    textFields(n, ["id", "title", "body", "template", "audience"]) &&
    (n.fields == null || isObject(n.fields)),
  customLessons: (l) =>
    textFields(l, ["id", "title"]) &&
    Array.isArray(l.vocab) &&
    l.vocab.every((w) => textFields(w, ["id", "word", "en", "example"])),
  savedPhrases: (p) => typeof p === "string",
  rosters: (r) =>
    textFields(r, ["id", "title"]) &&
    Array.isArray(r.rows) &&
    r.rows.every((row) => textFields(row, ["name", "group"])),
  calendar: (e) => {
    try {
      return !!e.id && textFields(e, ["id", "note"]) && !!checkEvent(e);
    } catch {
      return false;
    }
  },
};
const damaged = () =>
  new Error("This backup file is damaged, so nothing was changed.");

// Only the workspace's own records, in case the saved data holds anything else.
function pickWorkspace(data) {
  return Object.fromEntries(
    Object.keys(defaultData)
      .filter((key) => data[key] !== undefined)
      .map((key) => [key, data[key]]),
  );
}
export function makeBackup(data, savedAt = new Date().toISOString()) {
  return {
    format,
    version,
    savedAt,
    workspace: pickWorkspace(data),
    practice: readPractice(),
  };
}
// The text of a backup file, read back once so that a file which could not be
// restored is never handed over as a good backup.
export function backupText(data, savedAt) {
  const text = JSON.stringify(makeBackup(data, savedAt), null, 1);
  try {
    readBackup(text);
  } catch {
    throw new Error("The backup could not be made. Your work in CXE is unchanged.");
  }
  return text;
}
export const backupFilename = (date) => "CXE backup " + date + ".json";

// Turns the text of a backup file into a workspace, or explains why it can't.
export function readBackup(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new Error("This is not a CXE backup file. Choose the .json file that CXE saved.");
  }
  if (!isObject(file) || file.format !== format)
    throw new Error("This is not a CXE backup file. Choose the .json file that CXE saved.");
  if (file.version > version)
    throw new Error("This backup comes from a newer version of CXE. Update the app, then try again.");
  if (!isObject(file.workspace) || Number.isNaN(Date.parse(file.savedAt)))
    throw damaged();
  const raw = pickWorkspace(file.workspace);
  for (const [key, check] of Object.entries(itemChecks)) {
    if (raw[key] == null) continue;
    if (!Array.isArray(raw[key]) || !raw[key].every(check)) throw damaged();
  }
  if (raw.completedLessons != null && !isObject(raw.completedLessons))
    throw damaged();
  if (raw.srs != null && !(isObject(raw.srs) && Object.values(raw.srs).every(isObject)))
    throw damaged();
  return {
    savedAt: file.savedAt,
    workspace: normalise(raw),
    practice: isObject(file.practice) ? file.practice : {},
  };
}

const count = (n, one, many = one + "s") => n + " " + (n === 1 ? one : many);
export function describeWorkspace(data) {
  const notes = data.activityLog.filter((e) => e.type === "manual").length;
  return [
    count(data.notices.length, "saved draft"),
    count(data.rosters.length, "name list"),
    count(notes, "note"),
    count(Object.keys(data.completedLessons).length, "completed lesson"),
    count(data.savedPhrases.length, "saved phrase"),
    data.calendar ? "your calendar changes" : "the original 2027 calendar",
  ];
}
