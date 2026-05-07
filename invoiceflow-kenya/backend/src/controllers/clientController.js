/**
 * Client Controller
 * ──────────────────────────────────────────────────────────────────────────────
 * Handles HTTP layer for client management.
 */

"use strict";

const clientModel = require("../models/clientModel");
const { AppError } = require("../middleware/errorHandler");
const db = require("../config/database");

// POST /api/v1/clients
const createClient = async (req, res) => {
  const { name, email, phone, mpesaPhone, address, city, kraPin, contactPerson, notes } = req.body;

  if (!name) throw new AppError("Client name is required", 400);

  // Check duplicate email within same business
  if (email) {
    const { rows } = await db.query(
      "SELECT id FROM clients WHERE email = $1 AND business_id = $2 AND is_active = true",
      [email, req.businessId]
    );
    if (rows.length) throw new AppError("A client with this email already exists", 409);
  }

  const client = await clientModel.create({
    businessId: req.businessId,
    data: { name, email, phone, mpesaPhone, address, city, kraPin, contactPerson, notes },
  });

  await db.query(
    `INSERT INTO audit_logs (business_id, user_id, action, entity_type, entity_id, ip_address)
     VALUES ($1,$2,'client.created','client',$3,$4)`,
    [req.businessId, req.user.id, client.id, req.ip]
  );

  res.status(201).json({ success: true, data: client });
};

// GET /api/v1/clients
const listClients = async (req, res) => {
  const { search, page = 1, limit = 20 } = req.query;

  const result = await clientModel.findAll({
    businessId: req.businessId,
    filters: { search },
    page: parseInt(page),
    limit: Math.min(parseInt(limit), 100),
  });

  res.json({ success: true, ...result });
};

// GET /api/v1/clients/:id
const getClient = async (req, res) => {
  const client = await clientModel.findById({
    businessId: req.businessId,
    clientId: req.params.id,
  });

  if (!client) throw new AppError("Client not found", 404);
  res.json({ success: true, data: client });
};

// PUT /api/v1/clients/:id
const updateClient = async (req, res) => {
  const client = await clientModel.update({
    businessId: req.businessId,
    clientId: req.params.id,
    data: req.body,
  });

  if (!client) throw new AppError("Client not found", 404);

  await db.query(
    `INSERT INTO audit_logs (business_id, user_id, action, entity_type, entity_id, ip_address)
     VALUES ($1,$2,'client.updated','client',$3,$4)`,
    [req.businessId, req.user.id, req.params.id, req.ip]
  );

  res.json({ success: true, data: client });
};

// DELETE /api/v1/clients/:id
const deleteClient = async (req, res) => {
  const deleted = await clientModel.remove({
    businessId: req.businessId,
    clientId: req.params.id,
  });

  if (!deleted) throw new AppError("Client not found", 404);

  res.json({ success: true, message: "Client deactivated successfully" });
};

// GET /api/v1/clients/:id/invoices
const getClientInvoices = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  // Verify client ownership first
  const client = await clientModel.findById({ businessId: req.businessId, clientId: req.params.id });
  if (!client) throw new AppError("Client not found", 404);

  const result = await clientModel.getInvoices({
    businessId: req.businessId,
    clientId: req.params.id,
    page: parseInt(page),
    limit: parseInt(limit),
  });

  res.json({ success: true, ...result });
};

module.exports = { createClient, listClients, getClient, updateClient, deleteClient, getClientInvoices };
