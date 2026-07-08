"use client";
import { useState, useEffect, useRef } from "react";
import { invoicesApi } from "@/lib/api";
import { fmtKES, fmtDate } from "@/lib/utils";
import toast from "react-hot-toast";

export default function InvoicePDFModal({ invoiceId, onClose }) {
  const [inv,  setInv]  = useState(null);
  const [busy, setBusy] = useState(true);
  const printRef = useRef(null);

  useEffect(() => {
    if (!invoiceId) return;
    setBusy(true);
    invoicesApi.get(invoiceId)
      .then(r => setInv(r.data.data || r.data))
      .catch(() => { toast.error("Could not load invoice"); onClose(); })
      .finally(() => setBusy(false));
  }, [invoiceId]);

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);

  if (!invoiceId) return null;

  let biz = {};
  try { biz = JSON.parse(localStorage.getItem("business_profile") || "{}"); } catch {}
  let user = {};
  try { user = JSON.parse(localStorage.getItem("user") || "{}"); } catch {}
  const bizName    = biz.businessName || user.businessName || user.name || "Your Business";
  const bizEmail   = biz.email || user.email || "";
  const bizPhone   = biz.phone || "";
  const bizAddress = biz.address || "Nairobi, Kenya";
  const kraPin     = biz.kraPin || "";

  const subtotal = parseFloat(inv?.subtotal || 0);
  const vatRate  = parseFloat(inv?.taxRate  || 0);
  const vatAmt   = parseFloat(inv?.tax      || 0);
  const total    = parseFloat(inv?.total    || 0);

  const isPaid     = inv?.status === "paid";
  const isCancelled= inv?.status === "cancelled";

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const w = window.open("", "_blank", "width=850,height=1100");
    w.document.write(`
      <html><head><title>Invoice ${inv?.invoiceNumber}</title>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
      <style>
        * { box-sizing:border-box; margin:0; padding:0; }
        body { font-family:'Outfit',sans-serif; background:#fff; color:#111; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
        @page { margin:10mm; size:A4; }
      </style></head><body>${content}</body></html>
    `);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  /* Share link */
  const copyLink = () => {
    if (!inv?.shareToken) return;
    const url = `${window.location.origin}/invoice/${inv.shareToken}`;
    navigator.clipboard.writeText(url).then(() => toast.success("Link copied to clipboard!"));
  };

  return (
    <>
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:1000, backdropFilter:"blur(3px)" }} />
      <div style={{
        position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)",
        width:"min(860px,97vw)", maxHeight:"93vh",
        background:"#f5f6f8", borderRadius:20,
        boxShadow:"0 24px 80px rgba(0,0,0,0.3)",
        zIndex:1001, display:"flex", flexDirection:"column", overflow:"hidden",
      }}>
        {/* Toolbar */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 22px", background:"#fff", borderBottom:"1px solid #e5eaf0", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:32, height:32, background:"#eff6ff", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>📄</div>
            <div>
              <div style={{ fontFamily:"Playfair Display,serif", fontWeight:800, fontSize:15, color:"#0d1117" }}>{inv?.invoiceNumber || "…"}</div>
              <div style={{ fontSize:11, color:"#9ca3af" }}>Invoice PDF</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            {inv?.shareToken && (
              <button onClick={copyLink}
                style={{ display:"flex", alignItems:"center", gap:6, background:"#eff6ff", border:"1.5px solid #93c5fd", color:"#1d4ed8", borderRadius:9, padding:"7px 13px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
                🔗 Copy Share Link
              </button>
            )}
            <button onClick={handlePrint}
              style={{ display:"flex", alignItems:"center", gap:6, background:"linear-gradient(135deg,#16a34a,#22c55e)", border:"none", color:"#fff", borderRadius:9, padding:"8px 16px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
              🖨 Download / Print PDF
            </button>
            <button onClick={onClose} style={{ background:"#f3f4f6", border:"none", borderRadius:8, width:32, height:32, cursor:"pointer", fontSize:16, color:"#6b7280", display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
          </div>
        </div>

        {/* Invoice body */}
        <div style={{ overflowY:"auto", padding:28, flex:1 }}>
          {busy ? (
            <div style={{ display:"flex", justifyContent:"center", alignItems:"center", height:300 }}>
              <div style={{ width:36, height:36, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
            </div>
          ) : inv ? (
            <div ref={printRef}>
              <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", fontFamily:"Outfit,sans-serif" }}>

                {/* Header */}
                <div style={{ padding:"32px 36px", borderBottom:"1px solid #f0f4f8", display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:20 }}>
                  <div>
                    <div style={{ fontFamily:"Playfair Display,serif", fontSize:28, fontWeight:900, color:"#0d1117" }}>{bizName}</div>
                    {bizAddress && <div style={{ fontSize:13, color:"#6b7280", marginTop:4 }}>{bizAddress}</div>}
                    {bizPhone   && <div style={{ fontSize:13, color:"#6b7280" }}>{bizPhone}</div>}
                    {bizEmail   && <div style={{ fontSize:13, color:"#6b7280" }}>{bizEmail}</div>}
                    {kraPin     && <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>KRA PIN: {kraPin}</div>}
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontFamily:"Playfair Display,serif", fontSize:32, fontWeight:900, color:"#16a34a" }}>INVOICE</div>
                    <div style={{ fontSize:14, fontWeight:700, color:"#374151", marginTop:4 }}>{inv.invoiceNumber}</div>
                    <div style={{ marginTop:14, display:"flex", flexDirection:"column", gap:4, alignItems:"flex-end" }}>
                      <StatusBadge status={inv.status} />
                    </div>
                  </div>
                </div>

                {/* Bill to + details */}
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", borderBottom:"1px solid #f0f4f8" }}>
                  <div style={{ padding:"22px 32px", borderRight:"1px solid #f0f4f8" }}>
                    <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Bill To</div>
                    <div style={{ fontWeight:800, fontSize:17, color:"#0d1117", marginBottom:4 }}>{inv.client?.name}</div>
                    {inv.client?.email && <div style={{ fontSize:13, color:"#6b7280", marginBottom:2 }}>📧 {inv.client.email}</div>}
                    {inv.client?.phone && <div style={{ fontSize:13, color:"#6b7280" }}>📱 {inv.client.phone}</div>}
                  </div>
                  <div style={{ padding:"22px 32px" }}>
                    <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Invoice Details</div>
                    <Row label="Issue Date" value={fmtDate(inv.issuedAt)} />
                    <Row label="Due Date"   value={fmtDate(inv.dueAt)} bold={!isPaid} red={!isPaid && inv.dueAt < new Date().toISOString().slice(0,10)} />
                    {isPaid && <Row label="Paid On" value={fmtDate(inv.paidAt)} green />}
                  </div>
                </div>

                {/* Line items */}
                <table style={{ width:"100%", borderCollapse:"collapse" }}>
                  <thead>
                    <tr style={{ background:"#f9fafb" }}>
                      <th style={th}>Description</th>
                      <th style={{ ...th, textAlign:"right", width:60  }}>Qty</th>
                      <th style={{ ...th, textAlign:"right", width:130 }}>Unit Price</th>
                      <th style={{ ...th, textAlign:"right", width:130 }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(inv.items || []).map((item, i) => {
                      const qty       = parseFloat(item.quantity || item.qty || 1);
                      const unitPrice = parseFloat(item.unitPrice || item.unit_price || 0);
                      const amount    = parseFloat(item.total || (unitPrice * qty) || 0);
                      return (
                        <tr key={i} style={{ borderBottom:"1px solid #f7f8fb" }}>
                          <td style={{ ...tdCell, color:"#111827", fontWeight:500 }}>{item.description}</td>
                          <td style={{ ...tdCell, textAlign:"right", color:"#6b7280" }}>{qty}</td>
                          <td style={{ ...tdCell, textAlign:"right", color:"#6b7280" }}>{fmtKES(unitPrice)}</td>
                          <td style={{ ...tdCell, textAlign:"right", fontWeight:600 }}>{fmtKES(amount)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Totals */}
                <div style={{ padding:"20px 32px 28px", borderTop:"1px solid #f0f4f8", display:"flex", justifyContent:"flex-end" }}>
                  <div style={{ minWidth:280 }}>
                    <TRow label="Subtotal (excl. VAT)"   value={fmtKES(subtotal)} />
                    <TRow label={`VAT (${vatRate}%)`}    value={fmtKES(vatAmt)} muted={vatAmt===0} />
                    <div style={{ height:1, background:"#e5eaf0", margin:"10px 0" }} />
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontWeight:800, fontSize:15, color:"#0d1117" }}>Total Due</span>
                      <span style={{ fontFamily:"Playfair Display,serif", fontWeight:900, fontSize:24, color: isPaid ? "#16a34a" : "#0d1117" }}>{fmtKES(total)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment instructions / notes */}
                {(inv.notes || !isPaid) && (
                  <div style={{ padding:"18px 32px", borderTop:"1px solid #f0f4f8", background:"#f9fafb" }}>
                    {!isPaid && (
                      <div style={{ marginBottom: inv.notes ? 10 : 0 }}>
                        <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>Payment Instructions</div>
                        <div style={{ fontSize:13, color:"#374151" }}>
                          Please pay via M-Pesa, bank transfer, or cash before <strong>{fmtDate(inv.dueAt)}</strong>.
                          {bizPhone && <> Contact us at <strong>{bizPhone}</strong> for payment details.</>}
                        </div>
                      </div>
                    )}
                    {inv.notes && (
                      <div>
                        <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>Notes</div>
                        <div style={{ fontSize:13, color:"#6b7280" }}>{inv.notes}</div>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer */}
                <div style={{ padding:"14px 32px", borderTop:"1px solid #f0f4f8", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div style={{ fontSize:12, color:"#9ca3af" }}>Thank you for your business — {bizName}</div>
                  {isPaid && <span style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:20, padding:"3px 12px", fontSize:12, fontWeight:800 }}>✓ PAID</span>}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}

function StatusBadge({ status }) {
  const map = {
    paid:      { label:"✓ PAID",      bg:"#f0fdf4", color:"#16a34a", border:"#86efac" },
    unpaid:    { label:"UNPAID",       bg:"#fffbeb", color:"#d97706", border:"#fde68a" },
    cancelled: { label:"CANCELLED",   bg:"#f9fafb", color:"#6b7280", border:"#e5e7eb" },
  };
  const s = map[status] || map.unpaid;
  return (
    <span style={{ background:s.bg, color:s.color, border:`2px solid ${s.border}`, borderRadius:8, padding:"5px 14px", fontSize:13, fontWeight:800, letterSpacing:"0.05em" }}>
      {s.label}
    </span>
  );
}

function Row({ label, value, bold, red, green }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6, gap:12 }}>
      <span style={{ fontSize:12, color:"#9ca3af" }}>{label}</span>
      <span style={{ fontSize:13, fontWeight: bold||green ? 700 : 500, color: red ? "#dc2626" : green ? "#16a34a" : "#374151" }}>{value}</span>
    </div>
  );
}

function TRow({ label, value, muted }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
      <span style={{ fontSize:13, color:"#6b7280" }}>{label}</span>
      <span style={{ fontSize:13, fontWeight:600, color: muted ? "#9ca3af" : "#374151" }}>{value}</span>
    </div>
  );
}

const th     = { padding:"10px 16px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", borderBottom:"1px solid #f0f4f8" };
const tdCell = { padding:"12px 16px", fontSize:13.5, verticalAlign:"middle" };
