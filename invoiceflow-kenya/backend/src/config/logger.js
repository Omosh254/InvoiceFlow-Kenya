/**
 * Logger — Winston configuration
 * ────────────────────────────────
 * Outputs colored logs to console in development,
 * structured JSON to files in production.
 */

"use strict";

const { createLogger, format, transports } = require("winston");
const { combine, timestamp, colorize, printf, json, errors } = format;

const isDev = process.env.NODE_ENV !== "production";

// ─── DEV FORMAT: human-readable ───────────────────────────────────────────────
const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: "HH:mm:ss" }),
  errors({ stack: true }),
  printf(({ timestamp, level, message, stack }) =>
    stack
      ? `[${timestamp}] ${level}: ${message}\n${stack}`
      : `[${timestamp}] ${level}: ${message}`
  )
);

// ─── PROD FORMAT: structured JSON ─────────────────────────────────────────────
const prodFormat = combine(
  timestamp(),
  errors({ stack: true }),
  json()
);

const logger = createLogger({
  level: process.env.LOG_LEVEL || (isDev ? "debug" : "info"),
  format: isDev ? devFormat : prodFormat,
  transports: [
    new transports.Console(),
    ...(isDev ? [] : [
      new transports.File({ filename: "logs/error.log", level: "error" }),
      new transports.File({ filename: "logs/combined.log" }),
    ]),
  ],
  exceptionHandlers: isDev ? [] : [
    new transports.File({ filename: "logs/exceptions.log" }),
  ],
});

module.exports = logger;
