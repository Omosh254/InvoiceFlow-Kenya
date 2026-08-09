"use strict";
const db = require("../config/database");

// GET /api/v1/settings
const getSettings = async (req, res) => {
  const { rows } = await db.query(
    `SELECT name, email, phone, address, city, kra_pin, invoice_prefix,
            invoice_counter, plan, payment_details, notification_preferences
     FROM businesses WHERE id = $1`,
    [req.businessId]
  );
  if (!rows.length) return res.status(404).json({ success: false, error: "Business not found" });
  const b = rows[0];
  res.json({
    success: true,
    data: {
      businessName:   b.name,
      email:          b.email,
      phone:          b.phone          || "",
      address:        b.address        || "",
      city:           b.city           || "",
      kraPin:         b.kra_pin        || "",
      invoicePrefix:  b.invoice_prefix || "INV",
      subscriptionPlan: b.plan,
      paymentDetails: b.payment_details || {},
      notificationPreferences: b.notification_preferences || {
        autoReminders: true, reminderDaysBefore: 3, overdueAlert: true, paymentConfirm: true,
      },
    },
  });
};

// PATCH /api/v1/settings
const updateSettings = async (req, res) => {
  const {
    businessName, phone, address, city, kraPin,
    invoicePrefix, paymentDetails, notificationPreferences,
  } = req.body;

  let notifPrefs = null;
  if (notificationPreferences && typeof notificationPreferences === "object") {
    const days = parseInt(notificationPreferences.reminderDaysBefore, 10);
    notifPrefs = {
      autoReminders:      Boolean(notificationPreferences.autoReminders),
      reminderDaysBefore: [1, 3, 7, 14].includes(days) ? days : 3,
      overdueAlert:       Boolean(notificationPreferences.overdueAlert),
      paymentConfirm:     Boolean(notificationPreferences.paymentConfirm),
    };
  }

  await db.query(
    `UPDATE businesses SET
       name            = COALESCE($2, name),
       phone           = COALESCE($3, phone),
       address         = COALESCE($4, address),
       city            = COALESCE($5, city),
       kra_pin         = COALESCE($6, kra_pin),
       invoice_prefix  = COALESCE($7, invoice_prefix),
       payment_details = COALESCE($8, payment_details),
       notification_preferences = COALESCE($9, notification_preferences),
       updated_at      = NOW()
     WHERE id = $1`,
    [
      req.businessId,
      businessName  || null,
      phone         || null,
      address       || null,
      city          || null,
      kraPin        || null,
      invoicePrefix || null,
      paymentDetails ? JSON.stringify(paymentDetails) : null,
      notifPrefs ? JSON.stringify(notifPrefs) : null,
    ]
  );

  res.json({ success: true, message: "Settings updated successfully" });
};

module.exports = { getSettings, updateSettings };
