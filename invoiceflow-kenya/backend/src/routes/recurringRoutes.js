"use strict";
const router = require("express").Router();
const ctrl   = require("../controllers/recurringController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);
router.get   ("/",    ctrl.list);
router.post  ("/",    authorize("owner","admin","accountant"), ctrl.create);
router.put   ("/:id", authorize("owner","admin","accountant"), ctrl.update);
router.delete("/:id", authorize("owner","admin"),              ctrl.remove);

module.exports = router;
