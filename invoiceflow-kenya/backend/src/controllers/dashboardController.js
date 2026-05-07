/**
 * Dashboard Controller — MVP
 * Returns everything needed for the dashboard in one request.
 */
"use strict";

const db           = require("../config/database");
const invoiceModel = require("../models/invoiceModel");

// GET /api/v1/dashboard
const getDashboard = async (req, res) => {
  const bId = req.businessId;

  const [stats, recentInvoices, overdueInvoices, monthlyRevenue, topClients, businessInfo] =
    await Promise.all([
      invoiceModel.getStats(bId),

      db.query(
        `SELECT i.id, i.invoice_number, i.status, i.total_cents, i.due_at,
                c.name AS client_name
         FROM invoices i JOIN clients c ON c.id=i.client_id
         WHERE i.business_id=$1 AND i.status != 'cancelled'
         ORDER BY i.created_at DESC LIMIT 5`,
        [bId]
      ),

      invoiceModel.getOverdue(bId),

      db.query(
        `SELECT DATE_TRUNC('month', COALESCE(paid_at, created_at)) AS month,
                SUM(total_cents) AS total_cents, COUNT(*) AS count
         FROM invoices
         WHERE business_id=$1 AND status='paid'
           AND COALESCE(paid_at, created_at) >= NOW() - INTERVAL '6 months'
         GROUP BY 1 ORDER BY 1 ASC`,
        [bId]
      ),

      db.query(
        `SELECT c.id, c.name,
                COUNT(i.id) AS invoice_count,
                SUM(i.total_cents) AS total_cents
         FROM clients c
         JOIN invoices i ON i.client_id=c.id
         WHERE c.business_id=$1 AND i.status != 'cancelled'
         GROUP BY c.id ORDER BY total_cents DESC LIMIT 5`,
        [bId]
      ),

      // Check if business has any invoices (for first-run experience)
      db.query(
        `SELECT COUNT(*) AS invoice_count,
                b.name AS business_name, b.onboarding_complete
         FROM businesses b
         LEFT JOIN invoices i ON i.business_id=b.id
         WHERE b.id=$1 GROUP BY b.id`,
        [bId]
      ),
    ]);

  const fmt = (c) => (c / 100).toFixed(2);
  const bizInfo = businessInfo.rows[0] || {};
  const isFirstRun = parseInt(bizInfo.invoice_count || 0) === 0;

  res.json({
    success: true,
    data: {
      isFirstRun,
      businessName:   bizInfo.business_name,
      onboardingDone: bizInfo.onboarding_complete || false,

      stats,

      recentInvoices: recentInvoices.rows.map((r) => ({
        id: r.id, invoiceNumber: r.invoice_number, status: r.status,
        totalKES: fmt(r.total_cents), dueAt: r.due_at, clientName: r.client_name,
      })),

      overdueInvoices,

      monthlyRevenue: monthlyRevenue.rows.map((r) => ({
        month: r.month, totalKES: fmt(r.total_cents), count: parseInt(r.count),
      })),

      topClients: topClients.rows.map((r) => ({
        id: r.id, name: r.name,
        invoiceCount: parseInt(r.invoice_count),
        totalKES: fmt(r.total_cents),
      })),
    },
  });
};

module.exports = { getDashboard };
