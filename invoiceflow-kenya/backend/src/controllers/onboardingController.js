/**
 * Onboarding Controller
 * 3 steps: businessName → whatYouSell → currency
 * No payment references anywhere.
 */
"use strict";

const db           = require("../config/database");
const { AppError } = require("../middleware/errorHandler");

// GET /api/v1/onboarding/status
const getStatus = async (req, res) => {
  const { rows } = await db.query(
    `SELECT name AS business_name, onboarding_complete,
            onboarding_data, default_currency AS currency
     FROM businesses WHERE id=$1`,
    [req.businessId]
  );
  if (!rows.length) throw new AppError("Business not found", 404);
  res.json({ success: true, data: rows[0] });
};

// POST /api/v1/onboarding/save  { step, data }
const saveStep = async (req, res) => {
  const { step, data } = req.body;
  if (!step || !data) throw new AppError("step and data are required", 400);

  const validSteps = ["businessName", "whatYouSell", "currency"];
  if (!validSteps.includes(step)) throw new AppError("Invalid step", 400);

  // Merge new step data into onboarding_data JSONB column
  await db.query(
    `UPDATE businesses
     SET onboarding_data = COALESCE(onboarding_data, '{}')::jsonb || $2::jsonb,
         -- Apply fields that affect real columns
         name             = CASE WHEN $3 = 'businessName' THEN COALESCE($4, name) ELSE name END,
         default_currency = CASE WHEN $3 = 'currency'     THEN COALESCE($4, default_currency) ELSE default_currency END
     WHERE id = $1`,
    [req.businessId, JSON.stringify({ [step]: data }),
     step, typeof data === "string" ? data : null]
  );

  res.json({ success: true, message: `Step "${step}" saved` });
};

// POST /api/v1/onboarding/complete
const complete = async (req, res) => {
  const { businessName, whatYouSell, currency } = req.body;

  await db.query(
    `UPDATE businesses SET
       name                 = COALESCE($2, name),
       default_currency     = COALESCE($3, default_currency),
       onboarding_data      = COALESCE(onboarding_data,'{}')::jsonb ||
                              $4::jsonb,
       onboarding_complete  = true
     WHERE id=$1`,
    [req.businessId, businessName, currency || "KES",
     JSON.stringify({ businessName, whatYouSell, currency })]
  );

  res.json({ success: true, message: "Onboarding complete! Let's create your first invoice." });
};

module.exports = { getStatus, saveStep, complete };
