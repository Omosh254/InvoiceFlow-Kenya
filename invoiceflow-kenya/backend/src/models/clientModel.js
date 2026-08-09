/**
 * Client Model
 * ──────────────────────────────────────────────────────────────────────────────
 * Database operations for client management.
 * Supports fuzzy search on name via pg_trgm.
 */

"use strict";

const db = require("../config/database");

// ─── DTO FORMATTER ────────────────────────────────────────────────────────────
const toDTO = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  mpesaPhone: row.mpesa_phone,
  address: row.address,
  city: row.city,
  kraPin: row.kra_pin,
  contactPerson: row.contact_person,
  notes: row.notes,
  isActive: row.is_active,
  // Aggregated stats (present when joined)
  invoiceCount: row.invoice_count !== undefined ? parseInt(row.invoice_count) : undefined,
  totalBilledKES: row.total_billed_cents !== undefined
    ? (parseInt(row.total_billed_cents) / 100).toFixed(2)
    : undefined,
  outstandingKES: row.outstanding_cents !== undefined
    ? (parseInt(row.outstanding_cents) / 100).toFixed(2)
    : undefined,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

// ─── CREATE ───────────────────────────────────────────────────────────────────
const create = async ({ businessId, data }) => {
  const { rows } = await db.query(
    `INSERT INTO clients (business_id, name, email, phone, mpesa_phone, address, city, kra_pin, contact_person, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [businessId, data.name, data.email, data.phone, data.mpesaPhone,
     data.address, data.city, data.kraPin, data.contactPerson, data.notes]
  );
  return toDTO(rows[0]);
};

// ─── FIND BY ID ───────────────────────────────────────────────────────────────
const findById = async ({ businessId, clientId }) => {
  const { rows } = await db.query(
    `SELECT
       c.*,
       COUNT(i.id)                                       AS invoice_count,
       COALESCE(SUM(i.total_cents), 0)                   AS total_billed_cents,
       COALESCE(SUM(i.total_cents - i.paid_cents), 0)    AS outstanding_cents
     FROM clients c
     LEFT JOIN invoices i ON i.client_id = c.id AND i.status != 'cancelled'
     WHERE c.id = $1 AND c.business_id = $2
     GROUP BY c.id`,
    [clientId, businessId]
  );
  return rows.length ? toDTO(rows[0]) : null;
};

// ─── FIND ALL ─────────────────────────────────────────────────────────────────
const findAll = async ({ businessId, filters = {}, page = 1, limit = 20 }) => {
  const conditions = ["c.business_id = $1", "c.is_active = true"];
  const params = [businessId];
  let idx = 2;

  if (filters.search) {
    // Uses pg_trgm GIN index for fuzzy match
    conditions.push(`(c.name ILIKE $${idx} OR c.email ILIKE $${idx} OR c.phone ILIKE $${idx})`);
    params.push(`%${filters.search}%`);
    idx++;
  }

  const where = conditions.join(" AND ");
  const offset = (page - 1) * limit;

  const [{ rows }, { rows: countRows }] = await Promise.all([
    db.query(
      `SELECT
         c.*,
         COUNT(i.id)                                    AS invoice_count,
         COALESCE(SUM(i.total_cents), 0)                AS total_billed_cents,
         COALESCE(SUM(i.total_cents - i.paid_cents), 0) AS outstanding_cents
       FROM clients c
       LEFT JOIN invoices i ON i.client_id = c.id AND i.status != 'cancelled'
       WHERE ${where}
       GROUP BY c.id
       ORDER BY c.name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    ),
    db.query(
      `SELECT COUNT(*) FROM clients c WHERE ${where}`,
      params
    ),
  ]);

  return db.paginate(rows.map(toDTO), countRows[0].count, page, limit);
};

// ─── UPDATE ───────────────────────────────────────────────────────────────────
const update = async ({ businessId, clientId, data }) => {
  const { rows } = await db.query(
    `UPDATE clients SET
       name           = COALESCE($3, name),
       email          = COALESCE($4, email),
       phone          = COALESCE($5, phone),
       mpesa_phone    = COALESCE($6, mpesa_phone),
       address        = COALESCE($7, address),
       city           = COALESCE($8, city),
       kra_pin        = COALESCE($9, kra_pin),
       contact_person = COALESCE($10, contact_person),
       notes          = COALESCE($11, notes)
     WHERE id = $1 AND business_id = $2
     RETURNING *`,
    [clientId, businessId,
     data.name, data.email, data.phone, data.mpesaPhone,
     data.address, data.city, data.kraPin, data.contactPerson, data.notes]
  );
  return rows.length ? toDTO(rows[0]) : null;
};

// ─── SOFT DELETE ──────────────────────────────────────────────────────────────
const remove = async ({ businessId, clientId }) => {
  // Check for unpaid invoices before deactivating
  const { rows: openInvoices } = await db.query(
    `SELECT COUNT(*) FROM invoices
     WHERE client_id = $1 AND business_id = $2
       AND status IN ('pending', 'sent', 'overdue')`,
    [clientId, businessId]
  );

  if (parseInt(openInvoices[0].count) > 0) {
    throw new Error(
      `Cannot deactivate client with ${openInvoices[0].count} open invoice(s). Resolve them first.`
    );
  }

  const { rows } = await db.query(
    `UPDATE clients SET is_active = false
     WHERE id = $1 AND business_id = $2
     RETURNING id`,
    [clientId, businessId]
  );
  return rows.length > 0;
};

// ─── GET CLIENT INVOICES ──────────────────────────────────────────────────────
const getInvoices = async ({ businessId, clientId, page = 1, limit = 10 }) => {
  const offset = (page - 1) * limit;
  const [{ rows }, { rows: countRows }] = await Promise.all([
    db.query(
      `SELECT id, invoice_number, status, total_cents, paid_cents, due_at, issued_at, paid_at
       FROM invoices
       WHERE client_id = $1 AND business_id = $2
       ORDER BY issued_at DESC
       LIMIT $3 OFFSET $4`,
      [clientId, businessId, limit, offset]
    ),
    db.query(
      "SELECT COUNT(*) FROM invoices WHERE client_id = $1 AND business_id = $2",
      [clientId, businessId]
    ),
  ]);

  const invoices = rows.map((r) => ({
    id:            r.id,
    invoiceNumber: r.invoice_number,
    status:        r.status,
    total:         (r.total_cents || 0) / 100,
    paid:          (r.paid_cents  || 0) / 100,
    dueAt:         r.due_at,
    issuedAt:      r.issued_at,
    paidAt:        r.paid_at,
  }));

  return db.paginate(invoices, countRows[0].count, page, limit);
};

module.exports = { create, findById, findAll, update, remove, getInvoices };
