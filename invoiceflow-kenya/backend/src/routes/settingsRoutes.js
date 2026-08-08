"use strict";
const express    = require("express");
const router     = express.Router();
const { authenticate, authorize } = require("../middleware/auth");
const ctrl       = require("../controllers/settingsController");

router.use(authenticate);
router.get  ("/", ctrl.getSettings);
router.patch("/", authorize("owner", "admin"), ctrl.updateSettings);

module.exports = router;
