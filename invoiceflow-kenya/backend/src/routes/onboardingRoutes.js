/**
 * Onboarding Routes — /api/v1/onboarding
 *
 *  GET   /status    → has user completed onboarding?
 *  POST  /save      → save step data
 *  POST  /complete  → mark onboarding done
 */
"use strict";

const router = require("express").Router();
const ctrl   = require("../controllers/onboardingController");
const { authenticate } = require("../middleware/auth");

router.use(authenticate);
router.get ("/status",   ctrl.getStatus);
router.post("/save",     ctrl.saveStep);
router.post("/complete", ctrl.complete);

module.exports = router;
