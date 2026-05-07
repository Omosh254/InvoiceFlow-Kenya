/**
 * Client Routes  —  /api/v1/clients
 * ──────────────────────────────────────────────────────────────────────────────
 *
 *  GET    /             → list clients (searchable, paginated)
 *  POST   /             → create client
 *  GET    /:id          → get single client with stats
 *  PUT    /:id          → update client
 *  DELETE /:id          → deactivate client
 *  GET    /:id/invoices → list client's invoices
 */
"use strict";

const router = require("express").Router();
const ctrl = require("../controllers/clientController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);

router.get   ("/",               ctrl.listClients);
router.post  ("/",               authorize("owner","admin","accountant"), ctrl.createClient);
router.get   ("/:id",            ctrl.getClient);
router.put   ("/:id",            authorize("owner","admin","accountant"), ctrl.updateClient);
router.delete("/:id",            authorize("owner","admin"),              ctrl.deleteClient);
router.get   ("/:id/invoices",   ctrl.getClientInvoices);

module.exports = router;
