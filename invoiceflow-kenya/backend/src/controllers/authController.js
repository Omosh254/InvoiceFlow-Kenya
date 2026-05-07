/**
 * Auth Controller
 * ──────────────────────────────────────────────────────────────────────────────
 * Handles business registration, user login, and token refresh.
 * Uses bcrypt for password hashing and JWT for stateless sessions.
 */

"use strict";

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const db = require("../config/database");
const { AppError } = require("../middleware/errorHandler");
const logger = require("../config/logger");

const SALT_ROUNDS = 12;

// ─── TOKEN GENERATORS ─────────────────────────────────────────────────────────
const signAccessToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const signRefreshToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
  });

// ─── REGISTER (creates business + owner user) ─────────────────────────────────
// POST /api/v1/auth/register
const register = async (req, res) => {
  const { businessName, name, email, password, phone } = req.body;

  if (!businessName || !name || !email || !password) {
    throw new AppError("businessName, name, email, and password are required", 400);
  }

  if (password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await db.transaction(async (client) => {
    // Check if email already registered
    const { rows: existing } = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [email.toLowerCase()]
    );
    if (existing.length) throw new AppError("An account with this email already exists", 409);

    // Create business
    const { rows: [business] } = await client.query(
      `INSERT INTO businesses (name, email, phone, plan)
       VALUES ($1, $2, $3, 'starter')
       RETURNING id, name, plan`,
      [businessName, email.toLowerCase(), phone]
    );

    // Create owner user
    const { rows: [user] } = await client.query(
      `INSERT INTO users (business_id, name, email, password_hash, phone, role)
       VALUES ($1, $2, $3, $4, $5, 'owner')
       RETURNING id, name, email, role`,
      [business.id, name, email.toLowerCase(), passwordHash, phone]
    );

    return { business, user };
  });

  const accessToken = signAccessToken(result.user.id);
  const refreshToken = signRefreshToken(result.user.id);

  logger.info(`New business registered: ${result.business.name} (${email})`);

  res.status(201).json({
    success: true,
    message: "Account created successfully! Welcome to InvoiceFlow Kenya.",
    data: {
      accessToken,
      refreshToken,
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        business: result.business,
      },
    },
  });
};

// ─── LOGIN ─────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) throw new AppError("Email and password are required", 400);

  const { rows } = await db.query(
    `SELECT u.*, b.name AS business_name, b.id AS business_id, b.plan
     FROM users u
     JOIN businesses b ON b.id = u.business_id
     WHERE u.email = $1`,
    [email.toLowerCase()]
  );

  const user = rows[0];

  // Use constant-time compare to prevent timing attacks
  const validPassword = user
    ? await bcrypt.compare(password, user.password_hash)
    : await bcrypt.compare(password, "$2b$12$invalidhashfortimingprotection");

  if (!user || !validPassword) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.is_active) {
    throw new AppError("Your account has been deactivated. Please contact support.", 403);
  }

  // Update last login timestamp
  await db.query("UPDATE users SET last_login_at = NOW() WHERE id = $1", [user.id]);

  const accessToken = signAccessToken(user.id);
  const refreshToken = signRefreshToken(user.id);

  logger.info(`User logged in: ${email} (${user.role})`);

  res.json({
    success: true,
    data: {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        businessId: user.business_id,
        businessName: user.business_name,
        plan: user.plan,
      },
    },
  });
};

// ─── REFRESH TOKEN ────────────────────────────────────────────────────────────
// POST /api/v1/auth/refresh
const refreshToken = async (req, res) => {
  const { refreshToken: token } = req.body;
  if (!token) throw new AppError("Refresh token required", 400);

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const { rows } = await db.query(
    "SELECT id FROM users WHERE id = $1 AND is_active = true",
    [decoded.userId]
  );

  if (!rows.length) throw new AppError("User not found", 401);

  const newAccessToken = signAccessToken(decoded.userId);
  const newRefreshToken = signRefreshToken(decoded.userId);

  res.json({
    success: true,
    data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
  });
};

// ─── GET CURRENT USER ─────────────────────────────────────────────────────────
// GET /api/v1/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, data: req.user });
};

// ─── CHANGE PASSWORD ──────────────────────────────────────────────────────────
// POST /api/v1/auth/change-password
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError("currentPassword and newPassword are required", 400);
  }
  if (newPassword.length < 8) {
    throw new AppError("New password must be at least 8 characters", 400);
  }

  const { rows } = await db.query(
    "SELECT password_hash FROM users WHERE id = $1",
    [req.user.id]
  );

  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!valid) throw new AppError("Current password is incorrect", 400);

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await db.query("UPDATE users SET password_hash = $1 WHERE id = $2", [newHash, req.user.id]);

  res.json({ success: true, message: "Password changed successfully" });
};

module.exports = { register, login, refreshToken, getMe, changePassword };
