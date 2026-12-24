import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // The API's own setting, so changing its port in apps/api/.env is enough.
  const { PORT = "3000" } = loadEnv(mode, "../api", "PORT");
  return {
    plugins: [react(), tailwindcss()],
    resolve: { tsconfigPaths: true },
    server: {
      // Same-origin API in development, as in production (ADR 0007: the session cookie stays first-party).
      proxy: { "/trpc": `http://localhost:${PORT}` },
    },
  };
});
