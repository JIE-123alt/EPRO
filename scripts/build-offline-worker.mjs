import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

export async function writeOfflineWorker(directory) {
  const root = resolve(directory);
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"),
    )
    .filter(
      (name) =>
        name === "index.html" ||
        name === "manifest.json" ||
        (name !== "sw.js" && /\.(?:css|js|png|webp|woff2|gz)$/.test(name)),
    )
    .sort();
  if (!files.includes("index.html") || !files.includes("manifest.json")) {
    throw new Error(
      "The offline build needs index.html and the web app manifest.",
    );
  }
  const worker = await readFile(
    new URL("./offline-worker.js", import.meta.url),
    "utf8",
  );
  const digest = createHash("sha256").update(worker);
  for (const name of files) {
    digest
      .update(name)
      .update("\0")
      .update(await readFile(join(root, name)));
  }
  const version = digest.digest("hex").slice(0, 24);
  await writeFile(
    join(root, "sw.js"),
    "const VERSION = " +
      JSON.stringify(version) +
      ";\nconst FILES = " +
      JSON.stringify(files) +
      ";\n" +
      worker,
  );
}
