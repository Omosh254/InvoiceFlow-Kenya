/**
 * Global Error Handler
 * ──────────────────────────────────────────────────────────────────────────────
 * Catches all errors thrown in route handlers (sync and async via
 * express-async-errors) and returns consistent JSON error responses.
 */

"use strict";

const logger = require("../config/logger");

// ─── CUSTOM ERROR CLASS ───────────────────────────────────────────────────────
class AppError extends Error {
  /**
   * @param {string}  message    - Human-readable error message
   * @param {number}  statusCode - HTTP status code (default 500)
   * @param {string}  code       - Machine-readable error code
   */
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true; // Expected, handled errors
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─── POSTGRES ERROR MAP ───────────────────────────────────────────────────────
const pgErrorMap = {
  "23505": { status: 409, message: "A record with this value already exists." },
  "23503": { status: 409, message: "Referenced record does not exist." },
  "23502": { status: 400, message: "A required field is missing." },
  "22P02": { status: 400, message: "Invalid data format provided." },
  "42P01": { status: 500, message: "Database table not found." },
};

// ─── ERROR HANDLER MIDDLEWARE ─────────────────────────────────────────────────
const errorHandler = (err, req, res, next) => {
  // 1. PostgreSQL-specific errors
  if (err.code && pgErrorMap[err.code]) {
    const mapped = pgErrorMap[err.code];
    return res.status(mapped.status).json({
      success: false,
      error: mapped.message,
      detail: process.env.NODE_ENV === "development" ? err.detail : undefined,
    });
  }

  // 2. JWT errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      error: "Invalid or expired authentication token.",
    });
  }

  // 3. express-validator errors
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: "Invalid JSON body.",
    });
  }

  // 4. Known operational errors (AppError)
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      ...(err.code && { code: err.code }),
    });
  }

  // 5. Unknown / programming errors — don't leak details
  logger.error("UNHANDLED ERROR:", {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    body: req.body,
    user: req.user?.id,
  });

  return res.status(500).json({
    success: false,
    error: "An unexpected server error occurred. Our team has been notified.",
    ...(process.env.NODE_ENV === "development" && {
      debug: err.message,
      stack: err.stack,
    }),
  });
};

// ─── 404 HANDLER ─────────────────────────────────────────────────────────────
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

module.exports = { AppError, errorHandler, notFoundHandler };
