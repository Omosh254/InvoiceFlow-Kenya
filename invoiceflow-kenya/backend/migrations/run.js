/**
 * Migration Runner
 * ─────────────────────────────────────────────
 * Runs all pending migrations in order.
 * Tracks applied migrations in a `schema_migrations` table.
 *
 * Usage: node migrations/run.js
 */

"use strict";

require("dotenv").config();

const { Pool } = require("pg");
const path = require("path");
const fs = require("fs");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function run() {
  const client = await pool.connect();

  try {
    // Create migrations tracking table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id         SERIAL      PRIMARY KEY,
        filename   VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Get already-applied migrations
    const { rows: applied } = await client.query(
      "SELECT filename FROM schema_migrations"
    );
    const appliedSet = new Set(applied.map((r) => r.filename));

    // Discover migration files
    const files = fs
      .readdirSync(__dirname)
      .filter((f) => f.endsWith(".js") && f !== "run.js")
      .sort();

    let ran = 0;

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log(`  ⏭  Skipped   ${file} (already applied)`);
        continue;
      }

      const { SCHEMA } = require(path.join(__dirname, file));

      try {
        await client.query("BEGIN");
        await client.query(SCHEMA);
        await client.query(
          "INSERT INTO schema_migrations (filename) VALUES ($1)",
          [file]
        );
        await client.query("COMMIT");
        console.log(`  ✅ Applied   ${file}`);
        ran++;
      } catch (err) {
        await client.query("ROLLBACK");
        console.error(`  ❌ Failed    ${file}: ${err.message}`);
        process.exit(1);
      }
    }

    if (ran === 0) {
      console.log("\n✅ Database is already up to date.\n");
    } else {
      console.log(`\n✅ Applied ${ran} migration(s) successfully.\n`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Migration runner failed:", err.message);
  process.exit(1);
});
