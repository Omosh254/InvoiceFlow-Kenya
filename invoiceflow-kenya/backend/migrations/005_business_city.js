/**
 * Migration 005 — Business city + payment details
 *  - city column on businesses (used by Settings → Business Profile)
 *  - payment_details JSONB (idempotent safety; originally applied manually via 004_payment_details.sql)
 */
"use strict";

const SCHEMA = `
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS payment_details JSONB NOT NULL DEFAULT '{}';
`;

module.exports = { SCHEMA };
