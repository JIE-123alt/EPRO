// Tesseract can return one block per column. Use the image coordinates to recover row order.
function physicalLines(blocks) {
  const words = blocks
    .flatMap((block) =>
      (block.paragraphs || []).flatMap((paragraph) =>
        (paragraph.lines || []).flatMap((line) => line.words || []),
      ),
    )
    .filter((word) => word.text?.trim() && word.bbox);
  const centre = (word) => (word.bbox.y0 + word.bbox.y1) / 2;
  words.sort((a, b) => centre(a) - centre(b));
  const rows = [];
  for (const word of words) {
    const y = centre(word);
    const height = Math.max(1, word.bbox.y1 - word.bbox.y0);
    const row = rows.at(-1);
    if (row && Math.abs(y - row.y) <= 0.55 * Math.max(height, row.height)) {
      row.words.push(word);
      row.y += (y - row.y) / row.words.length;
      row.height = Math.max(height, row.height);
    } else {
      rows.push({ y, height, words: [word] });
    }
  }
  return rows.map((row) => row.words.sort((a, b) => a.bbox.x0 - b.bbox.x0));
}

const clean = (text) => text.replace(/[|¦]/g, " ").replace(/\s+/g, " ").trim();
const heading =
  /^(?:(?:student|dancer|class|attendance|registration|ballet|name|participant|senarai|nama|kehadiran)\s+)*(?:roster|list|senarai nama(?: murid| pelajar)?|attendance(?: sheet)?|register|name|names|name list|nama|kehadiran)\s*:?$/i;
const nameHeader = /^(?:name|names|nama)$/;
const groupHeader = /^(?:class|group|kelas|grade)$/;
const otherHeader =
  /^(?:age|umur|contact|phone|telefon|mobile|email|remarks|notes|status|attendance|fees?|number|no|bil|id|date|birth|year)$/;
const qualifier =
  /^(?:full|student|students|dancer|dancers|pupil|participant|first|last|murid|pelajar|penuh|of)$/;
const headerLabel = (word) => word.text.replace(/[^\p{L}]/gu, "").toLowerCase();

function columns(words) {
  const labels = words.map(headerLabel);
  const nameIndex = labels.findIndex((label) => nameHeader.test(label));
  if (
    nameIndex < 0 ||
    labels.some(
      (label) =>
        label &&
        !nameHeader.test(label) &&
        !groupHeader.test(label) &&
        !otherHeader.test(label) &&
        !qualifier.test(label),
    )
  )
    return null;

  const firstNameWord =
    nameIndex > 0 && qualifier.test(labels[nameIndex - 1])
      ? nameIndex - 1
      : nameIndex;
  const tolerance = Math.max(
    3,
    (words[nameIndex].bbox.y1 - words[nameIndex].bbox.y0) * 0.55,
  );
  const starts = [];
  for (let index = 0; index < labels.length; index++) {
    const label = labels[index];
    let kind;
    if (index === firstNameWord) kind = "name";
    else if (groupHeader.test(label)) kind = "group";
    else if (otherHeader.test(label)) kind = "other";
    else continue;
    // Multi-word labels like "Class / group" occupy one column.
    if (kind !== starts.at(-1)?.kind)
      starts.push({ kind, x: words[index].bbox.x0 - tolerance });
  }
  function range(kind) {
    const index = starts.findIndex((column) => column.kind === kind);
    if (index < 0) return [Infinity, Infinity];
    return [
      index === 0 ? -Infinity : starts[index].x,
      starts[index + 1]?.x ?? Infinity,
    ];
  }
  return { name: range("name"), group: range("group") };
}

function candidate(name, group = "", lowConfidence = false) {
  const value = clean(name)
    .replace(/^\s*(?:[-•●▪–]|\d{1,5}(?:[.)\]:-]\s*|\s+))\s*/u, "")
    .trim();
  if (!value || !/\p{L}/u.test(value) || heading.test(value)) return null;
  return {
    name: value,
    group: clean(group),
    check: lowConfidence || /\d/.test(value),
  };
}

export function extractRoster({ text = "", blocks = [] }) {
  const lines = physicalLines(blocks || []);
  if (!lines.length)
    return text
      .split(/\r?\n/)
      .map((line) => candidate(line))
      .filter(Boolean);
  const header = lines.findIndex((words) => columns(words));
  let layout = null;
  const rows = [];
  for (const words of lines.slice(Math.max(0, header))) {
    const found = columns(words);
    if (found) {
      layout = found;
      continue;
    }
    const part = ([start, end]) =>
      words.filter((word) => word.bbox.x0 >= start && word.bbox.x0 < end);
    const names = layout ? part(layout.name) : words;
    const groups = layout ? part(layout.group) : [];
    const join = (entries) => entries.map((word) => word.text).join(" ");
    const uncertain = [...names, ...groups].some(
      (word) => typeof word.confidence === "number" && word.confidence < 75,
    );
    const row = candidate(join(names), join(groups), uncertain);
    if (row) rows.push(row);
  }
  return rows;
}

export function exportRows(rows) {
  if (!rows?.length || rows.some((row) => !row.name?.trim())) {
    throw new Error("Enter a name in every row, or remove the empty rows.");
  }
  return rows.map(({ name, group }) => ({
    name: name.trim(),
    group: (group || "").trim(),
  }));
}

export function excelFilename(title) {
  let basename = title
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100)
    .replace(/[. ]+$/, "");
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(basename))
    basename = "_" + basename;
  return (basename || "Studio name list") + ".xlsx";
}

export async function createWorkbook(rows) {
  const valid = exportRows(rows);
  const { default: writeExcel } = await import("write-excel-file/universal");
  const withGroup = valid.some((row) => row.group);
  const header = (value) => ({
    type: String,
    value,
    fontWeight: "bold",
    color: "#FFFFFF",
    backgroundColor: "#834761",
  });
  const sheet = [
    (withGroup ? ["No.", "Name", "Class / group"] : ["No.", "Name"]).map(
      header,
    ),
  ];
  valid.forEach((row, index) => {
    const cells = [
      { type: Number, value: index + 1 },
      { type: String, value: row.name },
    ];
    if (withGroup) cells.push({ type: String, value: row.group });
    sheet.push(cells);
  });
  return writeExcel(sheet, {
    sheet: "Name list",
    columns: (withGroup ? [9, 42, 26] : [9, 42]).map((width) => ({ width })),
    stickyRowsCount: 1,
  }).toBlob();
}
