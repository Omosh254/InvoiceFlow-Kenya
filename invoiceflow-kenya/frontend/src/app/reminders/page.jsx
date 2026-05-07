"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { invoicesApi, remindersApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import toast from "react-hot-toast";

export default function RemindersPage() {
  const [unpaid,    setUnpaid]    = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [sending,   setSending]   = useState({});
  const [sentLog,   setSentLog]   = useState([]);
  const [tab,       setTab]       = useState("send");

  const load = async () => {
    setLoading(true);
    try {
      const [invRes, remRes] = await Promise.all([
        invoicesApi.list({ status:"unpaid", limit:100 }),
        remindersApi.list({ limit:50 }).catch(() => ({ data: { data: [] } })),
      ]);
      const today = new Date().toISOString().slice(0,10);
      const data  = invRes.data.data || [];
      setUnpaid(data.sort((a,b) => (a.dueAt < b.dueAt ? -1 : 1)));
      setReminders(remRes.data.data || []);
    } catch { toast.error("Failed to load reminders"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const sendReminder = async (inv, channel = "email") => {
    if (!inv.client?.email && channel === "email") {
      return toast.error("This client has no email address");
    }
    setSending(s => ({ ...s, [inv.id]: true }));
    try {
      await remindersApi.send({ invoiceId: inv.id, channel });
      toast.success(`Reminder sent to ${inv.client?.name} ✓`);
      setSentLog(l => [{ ...inv, sentAt: new Date().toISOString(), channel }, ...l]);
    } catch (e) {
      toast.error(e?.error || "Could not send reminder — check SMTP settings");
    } finally {
      setSending(s => ({ ...s, [inv.id]: false }));
    }
  };

  const sendAll = async () => {
    const overdue = unpaid.filter(i => isOverdue(i.dueAt, i.status) && i.client?.email);
    if (!overdue.length) return toast.error("No overdue invoices with email addresses");
    if (!confirm(`Send reminders to ${overdue.length} clients?`)) return;
    for (const inv of overdue) await sendReminder(inv, "email");
  };

  const today = new Date().toISOString().slice(0,10);
  const overdue = unpaid.filter(i => i.dueAt < today);
  const upcoming = unpaid.filter(i => i.dueAt >= today);

  return (
    <AppLayout title="Reminders" unpaidCount={unpaid.length}>
      {/* Header stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:28 }}>
        <SumCard icon="🚨" label="Overdue" value={overdue.length} sub="past due date" color="#dc2626" bg="#fef2f2" />
        <SumCard icon="⏳" label="Upcoming Unpaid" value={upcoming.length} sub="due soon" color="#d97706" bg="#fffbeb" />
        <SumCard icon="📧" label="Reminders Sent" value={reminders.length || sentLog.length} sub="all time" color="#0284c7" bg="#eff6ff" />
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", background:"#fff", border:"1px solid #e5eaf0", borderRadius:10, padding:4, gap:2, marginBottom:20, width:"fit-content" }}>
        {[["send","📤 Send Reminders"],["log","📋 Reminder Log"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            padding:"7px 18px", borderRadius:7, fontSize:13, fontWeight:600, cursor:"pointer", border:"none",
            background: tab===key ? "#16a34a" : "transparent",
            color: tab===key ? "#fff" : "#6b7280",
            transition:"all 0.15s",
          }}>{label}</button>
        ))}
      </div>

      {tab === "send" ? (
        <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 22px", borderBottom:"1px solid #f0f4f8" }}>
            <div>
              <div style={{ fontFamily:"Playfair Display,serif", fontSize:16, fontWeight:800, color:"#0d1117" }}>Unpaid Invoices</div>
              <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>Send email reminders to clients with outstanding balances</div>
            </div>
            {overdue.length > 0 && (
              <button onClick={sendAll} style={{ background:"#fef2f2", border:"1.5px solid #fca5a5", color:"#dc2626", borderRadius:9, padding:"8px 16px", fontSize:13, fontWeight:700, cursor:"pointer" }}>
                🚨 Send All Overdue ({overdue.length})
              </button>
            )}
          </div>

          {loading ? (
            <div style={{ display:"flex", justifyContent:"center", padding:64 }}>
              <div style={{ width:32, height:32, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
            </div>
          ) : unpaid.length === 0 ? (
            <div style={{ padding:"72px 24px", textAlign:"center" }}>
              <div style={{ fontSize:48, marginBottom:12 }}>🎉</div>
              <div style={{ fontWeight:700, fontSize:16, color:"#374151", marginBottom:6 }}>No unpaid invoices!</div>
              <div style={{ fontSize:13, color:"#6b7280" }}>All your invoices have been paid. Great job!</div>
            </div>
          ) : (
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8" }}>
                  {["Invoice #","Client","Amount","Due Date","Status","Send Reminder"].map(h => (
                    <th key={h} style={{ padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {unpaid.map(inv => {
                  const ovd = isOverdue(inv.dueAt, inv.status);
                  const sent = sentLog.some(s => s.id === inv.id);
                  return (
                    <tr key={inv.id} style={{ borderBottom:"1px solid #f7f8fb", background: ovd ? "#fffef5" : "" }}
                      onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                      onMouseLeave={e => e.currentTarget.style.background= ovd ? "#fffef5" : ""}
                    >
                      <td style={td}><span style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{inv.invoiceNumber}</span></td>
                      <td style={td}>
                        <div style={{ fontWeight:600, color:"#111827" }}>{inv.client?.name}</div>
                        <div style={{ fontSize:11, color: inv.client?.email ? "#9ca3af" : "#dc2626" }}>
                          {inv.client?.email || "⚠ No email on file"}
                        </div>
                      </td>
                      <td style={td}><span style={{ fontWeight:700 }}>{fmtKES(inv.total)}</span></td>
                      <td style={{ ...td, color: ovd ? "#dc2626" : "#6b7280", fontWeight: ovd ? 700 : 400 }}>
                        {fmtDate(inv.dueAt)}
                        {ovd && <div style={{ fontSize:10, background:"#fef2f2", color:"#dc2626", borderRadius:4, padding:"1px 6px", display:"inline-block", marginTop:3, fontWeight:700 }}>OVERDUE</div>}
                      </td>
                      <td style={td}>
                        {sent
                          ? <span style={{ background:"#f0fdf4", border:"1px solid #86efac", color:"#16a34a", borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700 }}>Sent ✓</span>
                          : <span style={{ background:"#fffbeb", border:"1px solid #fde68a", color:"#d97706", borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700 }}>Pending</span>
                        }
                      </td>
                      <td style={td}>
                        <div style={{ display:"flex", gap:6 }}>
                          <button
                            onClick={() => sendReminder(inv, "email")}
                            disabled={sending[inv.id] || !inv.client?.email}
                            style={{
                              background: inv.client?.email ? "#eff6ff" : "#f9fafb",
                              border:`1.5px solid ${inv.client?.email ? "#93c5fd" : "#e5e7eb"}`,
                              color: inv.client?.email ? "#1d4ed8" : "#9ca3af",
                              borderRadius:7, padding:"6px 14px", fontSize:12, fontWeight:600, cursor: inv.client?.email ? "pointer" : "not-allowed",
                              opacity: sending[inv.id] ? 0.6 : 1,
                              whiteSpace:"nowrap",
                            }}
                          >
                            {sending[inv.id] ? "Sending..." : "📧 Email"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        /* Reminder Log */
        <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
          <div style={{ padding:"16px 22px", borderBottom:"1px solid #f0f4f8" }}>
            <div style={{ fontFamily:"Playfair Display,serif", fontSize:16, fontWeight:800, color:"#0d1117" }}>Reminder History</div>
            <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>All reminders sent from this session and previously</div>
          </div>
          {reminders.length === 0 && sentLog.length === 0 ? (
            <div style={{ padding:"72px 24px", textAlign:"center" }}>
              <div style={{ fontSize:48, marginBottom:12, opacity:0.3 }}>📬</div>
              <div style={{ fontWeight:700, fontSize:15, color:"#374151" }}>No reminders sent yet</div>
              <div style={{ fontSize:13, color:"#6b7280", marginTop:6 }}>Send your first reminder from the Send Reminders tab</div>
            </div>
          ) : (
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8" }}>
                  {["Channel","Message / Invoice","Status","Sent At"].map(h => (
                    <th key={h} style={{ padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...sentLog.map(s => ({ channel:s.channel||"email", message:`Invoice ${s.invoiceNumber} — ${fmtKES(s.total)}`, status:"sent", sent_at:s.sentAt })), ...reminders].map((r, i) => (
                  <tr key={i} style={{ borderBottom:"1px solid #f7f8fb" }}
                    onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                    onMouseLeave={e => e.currentTarget.style.background=""}
                  >
                    <td style={td}>
                      <span style={{ background:"#eff6ff", color:"#1d4ed8", border:"1px solid #bfdbfe", borderRadius:6, padding:"3px 10px", fontSize:11, fontWeight:700, textTransform:"capitalize" }}>
                        {r.channel === "email" ? "📧 Email" : r.channel === "sms" ? "📱 SMS" : r.channel === "whatsapp" ? "💬 WhatsApp" : r.channel}
                      </span>
                    </td>
                    <td style={{ ...td, color:"#374151", maxWidth:300 }}>{r.message?.slice(0,80) || "—"}</td>
                    <td style={td}>
                      {r.status === "sent"
                        ? <span style={{ background:"#f0fdf4", color:"#16a34a", border:"1px solid #86efac", borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700 }}>Sent ✓</span>
                        : <span style={{ background:"#fef2f2", color:"#dc2626", border:"1px solid #fca5a5", borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700 }}>Failed</span>
                      }
                    </td>
                    <td style={{ ...td, color:"#6b7280" }}>{fmtDate(r.sent_at || r.sentAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </AppLayout>
  );
}

function SumCard({ icon, label, value, sub, color, bg }) {
  return (
    <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", padding:22, boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
      <div style={{ width:40, height:40, background:bg, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, marginBottom:14 }}>{icon}</div>
      <div style={{ fontSize:12, fontWeight:600, color:"#6b7280", marginBottom:4 }}>{label}</div>
      <div style={{ fontFamily:"Playfair Display,serif", fontSize:28, fontWeight:900, color, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:"#9ca3af", marginTop:6 }}>{sub}</div>}
    </div>
  );
}

const td = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
