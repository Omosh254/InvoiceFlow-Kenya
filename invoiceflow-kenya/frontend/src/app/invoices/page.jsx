// src/app/invoices/page.jsx
"use client";
import { useState, useEffect, useCallback } from "react";
import AppLayout from "@/components/layout/AppLayout";
import InvoiceModal from "@/components/invoices/InvoiceModal";
import { Button, Badge, Empty, Spinner } from "@/components/ui";
import { invoicesApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import toast from "react-hot-toast";

const FILTERS = [
  { key: "all",     label: "All" },
  { key: "unpaid",  label: "Unpaid" },
  { key: "paid",    label: "Paid" },
  { key: "overdue", label: "Overdue 🚨" },
];

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState("all");
  const [search,   setSearch]   = useState("");
  const [newModal, setNewModal] = useState(false);
  const [editInv,  setEditInv]  = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== "all" && filter !== "overdue") params.status = filter;
      if (search) params.search = search;

      const [invRes, statsRes] = await Promise.all([
        invoicesApi.list({ ...params, limit: 50 }),
        invoicesApi.stats(),
      ]);

      let data = invRes.data.data || [];
      if (filter === "overdue") {
        const today = new Date().toISOString().slice(0, 10);
        data = data.filter(i => i.status === "unpaid" && i.dueAt < today);
      }
      setInvoices(data);
      setStats(statsRes.data.data);
    } catch {
      toast.error("Failed to load invoices");
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  const handleMarkPaid = async (id) => {
    try {
      await invoicesApi.markPaid(id);
      toast.success("Marked as paid ✅");
      load();
    } catch (e) { toast.error(e?.error || "Failed"); }
  };

  const handleMarkUnpaid = async (id) => {
    try {
      await invoicesApi.markUnpaid(id);
      toast.success("Marked as unpaid");
      load();
    } catch (e) { toast.error(e?.error || "Failed"); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Cancel this invoice? This cannot be undone.")) return;
    try {
      await invoicesApi.delete(id);
      toast.success("Invoice cancelled");
      load();
    } catch (e) { toast.error(e?.error || "Failed"); }
  };

  const counts = {
    all:     stats ? stats.total         : 0,
    unpaid:  stats ? stats.unpaidCount   : 0,
    paid:    stats ? stats.paidCount     : 0,
    overdue: invoices.filter(i => isOverdue(i.dueAt, i.status)).length,
  };

  return (
    <AppLayout
      title="Invoices"
      unpaidCount={stats?.unpaidCount || 0}
      actions={<Button size="sm" onClick={() => setNewModal(true)}>＋ New Invoice</Button>}
    >
      {/* Filters + Search */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            style={{
              padding: "5px 13px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${filter === f.key ? "#0d6e3f" : "#e1e8f0"}`,
              background: filter === f.key ? "#edf7f1" : "transparent",
              color: filter === f.key ? "#0d6e3f" : "#8896a8",
              fontFamily: "Outfit,sans-serif",
            }}
          >
            {f.label} ({counts[f.key] || 0})
          </button>
        ))}
        <input
          placeholder="Search invoices..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ marginLeft: "auto", background: "#f6f8fa", border: "1px solid #d0dce8", borderRadius: 8, padding: "6px 12px", fontSize: 13, outline: "none", width: 210, fontFamily: "Outfit,sans-serif" }}
        />
      </div>

      {/* Table */}
      <div style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 16, overflow: "hidden" }}>
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 48 }}><Spinner /></div>
        ) : invoices.length === 0 ? (
          <Empty icon="📄" title="No invoices found" description="Try a different filter or create a new invoice"
            action={<Button size="sm" onClick={() => setNewModal(true)}>Create Invoice</Button>}
          />
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e1e8f0" }}>
                {["Invoice #", "Client", "Amount", "Status", "Due Date", "Actions"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "11px 18px", fontSize: 11, fontWeight: 700, color: "#8896a8", letterSpacing: "0.06em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices.map(inv => {
                const ovd = isOverdue(inv.dueAt, inv.status);
                return (
                  <tr key={inv.id} style={{ borderBottom: "1px solid rgba(225,232,240,0.5)" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f6f8fa"}
                    onMouseLeave={e => e.currentTarget.style.background = ""}
                  >
                    <td style={td}><span style={{ fontWeight: 700, color: "#0d6e3f", fontSize: 13 }}>{inv.invoiceNumber}</span></td>
                    <td style={td}>
                      <div style={{ fontWeight: 500 }}>{inv.client?.name}</div>
                      <div style={{ fontSize: 11, color: "#8896a8" }}>{inv.client?.email}</div>
                    </td>
                    <td style={td}><span style={{ fontWeight: 700 }}>{fmtKES(inv.total)}</span></td>
                    <td style={td}><Badge status={inv.status} dueAt={inv.dueAt} /></td>
                    <td style={{ ...td, color: ovd ? "#b91c1c" : "#8896a8" }}>{fmtDate(inv.dueAt)}</td>
                    <td style={td}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {inv.status === "unpaid" && <Button variant="success" size="sm" onClick={() => handleMarkPaid(inv.id)}>✓ Mark Paid</Button>}
                        {inv.status === "paid"   && <Button variant="ghost"   size="sm" onClick={() => handleMarkUnpaid(inv.id)}>↩ Undo</Button>}
                        {inv.status !== "paid"   && <Button variant="ghost"   size="sm" onClick={() => setEditInv(inv)}>Edit</Button>}
                        {inv.status !== "paid"   && <Button variant="danger"  size="sm" onClick={() => handleDelete(inv.id)}>✕</Button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <InvoiceModal open={newModal}    onClose={() => setNewModal(false)}  onCreated={load} />
      <InvoiceModal open={!!editInv}   onClose={() => setEditInv(null)}    onCreated={() => { setEditInv(null); load(); }} invoice={editInv} />
    </AppLayout>
  );
}

const td = { padding: "13px 18px", fontSize: 13.5, verticalAlign: "middle" };
