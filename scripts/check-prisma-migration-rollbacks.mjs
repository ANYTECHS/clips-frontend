import fs from "node:fs";
import path from "node:path";

const migrationsDir = path.resolve("clips-backend/prisma/migrations");
const migrationDoc = path.resolve("clips-backend/prisma/MIGRATIONS.md");

if (!fs.existsSync(migrationsDir)) {
  console.error("Missing clips-backend/prisma/migrations");
  process.exit(1);
}

const entries = fs
  .readdirSync(migrationsDir, { withFileTypes: true })
  .filter((entry) =>
    entry.isDirectory() ||
    (entry.name.endsWith(".sql") &&
      !entry.name.startsWith("rollback-")),
  );

const missing = [];

for (const entry of entries) {
  if (entry.isDirectory()) {
    const migration = path.join(migrationsDir, entry.name, "migration.sql");
    const rollback = path.join(migrationsDir, entry.name, "rollback.sql");
    if (fs.existsSync(migration) && !fs.existsSync(rollback)) {
      const documented = fs.existsSync(migrationDoc)
        ? fs.readFileSync(migrationDoc, "utf8").includes(`\`${entry.name}\``)
        : false;
      if (!documented) missing.push(`${entry.name}/rollback.sql`);
    }
  } else if (entry.name.endsWith(".sql")) {
    const rollbackName = `rollback-${entry.name}`;
    if (!fs.existsSync(path.join(migrationsDir, rollbackName))) {
      missing.push(rollbackName);
    }
  }
}

if (missing.length > 0) {
  console.error(`Missing rollback files:\n${missing.map((name) => `- ${name}`).join("\n")}`);
  process.exit(1);
}

console.log(`Verified rollback files for ${entries.length} Prisma migrations.`);
