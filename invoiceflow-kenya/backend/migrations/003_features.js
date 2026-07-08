/**
 * Migration 003 — New Features
 *  - payment_method / payment_note on invoices (for receipt)
 *  - share_token on invoices (for public shareable link)
 *  - recurring_schedules table
 */
"use strict";

const SCHEMA = `
-- Payment method recorded when marking an invoice paid
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_note   TEXT;

-- UUID token for public shareable invoice link
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS share_token UUID DEFAULT gen_random_uuid();
UPDATE invoices SET share_token = gen_random_uuid() WHERE share_token IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_share_token ON invoices(share_token);

-- Recurring invoice schedules
CREATE TABLE IF NOT EXISTS recurring_schedules (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  client_id   UUID         NOT NULL REFERENCES clients(id)    ON DELETE CASCADE,
  created_by  UUID         NOT NULL REFERENCES users(id),
  label       TEXT         NOT NULL,
  items       JSONB        NOT NULL DEFAULT '[]',
  tax_rate    NUMERIC(5,2) NOT NULL DEFAULT 0,
  frequency   VARCHAR(20)  NOT NULL CHECK (frequency IN ('weekly','monthly','quarterly','yearly')),
  due_days    INT          NOT NULL DEFAULT 14,
  next_due    DATE         NOT NULL,
  notes       TEXT,
  active      BOOLEAN      NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_recurring_business ON recurring_schedules(business_id) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_recurring_next_due ON recurring_schedules(next_due)    WHERE active = true;
`;

module.exports = { SCHEMA };
