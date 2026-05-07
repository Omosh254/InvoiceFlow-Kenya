"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import InvoiceModal from "@/components/invoices/InvoiceModal";
import { Badge, PageLoader } from "@/components/ui";
import { dashboardApi, invoicesApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";

export default function DashboardPage() {
  const { user }  = useAuth();
  const router    = useRouter();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);

  const load = async () => {
    try {
      const res = await dashboardApi.get();
      setData(res.data.data);
    } catch { toast.error("Failed to load dashboard"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleMarkPaid = async (id) => {
    try { await invoicesApi.markPaid(id); toast.success("Invoice marked as paid ✓"); load(); }
    catch (e) { toast.error(e?.error || "Failed"); }
  };

  if (loading) return <PageLoader />;

  const stats = data?.stats || {};
  const unpaid = stats.unpaidCount || 0;
  const overdue = data?.overdueInvoices?.length || 0;

  if (data?.isFirstRun) {
    return (
      <AppLayout title="Dashboard" unpaidCount={0}
        actions={<Btn onClick={() => setModal(true)}>＋ New Invoice</Btn>}
      >
        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:400 }}>
          <div style={{ textAlign:"center", maxWidth:520 }}>
            <div style={{ width:80, height:80, background:"linear-gradient(135deg,#16a34a,#22c55e)", borderRadius:24, display:"flex", alignItems:"center", justifyContent:"center", fontSize:40, margin:"0 auto 24px" }}>🧾</div>
            <h2 style={{ fontFamily:"Playfair Display,serif", fontSize:30, fontWeight:900, marginBottom:10, color:"#0d1117" }}>Welcome, {user?.name?.split(" ")[0]}!</h2>
            <p style={{ fontSize:15, color:"#4a5568", marginBottom:32, lineHeight:1.7 }}>
              Your dashboard will track revenue and payments once you create your first invoice. It only takes 60 seconds.
            </p>
            <div style={{ display:"flex", gap:12, justifyContent:"center", marginBottom:32, flexWrap:"wrap" }}>
              {[["1", "Add a client"], ["2", "Create invoice"], ["3", "Track payment"]].map(([n, s]) => (
                <div key={n} style={{ display:"flex", alignItems:"center", gap:8, background:"#fff", border:"1px solid #e5eaf0", borderRadius:10, padding:"10px 16px", fontSize:13 }}>
                  <div style={{ width:22, height:22, background:"#16a34a", color:"#fff", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, flexShrink:0 }}>{n}</div>
                  <span style={{ color:"#374151", fontWeight:500 }}>{s}</span>
                </div>
              ))}
            </div>
            <Btn size="lg" onClick={() => setModal(true)}>Create Your First Invoice →</Btn>
          </div>
        </div>
        <InvoiceModal open={modal} onClose={() => setModal(false)} onCreated={load} />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Dashboard" unpaidCount={unpaid}
      actions={<Btn onClick={() => setModal(true)}>＋ New Invoice</Btn>}
    >
      {/* Overdue alert */}
      {overdue > 0 && (
        <div style={{ background:"#fef2f2", border:"1px solid #fecaca", borderRadius:12, padding:"12px 18px", marginBottom:22, display:"flex", alignItems:"center", gap:12 }}>
          <span style={{ fontSize:18 }}>🚨</span>
          <div>
            <span style={{ fontWeight:700, color:"#b91c1c" }}>{overdue} overdue invoice{overdue > 1 ? "s" : ""}</span>
            <span style={{ color:"#6b7280", fontSize:13, marginLeft:6 }}>— Send reminders to collect faster</span>
          </div>
          <button onClick={() => router.push("/reminders")} style={{ marginLeft:"auto", background:"#b91c1c", color:"#fff", border:"none", borderRadius:8, padding:"6px 14px", fontSize:12, fontWeight:600, cursor:"pointer" }}>
            Send Reminders
          </button>
        </div>
      )}

      {/* Stats Grid */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:28 }}>
        <StatCard color="#16a34a" bg="#f0fdf4" label="Total Revenue" value={fmtKES(stats.totalRevenue || 0)} sub={`${stats.paidCount || 0} invoices paid`} icon="💰" />
        <StatCard color="#d97706" bg="#fffbeb" label="Outstanding"   value={fmtKES(stats.totalOutstanding || 0)} sub={`${unpaid} unpaid`} icon="⏳" />
        <StatCard color="#dc2626" bg="#fef2f2" label="Overdue"       value={overdue} sub="need attention" icon="⚠️" />
        <StatCard color="#1d4ed8" bg="#eff6ff" label="Collection Rate" value={`${stats.collectionRate || 0}%`} sub="invoices collected" icon="📈" />
      </div>

      {/* Recent Invoices */}
      <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 22px", borderBottom:"1px solid #f0f4f8" }}>
          <div>
            <div style={{ fontFamily:"Playfair Display,serif", fontSize:16, fontWeight:800, color:"#0d1117" }}>Recent Invoices</div>
            <div style={{ fontSize:12, color:"#8896a8", marginTop:2 }}>Mark as paid when you receive payment</div>
          </div>
          <button onClick={() => router.push("/invoices")} style={{ background:"transparent", border:"1px solid #e5eaf0", borderRadius:8, padding:"6px 14px", fontSize:12, fontWeight:600, cursor:"pointer", color:"#374151" }}>
            View All →
          </button>
        </div>

        {!data?.recentInvoices?.length ? (
          <div style={{ padding:"48px 24px", textAlign:"center", color:"#8896a8" }}>
            <div style={{ fontSize:40, marginBottom:12, opacity:0.4 }}>📄</div>
            <div style={{ fontWeight:600, marginBottom:6 }}>No invoices yet</div>
            <div style={{ fontSize:13 }}>Create your first invoice to get started</div>
          </div>
        ) : (
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr style={{ background:"#f9fafb" }}>
                {["Invoice #","Client","Amount","Status","Due Date","Action"].map(h => (
                  <th key={h} style={{ padding:"10px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data?.recentInvoices || []).map((inv, i) => (
                <tr key={inv.id} style={{ borderTop:"1px solid #f0f4f8" }}
                  onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                  onMouseLeave={e => e.currentTarget.style.background=""}
                >
                  <td style={td}><span style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{inv.invoiceNumber}</span></td>
                  <td style={td}>
                    <div style={{ fontWeight:600, fontSize:13, color:"#111827" }}>{inv.clientName}</div>
                  </td>
                  <td style={td}><span style={{ fontWeight:700, fontSize:14 }}>{fmtKES(inv.totalKES)}</span></td>
                  <td style={td}><StatusBadge status={inv.status} dueAt={inv.dueAt} /></td>
                  <td style={{ ...td, color: isOverdue(inv.dueAt, inv.status) ? "#dc2626" : "#6b7280", fontSize:13 }}>{fmtDate(inv.dueAt)}</td>
                  <td style={td}>
                    {inv.status === "unpaid" && (
                      <button onClick={() => handleMarkPaid(inv.id)} style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:7, padding:"5px 12px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
                        ✓ Mark Paid
                      </button>
                    )}
                    {inv.status === "paid" && <span style={{ fontSize:12, color:"#16a34a", fontWeight:600 }}>Paid ✓</span>}
                    {inv.status === "cancelled" && <span style={{ fontSize:12, color:"#9ca3af" }}>Cancelled</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <InvoiceModal open={modal} onClose={() => setModal(false)} onCreated={load} />
    </AppLayout>
  );
}

function StatCard({ color, bg, label, value, sub, icon }) {
  return (
    <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", padding:22, boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
      <div style={{ width:40, height:40, background:bg, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, marginBottom:14 }}>{icon}</div>
      <div style={{ fontSize:12, fontWeight:600, color:"#6b7280", marginBottom:4 }}>{label}</div>
      <div style={{ fontFamily:"Playfair Display,serif", fontSize:26, fontWeight:900, color, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:"#9ca3af", marginTop:6 }}>{sub}</div>}
    </div>
  );
}

function StatusBadge({ status, dueAt }) {
  let label = "Unpaid", bg = "#fffbeb", color = "#d97706", border = "#fde68a";
  if (status === "paid")       { label="Paid ✓";    bg="#f0fdf4"; color="#16a34a"; border="#86efac"; }
  if (status === "cancelled")  { label="Cancelled"; bg="#f9fafb"; color="#6b7280"; border="#e5e7eb"; }
  if (status === "unpaid" && dueAt < new Date().toISOString().slice(0,10)) {
    label="Overdue"; bg="#fef2f2"; color="#dc2626"; border="#fca5a5";
  }
  return <span style={{ background:bg, color, border:`1.5px solid ${border}`, borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700, whiteSpace:"nowrap" }}>{label}</span>;
}

function Btn({ children, onClick, size = "md" }) {
  const pad = size === "lg" ? "12px 28px" : "8px 18px";
  const fs  = size === "lg" ? 15 : 13;
  return (
    <button onClick={onClick} style={{ background:"linear-gradient(135deg,#16a34a,#22c55e)", color:"#fff", border:"none", borderRadius:9, padding:pad, fontSize:fs, fontWeight:700, cursor:"pointer", boxShadow:"0 2px 8px rgba(22,163,74,0.3)" }}>
      {children}
    </button>
  );
}

const td = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
