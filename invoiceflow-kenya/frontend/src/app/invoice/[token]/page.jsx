"use client";
import { useState, useEffect, useRef } from "react";
import { fmtKES, fmtDate } from "@/lib/utils";

const API = process.env.NEXT_PUBLIC_API_URL?.replace("/api/v1","") || "";

function StatusBadge({ status }) {
  const map = {
    paid:      { label:"✓ PAID",    bg:"#f0fdf4", color:"#16a34a", border:"#86efac" },
    unpaid:    { label:"UNPAID",    bg:"#fffbeb", color:"#d97706", border:"#fde68a" },
    cancelled: { label:"CANCELLED", bg:"#f9fafb", color:"#6b7280", border:"#e5e7eb" },
  };
  const s = map[status] || map.unpaid;
  return <span style={{ background:s.bg, color:s.color, border:`2px solid ${s.border}`, borderRadius:8, padding:"5px 14px", fontSize:13, fontWeight:800 }}>{s.label}</span>;
}

export default function PublicInvoicePage({ params }) {
  const [inv,  setInv]  = useState(null);
  const [err,  setErr]  = useState(null);
  const [busy, setBusy] = useState(true);
  const printRef = useRef(null);

  useEffect(() => {
    fetch(`/api/v1/public/invoice/${params.token}`)
      .then(r => r.json())
      .then(d => { if (d.success) setInv(d.data); else setErr("Invoice not found"); })
      .catch(() => setErr("Could not load invoice"))
      .finally(() => setBusy(false));
  }, [params.token]);

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const w = window.open("", "_blank", "width=850,height=1100");
    w.document.write(`
      <html><head><title>Invoice ${inv?.invoiceNumber}</title>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
      <style>* { box-sizing:border-box; margin:0; padding:0; } body { font-family:'Outfit',sans-serif; -webkit-print-color-adjust:exact; print-color-adjust:exact; } @page { margin:10mm; size:A4; }</style>
      </head><body>${content}</body></html>
    `);
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 400);
  };

  if (busy) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"#f5f6f8" }}>
      <div style={{ width:40, height:40, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </div>
  );

  if (err) return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"#f5f6f8", fontFamily:"Outfit,sans-serif" }}>
      <div style={{ fontSize:48, marginBottom:16 }}>🔍</div>
      <div style={{ fontSize:20, fontWeight:700, color:"#374151", marginBottom:8 }}>Invoice Not Found</div>
      <div style={{ fontSize:14, color:"#6b7280" }}>This link may be invalid or the invoice has been removed.</div>
    </div>
  );

  const subtotal = parseFloat(inv.subtotal || 0);
  const vatAmt   = parseFloat(inv.tax      || 0);
  const vatRate  = parseFloat(inv.taxRate  || 0);
  const total    = parseFloat(inv.total    || 0);
  const isPaid   = inv.status === "paid";
  const isOverdue = inv.status === "unpaid" && inv.dueAt < new Date().toISOString().slice(0,10);

  return (
    <div style={{ minHeight:"100vh", background:"#f5f6f8", fontFamily:"Outfit,sans-serif", padding:"24px 16px" }}>
      {/* Toolbar */}
      <div style={{ maxWidth:760, margin:"0 auto 20px", display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, background:"linear-gradient(135deg,#16a34a,#22c55e)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>🧾</div>
          <div>
            <div style={{ fontFamily:"Playfair Display,serif", fontWeight:800, fontSize:16, color:"#0d1117" }}>InvoiceFlow Kenya</div>
            <div style={{ fontSize:11, color:"#9ca3af" }}>Secure invoice link</div>
          </div>
        </div>
        <button onClick={handlePrint}
          style={{ display:"flex", alignItems:"center", gap:6, background:"linear-gradient(135deg,#16a34a,#22c55e)", border:"none", color:"#fff", borderRadius:9, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer" }}>
          🖨 Download PDF
        </button>
      </div>

      {/* Invoice card */}
      <div ref={printRef} style={{ maxWidth:760, margin:"0 auto" }}>
        <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 2px 12px rgba(0,0,0,0.06)" }}>

          {/* Header */}
          <div style={{ padding:"32px 36px", borderBottom:"1px solid #f0f4f8", display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:20 }}>
            <div>
              <div style={{ fontFamily:"Playfair Display,serif", fontSize:26, fontWeight:900, color:"#0d1117" }}>{inv.business.name}</div>
              {inv.business.address && <div style={{ fontSize:13, color:"#6b7280", marginTop:4 }}>{inv.business.address}</div>}
              {inv.business.phone   && <div style={{ fontSize:13, color:"#6b7280" }}>{inv.business.phone}</div>}
              {inv.business.email   && <div style={{ fontSize:13, color:"#6b7280" }}>{inv.business.email}</div>}
              {inv.business.kraPin  && <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>KRA PIN: {inv.business.kraPin}</div>}
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontFamily:"Playfair Display,serif", fontSize:30, fontWeight:900, color:"#16a34a" }}>INVOICE</div>
              <div style={{ fontSize:14, fontWeight:700, color:"#374151", marginTop:2 }}>{inv.invoiceNumber}</div>
              <div style={{ marginTop:12 }}><StatusBadge status={inv.status} /></div>
            </div>
          </div>

          {/* Overdue banner */}
          {isOverdue && (
            <div style={{ background:"#fef2f2", borderBottom:"1px solid #fecaca", padding:"10px 36px", display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:16 }}>⚠️</span>
              <span style={{ fontSize:13, fontWeight:700, color:"#dc2626" }}>
                This invoice is overdue — it was due on {fmtDate(inv.dueAt)}. Please arrange payment immediately.
              </span>
            </div>
          )}

          {/* Bill to + details */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", borderBottom:"1px solid #f0f4f8" }}>
            <div style={{ padding:"22px 32px", borderRight:"1px solid #f0f4f8" }}>
              <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Bill To</div>
              <div style={{ fontWeight:800, fontSize:17, color:"#0d1117", marginBottom:4 }}>{inv.client.name}</div>
              {inv.client.email   && <div style={{ fontSize:13, color:"#6b7280", marginBottom:2 }}>📧 {inv.client.email}</div>}
              {inv.client.phone   && <div style={{ fontSize:13, color:"#6b7280", marginBottom:2 }}>📱 {inv.client.phone}</div>}
              {inv.client.address && <div style={{ fontSize:13, color:"#6b7280" }}>📍 {inv.client.address}</div>}
            </div>
            <div style={{ padding:"22px 32px" }}>
              <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:10 }}>Invoice Details</div>
              {[
                { label:"Invoice No.",  value: inv.invoiceNumber },
                { label:"Issue Date",   value: fmtDate(inv.issuedAt) },
                { label:"Due Date",     value: fmtDate(inv.dueAt), red: isOverdue, bold: !isPaid },
                isPaid ? { label:"Paid On", value: fmtDate(inv.paidAt), green: true } : null,
              ].filter(Boolean).map((r, i) => (
                <div key={i} style={{ display:"flex", justifyContent:"space-between", marginBottom:6, gap:12 }}>
                  <span style={{ fontSize:12, color:"#9ca3af" }}>{r.label}</span>
                  <span style={{ fontSize:13, fontWeight: r.bold||r.green ? 700 : 500, color: r.red ? "#dc2626" : r.green ? "#16a34a" : "#374151" }}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Line items */}
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr style={{ background:"#f9fafb" }}>
                {[["Description","left"],["Qty","right"],["Unit Price","right"],["Amount","right"]].map(([h,a]) => (
                  <th key={h} style={{ padding:"10px 16px", textAlign:a, fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", borderBottom:"1px solid #f0f4f8" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(inv.items || []).map((item, i) => (
                <tr key={i} style={{ borderBottom:"1px solid #f7f8fb" }}>
                  <td style={{ padding:"12px 16px", fontSize:13.5, color:"#111827", fontWeight:500 }}>{item.description}</td>
                  <td style={{ padding:"12px 16px", fontSize:13.5, textAlign:"right", color:"#6b7280" }}>{item.quantity}</td>
                  <td style={{ padding:"12px 16px", fontSize:13.5, textAlign:"right", color:"#6b7280" }}>{fmtKES(item.unitPrice)}</td>
                  <td style={{ padding:"12px 16px", fontSize:13.5, textAlign:"right", fontWeight:600 }}>{fmtKES(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ padding:"20px 32px 28px", borderTop:"1px solid #f0f4f8", display:"flex", justifyContent:"flex-end" }}>
            <div style={{ minWidth:280 }}>
              {[
                { label:"Subtotal (excl. VAT)", value: fmtKES(subtotal) },
                { label:`VAT (${vatRate}%)`,    value: fmtKES(vatAmt), muted: vatAmt===0 },
              ].map((r,i) => (
                <div key={i} style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <span style={{ fontSize:13, color:"#6b7280" }}>{r.label}</span>
                  <span style={{ fontSize:13, fontWeight:600, color: r.muted ? "#9ca3af" : "#374151" }}>{r.value}</span>
                </div>
              ))}
              <div style={{ height:1, background:"#e5eaf0", margin:"10px 0" }} />
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontWeight:800, fontSize:15, color:"#0d1117" }}>Total {isPaid ? "Paid" : "Due"}</span>
                <span style={{ fontFamily:"Playfair Display,serif", fontWeight:900, fontSize:24, color: isPaid ? "#16a34a" : "#0d1117" }}>{fmtKES(total)}</span>
              </div>
            </div>
          </div>

          {/* Notes + payment info */}
          {(inv.notes || !isPaid) && (
            <div style={{ padding:"18px 32px", borderTop:"1px solid #f0f4f8", background:"#f9fafb" }}>
              {!isPaid && (
                <div style={{ marginBottom: inv.notes ? 12 : 0 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>How to Pay</div>
                  <div style={{ fontSize:13, color:"#374151" }}>
                    Pay via <strong>M-Pesa, bank transfer, or cash</strong> before <strong style={{ color: isOverdue ? "#dc2626" : "#374151" }}>{fmtDate(inv.dueAt)}</strong>.
                    {inv.business.phone && <> Contact <strong>{inv.business.name}</strong> at <strong>{inv.business.phone}</strong> for payment details.</>}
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
          <div style={{ padding:"14px 32px", borderTop:"1px solid #f0f4f8", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
            <div style={{ fontSize:12, color:"#9ca3af" }}>
              Generated by <strong>InvoiceFlow Kenya</strong> — invoiceflow.co.ke
            </div>
            {isPaid && <span style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:20, padding:"3px 12px", fontSize:12, fontWeight:800 }}>✓ PAYMENT RECEIVED</span>}
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </div>
  );
}
