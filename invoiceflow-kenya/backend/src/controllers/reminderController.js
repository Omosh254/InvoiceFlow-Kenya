/**
 * Reminder Controller
 * ──────────────────────────────────────────────────────────────────────────────
 * On-demand reminder sending (separate from cron auto-reminders).
 */

"use strict";

const invoiceModel = require("../models/invoiceModel");
const reminderService = require("../services/reminderService");
const { AppError } = require("../middleware/errorHandler");
const db = require("../config/database");

// POST /api/v1/reminders/send
const sendReminder = async (req, res) => {
  const { invoiceId, channel = "email", message } = req.body;

  if (!invoiceId) throw new AppError("invoiceId is required", 400);

  const validChannels = ["email", "sms", "whatsapp", "all"];
  if (!validChannels.includes(channel)) {
    throw new AppError(`Invalid channel. Choose from: ${validChannels.join(", ")}`, 400);
  }

  const invoice = await invoiceModel.findById({
    businessId: req.businessId,
    invoiceId,
  });

  if (!invoice) throw new AppError("Invoice not found", 404);
  if (invoice.status === "paid") throw new AppError("Invoice is already paid — no reminder needed", 400);
  if (invoice.status === "cancelled") throw new AppError("Cannot send reminder for a cancelled invoice", 400);

  await reminderService.sendInvoiceReminder({
    invoice,
    channel,
    customMessage: message,
  });

  res.json({
    success: true,
    message: `Reminder sent via ${channel} to ${invoice.client.name}`,
    data: { invoiceNumber: invoice.invoiceNumber, channel, clientName: invoice.client.name },
  });
};

// GET /api/v1/reminders?invoiceId=xxx
const listReminders = async (req, res) => {
  const { invoiceId, page = 1, limit = 20 } = req.query;

  const conditions = ["r.business_id = $1"];
  const params = [req.businessId];
  let idx = 2;

  if (invoiceId) {
    conditions.push(`r.invoice_id = $${idx++}`);
    params.push(invoiceId);
  }

  const offset = (parseInt(page) - 1) * parseInt(limit);

  const { rows } = await db.query(
    `SELECT r.*, i.invoice_number, c.name AS client_name
     FROM reminders r
     JOIN invoices i ON i.id = r.invoice_id
     JOIN clients  c ON c.id = i.client_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY r.created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  res.json({ success: true, data: rows });
};

module.exports = { sendReminder, listReminders };
