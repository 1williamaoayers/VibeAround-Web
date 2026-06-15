import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import path from "path";
import { defineConfig } from "vite";

const backendTarget = process.env.VITE_VA_BACKEND_URL ?? "http://127.0.0.1:12358";
const packageJson = JSON.parse(
  readFileSync(path.resolve(__dirname, "package.json"), "utf8"),
) as { version?: string };
const packageVersion = packageJson.version ?? "0.0.0";
const backendProxy = {
  "/va/api": { target: backendTarget, changeOrigin: true },
  "/va/ws": { target: backendTarget, changeOrigin: true, ws: true },
};

export default defineConfig(({ mode }) => {
  const versionLabel = mode === "production" ? packageVersion : `${packageVersion} dev`;

  return {
    base: "/va/",
    define: { __APP_VERSION_LABEL__: JSON.stringify(versionLabel) },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        { find: "@va/ui/button", replacement: path.resolve(__dirname, "src/shared/ui/button.tsx") },
        { find: "@va/ui/dropdown-menu", replacement: path.resolve(__dirname, "src/shared/ui/dropdown-menu.tsx") },
        { find: "@va/ui/input", replacement: path.resolve(__dirname, "src/shared/ui/input.tsx") },
        { find: "@va/ui", replacement: path.resolve(__dirname, "src/shared/ui/index.ts") },
        { find: "@va/i18n", replacement: path.resolve(__dirname, "src/shared/i18n/index.tsx") },
        { find: "@va/client", replacement: path.resolve(__dirname, "src/shared/client-ts/index.ts") },
        { find: "@", replacement: path.resolve(__dirname, "src") },
      ],
    },
    server: {
      port: 5180,
      strictPort: true,
      proxy: backendProxy,
    },
    preview: { proxy: backendProxy },
  };
});
