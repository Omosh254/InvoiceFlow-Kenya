"use client";
import { useState, useEffect } from "react";
import { fmtKES, today, addDays } from "@/lib/utils";
import { invoicesApi, clientsApi } from "@/lib/api";
import toast from "react-hot-toast";

const emptyItem = () => ({ description: "", quantity: 1, unitPrice: "" });

export default function InvoiceModal({ open, onClose, onCreated, invoice = null }) {
  const isEdit = !!invoice;
  const [clients, setClients] = useState([]);
  const [saving,  setSaving]  = useState(false);
  const [step,    setStep]    = useState(1); // 1=details, 2=items
  const [form, setForm] = useState({
    clientId: "", dueAt: addDays(today(), 30), taxRate: 16, notes: "", currency: "KES",
  });
  const [items, setItems] = useState([emptyItem()]);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    clientsApi.list({ limit: 200 }).then(r => setClients(r.data.data || [])).catch(() => {});
    if (isEdit) {
      setForm({
        clientId: invoice.client?.id  || "",
        dueAt:    invoice.dueAt       || addDays(today(), 30),
        taxRate:  invoice.taxRate     ?? 16,
        notes:    invoice.notes       || "",
        currency: invoice.currency    || "KES",
      });
      setItems(invoice.items?.length
        ? invoice.items.map(i => ({ description: i.description, quantity: i.quantity, unitPrice: i.unitPrice }))
        : [emptyItem()]
      );
    } else {
      setForm({ clientId: "", dueAt: addDays(today(), 30), taxRate: 16, notes: "", currency: "KES" });
      setItems([emptyItem()]);
    }
  }, [open]);

  const set     = (k, v)    => setForm(f => ({ ...f, [k]: v }));
  const setItem = (i, k, v) => setItems(p => p.map((it, idx) => idx === i ? { ...it, [k]: v } : it));
  const addItem    = ()  => setItems(p => [...p, emptyItem()]);
  const removeItem = (i) => setItems(p => p.length > 1 ? p.filter((_, idx) => idx !== i) : p);

  const subtotal = items.reduce((s, i) => s + parseFloat(i.unitPrice || 0) * parseFloat(i.quantity || 1), 0);
  const tax      = +(subtotal * (form.taxRate / 100)).toFixed(2);
  const total    = subtotal + tax;

  const selectedClient = clients.find(c => c.id === form.clientId);

  const handleSubmit = async () => {
    if (!form.clientId)         return toast.error("Please select a client");
    if (!form.dueAt)            return toast.error("Due date is required");
    if (!items[0]?.description) return toast.error("Add at least one line item");
    setSaving(true);
    try {
      const payload = { ...form, taxRate: parseFloat(form.taxRate), items };
      if (isEdit) {
        await invoicesApi.update(invoice.id, payload);
        toast.success("Invoice updated ✓");
      } else {
        await invoicesApi.create(payload);
        toast.success("Invoice created ✓");
      }
      onCreated?.();
      onClose();
    } catch (e) {
      toast.error(e?.error || "Something went wrong — please try again");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex" }} onClick={onClose}>
      {/* Backdrop */}
      <div style={{ position: "absolute", inset: 0, background: "rgba(13,17,23,0.6)", backdropFilter: "blur(4px)" }} />

      {/* Slide-over panel */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: "relative", marginLeft: "auto",
          width: "min(820px, 96vw)", height: "100%",
          background: "#f4f6f9", display: "flex", flexDirection: "column",
          boxShadow: "-24px 0 64px rgba(0,0,0,0.25)",
          animation: "slideIn 0.25s ease",
        }}
      >
        {/* Header */}
        <div style={{ background: "#fff", borderBottom: "1px solid #e5eaf0", padding: "0 28px", height: 64, display: "flex", alignItems: "center", gap: 16, flexShrink: 0 }}>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: 18, fontWeight: 800, color: "#0d1117", margin: 0 }}>
              {isEdit ? "Edit Invoice" : "New Invoice"}
            </h2>
            <p style={{ fontSize: 12, color: "#9ca3af", margin: 0 }}>
              {isEdit ? `Editing invoice ${invoice.invoiceNumber}` : "Fill in details below — takes under 60 seconds"}
            </p>
          </div>
          {/* Step indicator */}
          {!isEdit && (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {[["1","Details"],["2","Line Items"]].map(([n, l]) => (
                <div key={n} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {n !== "1" && <div style={{ width: 24, height: 1, background: "#e5eaf0" }} />}
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <div style={{
                      width: 22, height: 22, borderRadius: "50%", fontSize: 11, fontWeight: 700,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: parseInt(n) <= step ? "#16a34a" : "#e5eaf0",
                      color: parseInt(n) <= step ? "#fff" : "#9ca3af",
                    }}>{n}</div>
                    <span style={{ fontSize: 12, fontWeight: 600, color: parseInt(n) <= step ? "#16a34a" : "#9ca3af" }}>{l}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: 9, background: "#f9fafb", border: "1px solid #e5e7eb", cursor: "pointer", fontSize: 16, color: "#6b7280", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
        </div>

        {/* Body — two column */}
        <div style={{ flex: 1, overflow: "hidden", display: "flex" }}>

          {/* Left: form */}
          <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>

            {/* STEP 1 — Details */}
            {(step === 1 || isEdit) && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

                {/* Client selection */}
                <Section title="Client" icon="👤">
                  {clients.length === 0 ? (
                    <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "14px 16px", fontSize: 13, color: "#b91c1c" }}>
                      ⚠ No clients found. <a href="/clients" style={{ fontWeight: 700, color: "#b91c1c" }}>Add a client first →</a>
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 10 }}>
                      {clients.map(c => (
                        <button key={c.id} onClick={() => set("clientId", c.id)} style={{
                          padding: "12px 14px", borderRadius: 10, cursor: "pointer", textAlign: "left",
                          border: `2px solid ${form.clientId === c.id ? "#16a34a" : "#e5eaf0"}`,
                          background: form.clientId === c.id ? "#f0fdf4" : "#fff",
                          transition: "all 0.15s",
                        }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: form.clientId === c.id ? "#16a34a" : "#e5eaf0", color: form.clientId === c.id ? "#fff" : "#6b7280", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 13, marginBottom: 8, fontFamily: "Playfair Display,serif" }}>
                            {(c.name || "?")[0].toUpperCase()}
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 13, color: "#111827", marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</div>
                          <div style={{ fontSize: 11, color: "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.email || "No email"}</div>
                          {form.clientId === c.id && (
                            <div style={{ marginTop: 6, fontSize: 10, fontWeight: 700, color: "#16a34a", textTransform: "uppercase", letterSpacing: "0.06em" }}>✓ Selected</div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </Section>

                {/* Dates & rates */}
                <Section title="Invoice Details" icon="📋">
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    <div>
                      <FormLabel>Due Date *</FormLabel>
                      <input type="date" value={form.dueAt} onChange={e => set("dueAt", e.target.value)} style={inp} onFocus={focusIn} onBlur={focusOut} />
                    </div>
                    <div>
                      <FormLabel>VAT Rate</FormLabel>
                      <select value={form.taxRate} onChange={e => set("taxRate", e.target.value)} style={inp}>
                        <option value={0}>0% — No VAT</option>
                        <option value={8}>8% — Reduced</option>
                        <option value={16}>16% — Standard</option>
                      </select>
                    </div>
                  </div>
                </Section>

                {/* Notes */}
                <Section title="Notes / Payment Terms" icon="📝">
                  <textarea
                    value={form.notes}
                    onChange={e => set("notes", e.target.value)}
                    placeholder="e.g. Please pay within 30 days via bank transfer (Equity Bank) or M-Pesa Paybill 247247..."
                    rows={3}
                    style={{ ...inp, resize: "vertical" }}
                    onFocus={focusIn} onBlur={focusOut}
                  />
                </Section>

                {!isEdit && (
                  <button onClick={() => { if (!form.clientId) return toast.error("Select a client first"); setStep(2); }}
                    style={{ background: "linear-gradient(135deg,#16a34a,#22c55e)", color: "#fff", border: "none", borderRadius: 10, padding: "13px", fontSize: 14, fontWeight: 700, cursor: "pointer", boxShadow: "0 2px 8px rgba(22,163,74,0.3)" }}>
                    Next: Add Line Items →
                  </button>
                )}
              </div>
            )}

            {/* STEP 2 — Line Items */}
            {(step === 2 || isEdit) && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: isEdit ? 0 : 0 }}>
                {isEdit && (
                  <Section title="Client & Details" icon="👤">
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                      <div style={{ gridColumn: "1/-1" }}>
                        <FormLabel>Client *</FormLabel>
                        <select value={form.clientId} onChange={e => set("clientId", e.target.value)} style={inp}>
                          <option value="">Select client...</option>
                          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <FormLabel>Due Date *</FormLabel>
                        <input type="date" value={form.dueAt} onChange={e => set("dueAt", e.target.value)} style={inp} onFocus={focusIn} onBlur={focusOut} />
                      </div>
                      <div>
                        <FormLabel>VAT Rate</FormLabel>
                        <select value={form.taxRate} onChange={e => set("taxRate", e.target.value)} style={inp}>
                          <option value={0}>0%</option><option value={8}>8%</option><option value={16}>16%</option>
                        </select>
                      </div>
                    </div>
                  </Section>
                )}

                <Section title="Line Items" icon="📦"
                  action={<button onClick={addItem} style={{ background: "#f0fdf4", border: "1px solid #86efac", color: "#16a34a", borderRadius: 7, padding: "5px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>＋ Add Row</button>}
                >
                  {/* Table header */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 72px 110px 40px", gap: 8, marginBottom: 8, padding: "0 2px" }}>
                    {["Description","Qty","Unit Price (KES)",""].map(h => (
                      <span key={h} style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</span>
                    ))}
                  </div>

                  {/* Rows */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {items.map((item, i) => (
                      <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 72px 110px 40px", gap: 8, alignItems: "center" }}>
                        <input
                          placeholder={`Item / service ${i + 1}`}
                          value={item.description}
                          onChange={e => setItem(i, "description", e.target.value)}
                          style={{ ...inp, margin: 0 }}
                          onFocus={focusIn} onBlur={focusOut}
                        />
                        <input
                          type="number" min="0.01" step="0.01" placeholder="1"
                          value={item.quantity}
                          onChange={e => setItem(i, "quantity", e.target.value)}
                          style={{ ...inp, margin: 0, textAlign: "center" }}
                          onFocus={focusIn} onBlur={focusOut}
                        />
                        <input
                          type="number" min="0" step="1" placeholder="0.00"
                          value={item.unitPrice}
                          onChange={e => setItem(i, "unitPrice", e.target.value)}
                          style={{ ...inp, margin: 0, textAlign: "right" }}
                          onFocus={focusIn} onBlur={focusOut}
                        />
                        <button onClick={() => removeItem(i)}
                          style={{ width: 36, height: 36, borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", cursor: items.length > 1 ? "pointer" : "not-allowed", fontSize: 14, opacity: items.length > 1 ? 1 : 0.3, display: "flex", alignItems: "center", justifyContent: "center" }}
                          disabled={items.length === 1}
                        >✕</button>
                      </div>
                    ))}
                  </div>
                  <button onClick={addItem} style={{ marginTop: 10, width: "100%", padding: "9px", border: "1.5px dashed #d1d5db", borderRadius: 9, background: "transparent", color: "#6b7280", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
                    ＋ Add another line item
                  </button>
                </Section>

                {/* Notes (step 2 only) */}
                {!isEdit && (
                  <Section title="Notes / Payment Terms" icon="📝">
                    <textarea
                      value={form.notes} onChange={e => set("notes", e.target.value)}
                      placeholder="e.g. Pay via M-Pesa Paybill 247247 or bank transfer..."
                      rows={2}
                      style={{ ...inp, resize: "vertical" }}
                      onFocus={focusIn} onBlur={focusOut}
                    />
                  </Section>
                )}
              </div>
            )}
          </div>

          {/* Right: live invoice preview */}
          <div style={{ width: 260, flexShrink: 0, borderLeft: "1px solid #e5eaf0", background: "#fff", overflowY: "auto", padding: 22, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#9ca3af" }}>Live Preview</div>

            {/* Invoice preview card */}
            <div style={{ background: "#f9fafb", border: "1px solid #e5eaf0", borderRadius: 12, padding: 18, fontSize: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid #e5eaf0" }}>
                <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#16a34a,#22c55e)", borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🧾</div>
                <div>
                  <div style={{ fontFamily: "Playfair Display,serif", fontWeight: 800, fontSize: 13, color: "#0d1117" }}>InvoiceFlow</div>
                  <div style={{ fontSize: 10, color: "#9ca3af" }}>Kenya</div>
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" }}>Bill To</div>
                <div style={{ fontWeight: 700, color: "#111827", marginTop: 2 }}>{selectedClient?.name || "— select client —"}</div>
                {selectedClient?.email && <div style={{ color: "#6b7280", fontSize: 11 }}>{selectedClient.email}</div>}
              </div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" }}>Due Date</div>
                <div style={{ fontWeight: 600, color: "#111827", marginTop: 2 }}>{form.dueAt || "—"}</div>
              </div>

              {/* Items summary */}
              {items.filter(i => i.description).length > 0 && (
                <div style={{ marginBottom: 12, display: "flex", flexDirection: "column", gap: 5 }}>
                  <div style={{ fontSize: 10, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Items</div>
                  {items.filter(i => i.description).map((it, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                      <span style={{ color: "#374151", maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.description}</span>
                      <span style={{ fontWeight: 600, color: "#111827" }}>
                        {fmtKES(parseFloat(it.unitPrice || 0) * parseFloat(it.quantity || 1))}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Totals */}
              <div style={{ borderTop: "1px dashed #e5eaf0", paddingTop: 10, display: "flex", flexDirection: "column", gap: 5 }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#6b7280", fontSize: 12 }}>
                  <span>Subtotal</span><span>{fmtKES(subtotal)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#6b7280", fontSize: 12 }}>
                  <span>VAT ({form.taxRate}%)</span><span>{fmtKES(tax)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, marginTop: 4, paddingTop: 8, borderTop: "1px solid #e5eaf0" }}>
                  <span style={{ color: "#111827", fontSize: 13 }}>Total Due</span>
                  <span style={{ color: "#16a34a", fontFamily: "Playfair Display,serif", fontSize: 16 }}>{fmtKES(total)}</span>
                </div>
              </div>
            </div>

            {/* Summary stats */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <MiniStat label="Items" value={items.filter(i => i.description).length} />
              <MiniStat label="VAT" value={fmtKES(tax)} />
            </div>

            {form.notes && (
              <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#d97706", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Notes</div>
                <div style={{ fontSize: 11, color: "#92400e", lineHeight: 1.5 }}>{form.notes.slice(0, 120)}{form.notes.length > 120 ? "…" : ""}</div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ background: "#fff", borderTop: "1px solid #e5eaf0", padding: "14px 28px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
          {step === 2 && !isEdit && (
            <button onClick={() => setStep(1)} style={{ background: "#f9fafb", border: "1px solid #e5e7eb", color: "#374151", borderRadius: 9, padding: "10px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              ← Back
            </button>
          )}
          <button onClick={onClose} style={{ background: "transparent", border: "1px solid #e5e7eb", color: "#6b7280", borderRadius: 9, padding: "10px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            Cancel
          </button>
          <div style={{ flex: 1 }} />
          {/* Amount chip */}
          {total > 0 && (
            <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 9, padding: "8px 16px", fontSize: 13 }}>
              <span style={{ color: "#6b7280" }}>Total: </span>
              <span style={{ fontWeight: 800, color: "#16a34a", fontFamily: "Playfair Display,serif" }}>{fmtKES(total)}</span>
            </div>
          )}
          <button
            onClick={step === 1 && !isEdit ? () => { if (!form.clientId) return toast.error("Select a client first"); setStep(2); } : handleSubmit}
            disabled={saving}
            style={{ background: "linear-gradient(135deg,#16a34a,#22c55e)", color: "#fff", border: "none", borderRadius: 9, padding: "11px 28px", fontSize: 14, fontWeight: 700, cursor: "pointer", boxShadow: "0 2px 8px rgba(22,163,74,0.3)", opacity: saving ? 0.7 : 1, display: "flex", alignItems: "center", gap: 8 }}
          >
            {saving
              ? <><Spin /> Saving...</>
              : step === 1 && !isEdit
                ? "Next: Line Items →"
                : isEdit ? "✓ Save Changes" : "✓ Create Invoice"
            }
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes spin    { to   { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

function Section({ title, icon, children, action }) {
  return (
    <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #e5eaf0", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 18px", borderBottom: "1px solid #f0f4f8" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <span style={{ fontSize: 15 }}>{icon}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>{title}</span>
        </div>
        {action}
      </div>
      <div style={{ padding: "16px 18px" }}>{children}</div>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div style={{ background: "#f9fafb", border: "1px solid #e5eaf0", borderRadius: 10, padding: "10px 12px", textAlign: "center" }}>
      <div style={{ fontWeight: 800, fontSize: 15, color: "#111827" }}>{value}</div>
      <div style={{ fontSize: 10, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 2 }}>{label}</div>
    </div>
  );
}

function FormLabel({ children }) {
  return <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 }}>{children}</label>;
}

function Spin() {
  return <div style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />;
}

const inp = {
  width: "100%", background: "#f9fafb", border: "1.5px solid #e5eaf0",
  borderRadius: 9, padding: "9px 12px", fontSize: 13, color: "#111827",
  outline: "none", fontFamily: "Outfit,sans-serif", boxSizing: "border-box",
  transition: "border-color 0.15s",
};
const focusIn  = e => e.target.style.borderColor = "#16a34a";
const focusOut = e => e.target.style.borderColor = "#e5eaf0";
