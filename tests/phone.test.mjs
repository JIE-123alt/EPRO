import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { runInNewContext } from "node:vm";
import { writeOfflineWorker } from "../scripts/build-offline-worker.mjs";
import { appName } from "../src/studio.js";

test("the offline release includes lazy photo assets and revises the cache when they change", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "tutu-offline-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "assets"));
  for (const name of [
    "index.html",
    "manifest.json",
    "assets/writer.js",
    "assets/english.gz",
    "icon-192.png",
    ".env",
    "private.json",
  ]) {
    await writeFile(join(root, name), name);
  }
  await writeOfflineWorker(root);
  const workerPath = join(root, "sw.js");
  const original = await readFile(workerPath, "utf8");
  const files = JSON.parse(original.match(/^const FILES = (.*);$/m)[1]);
  assert.deepEqual(files, [
    "assets/english.gz",
    "assets/writer.js",
    "icon-192.png",
    "index.html",
    "manifest.json",
  ]);
  await writeOfflineWorker(root);
  assert.equal(await readFile(workerPath, "utf8"), original);
  await writeFile(join(root, "assets/english.gz"), "new language data");
  await writeOfflineWorker(root);
  const changed = await readFile(workerPath, "utf8");
  assert.notEqual(changed.split("\n")[0], original.split("\n")[0]);
});

test("a cold navigation or reload of a saved roster returns the offline shell", async () => {
  const scope = "https://studio.example/desk/";
  const handlers = new Map();
  const source = await readFile(
    new URL("../scripts/offline-worker.js", import.meta.url),
    "utf8",
  );
  runInNewContext(source, {
    self: {
      registration: { scope },
      addEventListener: (name, handler) => handlers.set(name, handler),
    },
    URL,
    FILES: ["index.html"],
    VERSION: "test",
    caches: {
      open: async () => ({
        match: async (url) =>
          url === scope + "index.html" ? "cached app" : undefined,
      }),
    },
    fetch: () => {
      throw new Error("Unexpected network request");
    },
  });
  function navigate(url, headers = new Headers()) {
    let response;
    handlers.get("fetch")({
      request: { url, headers, method: "GET", mode: "navigate" },
      respondWith: (value) => {
        response = value;
      },
    });
    return response;
  }
  assert.equal(await navigate(scope + "#/rosters"), "cached app");
  assert.equal(
    await navigate(scope + "index.html?launch=1#/notebook"),
    "cached app",
  );
  assert.equal(navigate(scope + "api/claude"), undefined);
  assert.equal(
    navigate(scope, new Headers({ authorization: "test" })),
    undefined,
  );
});

test("the Home Screen manifest keeps the installation in the published app's directory", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("../public/manifest.json", import.meta.url), "utf8"),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.name, appName);
  assert.equal(manifest.short_name, appName);
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes(`name="apple-mobile-web-app-title" content="${appName}"`));
  assert.ok(html.includes(`name="theme-color" content="${manifest.theme_color}"`));
  const directory = "https://studio.example/iphone/";
  for (const key of ["scope", "start_url", "id"])
    assert.equal(new URL(manifest[key], directory).href, directory);
  assert.ok(
    manifest.icons.every((icon) =>
      new URL(icon.src, directory).href.startsWith(directory),
    ),
  );
});
