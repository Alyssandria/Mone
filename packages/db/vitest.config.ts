import { defineConfig } from "vitest/config";

// Starting an in-process Postgres takes several seconds, and longer when packages are tested in parallel.
export default defineConfig({ test: { hookTimeout: 60_000 } });
