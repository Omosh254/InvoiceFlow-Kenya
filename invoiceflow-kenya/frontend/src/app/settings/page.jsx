"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";
import api from "@/lib/api";

const TABS = [
  { key: "profile",       label: "Business Profile",    icon: "🏢" },
  { key: "invoice",       label: "Invoice Settings",    icon: "📋" },
  { key: "payment",       label: "Payment Details",     icon: "💳" },
  { key: "notifications", label: "Notifications",       icon: "🔔" },
  { key: "plan",          label: "Subscription Plan",   icon: "⭐" },
];

export default function SettingsPage() {
  const { user } = useAuth();
  const [tab,        setTab]        = useState("profile");
  const [savingProf, setSavingProf] = useState(false);
  const [savingInv,  setSavingInv]  = useState(false);

  const [profile, setProfile] = useState({
    businessName: user?.business?.name || "",
    email:        user?.email          || "",
    phone:        "",
    address:      "",
    city:         "",
    kraPin:       "",
    currency:     "KES",
  });

  const [invoiceConf, setInvoiceConf] = useState({
    prefix:       "INV",
    terms:        "30",
    taxRate:      "16",
    notes:        "Thank you for your business. Payment is due within the agreed terms.",
  });

  const [paymentDetails, setPaymentDetails] = useState({
    mpesaPaybill:  "",
    mpesaAccount:  "",
    bankName:      "",
    bankAccount:   "",
    bankBranch:    "",
  });

  const [savingPayment, setSavingPayment] = useState(false);

  const [notifConf, setNotifConf] = useState({
    autoReminders:     true,
    reminderDaysBefore: "3",
    overdueAlert:      true,
    paymentConfirm:    true,
  });

  const setP  = (k, v) => setProfile(p       => ({ ...p, [k]: v }));
  const setIC = (k, v) => setInvoiceConf(p   => ({ ...p, [k]: v }));
  const setN  = (k, v) => setNotifConf(p     => ({ ...p, [k]: v }));
  const setPD = (k, v) => setPaymentDetails(p => ({ ...p, [k]: v }));

  // Load settings from API on mount
  useEffect(() => {
    api.get("/settings").then(res => {
      const d = res.data.data;
      setProfile(p => ({
        ...p,
        businessName: d.businessName || p.businessName,
        email:        d.email        || p.email,
        phone:        d.phone        || "",
        address:      d.address      || "",
        city:         d.city         || "",
        kraPin:       d.kraPin       || "",
      }));
      setInvoiceConf(p => ({ ...p, prefix: d.invoicePrefix || "INV" }));
      if (d.paymentDetails) setPaymentDetails(pd => ({ ...pd, ...d.paymentDetails }));
      if (d.notificationPreferences) {
        const np = d.notificationPreferences;
        setNotifConf(n => ({
          ...n,
          autoReminders:      np.autoReminders      ?? n.autoReminders,
          reminderDaysBefore: String(np.reminderDaysBefore ?? n.reminderDaysBefore),
          overdueAlert:       np.overdueAlert       ?? n.overdueAlert,
          paymentConfirm:     np.paymentConfirm     ?? n.paymentConfirm,
        }));
      }
    }).catch(() => {});
  }, []);

  const saveProfile = async () => {
    setSavingProf(true);
    try {
      await api.patch("/settings", {
        businessName:  profile.businessName,
        phone:         profile.phone,
        address:       profile.address,
        city:          profile.city,
        kraPin:        profile.kraPin,
        invoicePrefix: invoiceConf.prefix,
      });
      toast.success("Business profile saved");
    } catch { toast.error("Failed to save profile"); }
    setSavingProf(false);
  };

  const saveInvoice = async () => {
    setSavingInv(true);
    try {
      await api.patch("/settings", { invoicePrefix: invoiceConf.prefix });
      toast.success("Invoice settings saved");
    } catch { toast.error("Failed to save invoice settings"); }
    setSavingInv(false);
  };

  const [savingNotif, setSavingNotif] = useState(false);
  const saveNotifications = async () => {
    setSavingNotif(true);
    try {
      await api.patch("/settings", {
        notificationPreferences: {
          autoReminders:      notifConf.autoReminders,
          reminderDaysBefore: parseInt(notifConf.reminderDaysBefore, 10),
          overdueAlert:       notifConf.overdueAlert,
          paymentConfirm:     notifConf.paymentConfirm,
        },
      });
      toast.success("Notification settings saved");
    } catch { toast.error("Failed to save notification settings"); }
    setSavingNotif(false);
  };

  const savePaymentDetails = async () => {
    setSavingPayment(true);
    try {
      await api.patch("/settings", { paymentDetails });
      toast.success("Payment details saved — they'll appear on reminder emails");
    } catch { toast.error("Failed to save payment details"); }
    setSavingPayment(false);
  };

  return (
    <AppLayout title="Settings">
      <div style={{ display: "flex", gap: 24, maxWidth: 900 }}>

        {/* Sidebar tabs */}
        <aside style={{ width: 200, flexShrink: 0 }}>
          <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e5eaf0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
            {TABS.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} style={{
                display: "flex", alignItems: "center", gap: 10,
                width: "100%", padding: "12px 16px", border: "none",
                borderLeft: tab === t.key ? "3px solid #16a34a" : "3px solid transparent",
                background: tab === t.key ? "#f0fdf4" : "transparent",
                color: tab === t.key ? "#16a34a" : "#374151",
                fontSize: 13, fontWeight: tab === t.key ? 700 : 500,
                cursor: "pointer", textAlign: "left", fontFamily: "Outfit,sans-serif",
                transition: "all 0.15s",
              }}>
                <span style={{ fontSize: 15 }}>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>

          {/* Quick info card */}
          <div style={{ background: "linear-gradient(135deg,#16a34a,#22c55e)", borderRadius: 14, padding: 16, marginTop: 14, color: "#fff" }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.8, marginBottom: 6 }}>Account</div>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{user?.name || "—"}</div>
            <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 12 }}>{user?.email || "—"}</div>
            <div style={{ background: "rgba(255,255,255,0.2)", borderRadius: 8, padding: "6px 10px", fontSize: 11, fontWeight: 700 }}>
              Starter Plan · Free
            </div>
          </div>
        </aside>

        {/* Content panel */}
        <div style={{ flex: 1, minWidth: 0 }}>

          {/* ── Business Profile ── */}
          {tab === "profile" && (
            <Panel title="Business Profile" subtitle="This information appears on your invoices">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div style={{ gridColumn: "1/-1" }}>
                  <Field label="Business / Company Name" value={profile.businessName}
                    onChange={v => setP("businessName", v)} placeholder="e.g. Savanna Tech Ltd" />
                </div>
                <Field label="Email Address" type="email" value={profile.email}
                  onChange={v => setP("email", v)} placeholder="billing@yourbusiness.co.ke" />
                <Field label="Phone Number" type="tel" value={profile.phone}
                  onChange={v => setP("phone", v)} placeholder="+254 700 000 000" />
                <div style={{ gridColumn: "1/-1" }}>
                  <Field label="Business Address" value={profile.address}
                    onChange={v => setP("address", v)} placeholder="14 Westlands Road, Nairobi, Kenya" />
                </div>
                <Field label="KRA PIN" value={profile.kraPin}
                  onChange={v => setP("kraPin", v)} placeholder="P000000000X" />
                <FieldSelect label="Default Currency" value={profile.currency}
                  onChange={v => setP("currency", v)}
                  options={[["KES","KES — Kenyan Shilling"],["USD","USD — US Dollar"],["EUR","EUR — Euro"],["GBP","GBP — British Pound"]]}
                />
              </div>
              <div style={{ marginTop: 20 }}>
                <SaveBtn onClick={saveProfile} loading={savingProf} label="Save Profile" />
              </div>
            </Panel>
          )}

          {/* ── Invoice Settings ── */}
          {tab === "invoice" && (
            <Panel title="Invoice Settings" subtitle="Defaults applied to every new invoice you create">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <Field label="Invoice Number Prefix" value={invoiceConf.prefix}
                  onChange={v => setIC("prefix", v)} placeholder="INV" />
                <FieldSelect label="Default Payment Terms" value={invoiceConf.terms}
                  onChange={v => setIC("terms", v)}
                  options={[["7","7 days"],["14","14 days"],["30","30 days (recommended)"],["60","60 days"]]}
                />
                <FieldSelect label="Default VAT Rate" value={invoiceConf.taxRate}
                  onChange={v => setIC("taxRate", v)}
                  options={[["0","0% — No VAT"],["8","8% — Reduced Rate"],["16","16% — Standard Rate"]]}
                />
                <div style={{ display: "flex", alignItems: "flex-end" }}>
                  <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10, padding: "10px 14px", fontSize: 12, color: "#166534", width: "100%" }}>
                    📄 Preview: <strong>{invoiceConf.prefix}-0001</strong>
                  </div>
                </div>
                <div style={{ gridColumn: "1/-1" }}>
                  <FieldTextarea label="Default Invoice Notes / Payment Terms"
                    value={invoiceConf.notes} onChange={v => setIC("notes", v)}
                    placeholder="e.g. Please pay within 30 days via bank transfer or M-Pesa..."
                    rows={3}
                  />
                </div>
              </div>
              <div style={{ marginTop: 20 }}>
                <SaveBtn onClick={saveInvoice} loading={savingInv} label="Save Invoice Settings" />
              </div>
            </Panel>
          )}

          {/* ── Payment Details ── */}
          {tab === "payment" && (
            <Panel title="Payment Details" subtitle="These details appear on every reminder email sent to your clients">
              <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 10, padding: "12px 16px", marginBottom: 24, fontSize: 13, color: "#166534", display: "flex", alignItems: "flex-start", gap: 10 }}>
                <span style={{ fontSize: 18 }}>💡</span>
                <span>Fill in your M-Pesa and/or bank details below. They will show automatically on all payment reminder emails so your clients know exactly how to pay you.</span>
              </div>

              <div style={{ marginBottom: 28 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <div style={{ width: 32, height: 32, background: "#0d6e3f", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>📱</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0d1117" }}>M-Pesa</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <Field label="Paybill / Till Number" value={paymentDetails.mpesaPaybill}
                    onChange={v => setPD("mpesaPaybill", v)} placeholder="e.g. 247247" />
                  <Field label="Account Number" value={paymentDetails.mpesaAccount}
                    onChange={v => setPD("mpesaAccount", v)} placeholder="e.g. Invoice number or business name" />
                </div>
              </div>

              <div style={{ borderTop: "1px solid #e5eaf0", paddingTop: 24, marginBottom: 24 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <div style={{ width: 32, height: 32, background: "#1d4ed8", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🏦</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0d1117" }}>Bank Transfer</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <Field label="Bank Name" value={paymentDetails.bankName}
                    onChange={v => setPD("bankName", v)} placeholder="e.g. Equity Bank" />
                  <Field label="Account Number" value={paymentDetails.bankAccount}
                    onChange={v => setPD("bankAccount", v)} placeholder="e.g. 0123456789" />
                  <div style={{ gridColumn: "1/-1" }}>
                    <Field label="Branch Name (optional)" value={paymentDetails.bankBranch}
                      onChange={v => setPD("bankBranch", v)} placeholder="e.g. Westlands Branch, Nairobi" />
                  </div>
                </div>
              </div>

              {/* Preview */}
              {(paymentDetails.mpesaPaybill || paymentDetails.bankName) && (
                <div style={{ background: "#f9fafb", border: "1px dashed #d1d5db", borderRadius: 10, padding: "16px 20px", marginBottom: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>📧 Preview — how it appears in emails</div>
                  <div style={{ background: "#f0fdf4", border: "1.5px solid #bbf7d0", borderRadius: 8, padding: "14px 16px" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#166534", marginBottom: 8 }}>💳 Payment Details</div>
                    {paymentDetails.mpesaPaybill && (
                      <div style={{ marginBottom: 8 }}>
                        <div style={{ fontSize: 11, color: "#6b7280", textTransform: "uppercase" }}>M-Pesa Paybill</div>
                        <div style={{ fontSize: 14, fontWeight: 800, color: "#111827" }}>{paymentDetails.mpesaPaybill}</div>
                        <div style={{ fontSize: 12, color: "#6b7280" }}>Account: <strong>{paymentDetails.mpesaAccount || "Invoice Number"}</strong></div>
                      </div>
                    )}
                    {paymentDetails.bankName && (
                      <div style={{ borderTop: paymentDetails.mpesaPaybill ? "1px solid #d1fae5" : "none", paddingTop: paymentDetails.mpesaPaybill ? 8 : 0 }}>
                        <div style={{ fontSize: 11, color: "#6b7280", textTransform: "uppercase" }}>Bank Transfer</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#111827" }}>{paymentDetails.bankName}</div>
                        {paymentDetails.bankAccount && <div style={{ fontSize: 12, color: "#6b7280" }}>Account: <strong>{paymentDetails.bankAccount}</strong></div>}
                        {paymentDetails.bankBranch  && <div style={{ fontSize: 12, color: "#6b7280" }}>Branch: {paymentDetails.bankBranch}</div>}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <SaveBtn onClick={savePaymentDetails} loading={savingPayment} label="Save Payment Details" />
            </Panel>
          )}

          {/* ── Notifications ── */}
          {tab === "notifications" && (
            <Panel title="Notifications" subtitle="Control when and how you receive alerts">
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <ToggleRow
                  label="Auto Payment Reminders"
                  desc="Automatically email clients before and on the due date"
                  value={notifConf.autoReminders}
                  onChange={v => setN("autoReminders", v)}
                />
                {notifConf.autoReminders && (
                  <div style={{ background: "#f9fafb", border: "1px solid #e5eaf0", borderRadius: 10, padding: "14px 16px", marginBottom: 4 }}>
                    <FieldSelect label="Days before due date to send first reminder"
                      value={notifConf.reminderDaysBefore}
                      onChange={v => setN("reminderDaysBefore", v)}
                      options={[["1","1 day before"],["3","3 days before"],["7","7 days before"],["14","14 days before"]]}
                    />
                  </div>
                )}
                <ToggleRow
                  label="Overdue Alerts"
                  desc="Get notified on your dashboard when invoices go past due"
                  value={notifConf.overdueAlert}
                  onChange={v => setN("overdueAlert", v)}
                />
                <ToggleRow
                  label="Payment Confirmation"
                  desc="Show a notification when you mark an invoice as paid"
                  value={notifConf.paymentConfirm}
                  onChange={v => setN("paymentConfirm", v)}
                />
              </div>
              <div style={{ marginTop: 20 }}>
                <SaveBtn onClick={saveNotifications} loading={savingNotif} label="Save Preferences" />
              </div>
            </Panel>
          )}

          {/* ── Plan ── */}
          {tab === "plan" && (
            <Panel title="Subscription Plan" subtitle="Choose the plan that fits your business">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                {[
                  { name: "Starter",  price: "Free",      per: "",    active: true,  color: "#16a34a", features: ["Up to 10 invoices/month", "Basic dashboard", "3 clients", "Email support"] },
                  { name: "Business", price: "KES 1,000", per: "/mo", active: false, color: "#0284c7", features: ["Unlimited invoices", "Auto reminders", "Unlimited clients", "Priority support"] },
                  { name: "Pro",      price: "KES 2,500", per: "/mo", active: false, color: "#7c3aed", features: ["Everything in Business", "Team members", "Analytics & reports", "Custom branding"] },
                ].map(p => (
                  <div key={p.name} style={{
                    borderRadius: 14,
                    border: `2px solid ${p.active ? p.color : "#e5eaf0"}`,
                    padding: "20px 18px",
                    background: p.active ? "#f0fdf4" : "#fff",
                    position: "relative",
                  }}>
                    {p.active && (
                      <div style={{ position: "absolute", top: -11, left: 16, background: "#16a34a", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 10px", borderRadius: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                        Current Plan
                      </div>
                    )}
                    <div style={{ fontFamily: "Playfair Display,serif", fontSize: 16, fontWeight: 800, color: "#111827", marginBottom: 4 }}>{p.name}</div>
                    <div style={{ marginBottom: 14 }}>
                      <span style={{ fontFamily: "Playfair Display,serif", fontSize: 22, fontWeight: 900, color: p.color }}>{p.price}</span>
                      <span style={{ fontSize: 12, color: "#9ca3af" }}>{p.per}</span>
                    </div>
                    <ul style={{ listStyle: "none", padding: 0, margin: "0 0 16px", display: "flex", flexDirection: "column", gap: 7 }}>
                      {p.features.map(f => (
                        <li key={f} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: "#374151" }}>
                          <span style={{ color: p.color, fontWeight: 700, fontSize: 13 }}>✓</span> {f}
                        </li>
                      ))}
                    </ul>
                    {!p.active && (
                      <button onClick={() => toast.success("Contact us at hello@invoiceflow.co.ke to upgrade")}
                        style={{ width: "100%", padding: "9px", borderRadius: 9, background: p.color, color: "#fff", border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                        Upgrade →
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 20, background: "#f9fafb", border: "1px solid #e5eaf0", borderRadius: 12, padding: "14px 18px", fontSize: 13, color: "#6b7280" }}>
                💡 Need a custom plan for your team? Contact us at <a href="mailto:hello@invoiceflow.co.ke" style={{ color: "#16a34a", fontWeight: 600 }}>hello@invoiceflow.co.ke</a>
              </div>
            </Panel>
          )}

        </div>
      </div>
    </AppLayout>
  );
}

/* ── Shared sub-components ── */

function Panel({ title, subtitle, children }) {
  return (
    <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #e5eaf0", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <div style={{ padding: "20px 24px", borderBottom: "1px solid #f0f4f8" }}>
        <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: 18, fontWeight: 800, color: "#0d1117", margin: 0 }}>{title}</h2>
        {subtitle && <p style={{ fontSize: 13, color: "#9ca3af", margin: "4px 0 0" }}>{subtitle}</p>}
      </div>
      <div style={{ padding: "24px" }}>{children}</div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, placeholder }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ background: "#f9fafb", border: "1.5px solid #e5eaf0", borderRadius: 9, padding: "10px 12px", fontSize: 13, color: "#111827", outline: "none", fontFamily: "Outfit,sans-serif", transition: "border 0.15s" }}
        onFocus={e => e.target.style.borderColor = "#16a34a"}
        onBlur={e => e.target.style.borderColor = "#e5eaf0"}
      />
    </div>
  );
}

function FieldSelect({ label, value, onChange, options }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{ background: "#f9fafb", border: "1.5px solid #e5eaf0", borderRadius: 9, padding: "10px 12px", fontSize: 13, color: "#111827", outline: "none", fontFamily: "Outfit,sans-serif" }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

function FieldTextarea({ label, value, onChange, placeholder, rows = 3 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>{label}</label>
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
        style={{ background: "#f9fafb", border: "1.5px solid #e5eaf0", borderRadius: 9, padding: "10px 12px", fontSize: 13, color: "#111827", outline: "none", fontFamily: "Outfit,sans-serif", resize: "vertical", transition: "border 0.15s" }}
        onFocus={e => e.target.style.borderColor = "#16a34a"}
        onBlur={e => e.target.style.borderColor = "#e5eaf0"}
      />
    </div>
  );
}

function ToggleRow({ label, desc, value, onChange }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: "1px solid #f5f5f5" }}>
      <div style={{ paddingRight: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#111827" }}>{label}</div>
        <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 3 }}>{desc}</div>
      </div>
      <button onClick={() => onChange(!value)} style={{
        width: 46, height: 26, borderRadius: 13, flexShrink: 0,
        background: value ? "#16a34a" : "#d1d5db",
        border: "none", cursor: "pointer", position: "relative", transition: "background 0.2s",
      }}>
        <div style={{
          position: "absolute", width: 20, height: 20, borderRadius: "50%",
          background: "#fff", top: 3, left: value ? 23 : 3,
          transition: "left 0.2s", boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
        }} />
      </button>
    </div>
  );
}

function SaveBtn({ onClick, loading, label }) {
  return (
    <button onClick={onClick} disabled={loading} style={{
      background: "linear-gradient(135deg,#16a34a,#22c55e)", color: "#fff",
      border: "none", borderRadius: 9, padding: "10px 24px",
      fontSize: 13, fontWeight: 700, cursor: "pointer",
      boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
      opacity: loading ? 0.7 : 1, display: "flex", alignItems: "center", gap: 8,
    }}>
      {loading ? (
        <>
          <div style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
          Saving...
        </>
      ) : `✓ ${label}`}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </button>
  );
}
