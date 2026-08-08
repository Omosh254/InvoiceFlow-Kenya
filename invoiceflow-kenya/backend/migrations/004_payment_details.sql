-- Migration 004: Add payment_details to businesses
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS payment_details JSONB DEFAULT '{}';
