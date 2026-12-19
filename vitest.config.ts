import { resolve } from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

/**
 * Default Vitest config for direct runs.
 * Dedicated unit/integration config files are used by package scripts.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(fileURLToPath(new URL(".", import.meta.url))),
      "server-only": resolve("node_modules/server-only/empty.js"),
    },
  },
  test: {
    environment: "node",
    include: ["**/*.unit.test.ts", "**/*.integration.test.ts", "tests/api/**/*.test.ts", "app/api/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/.next/**", "clips-backend/**"],
  },
});
