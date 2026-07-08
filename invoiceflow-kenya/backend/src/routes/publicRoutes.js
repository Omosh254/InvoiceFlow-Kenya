"use strict";
/**
 * Public routes — no authentication required.
 * Used for client-facing shareable invoice links.
 */
const router = require("express").Router();
const db     = require("../config/database");

const toKES = (cents) => (cents / 100).toFixed(2);

/* GET /api/v1/public/invoice/:token */
router.get("/invoice/:token", async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT i.*,
              c.name AS client_name, c.email AS client_email,
              c.phone AS client_phone, c.address AS client_address,
              b.name AS business_name, b.address AS business_address,
              b.phone AS business_phone, b.email AS business_email,
              b.kra_pin AS kra_pin
       FROM invoices i
       JOIN clients    c ON c.id = i.client_id
       JOIN businesses b ON b.id = i.business_id
       WHERE i.share_token = $1`,
      [req.params.token]
    );

    if (!rows.length) return res.status(404).json({ success: false, error: "Invoice not found" });

    const row = rows[0];

    const { rows: items } = await db.query(
      `SELECT description, quantity, unit_price_cents, total_cents
       FROM invoice_items WHERE invoice_id = $1 ORDER BY sort_order`,
      [row.id]
    );

    res.json({
      success: true,
      data: {
        invoiceNumber: row.invoice_number,
        status:        row.status,
        issuedAt:      row.issued_at,
        dueAt:         row.due_at,
        paidAt:        row.paid_at,
        subtotal:      toKES(row.subtotal_cents),
        taxRate:       parseFloat(row.tax_rate),
        tax:           toKES(row.tax_cents),
        total:         toKES(row.total_cents),
        currency:      row.currency,
        notes:         row.notes,
        paymentMethod: row.payment_method,
        paymentNote:   row.payment_note,
        client: {
          name:    row.client_name,
          email:   row.client_email,
          phone:   row.client_phone,
          address: row.client_address,
        },
        business: {
          name:    row.business_name,
          email:   row.business_email,
          phone:   row.business_phone,
          address: row.business_address,
          kraPin:  row.kra_pin,
        },
        items: items.map(it => ({
          description: it.description,
          quantity:    parseFloat(it.quantity),
          unitPrice:   toKES(it.unit_price_cents),
          total:       toKES(it.total_cents),
        })),
      },
    });
  } catch (e) {
    res.status(500).json({ success: false, error: "Could not load invoice" });
  }
});

module.exports = router;
