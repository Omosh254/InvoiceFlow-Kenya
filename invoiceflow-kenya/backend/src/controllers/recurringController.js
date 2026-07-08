"use strict";
const recurringModel = require("../models/recurringModel");
const db             = require("../config/database");
const { AppError }   = require("../middleware/errorHandler");

const list = async (req, res) => {
  const schedules = await recurringModel.findAll(req.businessId);
  res.json({ success: true, data: schedules });
};

const create = async (req, res) => {
  const { clientId, label, items, taxRate, frequency, dueDays, nextDue, notes } = req.body;
  if (!clientId || !label || !frequency || !nextDue)
    throw new AppError("clientId, label, frequency, and nextDue are required", 400);

  const { rows: [client] } = await db.query(
    "SELECT id FROM clients WHERE id=$1 AND business_id=$2 AND is_active=true",
    [clientId, req.businessId]
  );
  if (!client) throw new AppError("Client not found", 404);

  const schedule = await recurringModel.create({
    businessId: req.businessId,
    clientId,
    userId: req.user.id,
    data: { label, items: items || [], taxRate, frequency, dueDays, nextDue, notes },
  });
  res.status(201).json({ success: true, data: schedule });
};

const update = async (req, res) => {
  const schedule = await recurringModel.update({
    businessId: req.businessId,
    id: req.params.id,
    data: req.body,
  });
  if (!schedule) throw new AppError("Recurring schedule not found", 404);
  res.json({ success: true, data: schedule });
};

const remove = async (req, res) => {
  const ok = await recurringModel.remove({ businessId: req.businessId, id: req.params.id });
  if (!ok) throw new AppError("Recurring schedule not found", 404);
  res.json({ success: true, message: "Recurring schedule deleted" });
};

module.exports = { list, create, update, remove };
