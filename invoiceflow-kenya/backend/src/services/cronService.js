/**
 * Cron Service — Scheduled Jobs (MVP, no payment integration)
 *
 *  08:00 EAT daily  — log overdue invoice count
 *  09:00 EAT daily  — send reminders for unpaid+overdue invoices
 *  09:30 EAT daily  — send 3-day pre-due reminders
 */
"use strict";

const cron         = require("node-cron");
const db           = require("../config/database");
const logger       = require("../config/logger");
const reminderSvc  = require("./reminderService");
const recurringModel = require("../models/recurringModel");
const invoiceModel   = require("../models/invoiceModel");

const TZ = "Africa/Nairobi";

const overdueReminderJob = async () => {
  logger.info("CRON: running overdue-reminder job...");
  try {
    const { rows } = await db.query(`
      SELECT i.id, i.business_id, i.invoice_number, i.due_at, i.total_cents,
             c.name AS client_name, c.email, c.phone, c.mpesa_phone
      FROM invoices i
      JOIN clients c ON c.id=i.client_id
      JOIN businesses b ON b.id=i.business_id
      WHERE i.status='unpaid' AND i.due_at < CURRENT_DATE
        AND COALESCE((b.notification_preferences->>'autoReminders')::boolean, true)
        AND NOT EXISTS (
          SELECT 1 FROM reminders r
          WHERE r.invoice_id=i.id AND r.status='sent'
            AND r.sent_at > NOW() - INTERVAL '7 days'
        )
      LIMIT 50
    `);

    logger.info(`CRON: ${rows.length} overdue invoice(s) need reminders`);

    for (const inv of rows) {
      if (!inv.email) continue;
      try {
        await reminderSvc.sendInvoiceReminder({
          invoice: {
            id: inv.id, businessId: inv.business_id, invoiceNumber: inv.invoice_number,
            status: "unpaid", total: (inv.total_cents/100).toFixed(2),
            paid: "0.00", dueAt: inv.due_at,
            client: { name: inv.client_name, email: inv.email,
                      phone: inv.phone, mpesaPhone: inv.mpesa_phone },
          },
          channel: "email",
        });
      } catch (e) {
        logger.warn(`CRON: reminder failed for ${inv.invoice_number}: ${e.message}`);
      }
    }
  } catch (e) { logger.error("CRON: overdue job error:", e.message); }
};

const preDueReminderJob = async () => {
  try {
    const { rows } = await db.query(`
      SELECT i.id, i.business_id, i.invoice_number, i.due_at, i.total_cents,
             c.name AS client_name, c.email,
             COALESCE((b.notification_preferences->>'reminderDaysBefore')::int, 3) AS days_before
      FROM invoices i
      JOIN clients c ON c.id=i.client_id
      JOIN businesses b ON b.id=i.business_id
      WHERE i.status='unpaid'
        AND COALESCE((b.notification_preferences->>'autoReminders')::boolean, true)
        AND i.due_at::date = CURRENT_DATE
          + (COALESCE((b.notification_preferences->>'reminderDaysBefore')::int, 3) * INTERVAL '1 day')
        AND NOT EXISTS (
          SELECT 1 FROM reminders r WHERE r.invoice_id=i.id
            AND r.sent_at > NOW() - INTERVAL '3 days'
        )
      LIMIT 50
    `);

    for (const inv of rows) {
      if (!inv.email) continue;
      try {
        await reminderSvc.sendInvoiceReminder({
          invoice: {
            id: inv.id, businessId: inv.business_id, invoiceNumber: inv.invoice_number,
            status: "unpaid", total: (inv.total_cents/100).toFixed(2),
            paid: "0.00", dueAt: inv.due_at,
            client: { name: inv.client_name, email: inv.email },
          },
          channel: "email",
          customMessage:
            `Hi ${inv.client_name}, Invoice ${inv.invoice_number} ` +
            `(KES ${(inv.total_cents/100).toFixed(2)}) is due in ${inv.days_before} day${inv.days_before === 1 ? "" : "s"}. ` +
            `Please arrange payment. — InvoiceFlow Kenya`,
        });
      } catch (e) { /* non-fatal */ }
    }
  } catch (e) { logger.error("CRON: pre-due job error:", e.message); }
};

const recurringInvoiceJob = async () => {
  logger.info("CRON: running recurring-invoice job...");
  try {
    const due = await recurringModel.getDue();
    logger.info(`CRON: ${due.length} recurring schedule(s) due`);

    for (const sched of due) {
      try {
        /* Get business + creator info */
        const { rows: [biz] } = await db.query(
          `SELECT id, created_by FROM businesses WHERE id = $1`,
          [sched.client.id]
        );

        /* Get the original creator of the schedule */
        const { rows: [schedRow] } = await db.query(
          `SELECT business_id, created_by FROM recurring_schedules WHERE id = $1`,
          [sched.id]
        );
        if (!schedRow) continue;

        const due_at = new Date();
        due_at.setDate(due_at.getDate() + (sched.dueDays || 14));
        const dueAt = due_at.toISOString().slice(0, 10);

        await invoiceModel.create({
          businessId: schedRow.business_id,
          clientId:   sched.client.id,
          userId:     schedRow.created_by,
          data: {
            items:   sched.items,
            taxRate: sched.taxRate,
            dueAt,
            notes:   sched.notes || `Recurring invoice — ${sched.label}`,
          },
        });

        await recurringModel.advanceNextDue(sched.id, sched.frequency);
        logger.info(`CRON: created invoice from recurring schedule ${sched.id} (${sched.label})`);
      } catch (e) {
        logger.warn(`CRON: failed recurring schedule ${sched.id}: ${e.message}`);
      }
    }
  } catch (e) { logger.error("CRON: recurring job error:", e.message); }
};

const startCronJobs = () => {
  cron.schedule("0 7 * * *",  recurringInvoiceJob, { timezone: TZ });
  cron.schedule("0 8 * * *",  () => logger.info("CRON: ☀️  Daily overdue check"), { timezone: TZ });
  cron.schedule("0 9 * * *",  overdueReminderJob,  { timezone: TZ });
  cron.schedule("30 9 * * *", preDueReminderJob,   { timezone: TZ });
  cron.schedule("0 * * * *",  () => logger.info("CRON: ❤️  Heartbeat"), { timezone: TZ });
  logger.info("CRON: jobs scheduled (Africa/Nairobi)");
};

module.exports = { startCronJobs };
