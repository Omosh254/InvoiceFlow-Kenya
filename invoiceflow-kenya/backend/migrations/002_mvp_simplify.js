/**
 * Migration 002 — MVP Simplification
 * - Simplify invoice status to "paid" | "unpaid" | "cancelled"
 * - Add paid_at column to invoices
 * - Add onboarding columns to businesses
 * - Add default_currency to businesses
 */
"use strict";

// Note: Adding enum values must happen outside a transaction in PostgreSQL.
// The migration runner wraps this in a transaction, so we use ALTER COLUMN
// to change the column type to TEXT and then add a CHECK constraint instead.

const SCHEMA = `
-- Add paid_at to invoices if not present
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;

-- Add onboarding columns to businesses
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS onboarding_complete BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS onboarding_data     JSONB,
  ADD COLUMN IF NOT EXISTS default_currency    VARCHAR(3) NOT NULL DEFAULT 'KES';

-- Drop old check constraint if it exists
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_status_check;

-- Change status column to TEXT to allow new values
ALTER TABLE invoices ALTER COLUMN status TYPE TEXT;

-- Drop the old enum type dependency (it's no longer used as a column type)
-- Convert existing statuses to MVP equivalents
UPDATE invoices SET status = 'unpaid'    WHERE status IN ('draft','sent','pending','overdue','partial');
-- paid stays paid, cancelled stays cancelled

-- Set default for status column
ALTER TABLE invoices ALTER COLUMN status SET DEFAULT 'unpaid';

-- Add check constraint for MVP statuses
ALTER TABLE invoices
  ADD CONSTRAINT invoices_status_check
  CHECK (status IN ('unpaid','paid','cancelled'));

-- Index for common dashboard queries
CREATE INDEX IF NOT EXISTS idx_invoices_status_paid ON invoices(business_id, status) WHERE status = 'paid';
CREATE INDEX IF NOT EXISTS idx_invoices_paid_at     ON invoices(paid_at)             WHERE paid_at IS NOT NULL;
`;

module.exports = { SCHEMA };
