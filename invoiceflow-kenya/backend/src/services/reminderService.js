/**
 * Reminder Service
 * ──────────────────────────────────────────────────────────────────────────────
 * Sends payment reminders via Email, SMS, WhatsApp.
 * All sends are logged to the reminders table.
 */

"use strict";

const nodemailer = require("nodemailer");
const db = require("../config/database");
const logger = require("../config/logger");

// ─── EMAIL TRANSPORT ──────────────────────────────────────────────────────────
const getEmailTransport = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

// ─── SEND EMAIL ───────────────────────────────────────────────────────────────
const sendEmail = async ({ to, subject, html, invoiceId, businessId }) => {
  const transport = getEmailTransport();

  try {
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM || `InvoiceFlow Kenya <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });

    await logReminder({ invoiceId, businessId, channel: "email", status: "sent", message: subject });
    logger.info(`Email sent → ${to} | messageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    await logReminder({ invoiceId, businessId, channel: "email", status: "failed", message: error.message });
    logger.error(`Email failed → ${to}: ${error.message}`);
    throw error;
  }
};

// ─── SEND WHATSAPP (via Africa's Talking) ─────────────────────────────────────
const sendWhatsApp = async ({ phone, message, invoiceId, businessId }) => {
  // In production: use Africa's Talking or Twilio WhatsApp API
  // This is the Africa's Talking implementation
  try {
    const response = await fetch("https://api.africastalking.com/version1/messaging", {
      method: "POST",
      headers: {
        "apiKey": process.env.AT_API_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
      },
      body: new URLSearchParams({
        username: process.env.AT_USERNAME,
        to: phone,
        message,
        from: "InvoiceFlow",
      }),
    });

    const data = await response.json();
    await logReminder({ invoiceId, businessId, channel: "whatsapp", status: "sent", message });
    logger.info(`WhatsApp sent → ${phone}`);
    return { success: true, data };
  } catch (error) {
    await logReminder({ invoiceId, businessId, channel: "whatsapp", status: "failed", message: error.message });
    logger.error(`WhatsApp failed → ${phone}: ${error.message}`);
    throw error;
  }
};

// ─── SEND SMS (via Africa's Talking) ──────────────────────────────────────────
const sendSMS = async ({ phone, message, invoiceId, businessId }) => {
  try {
    const response = await fetch("https://api.africastalking.com/version1/messaging", {
      method: "POST",
      headers: {
        "apiKey": process.env.AT_API_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
      },
      body: new URLSearchParams({
        username: process.env.AT_USERNAME,
        to: phone,
        message,
      }),
    });

    const data = await response.json();
    await logReminder({ invoiceId, businessId, channel: "sms", status: "sent", message });
    logger.info(`SMS sent → ${phone}`);
    return { success: true, data };
  } catch (error) {
    await logReminder({ invoiceId, businessId, channel: "sms", status: "failed", message: error.message });
    logger.error(`SMS failed → ${phone}: ${error.message}`);
    throw error;
  }
};

// ─── SEND INVOICE REMINDER ────────────────────────────────────────────────────
/**
 * High-level function — figures out what to send and dispatches.
 *
 * @param {object} invoice - Full invoice object from invoiceModel.findById()
 * @param {string} channel - "email" | "sms" | "whatsapp" | "all"
 * @param {string} customMessage - Optional override message
 */
const sendInvoiceReminder = async ({ invoice, channel, customMessage }) => {
  const results = [];
  const outstanding = (parseFloat(invoice.total) - parseFloat(invoice.paid)).toFixed(2);
  const dueDate = new Date(invoice.dueAt).toLocaleDateString("en-KE", {
    day: "numeric", month: "long", year: "numeric",
  });

  const defaultMessage =
    customMessage ||
    `Hi ${invoice.client.name}, this is a reminder that Invoice ${invoice.invoiceNumber} ` +
    `for KES ${outstanding} was due on ${dueDate}. ` +
    `Please arrange payment at your earliest convenience. ` +
    `Thank you — InvoiceFlow Kenya`;

  const emailHtml = buildEmailHTML({ invoice, outstanding, dueDate });

  const sendEmail_ = () =>
    invoice.client.email
      ? sendEmail({
          to: invoice.client.email,
          subject: `Payment Reminder: ${invoice.invoiceNumber} — KES ${outstanding} Due`,
          html: emailHtml,
          invoiceId: invoice.id,
          businessId: invoice.client.id,
        })
      : Promise.reject(new Error("No client email on record"));

  const sendWhatsApp_ = () =>
    invoice.client.mpesaPhone
      ? sendWhatsApp({ phone: invoice.client.mpesaPhone, message: defaultMessage, invoiceId: invoice.id, businessId: null })
      : Promise.reject(new Error("No client M-Pesa phone on record"));

  const sendSMS_ = () =>
    invoice.client.phone || invoice.client.mpesaPhone
      ? sendSMS({ phone: invoice.client.phone || invoice.client.mpesaPhone, message: defaultMessage, invoiceId: invoice.id, businessId: null })
      : Promise.reject(new Error("No client phone on record"));

  try {
    if (channel === "email" || channel === "all") results.push(await sendEmail_());
    if (channel === "whatsapp" || channel === "all") results.push(await sendWhatsApp_());
    if (channel === "sms" || channel === "all") results.push(await sendSMS_());
  } catch (error) {
    // Don't throw — return partial results
    logger.warn(`Reminder partial failure: ${error.message}`);
  }

  return results;
};

// ─── EMAIL HTML TEMPLATE ──────────────────────────────────────────────────────
const buildEmailHTML = ({ invoice, outstanding, dueDate }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f0; margin: 0; padding: 20px; }
    .card { background: white; border-radius: 12px; max-width: 580px; margin: 0 auto; overflow: hidden; }
    .header { background: linear-gradient(135deg, #16a34a, #22c55e); padding: 28px 32px; }
    .header h1 { color: white; margin: 0; font-size: 22px; }
    .header p { color: rgba(255,255,255,0.8); margin: 6px 0 0; font-size: 13px; }
    .body { padding: 28px 32px; }
    .amount-box { background: #f0fdf4; border: 2px solid #bbf7d0; border-radius: 10px; padding: 18px; text-align: center; margin: 20px 0; }
    .amount { font-size: 36px; font-weight: 800; color: #16a34a; }
    .amount-label { font-size: 13px; color: #6b7280; margin-top: 4px; }
    .detail-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
    .cta { display: block; background: #16a34a; color: white; text-decoration: none; text-align: center; padding: 14px; border-radius: 8px; margin-top: 24px; font-weight: 700; font-size: 15px; }
    .footer { background: #f9fafb; padding: 16px 32px; font-size: 12px; color: #9ca3af; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>🧾 Payment Reminder</h1>
      <p>Invoice ${invoice.invoiceNumber} · InvoiceFlow Kenya</p>
    </div>
    <div class="body">
      <p style="color:#374151;font-size:15px;">Dear <strong>${invoice.client.name}</strong>,</p>
      <p style="color:#6b7280;font-size:14px;line-height:1.6;">
        This is a friendly reminder that the following invoice is outstanding.
        Please arrange payment at your earliest convenience.
      </p>
      <div class="amount-box">
        <div class="amount">KES ${outstanding}</div>
        <div class="amount-label">Outstanding Balance</div>
      </div>
      <div class="detail-row"><span style="color:#6b7280">Invoice Number</span><strong>${invoice.invoiceNumber}</strong></div>
      <div class="detail-row"><span style="color:#6b7280">Due Date</span><strong style="color:#dc2626">${dueDate}</strong></div>
      <div class="detail-row"><span style="color:#6b7280">Status</span><strong style="color:#f59e0b;text-transform:capitalize">${invoice.status}</strong></div>
      <a href="#" class="cta">📱 Pay via M-Pesa Now</a>
      <p style="font-size:12px;color:#9ca3af;margin-top:16px;">
        M-Pesa Paybill: <strong>247247</strong> · Account: <strong>${invoice.invoiceNumber}</strong>
      </p>
    </div>
    <div class="footer">
      InvoiceFlow Kenya · Helping Kenyan businesses get paid faster<br>
      If you believe this is an error, please contact us immediately.
    </div>
  </div>
</body>
</html>
`;

// ─── LOG TO DB ─────────────────────────────────────────────────────────────────
const logReminder = async ({ invoiceId, businessId, channel, status, message }) => {
  try {
    await db.query(
      `INSERT INTO reminders (invoice_id, business_id, channel, status, message, scheduled_at, sent_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
      [invoiceId, businessId || null, channel, status, message?.slice(0, 500)]
    );
  } catch (err) {
    logger.error("Failed to log reminder:", err.message);
  }
};

module.exports = { sendInvoiceReminder, sendEmail, sendSMS, sendWhatsApp };
