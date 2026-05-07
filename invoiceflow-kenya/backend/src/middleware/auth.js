/**
 * Authentication Middleware
 * ──────────────────────────────────────────────────────────────────────────────
 * Verifies JWT tokens on protected routes.
 * Attaches req.user and req.businessId for downstream handlers.
 *
 * Usage:
 *   router.get('/invoices', authenticate, authorize('owner','admin'), handler)
 */

"use strict";

const jwt = require("jsonwebtoken");
const db = require("../config/database");
const { AppError } = require("./errorHandler");

// ─── JWT AUTHENTICATE ─────────────────────────────────────────────────────────
const authenticate = async (req, res, next) => {
  // Extract token from Authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("No authentication token provided", 401);
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new AppError("Token has expired. Please log in again.", 401);
    }
    throw new AppError("Invalid authentication token.", 401);
  }

  // Fetch fresh user from DB (catches deactivated accounts)
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active,
            u.business_id, b.name AS business_name, b.plan,
            b.invoice_prefix, b.default_vat_rate, b.currency
     FROM users u
     JOIN businesses b ON b.id = u.business_id
     WHERE u.id = $1`,
    [decoded.userId]
  );

  if (!rows.length || !rows[0].is_active) {
    throw new AppError("User account not found or has been deactivated.", 401);
  }

  // Attach to request for downstream use
  req.user = rows[0];
  req.businessId = rows[0].business_id;

  next();
};

// ─── ROLE-BASED AUTHORIZATION ─────────────────────────────────────────────────
/**
 * Authorize specific roles. Call after authenticate.
 * @param {...string} roles - Allowed roles
 *
 * Role hierarchy: owner > admin > accountant > viewer
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(
        `Access denied. Required role: ${roles.join(" or ")}. Your role: ${req.user.role}`,
        403
      );
    }
    next();
  };
};

// ─── OPTIONAL AUTH (for public invoice viewing links) ─────────────────────────
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(); // No token — proceed without user
  }
  try {
    await authenticate(req, res, next);
  } catch {
    next(); // Bad token — proceed without user
  }
};

module.exports = { authenticate, authorize, optionalAuth };
