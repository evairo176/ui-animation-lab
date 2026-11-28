import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxy = {
  "/api/motion": { target: "http://127.0.0.1:4190", changeOrigin: true },
  "/pratinjau": { target: "http://127.0.0.1:4190", changeOrigin: true },
};

// /motion/<proyek>/<file.ext> -> /pratinjau/<proyek>/<file.ext>
// Route SPA /motion (tanpa ekstensi) tidak disentuh, jadi editor tetap jalan.
const alihMotion = {
  name: "alih-motion-ke-pratinjau",
  configureServer(s) { s.middlewares.use(ubah); },
  configurePreviewServer(s) { s.middlewares.use(ubah); },
};
function ubah(req, _res, next) {
  const m = req.url && req.url.match(/^\/motion\/([^/?]+)\/(.+\.[a-z0-9]+)(\?.*)?$/i);
  if (m) req.url = `/pratinjau/${m[1]}/${m[2]}${m[3] || ""}`;
  next();
}

export default defineConfig({
  plugins: [react(), alihMotion],
  server: { port: 4182, host: true, proxy },
  preview: {
    port: 4181,
    host: true,
    proxy,
    allowedHosts: ["lab.evairo.fun", ".evairo.fun"],
  },
});
