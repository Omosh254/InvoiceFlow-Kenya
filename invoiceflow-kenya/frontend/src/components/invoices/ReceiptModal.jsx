"use client";
import { useState, useEffect, useRef } from "react";
import { invoicesApi } from "@/lib/api";
import { fmtKES, fmtDate } from "@/lib/utils";
import toast from "react-hot-toast";

/* Normalise phone for wa.me */
function waPhone(phone) {
  if (!phone) return null;
  const c = phone.replace(/[\s\-\(\)]/g, "");
  if (c.startsWith("+"))  return c.slice(1);
  if (c.startsWith("07") || c.startsWith("01")) return "254" + c.slice(1);
  return c;
}

/* Format a Date as "8 May 2026 at 2:34 PM" */
function fmtDateTime(d) {
  return d.toLocaleString("en-KE", {
    day: "numeric", month: "long", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }).replace(",", " at");
}

export default function ReceiptModal({ invoiceId, onClose }) {
  const [inv,         setInv]         = useState(null);
  const [busy,        setBusy]        = useState(true);
  const [generatedAt, setGeneratedAt] = useState(null);
  const printRef = useRef(null);

  /* Capture generation time once on open */
  useEffect(() => { setGeneratedAt(new Date()); }, [invoiceId]);

  /* Load full invoice (with line items) */
  useEffect(() => {
    if (!invoiceId) return;
    setBusy(true);
    invoicesApi.get(invoiceId)
      .then(r => setInv(r.data.data || r.data))
      .catch(() => { toast.error("Could not load receipt"); onClose(); })
      .finally(() => setBusy(false));
  }, [invoiceId]);

  /* Close on Escape */
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!invoiceId) return null;

  /* Business info from localStorage */
  let biz = {};
  try { biz = JSON.parse(localStorage.getItem("business_profile") || "{}"); } catch {}
  let user = {};
  try { user = JSON.parse(localStorage.getItem("user") || "{}"); } catch {}
  const bizName      = biz.businessName || user.businessName || user.name || "Your Business";
  const bizEmail     = biz.email        || user.email        || "";
  const bizPhone     = biz.phone        || "";
  const bizAddress   = biz.address      || "Nairobi, Kenya";
  const kraPin       = biz.kraPin       || "";
  const accountHolder = user.name || user.fullName || user.email || bizName;

  const receiptNo = inv ? `RCT-${inv.invoiceNumber?.replace(/^INV-?/i, "") || inv.id}` : "…";
  const paidDate  = inv?.paidAt ? fmtDate(inv.paidAt) : fmtDate(new Date().toISOString());

  const subtotal  = parseFloat(inv?.subtotal || 0);
  const vatRate   = parseFloat(inv?.taxRate  || 0);
  const vatAmt    = parseFloat(inv?.tax      || 0);
  const total     = parseFloat(inv?.total    || 0);

  const waNumber  = waPhone(inv?.client?.phone);
  const waMsg     = inv ? encodeURIComponent(
    `Hello ${inv.client?.name},\n\nThank you for your payment! 🙏\n\nHere are your receipt details:\n\n` +
    `*Receipt No:* ${receiptNo}\n` +
    `*Invoice:* ${inv.invoiceNumber}\n` +
    `*Amount Paid:* ${fmtKES(total)}\n` +
    `*Date:* ${paidDate}\n\n` +
    `It was a pleasure doing business with you.\n\n— ${bizName}`
  ) : "";

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const w = window.open("", "_blank", "width=800,height=900");
    w.document.write(`
      <html><head><title>Receipt ${receiptNo}</title>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Outfit', sans-serif; background: #fff; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        @page { margin: 10mm; size: A4; }
        @media print { body { margin: 0; } }
      </style>
      </head><body>${content}</body></html>
    `);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.55)", zIndex:1000, backdropFilter:"blur(3px)" }} />

      {/* Panel */}
      <div style={{
        position:"fixed", top:"50%", left:"50%",
        transform:"translate(-50%,-50%)",
        width:"min(820px,96vw)", maxHeight:"92vh",
        background:"#f5f6f8", borderRadius:20,
        boxShadow:"0 24px 80px rgba(0,0,0,0.3)",
        zIndex:1001, display:"flex", flexDirection:"column", overflow:"hidden",
      }}>
        {/* Top toolbar */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 22px", background:"#fff", borderBottom:"1px solid #e5eaf0", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:32, height:32, background:"#f0fdf4", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>🧾</div>
            <div>
              <div style={{ fontFamily:"Playfair Display,serif", fontWeight:800, fontSize:15, color:"#0d1117" }}>{receiptNo}</div>
              <div style={{ fontSize:11, color:"#9ca3af" }}>Payment Receipt</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            {waNumber && inv && (
              <a href={`https://wa.me/${waNumber}?text=${waMsg}`} target="_blank" rel="noopener noreferrer"
                style={{ display:"flex", alignItems:"center", gap:6, background:"#f0fdf4", border:"1.5px solid #86efac", color:"#15803d", borderRadius:9, padding:"7px 14px", fontSize:12, fontWeight:700, textDecoration:"none", cursor:"pointer" }}>
                <WAIcon /> Share via WhatsApp
              </a>
            )}
            <button onClick={handlePrint}
              style={{ display:"flex", alignItems:"center", gap:6, background:"linear-gradient(135deg,#16a34a,#22c55e)", border:"none", color:"#fff", borderRadius:9, padding:"8px 16px", fontSize:12, fontWeight:700, cursor:"pointer", boxShadow:"0 2px 6px rgba(22,163,74,0.3)" }}>
              🖨 Print / Save PDF
            </button>
            <button onClick={onClose} style={{ background:"#f3f4f6", border:"none", borderRadius:8, width:32, height:32, cursor:"pointer", fontSize:16, color:"#6b7280", display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
          </div>
        </div>

        {/* Scrollable receipt area */}
        <div style={{ overflowY:"auto", padding:28, flex:1 }}>
          {busy ? (
            <div style={{ display:"flex", justifyContent:"center", alignItems:"center", height:300 }}>
              <div style={{ width:36, height:36, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
            </div>
          ) : inv ? (
            /* ─── The printable receipt ─── */
            <div ref={printRef}>
              <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", fontFamily:"Outfit,sans-serif" }}>

                {/* Green header bar */}
                <div style={{ background:"linear-gradient(135deg,#15803d,#16a34a,#22c55e)", padding:"32px 36px", color:"#fff", position:"relative" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:16 }}>
                    <div>
                      <div style={{ fontFamily:"Playfair Display,serif", fontSize:26, fontWeight:900, letterSpacing:"-0.5px" }}>{bizName}</div>
                      {bizAddress && <div style={{ fontSize:13, opacity:0.85, marginTop:4 }}>{bizAddress}</div>}
                      {bizPhone   && <div style={{ fontSize:13, opacity:0.85 }}>{bizPhone}</div>}
                      {bizEmail   && <div style={{ fontSize:13, opacity:0.85 }}>{bizEmail}</div>}
                      {kraPin     && <div style={{ fontSize:12, opacity:0.7, marginTop:2 }}>KRA PIN: {kraPin}</div>}
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontSize:11, opacity:0.75, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:4 }}>Receipt Number</div>
                      <div style={{ fontFamily:"Playfair Display,serif", fontSize:22, fontWeight:900 }}>{receiptNo}</div>
                      <div style={{ fontSize:11, opacity:0.75, marginTop:8, textTransform:"uppercase", letterSpacing:"0.1em" }}>Date Paid</div>
                      <div style={{ fontSize:15, fontWeight:700, marginTop:2 }}>{paidDate}</div>
                    </div>
                  </div>
                  {/* Decorative circle */}
                  <div style={{ position:"absolute", top:-30, right:-30, width:120, height:120, background:"rgba(255,255,255,0.07)", borderRadius:"50%", pointerEvents:"none" }} />
                  <div style={{ position:"absolute", bottom:-20, left:60, width:80, height:80, background:"rgba(255,255,255,0.05)", borderRadius:"50%", pointerEvents:"none" }} />
                </div>

                {/* PAID stamp watermark */}
                <div style={{ position:"relative" }}>
                  <div style={{
                    position:"absolute", top:"50%", right:40, transform:"translateY(-50%) rotate(-12deg)",
                    border:"5px solid rgba(22,163,74,0.18)", color:"rgba(22,163,74,0.18)",
                    borderRadius:12, padding:"8px 20px",
                    fontFamily:"Playfair Display,serif", fontSize:48, fontWeight:900,
                    letterSpacing:"0.15em", pointerEvents:"none", userSelect:"none", zIndex:0,
                  }}>PAID</div>

                  {/* Billed to + Invoice info */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:0, borderBottom:"1px solid #f0f4f8", position:"relative", zIndex:1 }}>
                    <div style={{ padding:"24px 32px", borderRight:"1px solid #f0f4f8" }}>
                      <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Received From</div>
                      <div style={{ fontWeight:800, fontSize:17, color:"#0d1117", marginBottom:4 }}>{inv.client?.name}</div>
                      {inv.client?.email   && <div style={{ fontSize:13, color:"#6b7280", marginBottom:2 }}>📧 {inv.client.email}</div>}
                      {inv.client?.phone   && <div style={{ fontSize:13, color:"#6b7280", marginBottom:2 }}>📱 {inv.client.phone}</div>}
                      {inv.client?.address && <div style={{ fontSize:13, color:"#6b7280" }}>📍 {inv.client.address}</div>}
                    </div>
                    <div style={{ padding:"24px 32px" }}>
                      <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Invoice Details</div>
                      <Row label="Invoice No."   value={inv.invoiceNumber} highlight />
                      <Row label="Invoice Date"  value={fmtDate(inv.issuedAt)} />
                      <Row label="Due Date"      value={fmtDate(inv.dueAt)} />
                      <Row label="Payment Date"  value={paidDate} highlight />
                      {inv.paymentMethod && (
                        <>
                          <div style={{ height:1, background:"#f0f4f8", margin:"8px 0" }} />
                          <Row label="Payment Method" value={{
                            mpesa:  "📱 M-Pesa",
                            bank:   "🏦 Bank Transfer",
                            cash:   "💵 Cash",
                            cheque: "📝 Cheque",
                            other:  "🔄 Other",
                          }[inv.paymentMethod] || inv.paymentMethod} highlight />
                          {inv.paymentNote && (
                            <Row label="Reference" value={inv.paymentNote} />
                          )}
                        </>
                      )}
                      <div style={{ height:1, background:"#f0f4f8", margin:"8px 0" }} />
                      <Row label="Received By"   value={accountHolder} highlight />
                      <Row label="Generated On"  value={generatedAt ? fmtDateTime(generatedAt) : "—"} />
                    </div>
                  </div>
                </div>

                {/* Line items */}
                <div style={{ padding:"0 0 0 0" }}>
                  <table style={{ width:"100%", borderCollapse:"collapse" }}>
                    <thead>
                      <tr style={{ background:"#f9fafb" }}>
                        <th style={th}>Description</th>
                        <th style={{ ...th, textAlign:"right", width:70  }}>Qty</th>
                        <th style={{ ...th, textAlign:"right", width:130 }}>Unit Price</th>
                        <th style={{ ...th, textAlign:"right", width:130 }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(inv.items || []).map((item, i) => {
                        const unitPrice = parseFloat(item.unitPrice || item.unit_price || 0);
                        const qty       = parseFloat(item.qty || item.quantity || 1);
                        const amount    = parseFloat(item.amount || item.subtotal || (unitPrice * qty) || 0);
                        return (
                          <tr key={i} style={{ borderBottom:"1px solid #f7f8fb" }}>
                            <td style={{ ...tdCell, fontWeight:500, color:"#111827" }}>
                              {item.description || item.name || `Item ${i+1}`}
                            </td>
                            <td style={{ ...tdCell, textAlign:"right", color:"#6b7280" }}>{qty}</td>
                            <td style={{ ...tdCell, textAlign:"right", color:"#6b7280" }}>{fmtKES(unitPrice)}</td>
                            <td style={{ ...tdCell, textAlign:"right", fontWeight:600 }}>{fmtKES(amount)}</td>
                          </tr>
                        );
                      })}
                      {(!inv.items || inv.items.length === 0) && (
                        <tr>
                          <td colSpan={4} style={{ ...tdCell, color:"#9ca3af", fontStyle:"italic" }}>No line items recorded</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div style={{ padding:"20px 32px 28px", borderTop:"1px solid #f0f4f8", display:"flex", justifyContent:"flex-end" }}>
                  <div style={{ minWidth:280 }}>
                    <TotalRow label="Subtotal (excl. VAT)" value={fmtKES(subtotal)} />
                    <TotalRow
                      label={
                        <span style={{ display:"flex", alignItems:"center", gap:6 }}>
                          VAT
                          <span style={{ background:"#eff6ff", color:"#1d4ed8", border:"1px solid #bfdbfe", borderRadius:5, padding:"1px 7px", fontSize:10, fontWeight:700 }}>
                            {vatRate > 0 ? `${vatRate}%` : "0%"}
                          </span>
                        </span>
                      }
                      value={fmtKES(vatAmt)}
                      muted={vatAmt === 0}
                    />
                    <div style={{ height:1, background:"#e5eaf0", margin:"10px 0" }} />
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontWeight:800, fontSize:15, color:"#0d1117" }}>Total Paid</span>
                      <span style={{ fontFamily:"Playfair Display,serif", fontWeight:900, fontSize:22, color:"#16a34a" }}>{fmtKES(total)}</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div style={{ background:"#f9fafb", borderTop:"1px solid #f0f4f8", padding:"16px 32px", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
                  <div>
                    <div style={{ fontSize:12, color:"#9ca3af" }}>Thank you for your business! — {bizName}</div>
                    <div style={{ fontSize:11, color:"#c3c8d0", marginTop:3 }}>
                      Received by: <strong style={{ color:"#9ca3af" }}>{accountHolder}</strong>
                      &ensp;·&ensp;Generated: {generatedAt ? fmtDateTime(generatedAt) : "—"}
                    </div>
                  </div>
                  <span style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:20, padding:"4px 14px", fontSize:12, fontWeight:800, whiteSpace:"nowrap" }}>✓ PAYMENT RECEIVED</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media print {
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>
    </>
  );
}

function Row({ label, value, highlight }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6, gap:16 }}>
      <span style={{ fontSize:12, color:"#9ca3af" }}>{label}</span>
      <span style={{ fontSize:13, fontWeight: highlight ? 700 : 500, color: highlight ? "#16a34a" : "#374151" }}>{value}</span>
    </div>
  );
}

function TotalRow({ label, value, muted }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
      <span style={{ fontSize:13, color:"#6b7280" }}>{label}</span>
      <span style={{ fontSize:13, fontWeight:600, color: muted ? "#9ca3af" : "#374151" }}>{value}</span>
    </div>
  );
}

function WAIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="#22c55e" style={{ flexShrink:0 }}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

const th = { padding:"10px 16px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", borderBottom:"1px solid #f0f4f8" };
const tdCell = { padding:"12px 16px", fontSize:13.5, verticalAlign:"middle" };
