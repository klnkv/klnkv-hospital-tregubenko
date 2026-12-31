import { cpSync, renameSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import viteReact from "@vitejs/plugin-react";
const path = (s: string) => fileURLToPath(new URL(s, import.meta.url));

// Standalone deployment. All URLs stay relative to the pack's directory.
export default defineConfig({
  root: path("./pages-entry"),
  base: "./",
  publicDir: false,
  plugins: [
    viteReact(),
    {
      name: "live-location-pack",
      apply: "build",
      writeBundle() {
        for (const entry of [
          "maps/atlas.svg",
          "maps/brama.svg",
          "sets/brama",
          "materials/r10",
          "studio",
        ]) {
          cpSync(path("./public/" + entry), path("./dist-live/" + entry), {
            recursive: true,
          });
        }
        renameSync(
          path("./dist-live/live.html"),
          path("./dist-live/index.html"),
        );
        cpSync(
          path("./public/maps/live.svg"),
          path("./dist-live/maps/live.svg"),
        );
        cpSync(path("./public/sets/live"), path("./dist-live/sets/live"), {
          recursive: true,
        });
      },
    },
  ],
  resolve: { alias: { "@": path("./src") } },
  build: {
    outDir: path("./dist-live"),
    emptyOutDir: true,
    rollupOptions: { input: path("./pages-entry/live.html") },
  },
});
