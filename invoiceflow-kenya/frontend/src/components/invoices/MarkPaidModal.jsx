"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { invoicesApi } from "@/lib/api";
import { fmtKES } from "@/lib/utils";

const METHODS = [
  { value:"mpesa",    label:"📱 M-Pesa" },
  { value:"bank",     label:"🏦 Bank Transfer" },
  { value:"cash",     label:"💵 Cash" },
  { value:"cheque",   label:"📝 Cheque" },
  { value:"other",    label:"🔄 Other" },
];

export default function MarkPaidModal({ invoice, onClose, onDone }) {
  const [method, setMethod] = useState("mpesa");
  const [ref,    setRef]    = useState("");
  const [busy,   setBusy]   = useState(false);

  if (!invoice) return null;

  const confirm = async () => {
    setBusy(true);
    try {
      await invoicesApi.markPaid(invoice.id, {
        paymentMethod: method,
        paymentNote:   ref.trim() || null,
      });
      toast.success("Invoice marked as paid ✓");
      onDone();
      onClose();
    } catch (e) {
      toast.error(e?.error || "Could not mark as paid");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", zIndex:2000, backdropFilter:"blur(2px)" }} />
      <div style={{
        position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)",
        background:"#fff", borderRadius:18, boxShadow:"0 20px 60px rgba(0,0,0,0.2)",
        zIndex:2001, width:"min(440px,94vw)", padding:28,
      }}>
        <div style={{ fontFamily:"Playfair Display,serif", fontSize:18, fontWeight:800, color:"#0d1117", marginBottom:4 }}>
          Record Payment
        </div>
        <div style={{ fontSize:13, color:"#6b7280", marginBottom:22 }}>
          {invoice.invoiceNumber} · <strong style={{ color:"#16a34a" }}>{fmtKES(invoice.total)}</strong>
          {" · "}{invoice.client?.name}
        </div>

        {/* Payment method */}
        <div style={{ marginBottom:16 }}>
          <label style={{ fontSize:12, fontWeight:700, color:"#374151", display:"block", marginBottom:8 }}>
            How did they pay? *
          </label>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            {METHODS.map(m => (
              <button key={m.value} onClick={() => setMethod(m.value)}
                style={{
                  padding:"10px 14px", borderRadius:9, fontSize:13, fontWeight:600,
                  cursor:"pointer", textAlign:"left", transition:"all 0.12s",
                  border: method === m.value ? "2px solid #16a34a" : "1.5px solid #e5e7eb",
                  background: method === m.value ? "#f0fdf4" : "#f9fafb",
                  color: method === m.value ? "#15803d" : "#374151",
                }}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reference */}
        <div style={{ marginBottom:24 }}>
          <label style={{ fontSize:12, fontWeight:700, color:"#374151", display:"block", marginBottom:6 }}>
            {method === "mpesa" ? "M-Pesa Transaction Code" : method === "bank" ? "Bank Reference / Account" : "Reference / Note"}
            <span style={{ fontWeight:400, color:"#9ca3af", marginLeft:4 }}>(optional)</span>
          </label>
          <input
            value={ref}
            onChange={e => setRef(e.target.value)}
            placeholder={method === "mpesa" ? "e.g. QGH3X2A1B0" : method === "bank" ? "e.g. TRN-123456" : ""}
            style={{ width:"100%", border:"1.5px solid #e5e7eb", borderRadius:9, padding:"10px 13px", fontSize:13, outline:"none", fontFamily:"Outfit,sans-serif", boxSizing:"border-box" }}
            onFocus={e => e.target.style.borderColor="#16a34a"}
            onBlur={e => e.target.style.borderColor="#e5e7eb"}
          />
        </div>

        {/* Actions */}
        <div style={{ display:"flex", gap:10 }}>
          <button onClick={onClose} style={{ flex:1, padding:"10px", border:"1.5px solid #e5e7eb", borderRadius:9, background:"#f9fafb", color:"#6b7280", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            Cancel
          </button>
          <button onClick={confirm} disabled={busy}
            style={{ flex:2, padding:"10px", border:"none", borderRadius:9, background:"linear-gradient(135deg,#16a34a,#22c55e)", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer", opacity:busy?0.7:1 }}>
            {busy ? "Saving…" : "✓ Confirm Payment"}
          </button>
        </div>
      </div>
    </>
  );
}
