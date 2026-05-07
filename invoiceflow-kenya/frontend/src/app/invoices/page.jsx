"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import AppLayout from "@/components/layout/AppLayout";
import InvoiceModal from "@/components/invoices/InvoiceModal";
import { Badge, PageLoader } from "@/components/ui";
import { invoicesApi, remindersApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import toast from "react-hot-toast";

const TABS = [
  { key:"all",     label:"All" },
  { key:"unpaid",  label:"Unpaid" },
  { key:"paid",    label:"Paid" },
  { key:"overdue", label:"Overdue" },
];

export default function InvoicesPage() {
  const [invoices,  setInvoices]  = useState([]);
  const [stats,     setStats]     = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState("all");
  const [search,    setSearch]    = useState("");
  const [newModal,  setNewModal]  = useState(false);
  const [editInv,   setEditInv]   = useState(null);
  const [menuOpen,  setMenuOpen]  = useState(null);
  const menuRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit:100 };
      if (filter !== "all" && filter !== "overdue") params.status = filter;
      if (search) params.search = search;
      const [invRes, statsRes] = await Promise.all([invoicesApi.list(params), invoicesApi.stats()]);
      let data = invRes.data.data || [];
      if (filter === "overdue") {
        const today = new Date().toISOString().slice(0,10);
        data = data.filter(i => i.status === "unpaid" && i.dueAt < today);
      }
      setInvoices(data);
      setStats(statsRes.data.data);
    } catch { toast.error("Failed to load invoices"); }
    finally { setLoading(false); }
  }, [filter, search]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(null); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markPaid   = async (id) => { try { await invoicesApi.markPaid(id);   toast.success("Marked as paid ✓"); load(); } catch (e) { toast.error(e?.error || "Failed"); } };
  const markUnpaid = async (id) => { try { await invoicesApi.markUnpaid(id); toast.success("Marked as unpaid");  load(); } catch (e) { toast.error(e?.error || "Failed"); } };
  const cancel     = async (id) => {
    if (!confirm("Cancel this invoice? This cannot be undone.")) return;
    try { await invoicesApi.delete(id); toast.success("Invoice cancelled"); load(); } catch (e) { toast.error(e?.error || "Failed"); }
  };
  const sendReminder = async (inv) => {
    try {
      await remindersApi.send({ invoiceId: inv.id, channel: "email" });
      toast.success("Reminder sent ✓");
    } catch { toast.error("Could not send reminder — check email settings"); }
  };

  const todayStr = new Date().toISOString().slice(0,10);
  const counts = {
    all:     stats?.total || 0,
    unpaid:  stats?.unpaidCount || 0,
    paid:    stats?.paidCount || 0,
    overdue: invoices.filter(i => i.status === "unpaid" && i.dueAt < todayStr).length,
  };

  return (
    <AppLayout title="Invoices" unpaidCount={stats?.unpaidCount || 0}
      actions={
        <button onClick={() => setNewModal(true)} style={primaryBtn}>
          ＋ New Invoice
        </button>
      }
    >
      {/* Filter tabs + search */}
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:20, flexWrap:"wrap" }}>
        <div style={{ display:"flex", background:"#fff", border:"1px solid #e5eaf0", borderRadius:10, padding:4, gap:2 }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setFilter(t.key)} style={{
              padding:"6px 14px", borderRadius:7, fontSize:12, fontWeight:600, cursor:"pointer", border:"none",
              background: filter === t.key ? "#16a34a" : "transparent",
              color: filter === t.key ? "#fff" : "#6b7280",
              transition:"all 0.15s",
            }}>
              {t.label}
              <span style={{ marginLeft:5, fontSize:11, opacity: filter === t.key ? 0.85 : 0.6 }}>({counts[t.key] || 0})</span>
            </button>
          ))}
        </div>
        <div style={{ marginLeft:"auto", position:"relative" }}>
          <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:"#9ca3af", fontSize:14 }}>🔍</span>
          <input placeholder="Search invoices..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ background:"#fff", border:"1px solid #e5eaf0", borderRadius:9, padding:"8px 12px 8px 32px", fontSize:13, outline:"none", width:220 }}
          />
        </div>
      </div>

      {/* Table */}
      <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
        {loading ? (
          <div style={{ display:"flex", justifyContent:"center", padding:60 }}>
            <div style={{ width:32, height:32, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
          </div>
        ) : invoices.length === 0 ? (
          <div style={{ padding:"64px 24px", textAlign:"center" }}>
            <div style={{ fontSize:48, marginBottom:12, opacity:0.3 }}>📄</div>
            <div style={{ fontWeight:700, fontSize:15, color:"#374151", marginBottom:6 }}>No invoices found</div>
            <div style={{ fontSize:13, color:"#6b7280", marginBottom:20 }}>
              {filter === "all" && !search ? "Create your first invoice to get started" : "Try a different filter or search term"}
            </div>
            {filter === "all" && !search && (
              <button onClick={() => setNewModal(true)} style={primaryBtn}>＋ Create Invoice</button>
            )}
          </div>
        ) : (
          <>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8" }}>
                  {["Invoice #","Client","Amount","Status","Due Date","Actions"].map(h => (
                    <th key={h} style={{ padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map(inv => {
                  const ovd = isOverdue(inv.dueAt, inv.status);
                  return (
                    <tr key={inv.id} style={{ borderBottom:"1px solid #f7f8fb" }}
                      onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                      onMouseLeave={e => e.currentTarget.style.background=""}
                    >
                      <td style={td}>
                        <span style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{inv.invoiceNumber}</span>
                      </td>
                      <td style={td}>
                        <div style={{ fontWeight:600, color:"#111827" }}>{inv.client?.name}</div>
                        {inv.client?.email && <div style={{ fontSize:11, color:"#9ca3af", marginTop:1 }}>{inv.client.email}</div>}
                      </td>
                      <td style={td}>
                        <span style={{ fontWeight:700, fontSize:14 }}>{fmtKES(inv.total)}</span>
                      </td>
                      <td style={td}>
                        <InvBadge status={inv.status} dueAt={inv.dueAt} />
                      </td>
                      <td style={{ ...td, color: ovd ? "#dc2626" : "#6b7280", fontWeight: ovd ? 600 : 400 }}>
                        {fmtDate(inv.dueAt)}
                        {ovd && <div style={{ fontSize:10, color:"#dc2626", marginTop:1 }}>Past due</div>}
                      </td>
                      <td style={td}>
                        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                          {inv.status === "unpaid" && (
                            <button onClick={() => markPaid(inv.id)} style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:7, padding:"5px 11px", fontSize:12, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                              ✓ Mark Paid
                            </button>
                          )}
                          {inv.status === "paid" && (
                            <button onClick={() => markUnpaid(inv.id)} style={{ background:"#f9fafb", border:"1px solid #e5e7eb", color:"#6b7280", borderRadius:7, padding:"5px 11px", fontSize:12, fontWeight:600, cursor:"pointer" }}>
                              ↩ Undo
                            </button>
                          )}
                          {/* More menu */}
                          <div style={{ position:"relative" }}>
                            <button onClick={() => setMenuOpen(menuOpen === inv.id ? null : inv.id)}
                              style={{ background:"#f9fafb", border:"1px solid #e5e7eb", color:"#6b7280", borderRadius:7, padding:"5px 9px", fontSize:13, cursor:"pointer" }}>
                              ···
                            </button>
                            {menuOpen === inv.id && (
                              <div ref={menuRef} style={{ position:"absolute", right:0, top:"calc(100% + 6px)", background:"#fff", border:"1px solid #e5eaf0", borderRadius:10, boxShadow:"0 8px 24px rgba(0,0,0,0.12)", zIndex:50, minWidth:160, overflow:"hidden" }}>
                                {inv.status !== "paid" && (
                                  <MenuItem onClick={() => { setEditInv(inv); setMenuOpen(null); }}>✏️ Edit Invoice</MenuItem>
                                )}
                                {inv.status === "unpaid" && (
                                  <MenuItem onClick={() => { sendReminder(inv); setMenuOpen(null); }}>🔔 Send Reminder</MenuItem>
                                )}
                                {inv.status !== "paid" && (
                                  <MenuItem danger onClick={() => { cancel(inv.id); setMenuOpen(null); }}>✕ Cancel Invoice</MenuItem>
                                )}
                                {inv.status === "paid" && (
                                  <MenuItem onClick={() => setMenuOpen(null)}>✓ Invoice Paid</MenuItem>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div style={{ padding:"10px 20px", borderTop:"1px solid #f0f4f8", fontSize:12, color:"#9ca3af" }}>
              {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}
            </div>
          </>
        )}
      </div>

      <InvoiceModal open={newModal}  onClose={() => setNewModal(false)} onCreated={load} />
      <InvoiceModal open={!!editInv} onClose={() => setEditInv(null)}   onCreated={() => { setEditInv(null); load(); }} invoice={editInv} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </AppLayout>
  );
}

function MenuItem({ children, onClick, danger }) {
  return (
    <button onClick={onClick} style={{ display:"block", width:"100%", textAlign:"left", padding:"10px 14px", background:"transparent", border:"none", fontSize:13, cursor:"pointer", color: danger ? "#dc2626" : "#374151", fontFamily:"Outfit,sans-serif" }}
      onMouseEnter={e => e.currentTarget.style.background = danger ? "#fef2f2" : "#f9fafb"}
      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
    >{children}</button>
  );
}

function InvBadge({ status, dueAt }) {
  let label="Unpaid", bg="#fffbeb", color="#d97706", border="#fde68a";
  if (status === "paid")      { label="Paid ✓"; bg="#f0fdf4"; color="#16a34a"; border="#86efac"; }
  if (status === "cancelled") { label="Cancelled"; bg="#f9fafb"; color="#6b7280"; border="#e5e7eb"; }
  if (status === "unpaid" && dueAt < new Date().toISOString().slice(0,10)) {
    label="Overdue"; bg="#fef2f2"; color="#dc2626"; border="#fca5a5";
  }
  return <span style={{ background:bg, color, border:`1.5px solid ${border}`, borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700, whiteSpace:"nowrap" }}>{label}</span>;
}

const primaryBtn = { background:"linear-gradient(135deg,#16a34a,#22c55e)", color:"#fff", border:"none", borderRadius:9, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer", boxShadow:"0 2px 6px rgba(22,163,74,0.3)" };
const td = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
