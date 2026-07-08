"use client";
import { useState, useEffect } from "react";
import { clientsApi, invoicesApi } from "@/lib/api";
import { fmtKES, fmtDate, initials } from "@/lib/utils";
import toast from "react-hot-toast";
import ReceiptModal    from "@/components/invoices/ReceiptModal";
import InvoicePDFModal from "@/components/invoices/InvoicePDFModal";
import MarkPaidModal   from "@/components/invoices/MarkPaidModal";

const COLORS = ["#16a34a","#0284c7","#7c3aed","#db2777","#d97706","#059669"];
const clientColor = (name) => name ? COLORS[name.charCodeAt(0) % COLORS.length] : "#16a34a";

function waPhone(phone) {
  if (!phone) return null;
  const c = phone.replace(/[\s\-\(\)]/g, "");
  if (c.startsWith("+"))  return c.slice(1);
  if (c.startsWith("07") || c.startsWith("01")) return "254" + c.slice(1);
  return c;
}

function StatusBadge({ status, dueAt }) {
  const today = new Date().toISOString().slice(0,10);
  let label="Unpaid", bg="#fffbeb", color="#d97706", border="#fde68a";
  if (status === "paid")      { label="Paid ✓";    bg="#f0fdf4"; color="#16a34a"; border="#86efac"; }
  if (status === "cancelled") { label="Cancelled"; bg="#f9fafb"; color="#6b7280"; border="#e5e7eb"; }
  if (status === "unpaid" && dueAt < today) { label="Overdue"; bg="#fef2f2"; color="#dc2626"; border="#fca5a5"; }
  return <span style={{ background:bg, color, border:`1.5px solid ${border}`, borderRadius:20, padding:"2px 9px", fontSize:11, fontWeight:700, whiteSpace:"nowrap" }}>{label}</span>;
}

export default function ClientHistoryPanel({ client, onClose, onRefresh }) {
  const [invoices,    setInvoices]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [receiptId,   setReceiptId]   = useState(null);
  const [pdfInvId,    setPdfInvId]    = useState(null);
  const [markPaidInv, setMarkPaidInv] = useState(null);
  const [visible,     setVisible]     = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  const close = () => {
    setVisible(false);
    setTimeout(onClose, 240);
  };

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  const load = async () => {
    if (!client) return;
    setLoading(true);
    try {
      const res = await clientsApi.invoices(client.id, { limit: 200 });
      setInvoices(res.data.data || []);
    } catch {
      toast.error("Could not load invoice history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [client?.id]);

  if (!client) return null;

  const today          = new Date().toISOString().slice(0,10);
  const active         = invoices.filter(i => i.status !== "cancelled");
  const paid           = invoices.filter(i => i.status === "paid");
  const unpaid         = invoices.filter(i => i.status === "unpaid");
  const overdue        = unpaid.filter(i => i.dueAt < today);
  const totalBilled    = active.reduce((s,i) => s + parseFloat(i.total||0), 0);
  const totalPaid      = paid.reduce((s,i) => s + parseFloat(i.total||0), 0);
  const totalOutstanding = unpaid.reduce((s,i) => s + parseFloat(i.total||0), 0);

  const color = clientColor(client.name);
  const wa    = waPhone(client.phone);

  const markUnpaid = async (id) => {
    try { await invoicesApi.markUnpaid(id); toast.success("Marked as unpaid"); load(); }
    catch (e) { toast.error(e?.error || "Failed"); }
  };

  const copyShareLink = (inv) => {
    if (!inv.shareToken) return toast.error("Share link not available");
    const url = `${window.location.origin}/invoice/${inv.shareToken}`;
    navigator.clipboard.writeText(url).then(() => toast.success("Link copied! 🔗"));
  };

  return (
    <>
      {/* Backdrop */}
      <div onClick={close} style={{
        position:"fixed", inset:0, background:"rgba(0,0,0,0.35)",
        zIndex:1200, transition:"opacity 0.24s", opacity: visible ? 1 : 0,
      }} />

      {/* Panel */}
      <div style={{
        position:"fixed", top:0, right:0, bottom:0,
        width:"min(640px,98vw)",
        background:"#fff", boxShadow:"-8px 0 40px rgba(0,0,0,0.16)",
        zIndex:1201, display:"flex", flexDirection:"column",
        transform: visible ? "translateX(0)" : "translateX(100%)",
        transition:"transform 0.24s cubic-bezier(0.16,1,0.3,1)",
      }}>
        {/* ─── Client header ─── */}
        <div style={{ padding:"22px 26px 18px", borderBottom:"1px solid #f0f4f8", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:14 }}>
            <div style={{ display:"flex", alignItems:"center", gap:14 }}>
              <div style={{ width:52, height:52, background:color, borderRadius:14, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontFamily:"Playfair Display,serif", fontWeight:900, fontSize:20, flexShrink:0 }}>
                {initials(client.name)}
              </div>
              <div>
                <div style={{ fontFamily:"Playfair Display,serif", fontSize:20, fontWeight:900, color:"#0d1117" }}>{client.name}</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:"4px 14px", marginTop:4 }}>
                  {client.email && <span style={{ fontSize:12, color:"#6b7280" }}>📧 {client.email}</span>}
                  {client.phone && <span style={{ fontSize:12, color:"#6b7280" }}>📱 {client.phone}</span>}
                  {client.city  && <span style={{ fontSize:12, color:"#9ca3af" }}>📍 {client.city}</span>}
                </div>
                {wa && (
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer"
                    style={{ display:"inline-flex", alignItems:"center", gap:5, marginTop:7, fontSize:11, color:"#16a34a", fontWeight:700, textDecoration:"none", background:"#f0fdf4", border:"1px solid #86efac", borderRadius:6, padding:"3px 9px" }}>
                    <WAIcon /> Chat on WhatsApp
                  </a>
                )}
              </div>
            </div>
            <button onClick={close} style={{ background:"#f3f4f6", border:"none", borderRadius:8, width:32, height:32, cursor:"pointer", fontSize:16, color:"#6b7280", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>✕</button>
          </div>

          {/* Summary stats */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginTop:18 }}>
            {[
              { label:"Invoices",    value: active.length,          suffix:"",  color:"#0d1117" },
              { label:"Total Billed",value: fmtKES(totalBilled),    color:"#0d1117" },
              { label:"Total Paid",  value: fmtKES(totalPaid),      color:"#16a34a" },
              { label:"Outstanding", value: fmtKES(totalOutstanding),color: totalOutstanding > 0 ? "#d97706" : "#16a34a" },
            ].map(s => (
              <div key={s.label} style={{ background:"#f9fafb", borderRadius:10, padding:"12px 14px", border:"1px solid #f0f4f8" }}>
                <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:4 }}>{s.label}</div>
                <div style={{ fontWeight:800, fontSize:14, color:s.color }}>{s.value}</div>
              </div>
            ))}
          </div>

          {/* Overdue warning */}
          {overdue.length > 0 && (
            <div style={{ marginTop:12, background:"#fef2f2", border:"1px solid #fecaca", borderRadius:8, padding:"8px 14px", display:"flex", alignItems:"center", gap:8 }}>
              <span>⚠️</span>
              <span style={{ fontSize:12, fontWeight:700, color:"#dc2626" }}>
                {overdue.length} overdue invoice{overdue.length>1?"s":""} totalling {fmtKES(overdue.reduce((s,i)=>s+parseFloat(i.total||0),0))}
              </span>
            </div>
          )}
        </div>

        {/* ─── Invoice list ─── */}
        <div style={{ flex:1, overflowY:"auto" }}>
          <div style={{ padding:"12px 16px 8px", borderBottom:"1px solid #f7f8fb" }}>
            <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.06em" }}>
              Invoice History · {invoices.length} invoice{invoices.length!==1?"s":""}
            </div>
          </div>

          {loading ? (
            <div style={{ display:"flex", justifyContent:"center", alignItems:"center", height:160 }}>
              <Spinner />
            </div>
          ) : invoices.length === 0 ? (
            <div style={{ padding:"60px 24px", textAlign:"center" }}>
              <div style={{ fontSize:40, marginBottom:10, opacity:0.3 }}>📄</div>
              <div style={{ fontWeight:700, fontSize:14, color:"#374151" }}>No invoices for this client yet</div>
              <div style={{ fontSize:12, color:"#9ca3af", marginTop:4 }}>Invoices you create for {client.name} will appear here.</div>
            </div>
          ) : (
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8", position:"sticky", top:0, zIndex:1 }}>
                  {["Invoice #","Amount","Status","Due Date",""].map(h => (
                    <th key={h} style={{ padding:"10px 16px", textAlign:"left", fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map(inv => (
                  <tr key={inv.id} style={{ borderBottom:"1px solid #f7f8fb" }}
                    onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                    onMouseLeave={e => e.currentTarget.style.background=""}>
                    <td style={td}>
                      <div style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{inv.invoiceNumber}</div>
                      <div style={{ fontSize:11, color:"#9ca3af", marginTop:1 }}>{fmtDate(inv.issuedAt)}</div>
                    </td>
                    <td style={td}><span style={{ fontWeight:700, fontSize:13 }}>{fmtKES(inv.total)}</span></td>
                    <td style={td}><StatusBadge status={inv.status} dueAt={inv.dueAt} /></td>
                    <td style={{ ...td, fontSize:12, color:"#6b7280" }}>{fmtDate(inv.dueAt)}</td>
                    <td style={td}>
                      <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                        <ActionBtn onClick={() => setPdfInvId(inv.id)} title="View PDF">📄</ActionBtn>
                        {inv.shareToken && <ActionBtn onClick={() => copyShareLink(inv)} title="Copy share link">🔗</ActionBtn>}
                        {inv.status === "paid" && <ActionBtn onClick={() => setReceiptId(inv.id)} title="View receipt">🧾</ActionBtn>}
                        {inv.status === "unpaid" && (
                          <button onClick={() => setMarkPaidInv(inv)}
                            style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:6, padding:"4px 9px", fontSize:11, fontWeight:700, cursor:"pointer" }}>
                            ✓ Paid
                          </button>
                        )}
                        {inv.status === "paid" && <ActionBtn onClick={() => markUnpaid(inv.id)} title="Undo paid">↩</ActionBtn>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {receiptId   && <ReceiptModal    invoiceId={receiptId}  onClose={() => setReceiptId(null)} />}
      {pdfInvId    && <InvoicePDFModal invoiceId={pdfInvId}   onClose={() => setPdfInvId(null)} />}
      {markPaidInv && <MarkPaidModal   invoice={markPaidInv}  onClose={() => setMarkPaidInv(null)} onDone={() => { load(); if (onRefresh) onRefresh(); }} />}

      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </>
  );
}

function ActionBtn({ onClick, title, children }) {
  return (
    <button onClick={onClick} title={title}
      style={{ background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:6, padding:"4px 8px", fontSize:14, cursor:"pointer", lineHeight:1, color:"#374151" }}
      onMouseEnter={e => e.currentTarget.style.background="#f0fdf4"}
      onMouseLeave={e => e.currentTarget.style.background="#f9fafb"}>
      {children}
    </button>
  );
}

function WAIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="#22c55e">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

function Spinner() {
  return <div style={{ width:32, height:32, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />;
}

const td = { padding:"12px 16px", fontSize:13, verticalAlign:"middle" };
