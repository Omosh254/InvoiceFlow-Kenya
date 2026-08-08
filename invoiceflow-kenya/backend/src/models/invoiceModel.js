/**
 * Invoice Model — MVP (no payment integration)
 * Status is either "paid" or "unpaid". Mark-as-paid is manual.
 */
"use strict";

const db = require("../config/database");

const toKES   = (cents) => (cents / 100).toFixed(2);
const toCents = (kes)   => Math.round(parseFloat(kes) * 100);

const toDTO = (row) => ({
  id:            row.id,
  invoiceNumber: row.invoice_number,
  status:        row.status,
  issuedAt:      row.issued_at,
  dueAt:         row.due_at,
  sentAt:        row.sent_at,
  subtotal:      toKES(row.subtotal_cents),
  taxRate:       parseFloat(row.tax_rate),
  tax:           toKES(row.tax_cents),
  total:         toKES(row.total_cents),
  currency:      row.currency,
  notes:         row.notes,
  paidAt:        row.paid_at,
  paymentMethod: row.payment_method || null,
  paymentNote:   row.payment_note   || null,
  shareToken:    row.share_token    || null,
  client: row.client_id ? {
    id:    row.client_id,
    name:  row.client_name,
    email: row.client_email,
    phone: row.client_phone,
  } : null,
  createdBy: row.created_by_name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  items:     row.items || [],
  businessId: row.business_id,
  business: {
    name:           row.business_name,
    phone:          row.business_phone,
    address:        row.business_address,
    kraPin:         row.business_kra_pin,
    paymentDetails: row.business_payment_details || {},
  },
});

// ── CREATE ────────────────────────────────────────────────────────────────────
const create = async ({ businessId, clientId, userId, data }) => {
  return db.transaction(async (client) => {
    // Auto-increment invoice number
    const { rows: [biz] } = await client.query(
      `UPDATE businesses SET invoice_counter = invoice_counter + 1
       WHERE id = $1 RETURNING invoice_prefix, invoice_counter, default_vat_rate`,
      [businessId]
    );
    const year          = new Date().getFullYear();
    const invoiceNumber = `${biz.invoice_prefix}-${year}-${String(biz.invoice_counter).padStart(4,"0")}`;

    const items         = data.items || [];
    const subtotalCents = items.reduce((s, i) => s + toCents(i.unitPrice) * parseFloat(i.quantity), 0);
    const taxRate       = parseFloat(data.taxRate ?? biz.default_vat_rate);
    const taxCents      = Math.round(subtotalCents * taxRate / 100);
    const totalCents    = subtotalCents + taxCents;

    const { rows: [inv] } = await client.query(
      `INSERT INTO invoices
         (business_id, client_id, created_by, invoice_number,
          status, issued_at, due_at,
          subtotal_cents, tax_rate, tax_cents, total_cents,
          currency, notes)
       VALUES ($1,$2,$3,$4,'unpaid',$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [businessId, clientId, userId, invoiceNumber,
       data.issuedAt || new Date().toISOString().slice(0,10), data.dueAt,
       subtotalCents, taxRate, taxCents, totalCents,
       data.currency || "KES", data.notes || null]
    );

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      await client.query(
        `INSERT INTO invoice_items (invoice_id, description, quantity, unit_price_cents, total_cents, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [inv.id, item.description, item.quantity, toCents(item.unitPrice),
         toCents(item.unitPrice) * parseFloat(item.quantity), i]
      );
    }

    return findById({ businessId, invoiceId: inv.id }, client);
  });
};

// ── FIND BY ID ────────────────────────────────────────────────────────────────
const findById = async ({ businessId, invoiceId }, existingClient = null) => {
  const exec = existingClient
    ? (sql, p) => existingClient.query(sql, p)
    : db.query.bind(db);

  const { rows } = await exec(
    `SELECT i.*, c.name AS client_name, c.email AS client_email,
            c.phone AS client_phone, u.name AS created_by_name,
            b.name AS business_name, b.phone AS business_phone,
            b.address AS business_address, b.kra_pin AS business_kra_pin,
            b.payment_details AS business_payment_details
     FROM invoices i
     JOIN clients    c ON c.id = i.client_id
     JOIN users      u ON u.id = i.created_by
     JOIN businesses b ON b.id = i.business_id
     WHERE i.id = $1 AND i.business_id = $2`,
    [invoiceId, businessId]
  );
  if (!rows.length) return null;

  const { rows: items } = await exec(
    `SELECT id, description, quantity, unit_price_cents, total_cents, sort_order
     FROM invoice_items WHERE invoice_id = $1 ORDER BY sort_order`,
    [invoiceId]
  );

  return toDTO({ ...rows[0], items: items.map((it) => ({
    id: it.id, description: it.description,
    quantity: parseFloat(it.quantity),
    unitPrice: toKES(it.unit_price_cents),
    total:     toKES(it.total_cents),
  }))});
};

// ── FIND ALL ──────────────────────────────────────────────────────────────────
const findAll = async ({ businessId, filters = {}, page = 1, limit = 20 }) => {
  const conds  = ["i.business_id = $1"];
  const params = [businessId];
  let idx = 2;

  if (filters.status)   { conds.push(`i.status = $${idx++}`);                   params.push(filters.status); }
  if (filters.clientId) { conds.push(`i.client_id = $${idx++}`);                params.push(filters.clientId); }
  if (filters.search)   { conds.push(`(c.name ILIKE $${idx} OR i.invoice_number ILIKE $${idx})`); params.push(`%${filters.search}%`); idx++; }

  const where  = conds.join(" AND ");
  const offset = (page - 1) * limit;

  const [{ rows }, { rows: cr }] = await Promise.all([
    db.query(
      `SELECT i.*, c.name AS client_name, c.email AS client_email,
              c.phone AS client_phone, u.name AS created_by_name
       FROM invoices i JOIN clients c ON c.id = i.client_id JOIN users u ON u.id = i.created_by
       WHERE ${where} ORDER BY i.created_at DESC LIMIT $${idx} OFFSET $${idx+1}`,
      [...params, limit, offset]
    ),
    db.query(`SELECT COUNT(*) FROM invoices i JOIN clients c ON c.id=i.client_id WHERE ${where}`, params),
  ]);

  return db.paginate(rows.map(toDTO), cr[0].count, page, limit);
};

// ── UPDATE ────────────────────────────────────────────────────────────────────
const update = async ({ businessId, invoiceId, data }) => {
  return db.transaction(async (client) => {
    const { rows: [existing] } = await client.query(
      "SELECT * FROM invoices WHERE id = $1 AND business_id = $2", [invoiceId, businessId]
    );
    if (!existing) return null;
    if (existing.status === "paid") throw new Error("Cannot edit a paid invoice.");

    let { subtotal_cents: subtotalCents, tax_cents: taxCents, total_cents: totalCents } = existing;
    const taxRate = parseFloat(data.taxRate ?? existing.tax_rate);

    if (data.items) {
      await client.query("DELETE FROM invoice_items WHERE invoice_id = $1", [invoiceId]);
      subtotalCents = data.items.reduce((s, i) => s + toCents(i.unitPrice) * parseFloat(i.quantity), 0);
      taxCents      = Math.round(subtotalCents * taxRate / 100);
      totalCents    = subtotalCents + taxCents;
      for (let i = 0; i < data.items.length; i++) {
        const item = data.items[i];
        await client.query(
          `INSERT INTO invoice_items (invoice_id, description, quantity, unit_price_cents, total_cents, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [invoiceId, item.description, item.quantity, toCents(item.unitPrice),
           toCents(item.unitPrice) * parseFloat(item.quantity), i]
        );
      }
    }

    await client.query(
      `UPDATE invoices SET due_at=$3, subtotal_cents=$4, tax_rate=$5, tax_cents=$6,
       total_cents=$7, notes=COALESCE($8,notes) WHERE id=$1 AND business_id=$2`,
      [invoiceId, businessId, data.dueAt || existing.due_at,
       subtotalCents, taxRate, taxCents, totalCents, data.notes]
    );
    return findById({ businessId, invoiceId }, client);
  });
};

// ── MARK AS PAID (manual) ─────────────────────────────────────────────────────
const markPaid = async ({ businessId, invoiceId, paymentMethod, paymentNote }) => {
  const { rows } = await db.query(
    `UPDATE invoices SET status='paid', paid_at=NOW(),
       payment_method=COALESCE($3, payment_method),
       payment_note=COALESCE($4, payment_note)
     WHERE id=$1 AND business_id=$2 AND status='unpaid'
     RETURNING id, invoice_number, status, paid_at, payment_method, payment_note`,
    [invoiceId, businessId, paymentMethod || null, paymentNote || null]
  );
  return rows[0] || null;
};

// ── MARK AS UNPAID ────────────────────────────────────────────────────────────
const markUnpaid = async ({ businessId, invoiceId }) => {
  const { rows } = await db.query(
    `UPDATE invoices SET status='unpaid', paid_at=NULL
     WHERE id=$1 AND business_id=$2 AND status='paid'
     RETURNING id`,
    [invoiceId, businessId]
  );
  return rows.length > 0;
};

// ── CANCEL ────────────────────────────────────────────────────────────────────
const remove = async ({ businessId, invoiceId }) => {
  const { rows } = await db.query(
    `UPDATE invoices SET status='cancelled'
     WHERE id=$1 AND business_id=$2 AND status != 'paid' RETURNING id`,
    [invoiceId, businessId]
  );
  return rows.length > 0;
};

// ── MARK SENT ─────────────────────────────────────────────────────────────────
const markSent = async ({ businessId, invoiceId }) => {
  await db.query(
    `UPDATE invoices SET sent_at=NOW() WHERE id=$1 AND business_id=$2 AND sent_at IS NULL`,
    [invoiceId, businessId]
  );
};

// ── STATS ─────────────────────────────────────────────────────────────────────
const getStats = async (businessId) => {
  const { rows } = await db.query(
    `SELECT
       COUNT(*)                                        AS total,
       COUNT(*) FILTER (WHERE status='paid')           AS paid_count,
       COUNT(*) FILTER (WHERE status='unpaid')         AS unpaid_count,
       COALESCE(SUM(total_cents) FILTER (WHERE status='paid'),   0) AS revenue_cents,
       COALESCE(SUM(total_cents) FILTER (WHERE status='unpaid'), 0) AS outstanding_cents,
       COALESCE(AVG(total_cents) FILTER (WHERE status='paid'),   0) AS avg_cents
     FROM invoices WHERE business_id=$1 AND status != 'cancelled'`,
    [businessId]
  );
  const r = rows[0];
  const nonDraft = parseInt(r.total);
  return {
    total:          nonDraft,
    paidCount:      parseInt(r.paid_count),
    unpaidCount:    parseInt(r.unpaid_count),
    totalRevenue:   toKES(r.revenue_cents),
    totalOutstanding: toKES(r.outstanding_cents),
    avgInvoice:     toKES(Math.round(r.avg_cents)),
    collectionRate: nonDraft > 0
      ? Math.round((parseInt(r.paid_count) / nonDraft) * 100)
      : 0,
  };
};

// ── MARK OVERDUE (nightly cron) ───────────────────────────────────────────────
// Kept separate from status so overdue is visually surfaced without being a status
const getOverdue = async (businessId) => {
  const { rows } = await db.query(
    `SELECT i.id, i.invoice_number, i.total_cents, i.due_at,
            c.name AS client_name, c.email, c.phone
     FROM invoices i JOIN clients c ON c.id=i.client_id
     WHERE i.business_id=$1 AND i.status='unpaid' AND i.due_at < CURRENT_DATE
     ORDER BY i.due_at ASC`,
    [businessId]
  );
  return rows.map((r) => ({
    id: r.id, invoiceNumber: r.invoice_number,
    totalKES: toKES(r.total_cents), dueAt: r.due_at,
    daysOverdue: Math.floor((Date.now() - new Date(r.due_at)) / 86_400_000),
    clientName: r.client_name, clientEmail: r.email, clientPhone: r.phone,
  }));
};

module.exports = { create, findById, findAll, update, markPaid, markUnpaid, remove, markSent, getStats, getOverdue };
