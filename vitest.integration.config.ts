import { resolve } from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(fileURLToPath(new URL(".", import.meta.url))),
      "server-only": resolve("node_modules/server-only/empty.js"),
    },
  },
  test: {
    name: "integration",
    environment: "node",
    include: ["**/*.integration.test.ts", "tests/api/**/*.test.ts", "app/api/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/.next/**", "clips-backend/**"],
  },
});
