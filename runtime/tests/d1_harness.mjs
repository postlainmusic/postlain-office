import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(__dirname, "..", "migrations");

/**
 * Minimal D1-compatible test harness backed by Node's built-in SQLite (DatabaseSync).
 * Executes the real SQL migrations (0001_foundation.sql, 0002_phase1_completion.sql)
 * with foreign keys, CHECK constraints, UNIQUE constraints, and transactional batch().
 */
export function createTestD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(join(MIGRATIONS_DIR, "0001_foundation.sql"), "utf8"));
  sqlite.exec(readFileSync(join(MIGRATIONS_DIR, "0002_phase1_completion.sql"), "utf8"));

  function makeStatement(sql, params = []) {
    return {
      bind(...values) {
        return makeStatement(sql, values);
      },
      async first() {
        const stmt = sqlite.prepare(sql);
        const row = stmt.get(...params);
        return row ?? null;
      },
      async all() {
        const stmt = sqlite.prepare(sql);
        return { results: stmt.all(...params), success: true };
      },
      async run() {
        const stmt = sqlite.prepare(sql);
        const info = stmt.run(...params);
        return {
          success: true,
          changes: Number(info.changes),
          meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid) },
        };
      },
    };
  }

  return {
    raw: sqlite,
    prepare(sql) {
      return makeStatement(sql);
    },
    async batch(statements) {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        const results = [];
        for (const stmt of statements) {
          results.push(await stmt.run());
        }
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
