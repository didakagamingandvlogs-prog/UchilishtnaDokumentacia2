import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "data", "data.db");

export function initDatabase(): Database.Database {
  const db = new Database(DB_PATH);

  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  setupDatabase(db);

  return db;
}

function setupDatabase(db: Database.Database) {
  try {
    // 1. Зареждане на структурата (schema.sql)
    const schemaPath = path.join(__dirname, "schema.sql");
    const schema = fs.readFileSync(schemaPath, "utf-8");
    db.exec(schema);

    // 2. Зареждане на началните данни (seed.sql)
    const seedPath = path.join(__dirname, "seed.sql");
    if (fs.existsSync(seedPath)) {
      const seed = fs.readFileSync(seedPath, "utf-8");
      db.exec(seed);
    }

    console.log("✓ Базата данни е инициализирана успешно (схема + seed).");
  } catch (err) {
    console.error("⨯ Грешка при инициализация на базата данни:", err);
  }
}
