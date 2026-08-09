/**
 * Reminder Service
 * ──────────────────────────────────────────────────────────────────────────────
 * Sends payment reminders via Email, SMS, WhatsApp.
 * All sends are logged to the reminders table.
 */

"use strict";

const path      = require("path");
const nodemailer = require("nodemailer");
const db = require("../config/database");
const logger = require("../config/logger");

const LOGO_PATH = path.resolve(__dirname, "../assets/logo-email.png");

// ─── EMAIL TRANSPORT ──────────────────────────────────────────────────────────
const getEmailTransport = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: (process.env.SMTP_USER || "").trim(),
      pass: (process.env.SMTP_PASS || "").replace(/\s+/g, ""),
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
  // total is a string like "5000.00" from toKES(); paid_cents not in DTO so outstanding = total for unpaid
  const totalCents    = Math.round(parseFloat(invoice.total || "0") * 100);
  const outstanding   = (totalCents / 100).toFixed(2);
  const outstandingFmt = `KES ${parseFloat(outstanding).toLocaleString("en-KE", { minimumFractionDigits: 2 })}`;
  const dueDate = new Date(invoice.dueAt).toLocaleDateString("en-KE", {
    day: "numeric", month: "long", year: "numeric",
  });

  const defaultMessage =
    customMessage ||
    `Hi ${invoice.client.name}, this is a reminder that Invoice ${invoice.invoiceNumber} ` +
    `for ${outstandingFmt} was due on ${dueDate}. ` +
    `Please arrange payment at your earliest convenience. ` +
    `Thank you — ${invoice.business?.name || "InvoiceFlow Kenya"}`;

  const emailHtml = buildEmailHTML({ invoice, outstanding, outstandingFmt, dueDate });

  const sendEmail_ = () =>
    invoice.client.email
      ? sendEmail({
          to: invoice.client.email,
          subject: `Payment Reminder: ${invoice.invoiceNumber} — KES ${outstanding} Due`,
          html: emailHtml,
          invoiceId: invoice.id,
          businessId: invoice.businessId,
        })
      : Promise.reject(new Error("No client email on record"));

  const sendWhatsApp_ = () =>
    invoice.client.mpesaPhone
      ? sendWhatsApp({ phone: invoice.client.mpesaPhone, message: defaultMessage, invoiceId: invoice.id, businessId: invoice.businessId })
      : Promise.reject(new Error("No client M-Pesa phone on record"));

  const sendSMS_ = () =>
    invoice.client.phone || invoice.client.mpesaPhone
      ? sendSMS({ phone: invoice.client.phone || invoice.client.mpesaPhone, message: defaultMessage, invoiceId: invoice.id, businessId: invoice.businessId })
      : Promise.reject(new Error("No client phone on record"));

  const attempt = async (channelName, fn) => {
    try {
      const result = await fn();
      results.push({ channel: channelName, success: true, ...result });
    } catch (error) {
      logger.warn(`Reminder failure (${channelName}): ${error.message}`);
      results.push({ channel: channelName, success: false, error: error.message });
    }
  };

  if (channel === "email" || channel === "all") await attempt("email", sendEmail_);
  if (channel === "whatsapp" || channel === "all") await attempt("whatsapp", sendWhatsApp_);
  if (channel === "sms" || channel === "all") await attempt("sms", sendSMS_);

  return results;
};

// ─── PUBLIC BASE URL ──────────────────────────────────────────────────────────
/**
 * Resolves the app's public base URL for email assets (e.g. the logo).
 * Priority:
 *   1. PUBLIC_APP_URL — explicit override (e.g. a custom domain)
 *   2. In a published deployment (REPLIT_DEPLOYMENT set), the permanent
 *      production domain from REPLIT_DOMAINS (first entry)
 *   3. In development, the temporary REPLIT_DEV_DOMAIN
 */
const getPublicBaseUrl = () => {
  if (process.env.PUBLIC_APP_URL) return process.env.PUBLIC_APP_URL.replace(/\/+$/, "");
  if (process.env.REPLIT_DEPLOYMENT && process.env.REPLIT_DOMAINS) {
    const domain = process.env.REPLIT_DOMAINS.split(",")[0].trim();
    if (domain) return `https://${domain}`;
  }
  if (process.env.REPLIT_DEV_DOMAIN) return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  return "";
};

// ─── EMAIL HTML TEMPLATE ──────────────────────────────────────────────────────
const buildEmailHTML = ({ invoice, outstanding, outstandingFmt, dueDate }) => {
  const pd      = invoice.business?.paymentDetails || {};
  const bizName = invoice.business?.name || "InvoiceFlow Kenya";
  const bizPhone = invoice.business?.phone || "";
  const logoUrl = getPublicBaseUrl() ? `${getPublicBaseUrl()}/logo.png` : "";

  const isOverdue = new Date(invoice.dueAt) < new Date();

  const paymentSection = (pd.mpesaPaybill || pd.bankName) ? `
    <div style="background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:10px;padding:18px 20px;margin-top:24px;">
      <div style="font-size:13px;font-weight:700;color:#166534;margin-bottom:12px;">💳 Payment Details</div>
      ${pd.mpesaPaybill ? `
        <div style="margin-bottom:10px;">
          <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:3px;">M-Pesa Paybill</div>
          <div style="font-size:15px;font-weight:800;color:#111827;">${pd.mpesaPaybill}</div>
          <div style="font-size:12px;color:#6b7280;">Account Number: <strong>${pd.mpesaAccount || invoice.invoiceNumber}</strong></div>
        </div>` : ""}
      ${pd.bankName ? `
        <div style="border-top:1px solid #d1fae5;padding-top:10px;margin-top:10px;">
          <div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:3px;">Bank Transfer</div>
          <div style="font-size:14px;font-weight:700;color:#111827;">${pd.bankName}</div>
          ${pd.bankAccount ? `<div style="font-size:12px;color:#6b7280;">Account: <strong>${pd.bankAccount}</strong></div>` : ""}
          ${pd.bankBranch  ? `<div style="font-size:12px;color:#6b7280;">Branch: ${pd.bankBranch}</div>` : ""}
        </div>` : ""}
    </div>` : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Payment Reminder — ${invoice.invoiceNumber}</title>
</head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 16px;">
    <tr><td align="center">
      <table width="580" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);max-width:580px;width:100%;">

        <!-- HEADER -->
        <tr>
          <td style="background:#ffffff;border-bottom:3px solid #16a34a;padding:28px 36px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  ${logoUrl ? `<img src="${logoUrl}" width="40" height="40" alt="" style="display:inline-block;vertical-align:middle;margin-right:10px;border-radius:8px;">` : ""}
                  <span style="font-size:18px;font-weight:800;color:#0d6e3f;vertical-align:middle;">${bizName}</span>
                </td>
              </tr>
              <tr>
                <td style="padding-top:16px;">
                  <div style="font-size:22px;font-weight:800;color:${isOverdue ? "#dc2626" : "#0d6e3f"};">
                    ${isOverdue ? "⚠️ Payment Overdue" : "📋 Payment Reminder"}
                  </div>
                  <div style="font-size:13px;color:#6b7280;margin-top:4px;">
                    Invoice ${invoice.invoiceNumber}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- BODY -->
        <tr>
          <td style="padding:32px 36px;">
            <p style="font-size:15px;color:#374151;margin:0 0 8px;">Dear <strong>${invoice.client.name}</strong>,</p>
            <p style="font-size:14px;color:#6b7280;line-height:1.7;margin:0 0 24px;">
              ${isOverdue
                ? `Your payment for invoice <strong>${invoice.invoiceNumber}</strong> was due on <strong style="color:#dc2626;">${dueDate}</strong> and is now overdue. We kindly ask that you arrange payment as soon as possible to avoid any service interruptions.`
                : `This is a friendly reminder that invoice <strong>${invoice.invoiceNumber}</strong> from <strong>${bizName}</strong> is due on <strong>${dueDate}</strong>. Please arrange payment at your earliest convenience.`
              }
            </p>

            <!-- AMOUNT BOX -->
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#f0fdf4;border:2px solid #86efac;border-radius:12px;padding:22px;text-align:center;">
                  <div style="font-size:11px;font-weight:700;color:#16a34a;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px;">Outstanding Balance</div>
                  <div style="font-size:38px;font-weight:900;color:#0d6e3f;font-family:Georgia,serif;">${outstandingFmt}</div>
                </td>
              </tr>
            </table>

            <!-- INVOICE DETAILS -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;">
              <tr style="background:#f9fafb;">
                <td style="padding:10px 16px;font-size:12px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e5e7eb;">Invoice Details</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;color:#6b7280;border-bottom:1px solid #f3f4f6;">Invoice Number</td>
                <td style="padding:11px 16px;font-size:13px;font-weight:700;color:#111827;text-align:right;border-bottom:1px solid #f3f4f6;">${invoice.invoiceNumber}</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;color:#6b7280;border-bottom:1px solid #f3f4f6;">Due Date</td>
                <td style="padding:11px 16px;font-size:13px;font-weight:700;color:${isOverdue ? "#dc2626" : "#111827"};text-align:right;border-bottom:1px solid #f3f4f6;">${dueDate}${isOverdue ? " (Overdue)" : ""}</td>
              </tr>
              <tr>
                <td style="padding:11px 16px;font-size:13px;color:#6b7280;">Amount Due</td>
                <td style="padding:11px 16px;font-size:13px;font-weight:800;color:#0d6e3f;text-align:right;">${outstandingFmt}</td>
              </tr>
            </table>

            ${paymentSection}

            <p style="font-size:12px;color:#9ca3af;margin-top:28px;line-height:1.7;">
              If you have already made this payment, please disregard this reminder. For any queries, reply to this email or contact <strong>${bizName}</strong>${bizPhone ? ` on <strong>${bizPhone}</strong>` : ""}.
            </p>
          </td>
        </tr>

        <!-- FOOTER -->
        <tr>
          <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:18px 36px;text-align:center;">
            <p style="font-size:12px;color:#9ca3af;margin:0;">
              Sent via <strong style="color:#0d6e3f;">InvoiceFlow Kenya</strong> · Helping Kenyan businesses get paid faster
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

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
