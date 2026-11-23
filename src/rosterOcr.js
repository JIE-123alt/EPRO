import workerSource from "tesseract.js/dist/worker.min.js?raw";
import coreSource from "tesseract.js-core/tesseract-core-lstm.wasm.js?raw";
import englishModel from "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url";
import { extractRoster } from "./roster";

export async function scanRoster(photoUrl, signal, onProgress) {
  const img = new Image();
  img.src = photoUrl;
  try {
    await img.decode();
  } catch {
    throw new Error(
      "This photo format could not be opened. Try a JPG, PNG or screenshot.",
    );
  }
  signal.throwIfAborted();
  const scale = Math.min(
    1,
    2800 / Math.max(img.naturalWidth, img.naturalHeight),
    Math.sqrt(5000000 / (img.naturalWidth * img.naturalHeight)),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const model = await fetch(englishModel, { signal });
  if (!model.ok)
    throw new Error("The text reader could not load. Please try again.");
  const bytes = new Uint8Array(await model.arrayBuffer());
  signal.throwIfAborted();
  // The worker, its non-SIMD WASM engine and language data are all bundled locally.
  const script = URL.createObjectURL(
    new Blob([coreSource, "\n;\n", workerSource], {
      type: "application/javascript",
    }),
  );
  let worker, rejectJob;
  const abort = () =>
    rejectJob?.(new DOMException("Scan cancelled", "AbortError"));
  try {
    worker = new Worker(script);
    // Tesseract's worker accepts separate loadLanguage and initialize jobs. Load bytes
    // from the bundled model, then initialise by its language code. No CDN is needed.
    const run = (action, payload, transfer = []) =>
      new Promise((resolve, reject) => {
        signal.throwIfAborted();
        rejectJob = reject;
        worker.onerror = () =>
          reject(new Error("The text reader stopped unexpectedly."));
        worker.onmessage = ({ data: message }) => {
          if (message.jobId !== action) return;
          if (message.status === "reject")
            reject(
              new Error("The text reader could not complete " + action + "."),
            );
          if (message.status === "resolve") resolve(message.data);
          if (
            message.status === "progress" &&
            message.data.status === "recognizing text"
          )
            onProgress(Math.round(message.data.progress * 100));
        };
        worker.postMessage(
          { workerId: "roster", jobId: action, action, payload },
          transfer,
        );
      });
    signal.addEventListener("abort", abort, { once: true });
    await run("load", { options: { lstmOnly: true } });
    await run(
      "loadLanguage",
      {
        langs: [{ code: "eng", data: bytes }],
        options: { cacheMethod: "none", lstmOnly: true },
      },
      [bytes.buffer],
    );
    await run("initialize", { langs: "eng", oem: 1, config: {} });
    await run("setParameters", {
      params: { tessedit_pageseg_mode: "11", user_defined_dpi: "300" },
    });
    const picture = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!picture) throw new Error("The image could not be prepared.");
    const image = new Uint8Array(await picture.arrayBuffer());
    const data = await run(
      "recognize",
      {
        image,
        options: { rotateAuto: true },
        output: { text: true, blocks: true },
      },
      [image.buffer],
    );
    return { rows: extractRoster(data), text: data.text || "" };
  } finally {
    signal.removeEventListener("abort", abort);
    worker?.terminate();
    URL.revokeObjectURL(script);
    canvas.width = canvas.height = 0;
  }
}
