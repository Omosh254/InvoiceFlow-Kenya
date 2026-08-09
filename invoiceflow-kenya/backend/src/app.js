/**
 * InvoiceFlow Kenya — Express App (MVP — no payment integration)
 */
"use strict";

const express    = require("express");
const helmet     = require("helmet");
const cors       = require("cors");
const morgan     = require("morgan");
const rateLimit  = require("express-rate-limit");

const logger     = require("./config/logger");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const { requestId } = require("./middleware/requestId");

const authRoutes       = require("./routes/authRoutes");
const clientRoutes     = require("./routes/clientRoutes");
const invoiceRoutes    = require("./routes/invoiceRoutes");
const dashboardRoutes  = require("./routes/dashboardRoutes");
const reminderRoutes   = require("./routes/reminderRoutes");
const onboardingRoutes = require("./routes/onboardingRoutes");
const publicRoutes     = require("./routes/publicRoutes");
const recurringRoutes  = require("./routes/recurringRoutes");
const settingsRoutes   = require("./routes/settingsRoutes");

const app = express();

app.use(helmet());
app.use(cors({
  origin: true,
  credentials: true,
  methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization","X-Request-ID"],
}));

app.use("/api", rateLimit({ windowMs: 15*60*1000, max: 100, standardHeaders: true, legacyHeaders: false,
  message: { success: false, error: "Too many requests." } }));
app.use("/api/v1/auth", rateLimit({ windowMs: 15*60*1000, max: 10,
  message: { success: false, error: "Too many login attempts. Try again in 15 minutes." } }));

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(requestId);

morgan.token("reqid", (req) => req.id);
app.use(morgan(":reqid :method :url :status :response-time ms",
  { stream: { write: (msg) => logger.http(msg.trim()) } }));

// Public logo for email templates (served cross-origin so email clients can load it)
app.get("/logo.png", (_req, res) => {
  res.set("Cross-Origin-Resource-Policy", "cross-origin");
  res.set("Cache-Control", "public, max-age=86400");
  res.sendFile(require("path").resolve(__dirname, "assets/logo-email.png"));
});

app.get("/health", (_req, res) =>
  res.json({ status: "ok", service: "InvoiceFlow Kenya API", version: "2.0.0" }));

const V1 = "/api/v1";
app.use(`${V1}/public`,     publicRoutes);
app.use(`${V1}/auth`,       authRoutes);
app.use(`${V1}/clients`,    clientRoutes);
app.use(`${V1}/invoices`,   invoiceRoutes);
app.use(`${V1}/recurring`,  recurringRoutes);
app.use(`${V1}/dashboard`,  dashboardRoutes);
app.use(`${V1}/reminders`,  reminderRoutes);
app.use(`${V1}/onboarding`, onboardingRoutes);
app.use(`${V1}/settings`,  settingsRoutes);

app.get(V1, (_req, res) => res.json({ success: true, message: "InvoiceFlow Kenya API v1" }));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
