/**
 * Auth Routes  —  /api/v1/auth
 */
"use strict";
const router = require("express").Router();
const ctrl = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");

router.post("/register",         ctrl.register);
router.post("/login",            ctrl.login);
router.post("/refresh",          ctrl.refreshToken);
router.get ("/me",               authenticate, ctrl.getMe);
router.post("/change-password",  authenticate, ctrl.changePassword);

module.exports = router;
