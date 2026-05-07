/**
 * Migration: 001_initial_schema
 * ──────────────────────────────────────────────────────────────────────────────
 * Creates the full InvoiceFlow Kenya database schema:
 *
 *  businesses     → Multi-tenant root (one per SaaS account)
 *  users          → Business team members with roles
 *  clients        → Customers belonging to a business
 *  invoices       → Invoice headers (status, dates, totals)
 *  invoice_items  → Line items for each invoice
 *  payments       → Payment records (M-Pesa, bank, cash)
 *  reminders      → Scheduled/sent reminder log
 *  audit_logs     → Immutable audit trail
 */

"use strict";

const SCHEMA = `
-- ─── EXTENSIONS ───────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- fuzzy search on client names

-- ─── ENUMERATIONS ─────────────────────────────────────────────────────────────
CREATE TYPE user_role         AS ENUM ('owner', 'admin', 'accountant', 'viewer');
CREATE TYPE invoice_status    AS ENUM ('draft', 'sent', 'pending', 'paid', 'overdue', 'cancelled', 'partial');
CREATE TYPE payment_method    AS ENUM ('mpesa', 'bank_transfer', 'cash', 'cheque', 'card', 'other');
CREATE TYPE payment_status    AS ENUM ('pending', 'completed', 'failed', 'reversed');
CREATE TYPE reminder_channel  AS ENUM ('email', 'sms', 'whatsapp', 'all');
CREATE TYPE reminder_status   AS ENUM ('scheduled', 'sent', 'failed', 'cancelled');
CREATE TYPE subscription_plan AS ENUM ('starter', 'business', 'pro');

-- ─── BUSINESSES (multi-tenant root) ──────────────────────────────────────────
CREATE TABLE businesses (
  id               UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  name             VARCHAR(255) NOT NULL,
  email            VARCHAR(255) NOT NULL UNIQUE,
  phone            VARCHAR(20),
  kra_pin          VARCHAR(20),
  address          TEXT,
  logo_url         TEXT,
  website          VARCHAR(255),

  -- Subscription
  plan             subscription_plan NOT NULL DEFAULT 'starter',
  plan_expires_at  TIMESTAMPTZ,

  -- M-Pesa credentials (encrypted at app layer)
  mpesa_shortcode       VARCHAR(20),
  mpesa_consumer_key    TEXT,
  mpesa_consumer_secret TEXT,
  mpesa_passkey         TEXT,

  -- Invoice settings
  invoice_prefix   VARCHAR(20)  NOT NULL DEFAULT 'INV',
  invoice_counter  INTEGER      NOT NULL DEFAULT 0,
  default_due_days INTEGER      NOT NULL DEFAULT 30,
  default_vat_rate NUMERIC(5,2) NOT NULL DEFAULT 16.00,
  currency         VARCHAR(3)   NOT NULL DEFAULT 'KES',

  is_active        BOOLEAN      NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── USERS ────────────────────────────────────────────────────────────────────
CREATE TABLE users (
  id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id     UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name            VARCHAR(255) NOT NULL,
  email           VARCHAR(255) NOT NULL,
  password_hash   TEXT         NOT NULL,
  phone           VARCHAR(20),
  role            user_role    NOT NULL DEFAULT 'accountant',
  is_active       BOOLEAN      NOT NULL DEFAULT true,
  email_verified  BOOLEAN      NOT NULL DEFAULT false,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  UNIQUE(email, business_id)
);

-- ─── CLIENTS ──────────────────────────────────────────────────────────────────
CREATE TABLE clients (
  id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id     UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name            VARCHAR(255) NOT NULL,
  email           VARCHAR(255),
  phone           VARCHAR(20),
  mpesa_phone     VARCHAR(20),         -- Phone used for M-Pesa payments
  address         TEXT,
  city            VARCHAR(100),
  kra_pin         VARCHAR(20),
  contact_person  VARCHAR(255),        -- Primary contact name
  notes           TEXT,
  is_active       BOOLEAN      NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── INVOICES ─────────────────────────────────────────────────────────────────
CREATE TABLE invoices (
  id              UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id     UUID           NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  client_id       UUID           NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  created_by      UUID           NOT NULL REFERENCES users(id),

  -- Human-readable number e.g. "INV-2024-0042"
  invoice_number  VARCHAR(50)    NOT NULL,

  status          invoice_status NOT NULL DEFAULT 'draft',

  -- Dates
  issued_at       DATE           NOT NULL DEFAULT CURRENT_DATE,
  due_at          DATE           NOT NULL,
  sent_at         TIMESTAMPTZ,          -- When the invoice was emailed/WhatsApped

  -- Financials (stored in KES cents to avoid floating point)
  subtotal_cents  INTEGER        NOT NULL DEFAULT 0,
  discount_cents  INTEGER        NOT NULL DEFAULT 0,
  tax_rate        NUMERIC(5,2)   NOT NULL DEFAULT 16.00,
  tax_cents       INTEGER        NOT NULL DEFAULT 0,
  total_cents     INTEGER        NOT NULL DEFAULT 0,
  paid_cents      INTEGER        NOT NULL DEFAULT 0,

  currency        VARCHAR(3)     NOT NULL DEFAULT 'KES',
  notes           TEXT,
  terms           TEXT,

  -- M-Pesa tracking
  mpesa_ref       VARCHAR(50),          -- Safaricom transaction ID

  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

  UNIQUE(invoice_number, business_id)
);

-- ─── INVOICE ITEMS ────────────────────────────────────────────────────────────
CREATE TABLE invoice_items (
  id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id      UUID         NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description     TEXT         NOT NULL,
  quantity        NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit_price_cents INTEGER     NOT NULL DEFAULT 0,
  total_cents     INTEGER      NOT NULL DEFAULT 0,  -- qty * unit_price
  sort_order      INTEGER      NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── PAYMENTS ─────────────────────────────────────────────────────────────────
CREATE TABLE payments (
  id              UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id      UUID           NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  business_id     UUID           NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  recorded_by     UUID           REFERENCES users(id),

  amount_cents    INTEGER        NOT NULL,
  method          payment_method NOT NULL DEFAULT 'mpesa',
  status          payment_status NOT NULL DEFAULT 'pending',

  -- M-Pesa specific fields
  mpesa_checkout_request_id  VARCHAR(100),  -- From STK push initiation
  mpesa_merchant_request_id  VARCHAR(100),
  mpesa_transaction_id       VARCHAR(50),   -- From callback (e.g. "PGH57WLOU2")
  mpesa_phone                VARCHAR(20),
  mpesa_result_code          INTEGER,
  mpesa_result_desc          TEXT,

  -- General
  reference       VARCHAR(100),   -- Bank ref, cheque number etc.
  notes           TEXT,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ─── REMINDERS ────────────────────────────────────────────────────────────────
CREATE TABLE reminders (
  id              UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id      UUID             NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  business_id     UUID             NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  channel         reminder_channel NOT NULL DEFAULT 'email',
  status          reminder_status  NOT NULL DEFAULT 'scheduled',
  message         TEXT,
  scheduled_at    TIMESTAMPTZ      NOT NULL,
  sent_at         TIMESTAMPTZ,
  error_message   TEXT,
  created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ─── AUDIT LOGS ───────────────────────────────────────────────────────────────
CREATE TABLE audit_logs (
  id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id     UUID         NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id         UUID         REFERENCES users(id),
  action          VARCHAR(100) NOT NULL,  -- e.g. "invoice.created", "payment.received"
  entity_type     VARCHAR(50)  NOT NULL,  -- "invoice", "payment", "client"
  entity_id       UUID,
  old_data        JSONB,
  new_data        JSONB,
  ip_address      INET,
  user_agent      TEXT,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── INDEXES ──────────────────────────────────────────────────────────────────
-- Invoices
CREATE INDEX idx_invoices_business       ON invoices(business_id);
CREATE INDEX idx_invoices_client         ON invoices(client_id);
CREATE INDEX idx_invoices_status         ON invoices(status);
CREATE INDEX idx_invoices_due_at         ON invoices(due_at);
CREATE INDEX idx_invoices_created_at     ON invoices(created_at DESC);
CREATE INDEX idx_invoices_number         ON invoices(invoice_number);

-- Clients
CREATE INDEX idx_clients_business        ON clients(business_id);
CREATE INDEX idx_clients_name_trgm       ON clients USING gin(name gin_trgm_ops);
CREATE INDEX idx_clients_email           ON clients(email);

-- Payments
CREATE INDEX idx_payments_invoice        ON payments(invoice_id);
CREATE INDEX idx_payments_business       ON payments(business_id);
CREATE INDEX idx_payments_status         ON payments(status);
CREATE INDEX idx_payments_mpesa_checkout ON payments(mpesa_checkout_request_id);

-- Users
CREATE INDEX idx_users_business          ON users(business_id);
CREATE INDEX idx_users_email             ON users(email);

-- Audit
CREATE INDEX idx_audit_business          ON audit_logs(business_id);
CREATE INDEX idx_audit_entity            ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_created_at        ON audit_logs(created_at DESC);

-- ─── TRIGGERS: auto-update updated_at ─────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_businesses_updated_at
  BEFORE UPDATE ON businesses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_clients_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_invoices_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── TRIGGER: auto-mark invoice overdue ───────────────────────────────────────
-- Called nightly by cron instead (see cronService.js)
-- But also fires when a payment is recorded to check if fully paid
CREATE OR REPLACE FUNCTION sync_invoice_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Recalculate paid_cents
  UPDATE invoices
  SET paid_cents = (
    SELECT COALESCE(SUM(amount_cents), 0)
    FROM payments
    WHERE invoice_id = NEW.invoice_id
      AND status = 'completed'
  ),
  status = CASE
    WHEN (SELECT COALESCE(SUM(amount_cents), 0) FROM payments WHERE invoice_id = NEW.invoice_id AND status = 'completed') >= total_cents THEN 'paid'::invoice_status
    WHEN (SELECT COALESCE(SUM(amount_cents), 0) FROM payments WHERE invoice_id = NEW.invoice_id AND status = 'completed') > 0 THEN 'partial'::invoice_status
    WHEN due_at < CURRENT_DATE AND status NOT IN ('paid', 'cancelled') THEN 'overdue'::invoice_status
    ELSE status
  END
  WHERE id = NEW.invoice_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_payment_sync_invoice
  AFTER INSERT OR UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION sync_invoice_status();
`;

module.exports = { SCHEMA };
