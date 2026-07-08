"use strict";
const db = require("../config/database");

const toKES   = (cents) => (cents / 100).toFixed(2);
const toCents = (kes)   => Math.round(parseFloat(kes) * 100);

const toDTO = (row) => ({
  id:          row.id,
  label:       row.label,
  items:       row.items || [],
  taxRate:     parseFloat(row.tax_rate),
  frequency:   row.frequency,
  dueDays:     row.due_days,
  nextDue:     row.next_due,
  notes:       row.notes,
  active:      row.active,
  createdAt:   row.created_at,
  client: {
    id:    row.client_id,
    name:  row.client_name,
    email: row.client_email,
    phone: row.client_phone,
  },
});

const create = async ({ businessId, clientId, userId, data }) => {
  const { rows: [row] } = await db.query(
    `INSERT INTO recurring_schedules
       (business_id, client_id, created_by, label, items, tax_rate, frequency, due_days, next_due, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
    [businessId, clientId, userId, data.label, JSON.stringify(data.items || []),
     data.taxRate || 0, data.frequency, data.dueDays || 14, data.nextDue, data.notes || null]
  );
  return findById({ businessId, id: row.id });
};

const findAll = async (businessId) => {
  const { rows } = await db.query(
    `SELECT r.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone
     FROM recurring_schedules r JOIN clients c ON c.id = r.client_id
     WHERE r.business_id = $1 ORDER BY r.next_due ASC`,
    [businessId]
  );
  return rows.map(toDTO);
};

const findById = async ({ businessId, id }) => {
  const { rows } = await db.query(
    `SELECT r.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone
     FROM recurring_schedules r JOIN clients c ON c.id = r.client_id
     WHERE r.id = $1 AND r.business_id = $2`,
    [id, businessId]
  );
  return rows[0] ? toDTO(rows[0]) : null;
};

const update = async ({ businessId, id, data }) => {
  const fields = [];
  const params = [id, businessId];
  let i = 3;

  if (data.label     != null) { fields.push(`label=$${i++}`);     params.push(data.label); }
  if (data.items     != null) { fields.push(`items=$${i++}`);     params.push(JSON.stringify(data.items)); }
  if (data.taxRate   != null) { fields.push(`tax_rate=$${i++}`);  params.push(data.taxRate); }
  if (data.frequency != null) { fields.push(`frequency=$${i++}`); params.push(data.frequency); }
  if (data.dueDays   != null) { fields.push(`due_days=$${i++}`);  params.push(data.dueDays); }
  if (data.nextDue   != null) { fields.push(`next_due=$${i++}`);  params.push(data.nextDue); }
  if (data.notes     != null) { fields.push(`notes=$${i++}`);     params.push(data.notes); }
  if (data.active    != null) { fields.push(`active=$${i++}`);    params.push(data.active); }

  if (!fields.length) return findById({ businessId, id });

  fields.push(`updated_at=NOW()`);
  await db.query(
    `UPDATE recurring_schedules SET ${fields.join(",")} WHERE id=$1 AND business_id=$2`,
    params
  );
  return findById({ businessId, id });
};

const remove = async ({ businessId, id }) => {
  const { rows } = await db.query(
    `DELETE FROM recurring_schedules WHERE id=$1 AND business_id=$2 RETURNING id`,
    [id, businessId]
  );
  return rows.length > 0;
};

/* Called by cron — returns schedules due today or earlier */
const getDue = async () => {
  const { rows } = await db.query(
    `SELECT r.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone
     FROM recurring_schedules r JOIN clients c ON c.id = r.client_id
     WHERE r.active = true AND r.next_due <= CURRENT_DATE`
  );
  return rows.map(toDTO);
};

/* Advance next_due after generating an invoice */
const advanceNextDue = async (id, frequency) => {
  const intervalMap = {
    weekly:    "7 days",
    monthly:   "1 month",
    quarterly: "3 months",
    yearly:    "1 year",
  };
  await db.query(
    `UPDATE recurring_schedules SET next_due = next_due + INTERVAL '${intervalMap[frequency] || "1 month"}',
     updated_at = NOW() WHERE id = $1`,
    [id]
  );
};

module.exports = { create, findAll, findById, update, remove, getDue, advanceNextDue };
