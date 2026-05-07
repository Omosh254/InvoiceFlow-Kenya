/**
 * InvoiceFlow Kenya — Server Entry Point (MVP)
 */
"use strict";

require("dotenv").config();
require("express-async-errors");

const http   = require("http");
const app    = require("./app");
const db     = require("./config/database");
const logger = require("./config/logger");
const { startCronJobs } = require("./services/cronService");

const PORT = process.env.PORT || 5000;

async function boot() {
  try {
    logger.info("⏳ Connecting to PostgreSQL...");
    await db.connect();
    logger.info("✅ PostgreSQL connected");

    const server = http.createServer(app);
    server.listen(PORT, () => {
      logger.info(`🚀 InvoiceFlow Kenya API — port ${PORT} (${process.env.NODE_ENV || "development"})`);
      logger.info(`   Health: http://localhost:${PORT}/health`);
      logger.info(`   API:    http://localhost:${PORT}/api/v1`);
    });

    startCronJobs();

    const shutdown = async (sig) => {
      logger.info(`${sig} — shutting down...`);
      server.close(async () => { await db.end(); process.exit(0); });
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT",  () => shutdown("SIGINT"));

  } catch (err) {
    logger.error("❌ Boot failed:", err.message);
    process.exit(1);
  }
}

process.on("unhandledRejection", (r) => { logger.error("Unhandled rejection:", r); process.exit(1); });
process.on("uncaughtException",  (e) => { logger.error("Uncaught exception:", e.message); process.exit(1); });

boot();
