import test from "node:test";
import assert from "node:assert/strict";
import { backupText, describeWorkspace, makeBackup, readBackup } from "../src/backup.js";
import { studioCalendar } from "../src/calendar.js";
import { normalise } from "../src/studio.js";

const workspace = normalise({
  completedLessons: { l1: { score: 5, total: 6, attempts: 1 } },
  srs: { w1: { interval: 2, reps: 1, nextReview: "2027-01-03" } },
  activityLog: [{ id: "a", date: "2027-01-01", type: "manual", text: "Note" }],
  notices: [
    { id: "n", title: "Fees", body: "Dear…", template: "fees", fields: { group: "Term 3" } },
    { id: "old", title: "Older draft", body: "Hello" }, // saved before templates
  ],
  savedPhrases: ["p1"],
  rosters: [{ id: "r", title: "Grade 1", rows: [{ name: "Aisyah", group: "" }] }],
  calendar: studioCalendar,
});
const file = (change = {}) =>
  JSON.stringify({ ...makeBackup(workspace, "2027-01-01T04:00:00.000Z"), ...change });

test("a backup restores the whole workspace", () => {
  const backup = readBackup(file());
  assert.deepEqual(backup.workspace, workspace);
  assert.equal(backup.savedAt, "2027-01-01T04:00:00.000Z");
  assert.deepEqual(describeWorkspace(backup.workspace), [
    "2 saved drafts",
    "1 name list",
    "1 note",
    "1 completed lesson",
    "1 saved phrase",
    "your calendar changes",
  ]);
  assert.deepEqual(readBackup(JSON.stringify(makeBackup(normalise({})))).workspace, normalise({}));
});

test("other files and newer backups are refused", () => {
  for (const text of ["", "not json", "[]", "null", '{"notices":[]}'])
    assert.throws(() => readBackup(text), /not a CXE backup/);
  assert.throws(() => readBackup(file({ version: 2 })), /newer version/);
  assert.throws(() => readBackup(file().slice(0, 200)), /not a CXE backup/);
});

test("damaged records are refused instead of partly restored", () => {
  const damagedBy = (change) =>
    assert.throws(
      () => readBackup(file({ workspace: { ...workspace, ...change } })),
      /damaged/,
      JSON.stringify(change),
    );
  damagedBy({ notices: {} });
  damagedBy({ notices: [null] });
  damagedBy({ notices: [{ id: "n", title: { en: "x" }, body: "" }] });
  damagedBy({ rosters: [{ id: "r", title: "No rows" }] });
  damagedBy({ customLessons: [{ id: "c", title: "No words" }] });
  damagedBy({ savedPhrases: [1] });
  damagedBy({ calendar: [{ ...studioCalendar[0], kind: "party" }] });
  damagedBy({ calendar: [{ ...studioCalendar[0], start: "January" }] });
  damagedBy({ srs: { w1: null } });
  assert.throws(() => readBackup(file({ workspace: null })), /damaged/);
  assert.throws(() => readBackup(file({ savedAt: "never" })), /damaged/);
});

test("a backup that could not be restored is never saved", () => {
  assert.deepEqual(readBackup(backupText(workspace)).workspace, workspace);
  assert.throws(() => backupText({ ...workspace, rosters: [{ id: "r" }] }), /could not be made/);
});

test("backups leave out anything that is not workspace data", () => {
  const backup = makeBackup({ ...workspace, access_token: "x" });
  assert.equal(backup.workspace.access_token, undefined);
});
