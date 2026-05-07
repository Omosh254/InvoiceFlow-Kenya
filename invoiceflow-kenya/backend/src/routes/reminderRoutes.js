/**
 * Reminder Routes  —  /api/v1/reminders
 */
"use strict";
const router = require("express").Router();
const { authenticate, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/reminderController");

router.use(authenticate);
router.post("/send", authorize("owner","admin","accountant"), ctrl.sendReminder);
router.get ("/",     ctrl.listReminders);

module.exports = router;
