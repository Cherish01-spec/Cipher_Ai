import { defineConfig, normalizePath } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
// A missing backend URL must not send visitor credentials to a stale deployment.
if (process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development") {
  const api = process.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (
    !api ||
    !URL.canParse(api) ||
    new URL(api).origin !== api ||
    !api.startsWith("https://")
  ) {
    throw new Error("Set VITE_API_BASE_URL to the HTTPS backend origin without /api.");
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "plan-motion",
              test: /node_modules[\\/](?:framer-motion|motion|motion-dom|motion-utils)[\\/]/,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": normalizePath(fileURLToPath(new URL("./src", import.meta.url))),
    },
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
});
