import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import path from "path";
import { defineConfig } from "vite";

const backendTarget = process.env.VITE_VA_BACKEND_URL ?? "http://127.0.0.1:12358";
const packageJson = JSON.parse(readFileSync(path.resolve(__dirname, "package.json"), "utf8"));
const packageVersion = packageJson.version ?? "0.0.0";

export default defineConfig(({ mode }) => ({
  base: "/va/",
  define: { __APP_VERSION_LABEL__: JSON.stringify(mode === "production" ? packageVersion : `${packageVersion} dev`) },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "@va/ui/button", replacement: path.resolve(__dirname, "src/shared/ui/src/button.tsx") },
      { find: "@va/ui/dropdown-menu", replacement: path.resolve(__dirname, "src/shared/ui/src/dropdown-menu.tsx") },
      { find: "@va/ui/input", replacement: path.resolve(__dirname, "src/shared/ui/src/input.tsx") },
      { find: "@va/ui", replacement: path.resolve(__dirname, "src/shared/ui/src/index.ts") },
      { find: "@va/i18n", replacement: path.resolve(__dirname, "src/shared/i18n/src/index.tsx") },
      { find: "@va/client", replacement: path.resolve(__dirname, "src/shared/client-ts/src/index.ts") },
      { find: "@", replacement: path.resolve(__dirname, "src") },
    ],
  },
  server: { port: 5180, strictPort: true, proxy: { "/va/api": { target: backendTarget, changeOrigin: true }, "/va/ws": { target: backendTarget, changeOrigin: true, ws: true } } },
  preview: { proxy: { "/va/api": { target: backendTarget, changeOrigin: true }, "/va/ws": { target: backendTarget, changeOrigin: true, ws: true } } },
}));
