import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { ROAR_FOLDER, SOUND_FOLDERS } from "./src/utils/overlaySounds.js";

function listSoundFiles() {
  return [...Object.values(SOUND_FOLDERS), ROAR_FOLDER].flatMap((folder) => {
    const location = fileURLToPath(new URL(`public/assets/sounds/${folder}`, import.meta.url));
    return existsSync(location)
      ? readdirSync(location)
          .filter((name) => name.endsWith(".mp3"))
          .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
          .map((name) => `${folder}/${name.slice(0, -4)}`)
      : [];
  });
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __SOUND_FILES__: JSON.stringify(listSoundFiles()) },
  server: { proxy: { "/api": { target: "http://127.0.0.1:8787", ws: true } } },
});
