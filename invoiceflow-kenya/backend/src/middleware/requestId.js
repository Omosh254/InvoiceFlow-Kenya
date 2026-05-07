"use strict";

const { v4: uuidv4 } = require("uuid");
const { validationResult } = require("express-validator");
const { AppError } = require("./errorHandler");

// ─── REQUEST ID ───────────────────────────────────────────────────────────────
// Attaches a unique ID to every request for log tracing
const requestId = (req, res, next) => {
  req.id = req.headers["x-request-id"] || uuidv4();
  res.setHeader("X-Request-ID", req.id);
  next();
};

// ─── VALIDATION RESULT HANDLER ────────────────────────────────────────────────
// Call this inside route handlers after express-validator checks
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => `${e.path}: ${e.msg}`);
    throw new AppError(`Validation failed: ${messages.join("; ")}`, 422);
  }
  next();
};

module.exports = { requestId, validate };
