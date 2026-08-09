"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import AppLayout from "@/components/layout/AppLayout";
import InvoiceModal    from "@/components/invoices/InvoiceModal";
import ReceiptModal    from "@/components/invoices/ReceiptModal";
import MarkPaidModal   from "@/components/invoices/MarkPaidModal";
import InvoicePDFModal from "@/components/invoices/InvoicePDFModal";
import RecurringModal  from "@/components/invoices/RecurringModal";
import { invoicesApi, remindersApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import toast from "react-hot-toast";

const TABS = [
  { key:"all",       label:"All" },
  { key:"unpaid",    label:"Unpaid" },
  { key:"paid",      label:"Paid" },
  { key:"overdue",   label:"Overdue" },
];

function waPhone(phone) {
  if (!phone) return null;
  const clean = phone.replace(/[\s\-\(\)]/g, "");
  if (clean.startsWith("+"))  return clean.slice(1);
  if (clean.startsWith("07") || clean.startsWith("01")) return "254" + clean.slice(1);
  return clean;
}

function waLink(inv) {
  const phone = waPhone(inv.client?.phone);
  if (!phone) return null;
  const msg = encodeURIComponent(
    `Hello ${inv.client?.name},\n\nThis is a reminder that *Invoice ${inv.invoiceNumber}* for *${fmtKES(inv.total)}* is due on ${fmtDate(inv.dueAt)}.\n\nKindly arrange payment at your earliest convenience.\n\nThank you.`
  );
  return `https://wa.me/${phone}?text=${msg}`;
}

export default function InvoicesPage() {
  const [invoices,    setInvoices]    = useState([]);
  const [stats,       setStats]       = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [filter,      setFilter]      = useState("all");
  const [search,      setSearch]      = useState("");
  const [newModal,    setNewModal]    = useState(false);
  const [editInv,     setEditInv]     = useState(null);
  const [receiptId,   setReceiptId]   = useState(null);
  const [markPaidInv, setMarkPaidInv] = useState(null);
  const [pdfInvId,    setPdfInvId]    = useState(null);
  const [recurOpen,   setRecurOpen]   = useState(false);

  const [menu, setMenu] = useState(null);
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
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const openMenu = (e, invId) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenu(menu?.invId === invId ? null : { invId, x: rect.right, y: rect.bottom + 6 });
  };

  const markUnpaid = async (id) => {
    try { await invoicesApi.markUnpaid(id); toast.success("Marked as unpaid"); load(); }
    catch (e) { toast.error(e?.error || "Failed"); }
  };

  const cancel = async (id) => {
    if (!confirm("Cancel this invoice? This cannot be undone.")) return;
    try { await invoicesApi.delete(id); toast.success("Invoice cancelled"); load(); }
    catch (e) { toast.error(e?.error || "Failed"); }
  };

  const sendEmailReminder = async (inv) => {
    if (!inv.client?.email) return toast.error("This client has no email address on file");
    try {
      await remindersApi.send({ invoiceId: inv.id, channel: "email" });
      toast.success("Email reminder sent ✓");
    } catch (e) { toast.error(e?.error || "Could not send reminder — check email settings"); }
  };

  const copyShareLink = (inv) => {
    if (!inv.shareToken) return toast.error("Share link not available — reload the page");
    const url = `${window.location.origin}/invoice/${inv.shareToken}`;
    navigator.clipboard.writeText(url).then(() => toast.success("Share link copied! 🔗"));
  };

  const todayStr = new Date().toISOString().slice(0,10);
  const counts = {
    all:     stats?.total || 0,
    unpaid:  stats?.unpaidCount || 0,
    paid:    stats?.paidCount || 0,
    overdue: invoices.filter(i => i.status === "unpaid" && i.dueAt < todayStr).length,
  };

  const activeInv = invoices.find(i => i.id === menu?.invId);

  return (
    <AppLayout title="Invoices" unpaidCount={stats?.unpaidCount || 0}
      actions={
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={() => setRecurOpen(true)}
            style={{ background:"#eff6ff", border:"1.5px solid #93c5fd", color:"#1d4ed8", borderRadius:9, padding:"8px 14px", fontSize:13, fontWeight:700, cursor:"pointer" }}>
            🔁 Recurring
          </button>
          <button onClick={() => setNewModal(true)} style={primaryBtn}>＋ New Invoice</button>
        </div>
      }
    >
      {/* Filter tabs + search */}
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:20, flexWrap:"wrap" }}>
        <div style={{ display:"flex", background:"#fff", border:"1px solid #e5eaf0", borderRadius:10, padding:4, gap:2 }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setFilter(t.key)} style={{
              padding:"6px 14px", borderRadius:7, fontSize:12, fontWeight:600, cursor:"pointer", border:"none",
              background: filter === t.key ? "#16a34a" : "transparent",
              color: filter === t.key ? "#fff" : "#6b7280", transition:"all 0.15s",
            }}>
              {t.label}
              <span style={{ marginLeft:5, fontSize:11, opacity: filter === t.key ? 0.85 : 0.6 }}>
                ({counts[t.key] || 0})
              </span>
            </button>
          ))}
        </div>
        <div style={{ marginLeft:"auto", position:"relative" }}>
          <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:"#9ca3af", fontSize:14 }}>🔍</span>
          <input placeholder="Search invoices..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ background:"#fff", border:"1px solid #e5eaf0", borderRadius:9, padding:"8px 12px 8px 32px", fontSize:13, outline:"none", width:220 }} />
        </div>
      </div>

      {/* Table */}
      <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
        {loading ? (
          <div style={{ display:"flex", justifyContent:"center", padding:60 }}><Spinner /></div>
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
            <div style={{ borderRadius:"16px 16px 0 0", overflow:"hidden" }}>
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
                        onMouseLeave={e => e.currentTarget.style.background=""}>
                        <td style={td}><span style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{inv.invoiceNumber}</span></td>
                        <td style={td}>
                          <div style={{ fontWeight:600, color:"#111827" }}>{inv.client?.name}</div>
                          <div style={{ fontSize:11, color:"#9ca3af", marginTop:1 }}>
                            {inv.client?.email || ""}
                            {inv.client?.phone && <span style={{ marginLeft: inv.client?.email ? 6 : 0 }}>· {inv.client.phone}</span>}
                          </div>
                        </td>
                        <td style={td}><span style={{ fontWeight:700, fontSize:14 }}>{fmtKES(inv.total)}</span></td>
                        <td style={td}><InvBadge status={inv.status} dueAt={inv.dueAt} /></td>
                        <td style={{ ...td, color: ovd ? "#dc2626" : "#6b7280", fontWeight: ovd ? 600 : 400 }}>
                          {fmtDate(inv.dueAt)}
                          {ovd && <div style={{ fontSize:10, color:"#dc2626", marginTop:1 }}>Past due</div>}
                        </td>
                        <td style={td}>
                          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                            {inv.status === "unpaid" && (
                              <button onClick={() => { setMarkPaidInv(inv); setMenu(null); }}
                                style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:7, padding:"5px 11px", fontSize:12, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                                ✓ Mark Paid
                              </button>
                            )}
                            {inv.status === "paid" && (
                              <button onClick={() => markUnpaid(inv.id)}
                                style={{ background:"#f9fafb", border:"1px solid #e5e7eb", color:"#6b7280", borderRadius:7, padding:"5px 11px", fontSize:12, fontWeight:600, cursor:"pointer" }}>
                                ↩ Undo
                              </button>
                            )}
                            <button onClick={(e) => openMenu(e, inv.id)}
                              style={{ background: menu?.invId === inv.id ? "#f0fdf4" : "#f9fafb", border:`1px solid ${menu?.invId === inv.id ? "#86efac" : "#e5e7eb"}`, color: menu?.invId === inv.id ? "#16a34a" : "#6b7280", borderRadius:7, padding:"5px 10px", fontSize:14, cursor:"pointer", lineHeight:1, fontWeight:700 }}>
                              ···
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding:"10px 20px", borderTop:"1px solid #f0f4f8", fontSize:12, color:"#9ca3af", borderRadius:"0 0 16px 16px" }}>
              {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}
            </div>
          </>
        )}
      </div>

      {/* Fixed-position dropdown menu */}
      {menu && activeInv && (
        <div ref={menuRef} style={{
          position:"fixed",
          right: window.innerWidth - menu.x,
          top: menu.y,
          background:"#fff", border:"1px solid #e5eaf0",
          borderRadius:12, boxShadow:"0 8px 28px rgba(0,0,0,0.14)",
          zIndex:9999, minWidth:220, overflow:"hidden",
        }}>
          <div style={{ padding:"10px 14px", borderBottom:"1px solid #f0f4f8", background:"#f9fafb" }}>
            <div style={{ fontSize:11, fontWeight:700, color:"#16a34a" }}>{activeInv.invoiceNumber}</div>
            <div style={{ fontSize:12, color:"#6b7280" }}>{activeInv.client?.name}</div>
          </div>

          {/* PDF download */}
          <MenuItem onClick={() => { setPdfInvId(activeInv.id); setMenu(null); }}>
            📄  View / Download PDF
          </MenuItem>

          {/* Share link */}
          <MenuItem onClick={() => { copyShareLink(activeInv); setMenu(null); }}>
            🔗  Copy Client Share Link
          </MenuItem>

          <div style={{ height:1, background:"#f0f4f8", margin:"2px 0" }} />

          {/* Unpaid actions */}
          {activeInv.status !== "paid" && (
            <MenuItem onClick={() => { setEditInv(activeInv); setMenu(null); }}>
              ✏️  Edit Invoice
            </MenuItem>
          )}
          {activeInv.status === "unpaid" && (
            <MenuItem onClick={() => { setMarkPaidInv(activeInv); setMenu(null); }}>
              ✓  Mark as Paid
            </MenuItem>
          )}
          {activeInv.status === "unpaid" && (
            <MenuItem onClick={() => { sendEmailReminder(activeInv); setMenu(null); }}>
              📧  Send Email Reminder
            </MenuItem>
          )}
          {activeInv.status === "unpaid" && waLink(activeInv) && (
            <MenuItem onClick={() => { window.open(waLink(activeInv), "_blank"); setMenu(null); }}>
              <span style={{ display:"flex", alignItems:"center", gap:6 }}><WAIcon /> Send WhatsApp Reminder</span>
            </MenuItem>
          )}
          {activeInv.status === "unpaid" && !waLink(activeInv) && (
            <div style={{ padding:"9px 14px", fontSize:12, color:"#9ca3af", display:"flex", alignItems:"center", gap:6 }}>
              <WAIcon muted /> WhatsApp — add phone to client
            </div>
          )}

          {/* Set up recurring */}
          {activeInv.status === "unpaid" && (
            <MenuItem onClick={() => { setRecurOpen(true); setMenu(null); }}>
              🔁  Set Up Recurring
            </MenuItem>
          )}

          <div style={{ height:1, background:"#f0f4f8", margin:"2px 0" }} />

          {/* Paid actions */}
          {activeInv.status === "paid" && (
            <MenuItem onClick={() => { setReceiptId(activeInv.id); setMenu(null); }}>
              🧾  View Receipt
            </MenuItem>
          )}
          {activeInv.status === "paid" && (
            <MenuItem onClick={() => { markUnpaid(activeInv.id); setMenu(null); }}>
              ↩  Mark as Unpaid
            </MenuItem>
          )}
          {activeInv.status !== "paid" && (
            <MenuItem danger onClick={() => { cancel(activeInv.id); setMenu(null); }}>
              ✕  Cancel Invoice
            </MenuItem>
          )}
        </div>
      )}

      {/* Modals */}
      <InvoiceModal open={newModal}  onClose={() => setNewModal(false)} onCreated={load} />
      <InvoiceModal open={!!editInv} onClose={() => setEditInv(null)} onCreated={() => { setEditInv(null); load(); }} invoice={editInv} />

      {receiptId   && <ReceiptModal    invoiceId={receiptId}   onClose={() => setReceiptId(null)} />}
      {pdfInvId    && <InvoicePDFModal invoiceId={pdfInvId}    onClose={() => setPdfInvId(null)} />}
      {markPaidInv && <MarkPaidModal   invoice={markPaidInv}   onClose={() => setMarkPaidInv(null)} onDone={load} />}
      {recurOpen   && <RecurringModal  onClose={() => setRecurOpen(false)} onSaved={load} />}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </AppLayout>
  );
}

function MenuItem({ children, onClick, danger }) {
  return (
    <button onClick={onClick}
      style={{ display:"flex", alignItems:"center", width:"100%", textAlign:"left", padding:"10px 14px", background:"transparent", border:"none", fontSize:13, cursor:"pointer", color: danger ? "#dc2626" : "#374151", fontFamily:"Outfit,sans-serif", gap:8 }}
      onMouseEnter={e => e.currentTarget.style.background = danger ? "#fef2f2" : "#f9fafb"}
      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
    >{children}</button>
  );
}

function InvBadge({ status, dueAt }) {
  let label="Unpaid", bg="#fffbeb", color="#d97706", border="#fde68a";
  if (status === "paid")      { label="Paid ✓";    bg="#f0fdf4"; color="#16a34a"; border="#86efac"; }
  if (status === "cancelled") { label="Cancelled"; bg="#f9fafb"; color="#6b7280"; border="#e5e7eb"; }
  if (status === "unpaid" && dueAt < new Date().toISOString().slice(0,10)) {
    label="Overdue"; bg="#fef2f2"; color="#dc2626"; border="#fca5a5";
  }
  return <span style={{ background:bg, color, border:`1.5px solid ${border}`, borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700, whiteSpace:"nowrap" }}>{label}</span>;
}

function Spinner() {
  return <div style={{ width:32, height:32, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />;
}

function WAIcon({ muted }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill={muted ? "#9ca3af" : "#22c55e"}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

const primaryBtn = { background:"linear-gradient(135deg,#16a34a,#22c55e)", color:"#fff", border:"none", borderRadius:9, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer", boxShadow:"0 2px 6px rgba(22,163,74,0.3)" };
const td = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
