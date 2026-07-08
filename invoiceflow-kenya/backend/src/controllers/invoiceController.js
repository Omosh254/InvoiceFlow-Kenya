/**
 * Invoice Controller — MVP
 * Status: "paid" | "unpaid" only. markPaid() replaces all payment logic.
 */
"use strict";

const invoiceModel  = require("../models/invoiceModel");
const reminderSvc   = require("../services/reminderService");
const db            = require("../config/database");
const { AppError }  = require("../middleware/errorHandler");

// POST /api/v1/invoices
const createInvoice = async (req, res) => {
  const { clientId, items, dueAt, taxRate, notes, currency, issuedAt } = req.body;
  if (!clientId || !dueAt || !items?.length)
    throw new AppError("clientId, dueAt, and at least one item are required", 400);

  const { rows: [client] } = await db.query(
    "SELECT id FROM clients WHERE id=$1 AND business_id=$2 AND is_active=true",
    [clientId, req.businessId]
  );
  if (!client) throw new AppError("Client not found", 404);

  const invoice = await invoiceModel.create({
    businessId: req.businessId, clientId, userId: req.user.id,
    data: { items, dueAt, taxRate, notes, currency, issuedAt },
  });

  await db.query(
    `INSERT INTO audit_logs (business_id,user_id,action,entity_type,entity_id,ip_address)
     VALUES ($1,$2,'invoice.created','invoice',$3,$4)`,
    [req.businessId, req.user.id, invoice.id, req.ip]
  );
  res.status(201).json({ success: true, data: invoice });
};

// GET /api/v1/invoices
const listInvoices = async (req, res) => {
  const { status, clientId, search, page = 1, limit = 20 } = req.query;
  const result = await invoiceModel.findAll({
    businessId: req.businessId,
    filters: { status, clientId, search },
    page: parseInt(page), limit: Math.min(parseInt(limit), 100),
  });
  res.json({ success: true, ...result });
};

// GET /api/v1/invoices/stats
const getStats = async (req, res) => {
  const stats = await invoiceModel.getStats(req.businessId);
  res.json({ success: true, data: stats });
};

// GET /api/v1/invoices/:id
const getInvoice = async (req, res) => {
  const invoice = await invoiceModel.findById({ businessId: req.businessId, invoiceId: req.params.id });
  if (!invoice) throw new AppError("Invoice not found", 404);
  res.json({ success: true, data: invoice });
};

// PUT /api/v1/invoices/:id
const updateInvoice = async (req, res) => {
  const invoice = await invoiceModel.update({ businessId: req.businessId, invoiceId: req.params.id, data: req.body });
  if (!invoice) throw new AppError("Invoice not found or cannot be edited", 404);
  res.json({ success: true, data: invoice });
};

// DELETE /api/v1/invoices/:id
const deleteInvoice = async (req, res) => {
  const ok = await invoiceModel.remove({ businessId: req.businessId, invoiceId: req.params.id });
  if (!ok) throw new AppError("Invoice not found or already paid (paid invoices cannot be deleted)", 404);
  res.json({ success: true, message: "Invoice cancelled" });
};

// PATCH /api/v1/invoices/:id/mark-paid  ← KEY MVP ACTION
const markAsPaid = async (req, res) => {
  const { paymentMethod, paymentNote } = req.body;
  const result = await invoiceModel.markPaid({
    businessId: req.businessId, invoiceId: req.params.id,
    paymentMethod: paymentMethod || null,
    paymentNote:   paymentNote   || null,
  });
  if (!result) throw new AppError("Invoice not found or already paid", 404);
  await db.query(
    `INSERT INTO audit_logs (business_id,user_id,action,entity_type,entity_id,ip_address)
     VALUES ($1,$2,'invoice.marked_paid','invoice',$3,$4)`,
    [req.businessId, req.user.id, req.params.id, req.ip]
  );
  res.json({ success: true, message: "Invoice marked as paid ✅", data: result });
};

// PATCH /api/v1/invoices/:id/mark-unpaid
const markAsUnpaid = async (req, res) => {
  const ok = await invoiceModel.markUnpaid({ businessId: req.businessId, invoiceId: req.params.id });
  if (!ok) throw new AppError("Invoice not found or not in paid state", 404);
  res.json({ success: true, message: "Invoice marked as unpaid" });
};

// POST /api/v1/invoices/:id/send
const sendInvoice = async (req, res) => {
  const invoice = await invoiceModel.findById({ businessId: req.businessId, invoiceId: req.params.id });
  if (!invoice) throw new AppError("Invoice not found", 404);
  const { channel = "email" } = req.body;
  await reminderSvc.sendInvoiceReminder({ invoice, channel });
  await invoiceModel.markSent({ businessId: req.businessId, invoiceId: req.params.id });
  res.json({ success: true, message: `Invoice sent via ${channel}` });
};

module.exports = { createInvoice, listInvoices, getStats, getInvoice, updateInvoice, deleteInvoice, markAsPaid, markAsUnpaid, sendInvoice };
