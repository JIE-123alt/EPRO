import test from "node:test";
import assert from "node:assert/strict";
import {
  createWorkbook,
  excelFilename,
  exportRows,
  extractRoster,
} from "../src/roster.js";
import { normalise } from "../src/studio.js";

function word(text, x, y, confidence = 95) {
  return {
    text,
    confidence,
    bbox: { x0: x, x1: x + text.length * 8, y0: y, y1: y + 18 },
  };
}
const block = (words) => ({
  paragraphs: [{ lines: words.map((w) => ({ words: [w] })) }],
});

test("plain printed lists keep spelling, punctuation, order and repeated names", () => {
  const result = extractRoster({
    text: "Name list\n1. Nur Aisyah binti Azman\n2) Mei-Ling O’Tan\n3) Mei-Ling O’Tan\n• 李美玲\n—\n4. A1sha",
  });
  assert.deepEqual(
    result.map((r) => r.name),
    [
      "Nur Aisyah binti Azman",
      "Mei-Ling O’Tan",
      "Mei-Ling O’Tan",
      "李美玲",
      "A1sha",
    ],
  );
  assert.equal(result[4].check, true);
  assert.ok(result.slice(0, 4).every((row) => row.group === "" && !row.check));
});

test("coordinates align names and groups even when the OCR returns whole columns in reverse order", () => {
  const result = extractRoster({
    blocks: [
      block([word("Phone", 480, 50), word("0123456789", 480, 94)]),
      block([
        word("Class", 320, 50),
        word("/", 367, 50),
        word("Group", 380, 50),
        word("Grade", 320, 94),
        word("2", 380, 94),
        word("Junior", 320, 133),
      ]),
      block([
        word("Student", 100, 50),
        word("Name", 168, 50),
        word("Aisha", 100, 92),
        word("Rahman", 168, 93),
        word("Mei-Ling", 100, 132, 63),
        word("Tan", 190, 133),
      ]),
      block([word("No.", 18, 50), word("1", 18, 94), word("2", 18, 132)]),
      block([word("Studio", 100, 0), word("Academy", 167, 0)]),
    ],
  });
  assert.deepEqual(result, [
    { name: "Aisha Rahman", group: "Grade 2", check: false },
    { name: "Mei-Ling Tan", group: "Junior", check: true },
  ]);
});

test("Malay headers and a class before the name map to the correct cells", () => {
  const result = extractRoster({
    blocks: [
      block([
        word("Kelas", 15, 10),
        word("Nama", 160, 10),
        word("Penuh", 220, 10),
        word("Ballet", 15, 51),
        word("1", 75, 51),
        word("Arjun", 160, 51),
        word("Kumar", 220, 51),
      ]),
    ],
  });
  assert.deepEqual(result, [
    { name: "Arjun Kumar", group: "Ballet 1", check: false },
  ]);
});

test("reviewed rows contain only names and groups and require every name", async () => {
  assert.deepEqual(
    exportRows([
      {
        name: " Nur Aisyah ",
        group: " Grade 1 ",
        id: "temporary",
        check: true,
      },
      { name: "=LITERAL" },
    ]),
    [
      { name: "Nur Aisyah", group: "Grade 1" },
      { name: "=LITERAL", group: "" },
    ],
  );
  assert.throws(() => exportRows([]), /name/);
  await assert.rejects(
    createWorkbook([{ name: "  ", group: "Ballet" }]),
    /name/,
  );
  const blob = await createWorkbook([{ name: "王明" }, { name: "=LITERAL" }]);
  assert.deepEqual(
    [...new Uint8Array(await blob.slice(0, 4).arrayBuffer())],
    [0x50, 0x4b, 0x03, 0x04],
  );
});

test("older workspaces receive an empty roster collection and Excel filenames travel between devices", () => {
  assert.deepEqual(normalise({ notices: [{ id: "old" }] }).rosters, []);
  assert.deepEqual(
    normalise({ rosters: [{ id: "saved", title: "Class", rows: [] }] })
      .rosters[0].id,
    "saved",
  );
  assert.equal(
    excelFilename("  Grade 2 / Wednesday: "),
    "Grade 2 Wednesday.xlsx",
  );
  assert.equal(excelFilename(" ??? "), "Studio name list.xlsx");
  assert.equal(excelFilename("CON"), "_CON.xlsx");
});
