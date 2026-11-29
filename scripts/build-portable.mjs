import { build } from "vite";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root));
const dataUrl = async (path, mime) =>
  "data:" +
  mime +
  ";base64," +
  (await read("public/" + path)).toString("base64");
const bundle = await build({
  base: "/",
  define: {
    "import.meta.env.VITE_SUPABASE_URL": '""',
    "import.meta.env.VITE_SUPABASE_ANON_KEY": '""',
  },
  build: {
    write: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const output = bundle.output;
const entry = output.find((file) => file.type === "chunk" && file.isEntry);
const style = output.find((file) => file.fileName.endsWith(".css"));
let html = String(output.find((file) => file.fileName === "index.html").source);
let css = String(style.source);
for (const name of ["dm-sans", "playfair-display", "playfair-display-italic"]) {
  css = css.replaceAll(
    "/fonts/" + name + ".woff2",
    await dataUrl("fonts/" + name + ".woff2", "font/woff2"),
  );
}
const icon = await dataUrl("icon-192.png", "image/png");
const js = entry.code
  .replaceAll("/icon-192.png", icon)
  .replaceAll(
    "/art/pointe-shoes.webp",
    await dataUrl("art/pointe-shoes.webp", "image/webp"),
  )
  .replace(/<\/script/gi, "<\\/script");
const licences = await Promise.all(
  ["DM-Sans", "Playfair-Display"].map(async (font) =>
    (await read("public/fonts/" + font + "-LICENSE.txt")).toString(),
  ),
);
licences.push((await read("public/licences/ocr-and-excel.txt")).toString());
html = html
  .replace(/<script\b[^>]*src="[^"]+"[^>]*><\/script>/g, "")
  .replace(
    /<link\b[^>]*rel="(?:stylesheet|manifest|apple-touch-icon)"[^>]*>/g,
    "",
  )
  .replace("/icon-192.png", icon)
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    "</body>",
    () =>
      '<script type="text/plain" id="third-party-licences">' +
      licences.join("\n\n") +
      '</script><script type="module">' +
      js +
      "</script></body>",
  );
const dir = resolve("dist-portable");
await mkdir(dir, { recursive: true });
await writeFile(resolve(dir, "CXE.html"), html);
await writeFile(
  resolve(dir, "Open on phone.py"),
  await read("scripts/open-on-phone.py"),
);
console.log("Standalone app written to dist-portable/CXE.html");
