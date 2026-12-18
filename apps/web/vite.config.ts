import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Same-origin API in development, as in production (ADR 0007: the session cookie stays first-party).
    proxy: { "/trpc": "http://localhost:3000" },
  },
});
