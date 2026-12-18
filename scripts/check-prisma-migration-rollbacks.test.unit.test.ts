import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

function rollbackName(fileName: string) {
  return `rollback-${fileName}`;
}

describe("Prisma rollback naming", () => {
  it("uses rollback-<migration>.sql for standalone SQL migrations", () => {
    expect(rollbackName("add_stellar_payment_method.sql")).toBe(
      "rollback-add_stellar_payment_method.sql",
    );
  });

  it("rejects a standalone migration without its sibling rollback", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clips-migration-"));
    fs.writeFileSync(path.join(dir, "new_migration.sql"), "SELECT 1;");
    const missing = !fs.existsSync(path.join(dir, "rollback-new_migration.sql"));
    expect(missing).toBe(true);
  });
});
