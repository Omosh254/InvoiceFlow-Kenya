/**
 * src/components/invoices/InvoiceModal.jsx
 * Create / Edit invoice modal with line items and live totals.
 */
"use client";
import { useState, useEffect } from "react";
import { Modal, Button, Input, Select, Textarea } from "@/components/ui";
import { fmtKES, today, addDays } from "@/lib/utils";
import { invoicesApi, clientsApi } from "@/lib/api";
import toast from "react-hot-toast";

const emptyItem = () => ({ description: "", quantity: 1, unitPrice: "" });

export default function InvoiceModal({ open, onClose, onCreated, invoice = null }) {
  const isEdit = !!invoice;
  const [clients,   setClients]   = useState([]);
  const [saving,    setSaving]    = useState(false);
  const [form,      setForm]      = useState({
    clientId: "", dueAt: addDays(today(), 30), taxRate: 16, notes: "", currency: "KES",
  });
  const [items, setItems] = useState([emptyItem()]);

  // Load clients on open
  useEffect(() => {
    if (!open) return;
    clientsApi.list({ limit: 100 }).then(r => setClients(r.data.data || [])).catch(() => {});
    if (isEdit) {
      setForm({
        clientId: invoice.client?.id || "",
        dueAt:    invoice.dueAt || "",
        taxRate:  invoice.taxRate || 16,
        notes:    invoice.notes  || "",
        currency: invoice.currency || "KES",
      });
      setItems(invoice.items?.length ? invoice.items.map(i => ({
        description: i.description, quantity: i.quantity, unitPrice: i.unitPrice,
      })) : [emptyItem()]);
    }
  }, [open]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setItem = (i, k, v) => setItems(p => p.map((it, idx) => idx === i ? { ...it, [k]: v } : it));
  const addItem    = () => setItems(p => [...p, emptyItem()]);
  const removeItem = (i) => setItems(p => p.filter((_, idx) => idx !== i));

  // Live totals
  const subtotal = items.reduce((s, i) => s + parseFloat(i.unitPrice || 0) * parseFloat(i.quantity || 1), 0);
  const tax      = Math.round(subtotal * (form.taxRate / 100));
  const total    = subtotal + tax;

  const handleSubmit = async () => {
    if (!form.clientId) return toast.error("Please select a client");
    if (!form.dueAt)    return toast.error("Due date is required");
    if (!items[0].description) return toast.error("Add at least one line item");

    setSaving(true);
    try {
      const payload = { ...form, taxRate: parseFloat(form.taxRate), items };
      if (isEdit) {
        await invoicesApi.update(invoice.id, payload);
        toast.success("Invoice updated");
      } else {
        await invoicesApi.create(payload);
        toast.success("Invoice created 🧾");
      }
      onCreated?.();
      onClose();
    } catch (e) {
      toast.error(e?.error || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Invoice" : "Create New Invoice"}
      subtitle="Fill in client and line items below"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} loading={saving}>
            {isEdit ? "Save Changes" : "🧾 Create Invoice"}
          </Button>
        </>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Client + dates */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <div style={{ gridColumn: "1/-1" }}>
            <Select label="Client *" value={form.clientId} onChange={e => set("clientId", e.target.value)}>
              <option value="">Select client...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <Input label="Due Date *" type="date" value={form.dueAt} onChange={e => set("dueAt", e.target.value)} />
          <Select label="VAT Rate" value={form.taxRate} onChange={e => set("taxRate", e.target.value)}>
            <option value={0}>0%</option>
            <option value={8}>8%</option>
            <option value={16}>16% (Standard)</option>
          </Select>
        </div>

        {/* Line items */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>Line Items</label>
            <Button variant="ghost" size="sm" onClick={addItem}>＋ Add Row</Button>
          </div>

          {/* Header row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 70px 100px 28px", gap: 8, marginBottom: 6 }}>
            {["Description", "Qty", "Price (KES)", ""].map(h => (
              <span key={h} style={{ fontSize: 11, fontWeight: 600, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</span>
            ))}
          </div>

          {items.map((item, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 70px 100px 28px", gap: 8, marginBottom: 8 }}>
              <input
                className="input-base"
                placeholder="Service or item"
                value={item.description}
                onChange={e => setItem(i, "description", e.target.value)}
                style={inputStyle}
              />
              <input
                type="number" min="1" placeholder="1"
                value={item.quantity}
                onChange={e => setItem(i, "quantity", e.target.value)}
                style={{ ...inputStyle, textAlign: "right" }}
              />
              <input
                type="number" min="0" placeholder="0"
                value={item.unitPrice}
                onChange={e => setItem(i, "unitPrice", e.target.value)}
                style={{ ...inputStyle, textAlign: "right" }}
              />
              <button
                onClick={() => removeItem(i)}
                style={{ width: 28, height: 36, background: "var(--red-bg)", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 13, color: "var(--red)", display: "flex", alignItems: "center", justifyContent: "center" }}
              >✕</button>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div style={{ background: "var(--surface2)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 16px", display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
          <TotalRow label="Subtotal" value={fmtKES(subtotal)} />
          <TotalRow label={`VAT (${form.taxRate}%)`} value={fmtKES(tax)} />
          <div style={{ width: "100%", height: 1, background: "var(--border)" }} />
          <TotalRow label="Total Due" value={fmtKES(total)} grand />
        </div>

        <Textarea
          label="Notes / Payment Terms"
          placeholder="e.g. Please pay within 30 days via bank transfer or M-Pesa..."
          value={form.notes}
          onChange={e => set("notes", e.target.value)}
        />
      </div>
    </Modal>
  );
}

function TotalRow({ label, value, grand }) {
  return (
    <div style={{ display: "flex", gap: 48 }}>
      <span style={{ fontSize: grand ? 15 : 13, fontWeight: grand ? 700 : 500, color: grand ? "var(--ink)" : "var(--text2)" }}>{label}</span>
      <span style={{ fontSize: grand ? 18 : 13, fontWeight: 700, minWidth: 100, textAlign: "right", color: grand ? "var(--green)" : "var(--ink)", fontFamily: grand ? "Playfair Display, serif" : "inherit" }}>{value}</span>
    </div>
  );
}

const inputStyle = {
  background: "var(--surface2)", border: "1.5px solid var(--border2)", borderRadius: 8,
  padding: "7px 10px", fontSize: 13, color: "var(--ink)", outline: "none", width: "100%",
  fontFamily: "Outfit, sans-serif",
};
