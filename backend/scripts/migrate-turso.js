#!/usr/bin/env node
/**
 * Applies all Prisma SQLite migrations in backend/prisma/migrations/ to a remote Turso libSQL database.
 * Idempotent: tracks applied migration names in _turso_migrations.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const { createClient } = require('@libsql/client');

async function run() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    console.error('Error: TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required.');
    process.exit(1);
  }

  const client = createClient({ url, authToken });
  await client.execute(`
    CREATE TABLE IF NOT EXISTS _turso_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const appliedRes = await client.execute('SELECT name FROM _turso_migrations');
  const applied = new Set(appliedRes.rows.map((r) => String(r.name)));

  const migrationsDir = path.resolve(__dirname, '../prisma/migrations');
  const dirs = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const dir of dirs) {
    if (applied.has(dir)) {
      console.log(`  SKIP  ${dir} (already applied)`);
      continue;
    }
    const sqlPath = path.join(migrationsDir, dir, 'migration.sql');
    if (!fs.existsSync(sqlPath)) continue;
    const rawSql = fs.readFileSync(sqlPath, 'utf8');
    // Split cleanly by semicolon + newline while ignoring comments
    const statements = rawSql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) =>
        s
          .split(/\r?\n/)
          .filter((line) => !line.trim().startsWith('--'))
          .join('\n')
          .trim()
      )
      .filter(Boolean);

    console.log(`  APPLY ${dir} (${statements.length} statements)...`);
    for (const stmt of statements) {
      try {
        await client.execute(stmt);
      } catch (err) {
        if (/already exists/i.test(err.message)) {
          continue;
        }
        throw new Error(`Migration ${dir} failed on statement:\n${stmt}\nError: ${err.message}`);
      }
    }
    await client.execute({
      sql: 'INSERT INTO _turso_migrations (name) VALUES (?)',
      args: [dir],
    });
    console.log(`  DONE  ${dir}`);
  }

  const tables = await client.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
  console.log(`\nTurso schema verified! Total tables: ${tables.rows.length}`);
  client.close();
}

run().catch((err) => {
  console.error('Turso migration failed:', err.message);
  process.exit(1);
});
