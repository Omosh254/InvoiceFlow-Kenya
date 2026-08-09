/**
 * Migration 006 — Notification preferences
 *  - notification_preferences JSONB on businesses
 *    { autoReminders, reminderDaysBefore, overdueAlert, paymentConfirm }
 */
"use strict";

const SCHEMA = `
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS notification_preferences JSONB NOT NULL
  DEFAULT '{"autoReminders": true, "reminderDaysBefore": 3, "overdueAlert": true, "paymentConfirm": true}';
`;

module.exports = { SCHEMA };
