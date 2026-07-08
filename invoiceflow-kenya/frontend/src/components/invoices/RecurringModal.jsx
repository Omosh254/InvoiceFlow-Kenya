"use client";
import { useState, useEffect } from "react";
import { clientsApi, recurringApi } from "@/lib/api";
import { today, addDays } from "@/lib/utils";
import toast from "react-hot-toast";

const FREQ = [
  { value:"weekly",    label:"Weekly",    icon:"📅" },
  { value:"monthly",   label:"Monthly",   icon:"🗓" },
  { value:"quarterly", label:"Quarterly", icon:"📆" },
  { value:"yearly",    label:"Yearly",    icon:"🔁" },
];

export default function RecurringModal({ onClose, onSaved, existing }) {
  const [clients,  setClients]  = useState([]);
  const [clientId, setClientId] = useState(existing?.client?.id || "");
  const [label,    setLabel]    = useState(existing?.label || "");
  const [freq,     setFreq]     = useState(existing?.frequency || "monthly");
  const [nextDue,  setNextDue]  = useState(existing?.nextDue?.slice(0,10) || addDays(today(), 30));
  const [dueDays,  setDueDays]  = useState(existing?.dueDays ?? 14);
  const [taxRate,  setTaxRate]  = useState(existing?.taxRate ?? 16);
  const [notes,    setNotes]    = useState(existing?.notes || "");
  const [items,    setItems]    = useState(
    existing?.items?.length ? existing.items : [{ description:"", quantity:1, unitPrice:"" }]
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    clientsApi.list({ limit:200 }).then(r => setClients(r.data.data || [])).catch(() => {});
  }, []);

  const addItem = () => setItems(p => [...p, { description:"", quantity:1, unitPrice:"" }]);
  const removeItem = (i) => setItems(p => p.filter((_,j) => j !== i));
  const setItemField = (i, field, val) => setItems(p => p.map((it,j) => j === i ? { ...it, [field]: val } : it));

  const totalAmt = items.reduce((s, it) => {
    const sub = (parseFloat(it.unitPrice)||0) * (parseFloat(it.quantity)||0);
    return s + sub;
  }, 0);
  const vatAmt = totalAmt * (parseFloat(taxRate)||0) / 100;

  const save = async () => {
    if (!clientId) return toast.error("Please select a client");
    if (!label.trim()) return toast.error("Please enter a schedule label");
    if (!items.some(it => it.description && it.unitPrice)) return toast.error("Add at least one line item");

    setBusy(true);
    try {
      const payload = { clientId, label, items, taxRate: parseFloat(taxRate)||0, frequency: freq, dueDays: parseInt(dueDays)||14, nextDue, notes };
      if (existing) {
        await recurringApi.update(existing.id, payload);
        toast.success("Recurring schedule updated ✓");
      } else {
        await recurringApi.create(payload);
        toast.success("Recurring schedule created ✓");
      }
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e?.error || "Could not save schedule");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:2000, backdropFilter:"blur(3px)" }} />
      <div style={{
        position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)",
        background:"#fff", borderRadius:20, boxShadow:"0 24px 80px rgba(0,0,0,0.25)",
        zIndex:2001, width:"min(600px,96vw)", maxHeight:"90vh", overflow:"hidden",
        display:"flex", flexDirection:"column",
      }}>
        {/* Header */}
        <div style={{ padding:"20px 26px 16px", borderBottom:"1px solid #f0f4f8" }}>
          <div style={{ fontFamily:"Playfair Display,serif", fontSize:18, fontWeight:800, color:"#0d1117" }}>
            🔁 {existing ? "Edit" : "New"} Recurring Invoice
          </div>
          <div style={{ fontSize:12, color:"#9ca3af", marginTop:3 }}>
            Automatically creates a new invoice on schedule
          </div>
        </div>

        {/* Body */}
        <div style={{ overflowY:"auto", padding:"20px 26px", flex:1, display:"flex", flexDirection:"column", gap:18 }}>
          {/* Client */}
          <div>
            <label style={labelStyle}>Client *</label>
            <select value={clientId} onChange={e => setClientId(e.target.value)} style={inputStyle}>
              <option value="">— Select a client —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* Label */}
          <div>
            <label style={labelStyle}>Schedule Label *</label>
            <input value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Monthly retainer — Web maintenance"
              style={inputStyle} />
          </div>

          {/* Frequency */}
          <div>
            <label style={labelStyle}>Frequency *</label>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8, marginTop:6 }}>
              {FREQ.map(f => (
                <button key={f.value} onClick={() => setFreq(f.value)}
                  style={{ padding:"10px 8px", borderRadius:9, fontSize:12, fontWeight:600, cursor:"pointer", textAlign:"center",
                    border: freq === f.value ? "2px solid #16a34a" : "1.5px solid #e5e7eb",
                    background: freq === f.value ? "#f0fdf4" : "#f9fafb",
                    color: freq === f.value ? "#15803d" : "#374151" }}>
                  <div style={{ fontSize:18 }}>{f.icon}</div>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dates */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div>
              <label style={labelStyle}>First Invoice Date *</label>
              <input type="date" value={nextDue} onChange={e => setNextDue(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Payment Due (days after issue)</label>
              <input type="number" min="1" max="90" value={dueDays} onChange={e => setDueDays(e.target.value)} style={inputStyle} />
            </div>
          </div>

          {/* Line items */}
          <div>
            <label style={labelStyle}>Line Items *</label>
            {items.map((it, i) => (
              <div key={i} style={{ display:"grid", gridTemplateColumns:"1fr 70px 110px 28px", gap:8, marginBottom:8, alignItems:"center" }}>
                <input placeholder="Description" value={it.description} onChange={e => setItemField(i,"description",e.target.value)} style={inputStyle} />
                <input type="number" min="1" placeholder="Qty" value={it.quantity} onChange={e => setItemField(i,"quantity",e.target.value)} style={{ ...inputStyle, textAlign:"center" }} />
                <input type="number" min="0" placeholder="Unit price" value={it.unitPrice} onChange={e => setItemField(i,"unitPrice",e.target.value)} style={{ ...inputStyle, textAlign:"right" }} />
                <button onClick={() => removeItem(i)} disabled={items.length===1}
                  style={{ background:"none", border:"none", color:"#dc2626", fontSize:16, cursor:"pointer", opacity:items.length===1?0.3:1, padding:0 }}>✕</button>
              </div>
            ))}
            <button onClick={addItem} style={{ fontSize:12, color:"#16a34a", background:"none", border:"1.5px dashed #86efac", borderRadius:7, padding:"7px 14px", cursor:"pointer", fontWeight:600 }}>
              + Add line item
            </button>
          </div>

          {/* VAT + totals */}
          <div style={{ display:"grid", gridTemplateColumns:"120px 1fr", gap:14, alignItems:"start" }}>
            <div>
              <label style={labelStyle}>VAT Rate (%)</label>
              <input type="number" min="0" max="100" value={taxRate} onChange={e => setTaxRate(e.target.value)} style={inputStyle} />
            </div>
            <div style={{ background:"#f9fafb", borderRadius:10, padding:"12px 16px", marginTop:20, fontSize:13 }}>
              <div style={{ display:"flex", justifyContent:"space-between", color:"#6b7280" }}>
                <span>Subtotal</span><span>KES {totalAmt.toLocaleString()}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", color:"#6b7280", margin:"4px 0" }}>
                <span>VAT ({taxRate}%)</span><span>KES {vatAmt.toLocaleString()}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", fontWeight:800, color:"#16a34a", borderTop:"1px solid #e5e7eb", paddingTop:6, marginTop:4 }}>
                <span>Total / invoice</span><span>KES {(totalAmt + vatAmt).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label style={labelStyle}>Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              placeholder="e.g. Monthly website maintenance retainer" style={{ ...inputStyle, resize:"vertical" }} />
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding:"14px 26px", borderTop:"1px solid #f0f4f8", display:"flex", gap:10 }}>
          <button onClick={onClose} style={{ flex:1, padding:"10px", border:"1.5px solid #e5e7eb", borderRadius:9, background:"#f9fafb", color:"#6b7280", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            Cancel
          </button>
          <button onClick={save} disabled={busy}
            style={{ flex:2, padding:"10px", border:"none", borderRadius:9, background:"linear-gradient(135deg,#16a34a,#22c55e)", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer", opacity:busy?0.7:1 }}>
            {busy ? "Saving…" : (existing ? "💾 Save Changes" : "🔁 Create Schedule")}
          </button>
        </div>
      </div>
    </>
  );
}

const labelStyle = { fontSize:12, fontWeight:700, color:"#374151", display:"block", marginBottom:6 };
const inputStyle  = { width:"100%", border:"1.5px solid #e5e7eb", borderRadius:9, padding:"9px 12px", fontSize:13, outline:"none", fontFamily:"Outfit,sans-serif", boxSizing:"border-box", background:"#fff" };
