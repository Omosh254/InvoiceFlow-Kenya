"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ReceiptModal from "@/components/invoices/ReceiptModal";
import { invoicesApi } from "@/lib/api";
import { fmtKES, fmtDate } from "@/lib/utils";
import toast from "react-hot-toast";

export default function PaymentsPage() {
  const [payments,  setPayments]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState("");
  const [receiptId, setReceiptId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await invoicesApi.list({ status:"paid", limit:200 });
      setPayments(res.data.data || []);
    } catch { toast.error("Failed to load payments"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = payments.filter(p =>
    !search ||
    p.invoiceNumber?.toLowerCase().includes(search.toLowerCase()) ||
    p.client?.name?.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = payments.reduce((s, p) => s + parseFloat(p.total || 0), 0);
  const thisMonth    = payments.filter(p => p.paidAt && p.paidAt.slice(0,7) === new Date().toISOString().slice(0,7));
  const monthRevenue = thisMonth.reduce((s, p) => s + parseFloat(p.total || 0), 0);

  return (
    <AppLayout title="Payments" unpaidCount={0}>
      {/* Summary cards */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:28 }}>
        <SumCard icon="💰" label="Total Revenue" value={fmtKES(totalRevenue)} sub={`${payments.length} paid invoices`} color="#16a34a" bg="#f0fdf4" />
        <SumCard icon="📅" label="This Month"    value={fmtKES(monthRevenue)} sub={`${thisMonth.length} payments`}     color="#0284c7" bg="#eff6ff" />
        <SumCard icon="📊" label="Avg Payment"   value={payments.length ? fmtKES(totalRevenue / payments.length) : "KES 0"} sub="per invoice" color="#7c3aed" bg="#faf5ff" />
      </div>

      {/* Search + table */}
      <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 22px", borderBottom:"1px solid #f0f4f8" }}>
          <div>
            <div style={{ fontFamily:"Playfair Display,serif", fontSize:16, fontWeight:800, color:"#0d1117" }}>Payment History</div>
            <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>All manually marked-as-paid invoices</div>
          </div>
          <div style={{ position:"relative" }}>
            <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:"#9ca3af" }}>🔍</span>
            <input placeholder="Search payments..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ background:"#f9fafb", border:"1px solid #e5eaf0", borderRadius:9, padding:"8px 12px 8px 32px", fontSize:13, outline:"none", width:220 }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ display:"flex", justifyContent:"center", padding:64 }}>
            <div style={{ width:32, height:32, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding:"72px 24px", textAlign:"center" }}>
            <div style={{ fontSize:48, marginBottom:12, opacity:0.3 }}>💳</div>
            <div style={{ fontWeight:700, fontSize:15, color:"#374151", marginBottom:6 }}>
              {payments.length === 0 ? "No payments recorded yet" : "No matching payments"}
            </div>
            <div style={{ fontSize:13, color:"#6b7280" }}>
              {payments.length === 0
                ? "Mark invoices as paid from the Invoices page to track your revenue here."
                : "Try a different search term."}
            </div>
          </div>
        ) : (
          <>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8" }}>
                  {["Invoice #","Client","Amount","Issued","Paid On","Receipt"].map(h => (
                    <th key={h} style={{ padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} style={{ borderBottom:"1px solid #f7f8fb" }}
                    onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                    onMouseLeave={e => e.currentTarget.style.background=""}
                  >
                    <td style={td}><span style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{p.invoiceNumber}</span></td>
                    <td style={td}>
                      <div style={{ fontWeight:600, color:"#111827" }}>{p.client?.name}</div>
                      {p.client?.email && <div style={{ fontSize:11, color:"#9ca3af" }}>{p.client.email}</div>}
                    </td>
                    <td style={td}><span style={{ fontWeight:700, fontSize:15, color:"#16a34a" }}>{fmtKES(p.total)}</span></td>
                    <td style={{ ...td, color:"#6b7280" }}>{fmtDate(p.issuedAt)}</td>
                    <td style={td}>
                      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                        <span style={{ width:7, height:7, background:"#16a34a", borderRadius:"50%", display:"inline-block" }} />
                        <span style={{ color:"#374151", fontWeight:500 }}>{p.paidAt ? fmtDate(p.paidAt) : "—"}</span>
                      </div>
                    </td>
                    <td style={td}>
                      <button onClick={() => setReceiptId(p.id)}
                        style={{ display:"flex", alignItems:"center", gap:6, background:"#f0fdf4", border:"1.5px solid #86efac", color:"#15803d", borderRadius:8, padding:"6px 13px", fontSize:12, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                        🧾 Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ padding:"10px 20px", borderTop:"1px solid #f0f4f8", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ fontSize:12, color:"#9ca3af" }}>{filtered.length} payment{filtered.length !== 1 ? "s" : ""}</span>
              <span style={{ fontSize:13, fontWeight:700, color:"#16a34a" }}>Total: {fmtKES(filtered.reduce((s,p) => s + parseFloat(p.total||0), 0))}</span>
            </div>
          </>
        )}
      </div>
      {receiptId && <ReceiptModal invoiceId={receiptId} onClose={() => setReceiptId(null)} />}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </AppLayout>
  );
}

function SumCard({ icon, label, value, sub, color, bg }) {
  return (
    <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", padding:22, boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
      <div style={{ width:40, height:40, background:bg, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, marginBottom:14 }}>{icon}</div>
      <div style={{ fontSize:12, fontWeight:600, color:"#6b7280", marginBottom:4 }}>{label}</div>
      <div style={{ fontFamily:"Playfair Display,serif", fontSize:24, fontWeight:900, color, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:"#9ca3af", marginTop:6 }}>{sub}</div>}
    </div>
  );
}

const td = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
