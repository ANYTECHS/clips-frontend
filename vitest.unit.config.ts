import { resolve } from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(fileURLToPath(new URL(".", import.meta.url))),
    },
  },
  test: {
    environment: "node",
    include: ["**/*.unit.test.ts", "**/*.unit.test.tsx"],
    exclude: ["**/node_modules/**", "**/.next/**", "clips-backend/**"],
  },
});
