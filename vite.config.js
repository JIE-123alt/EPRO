import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { writeOfflineWorker } from "./scripts/build-offline-worker.mjs";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "offline-workspace",
      apply: "build",
      writeBundle: {
        order: "post",
        async handler(options) {
          await writeOfflineWorker(options.dir);
        },
      },
    },
  ],
});
