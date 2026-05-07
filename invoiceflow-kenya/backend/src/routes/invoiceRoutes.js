/**
 * Invoice Routes — MVP
 *
 *  GET    /stats              invoice stats
 *  GET    /                   list (filterable)
 *  POST   /                   create
 *  GET    /:id                get single
 *  PUT    /:id                update
 *  DELETE /:id                cancel
 *  PATCH  /:id/mark-paid      ← manual "Mark as Paid"
 *  PATCH  /:id/mark-unpaid    undo
 *  POST   /:id/send           email/WhatsApp to client
 */
"use strict";

const router = require("express").Router();
const ctrl   = require("../controllers/invoiceController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);

router.get  ("/stats",            ctrl.getStats);
router.get  ("/",                 ctrl.listInvoices);
router.post ("/",                 authorize("owner","admin","accountant"), ctrl.createInvoice);
router.get  ("/:id",              ctrl.getInvoice);
router.put  ("/:id",              authorize("owner","admin","accountant"), ctrl.updateInvoice);
router.delete("/:id",             authorize("owner","admin"),              ctrl.deleteInvoice);
router.patch("/:id/mark-paid",    authorize("owner","admin","accountant"), ctrl.markAsPaid);
router.patch("/:id/mark-unpaid",  authorize("owner","admin"),              ctrl.markAsUnpaid);
router.post ("/:id/send",         authorize("owner","admin","accountant"), ctrl.sendInvoice);

module.exports = router;
