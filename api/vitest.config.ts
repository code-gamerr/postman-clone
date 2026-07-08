import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.ts"],
    setupFiles: ["src/__tests__/setup.ts"],
    globalSetup: ["src/__tests__/globalSetup.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
