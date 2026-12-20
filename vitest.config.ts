import { defineConfig } from "vitest/config";

// Core logic (state, data, generator) runs in plain Node. UI tests can opt into a browser-like
// DOM by adding `// @vitest-environment jsdom` at the top of the test file.
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    restoreMocks: true,
  },
});
