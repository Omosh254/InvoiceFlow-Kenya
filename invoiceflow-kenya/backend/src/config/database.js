/**
 * Database Configuration — PostgreSQL Connection Pool
 * ─────────────────────────────────────────────────────
 * Uses pg.Pool for connection pooling.
 * Exposes: connect(), query(), getClient(), end()
 *
 * Every query is wrapped to log slow queries (>200ms)
 * and surface the full SQL on errors for easier debugging.
 */

"use strict";

const { Pool } = require("pg");
const logger = require("./logger");

// ─── POOL CONFIGURATION ───────────────────────────────────────────────────────
const poolConfig = {
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || "invoiceflow_kenya",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD,
  min: parseInt(process.env.DB_POOL_MIN) || 2,
  max: parseInt(process.env.DB_POOL_MAX) || 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  ssl: process.env.DB_SSL === "true"
    ? { rejectUnauthorized: false }
    : false,
};

const pool = new Pool(poolConfig);

// ─── POOL EVENT HOOKS ─────────────────────────────────────────────────────────
pool.on("connect", (client) => {
  logger.debug(`DB: new client connected (total: ${pool.totalCount})`);
  // Always use Kenya timezone for date/time operations
  client.query("SET timezone = 'Africa/Nairobi'");
});

pool.on("error", (err) => {
  logger.error("DB: unexpected pool error:", err.message);
});

pool.on("remove", () => {
  logger.debug(`DB: client removed (idle: ${pool.idleCount})`);
});

// ─── QUERY WRAPPER ────────────────────────────────────────────────────────────
/**
 * Execute a parameterized query with automatic logging.
 *
 * @param {string}  text   - SQL query string with $1, $2... placeholders
 * @param {Array}   params - Query parameters
 * @returns {Promise<pg.QueryResult>}
 *
 * Usage:
 *   const { rows } = await db.query(
 *     'SELECT * FROM invoices WHERE id = $1 AND business_id = $2',
 *     [invoiceId, businessId]
 *   );
 */
const query = async (text, params = []) => {
  const start = Date.now();

  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;

    if (duration > 200) {
      logger.warn(`DB: slow query (${duration}ms) — ${text.slice(0, 80)}...`);
    } else {
      logger.debug(`DB: query OK (${duration}ms) rows=${result.rowCount}`);
    }

    return result;
  } catch (error) {
    logger.error(`DB: query failed — ${text.slice(0, 120)}`);
    logger.error(`DB: error — ${error.message}`);
    throw error;
  }
};

// ─── TRANSACTION HELPER ───────────────────────────────────────────────────────
/**
 * Run multiple queries in a single transaction.
 * Automatically commits on success, rolls back on error.
 *
 * Usage:
 *   await db.transaction(async (client) => {
 *     await client.query('INSERT INTO invoices ...');
 *     await client.query('INSERT INTO line_items ...');
 *   });
 */
const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    logger.error("DB: transaction rolled back:", error.message);
    throw error;
  } finally {
    client.release();
  }
};

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
const connect = async () => {
  const client = await pool.connect();
  const { rows } = await client.query("SELECT NOW() AS now, version()");
  client.release();
  logger.info(`DB: server time = ${rows[0].now}`);
  logger.debug(`DB: ${rows[0].version.split(",")[0]}`);
};

const end = async () => {
  await pool.end();
};

// ─── PAGINATION HELPER ────────────────────────────────────────────────────────
/**
 * Build a paginated result object.
 * @param {Array}   rows       - Result rows from query
 * @param {number}  total      - Total count (from COUNT(*) query)
 * @param {number}  page       - Current page (1-based)
 * @param {number}  limit      - Items per page
 */
const paginate = (rows, total, page, limit) => ({
  data: rows,
  pagination: {
    total: parseInt(total),
    page: parseInt(page),
    limit: parseInt(limit),
    pages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  },
});

module.exports = { query, transaction, connect, end, paginate, pool };
