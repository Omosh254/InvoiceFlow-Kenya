// src/app/dashboard/page.jsx
"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import InvoiceModal from "@/components/invoices/InvoiceModal";
import { StatCard, Button, Badge, Empty, PageLoader } from "@/components/ui";
import { dashboardApi, invoicesApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";

export default function DashboardPage() {
  const { user }  = useAuth();
  const router    = useRouter();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [newModal, setNewModal] = useState(false);

  const load = async () => {
    try {
      const res = await dashboardApi.get();
      setData(res.data.data);
    } catch {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleMarkPaid = async (id) => {
    try {
      await invoicesApi.markPaid(id);
      toast.success("Invoice marked as paid ✅");
      load();
    } catch (e) {
      toast.error(e?.error || "Failed to mark as paid");
    }
  };

  if (loading) return <PageLoader />;

  const unpaidCount = data?.stats?.unpaidCount || 0;

  return (
    <AppLayout
      title="Dashboard"
      unpaidCount={unpaidCount}
      actions={<Button onClick={() => setNewModal(true)} size="sm">＋ New Invoice</Button>}
    >
      {/* First-run experience */}
      {data?.isFirstRun ? (
        <div style={{ textAlign: "center", maxWidth: 520, margin: "80px auto 0", padding: "0 20px" }}>
          <div style={{ fontSize: 60, marginBottom: 20 }}>🧾</div>
          <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: 28, fontWeight: 900, marginBottom: 10 }}>
            Let's create your first invoice in under 60 seconds
          </h2>
          <p style={{ fontSize: 16, color: "#4a5568", marginBottom: 28 }}>
            Your dashboard will show revenue and payment tracking once you have invoices.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 28, flexWrap: "wrap" }}>
            {["Create invoice", "Send to client", "Track payment"].map((s, i) => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 8, background: "#f6f8fa", border: "1px solid #e1e8f0", borderRadius: 8, padding: "8px 14px", fontSize: 13, color: "#4a5568" }}>
                <div style={{ width: 20, height: 20, background: "#0d6e3f", color: "#fff", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>{i + 1}</div>
                {s}
              </div>
            ))}
          </div>
          <Button size="lg" onClick={() => setNewModal(true)}>🧾 Create Your First Invoice →</Button>
          <p style={{ fontSize: 12, color: "#8896a8", marginTop: 12 }}>Takes less than 60 seconds</p>
        </div>
      ) : (
        <>
          {/* Overdue alert */}
          {data?.overdueInvoices?.length > 0 && (
            <div style={{ background: "#fee2e2", border: "1px solid rgba(185,28,28,0.2)", borderRadius: 10, padding: "10px 16px", marginBottom: 20, display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
              <span>🚨</span>
              <span style={{ color: "#b91c1c", fontWeight: 600 }}>{data.overdueInvoices.length} overdue invoice{data.overdueInvoices.length > 1 ? "s" : ""}</span>
              <span style={{ color: "#4a5568" }}>— follow up now to collect faster</span>
            </div>
          )}

          {/* Stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
            <StatCard icon="💰" label="Total Revenue"  value={fmtKES(data?.stats?.totalRevenue || 0)}     sub={`${data?.stats?.paidCount || 0} paid`}   accent="green" />
            <StatCard icon="⏳" label="Outstanding"    value={fmtKES(data?.stats?.totalOutstanding || 0)} sub={`${unpaidCount} unpaid`}                   accent="amber" />
            <StatCard icon="🚨" label="Overdue"        value={data?.overdueInvoices?.length || 0}         sub="past due date"                             accent="red" />
            <StatCard icon="📊" label="Collection Rate" value={`${data?.stats?.collectionRate || 0}%`}   sub="of invoices collected"                     accent="blue" />
          </div>

          {/* Recent invoices */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div>
              <div style={{ fontFamily: "Playfair Display,serif", fontSize: 16, fontWeight: 700 }}>Recent Invoices</div>
              <div style={{ fontSize: 12, color: "#8896a8", marginTop: 2 }}>Click "Mark as Paid" when payment is received</div>
            </div>
            <Button size="sm" onClick={() => router.push("/invoices")}>View all →</Button>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 16, overflow: "hidden" }}>
            {data?.recentInvoices?.length === 0 ? (
              <Empty icon="📄" title="No invoices yet" description="Create your first invoice to get started" action={<Button size="sm" onClick={() => setNewModal(true)}>Create Invoice</Button>} />
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #e1e8f0" }}>
                    {["Invoice #", "Client", "Amount", "Status", "Due Date", "Action"].map(h => (
                      <th key={h} style={{ textAlign: "left", padding: "10px 18px", fontSize: 11, fontWeight: 700, color: "#8896a8", letterSpacing: "0.06em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data?.recentInvoices || []).map(inv => (
                    <tr key={inv.id} style={{ borderBottom: "1px solid rgba(225,232,240,0.5)", cursor: "pointer" }}
                      onMouseEnter={e => e.currentTarget.style.background = "#f6f8fa"}
                      onMouseLeave={e => e.currentTarget.style.background = ""}
                    >
                      <td style={tdStyle}><span style={{ fontWeight: 700, color: "#0d6e3f", fontSize: 13 }}>{inv.invoiceNumber}</span></td>
                      <td style={tdStyle}>{inv.clientName}</td>
                      <td style={tdStyle}><span style={{ fontWeight: 700 }}>{fmtKES(inv.totalKES)}</span></td>
                      <td style={tdStyle}><Badge status={inv.status} dueAt={inv.dueAt} /></td>
                      <td style={{ ...tdStyle, color: isOverdue(inv.dueAt, inv.status) ? "#b91c1c" : "#8896a8" }}>{fmtDate(inv.dueAt)}</td>
                      <td style={tdStyle}>
                        {inv.status === "unpaid" && (
                          <Button variant="success" size="sm" onClick={() => handleMarkPaid(inv.id)}>✓ Mark Paid</Button>
                        )}
                        {inv.status === "paid" && (
                          <span style={{ fontSize: 12, color: "#0d6e3f", fontWeight: 600 }}>Paid ✓</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      <InvoiceModal open={newModal} onClose={() => setNewModal(false)} onCreated={load} />
    </AppLayout>
  );
}

const tdStyle = { padding: "13px 18px", fontSize: 13.5, verticalAlign: "middle" };
