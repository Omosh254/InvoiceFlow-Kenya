"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { invoicesApi, remindersApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import toast from "react-hot-toast";

/* Normalise Kenyan phone → wa.me format */
function waPhone(phone) {
  if (!phone) return null;
  const clean = phone.replace(/[\s\-\(\)]/g, "");
  if (clean.startsWith("+"))  return clean.slice(1);
  if (clean.startsWith("07") || clean.startsWith("01")) return "254" + clean.slice(1);
  return clean;
}

function waLink(inv) {
  const phone = waPhone(inv.client?.phone);
  if (!phone) return null;
  const msg = encodeURIComponent(
    `Hello ${inv.client?.name},\n\nThis is a reminder that *Invoice ${inv.invoiceNumber}* for *${fmtKES(inv.total)}* is due on ${fmtDate(inv.dueAt)}.\n\nKindly arrange payment at your earliest convenience. Thank you! 🙏`
  );
  return `https://wa.me/${phone}?text=${msg}`;
}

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
      const data = invRes.data.data || [];
      setUnpaid(data.sort((a,b) => (a.dueAt < b.dueAt ? -1 : 1)));
      setReminders(remRes.data.data || []);
    } catch { toast.error("Failed to load reminders"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const sendEmail = async (inv) => {
    if (!inv.client?.email) return toast.error("This client has no email address on file");
    setSending(s => ({ ...s, [`${inv.id}_email`]: true }));
    try {
      await remindersApi.send({ invoiceId: inv.id, channel: "email" });
      toast.success(`📧 Email reminder sent to ${inv.client?.name}`);
      setSentLog(l => [{ ...inv, sentAt: new Date().toISOString(), channel:"email" }, ...l]);
    } catch (e) {
      toast.error(e?.error || "Could not send email — check SMTP settings in backend");
    } finally {
      setSending(s => ({ ...s, [`${inv.id}_email`]: false }));
    }
  };

  const sendWhatsApp = (inv) => {
    const link = waLink(inv);
    if (!link) return toast.error("This client has no phone number on file");
    window.open(link, "_blank");
    setSentLog(l => [{ ...inv, sentAt: new Date().toISOString(), channel:"whatsapp" }, ...l]);
    toast.success(`💬 WhatsApp opened for ${inv.client?.name}`);
  };

  const sendAll = async (channel) => {
    const targets = channel === "whatsapp"
      ? unpaid.filter(i => isOverdue(i.dueAt, i.status) && waLink(i))
      : unpaid.filter(i => isOverdue(i.dueAt, i.status) && i.client?.email);

    if (!targets.length) {
      return toast.error(
        channel === "whatsapp"
          ? "No overdue invoices with phone numbers on file"
          : "No overdue invoices with email addresses on file"
      );
    }
    if (!confirm(`Send ${channel === "whatsapp" ? "WhatsApp messages" : "email reminders"} to ${targets.length} client${targets.length > 1 ? "s" : ""}?`)) return;

    if (channel === "whatsapp") {
      // Open WhatsApp tabs sequentially (browsers may block multiple popups)
      for (const inv of targets) {
        sendWhatsApp(inv);
        await new Promise(r => setTimeout(r, 400));
      }
    } else {
      for (const inv of targets) await sendEmail(inv);
    }
  };

  const today    = new Date().toISOString().slice(0,10);
  const overdue  = unpaid.filter(i => i.dueAt < today);
  const upcoming = unpaid.filter(i => i.dueAt >= today);

  return (
    <AppLayout title="Reminders" unpaidCount={unpaid.length}>
      {/* Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:28 }}>
        <SumCard icon="🚨" label="Overdue"        value={overdue.length}  sub="past due date" color="#dc2626" bg="#fef2f2" />
        <SumCard icon="⏳" label="Upcoming Unpaid" value={upcoming.length} sub="due soon"      color="#d97706" bg="#fffbeb" />
        <SumCard icon="💬" label="Reminders Sent"  value={reminders.length + sentLog.length} sub="all time" color="#16a34a" bg="#f0fdf4" />
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", background:"#fff", border:"1px solid #e5eaf0", borderRadius:10, padding:4, gap:2, marginBottom:20, width:"fit-content" }}>
        {[["send","📤 Send Reminders"],["log","📋 Reminder Log"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            padding:"7px 18px", borderRadius:7, fontSize:13, fontWeight:600, cursor:"pointer", border:"none",
            background: tab===key ? "#16a34a" : "transparent",
            color: tab===key ? "#fff" : "#6b7280", transition:"all 0.15s",
          }}>{label}</button>
        ))}
      </div>

      {tab === "send" ? (
        <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 22px", borderBottom:"1px solid #f0f4f8", flexWrap:"wrap", gap:10 }}>
            <div>
              <div style={{ fontFamily:"Playfair Display,serif", fontSize:16, fontWeight:800, color:"#0d1117" }}>Unpaid Invoices</div>
              <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>Send reminders via Email or WhatsApp — client must have contact details saved</div>
            </div>
            {overdue.length > 0 && (
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => sendAll("email")}
                  style={{ background:"#eff6ff", border:"1.5px solid #93c5fd", color:"#1d4ed8", borderRadius:9, padding:"8px 14px", fontSize:12, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
                  📧 Email All Overdue
                </button>
                <button onClick={() => sendAll("whatsapp")}
                  style={{ background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:9, padding:"8px 14px", fontSize:12, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
                  <WAIcon /> WhatsApp All Overdue
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div style={{ display:"flex", justifyContent:"center", padding:64 }}><Spinner /></div>
          ) : unpaid.length === 0 ? (
            <div style={{ padding:"72px 24px", textAlign:"center" }}>
              <div style={{ fontSize:48, marginBottom:12 }}>🎉</div>
              <div style={{ fontWeight:700, fontSize:16, color:"#374151", marginBottom:6 }}>All invoices are paid!</div>
              <div style={{ fontSize:13, color:"#6b7280" }}>Great job keeping up with your collections.</div>
            </div>
          ) : (
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8" }}>
                  {["Invoice","Client & Contact","Amount","Due Date","Send Reminder"].map(h => (
                    <th key={h} style={{ padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {unpaid.map(inv => {
                  const ovd      = isOverdue(inv.dueAt, inv.status);
                  const sentThis = sentLog.filter(s => s.id === inv.id);
                  const wa       = waLink(inv);

                  return (
                    <tr key={inv.id} style={{ borderBottom:"1px solid #f7f8fb" }}
                      onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                      onMouseLeave={e => e.currentTarget.style.background=""}
                    >
                      <td style={td}>
                        <span style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{inv.invoiceNumber}</span>
                        {ovd && <div style={{ fontSize:10, background:"#fef2f2", color:"#dc2626", borderRadius:4, padding:"1px 6px", display:"inline-block", marginLeft:6, fontWeight:700 }}>OVERDUE</div>}
                      </td>
                      <td style={td}>
                        <div style={{ fontWeight:600, color:"#111827" }}>{inv.client?.name}</div>
                        <div style={{ display:"flex", gap:10, marginTop:3, flexWrap:"wrap" }}>
                          {inv.client?.email
                            ? <span style={{ fontSize:11, color:"#6b7280" }}>📧 {inv.client.email}</span>
                            : <span style={{ fontSize:11, color:"#dc2626" }}>⚠ No email</span>
                          }
                          {inv.client?.phone
                            ? <span style={{ fontSize:11, color:"#16a34a" }}>📱 {inv.client.phone}</span>
                            : <span style={{ fontSize:11, color:"#9ca3af" }}>No phone</span>
                          }
                        </div>
                      </td>
                      <td style={td}><span style={{ fontWeight:700 }}>{fmtKES(inv.total)}</span></td>
                      <td style={{ ...td, color: ovd ? "#dc2626" : "#6b7280", fontWeight: ovd ? 700 : 400 }}>
                        {fmtDate(inv.dueAt)}
                      </td>
                      <td style={td}>
                        <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                          {/* Email button */}
                          <button
                            onClick={() => sendEmail(inv)}
                            disabled={sending[`${inv.id}_email`] || !inv.client?.email}
                            title={inv.client?.email ? "Send email reminder" : "No email address on file"}
                            style={{
                              background: inv.client?.email ? "#eff6ff" : "#f3f4f6",
                              border:`1.5px solid ${inv.client?.email ? "#93c5fd" : "#e5e7eb"}`,
                              color: inv.client?.email ? "#1d4ed8" : "#9ca3af",
                              borderRadius:7, padding:"6px 12px", fontSize:12, fontWeight:600,
                              cursor: inv.client?.email ? "pointer" : "not-allowed",
                              opacity: sending[`${inv.id}_email`] ? 0.6 : 1,
                              whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:5,
                            }}
                          >
                            {sending[`${inv.id}_email`] ? <><Spinner sm /> Sending...</> : "📧 Email"}
                          </button>

                          {/* WhatsApp button */}
                          <button
                            onClick={() => sendWhatsApp(inv)}
                            disabled={!wa}
                            title={wa ? "Open WhatsApp with pre-filled message" : "Add a phone number to this client first"}
                            style={{
                              background: wa ? "#f0fdf4" : "#f3f4f6",
                              border:`1.5px solid ${wa ? "#86efac" : "#e5e7eb"}`,
                              color: wa ? "#15803d" : "#9ca3af",
                              borderRadius:7, padding:"6px 12px", fontSize:12, fontWeight:600,
                              cursor: wa ? "pointer" : "not-allowed",
                              whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:5,
                            }}
                          >
                            <WAIcon muted={!wa} /> WhatsApp
                          </button>

                          {/* Sent badges */}
                          {sentThis.length > 0 && (
                            <div style={{ display:"flex", gap:4 }}>
                              {sentThis.map((s, i) => (
                                <span key={i} style={{ background:"#f0fdf4", border:"1px solid #86efac", color:"#16a34a", borderRadius:20, padding:"2px 8px", fontSize:10, fontWeight:700 }}>
                                  {s.channel === "whatsapp" ? "💬" : "📧"} Sent
                                </span>
                              ))}
                            </div>
                          )}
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
            <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>All reminders sent — emails logged by server, WhatsApp logged in this session</div>
          </div>

          {reminders.length === 0 && sentLog.length === 0 ? (
            <div style={{ padding:"72px 24px", textAlign:"center" }}>
              <div style={{ fontSize:48, marginBottom:12, opacity:0.3 }}>📬</div>
              <div style={{ fontWeight:700, fontSize:15, color:"#374151" }}>No reminders sent yet</div>
              <div style={{ fontSize:13, color:"#6b7280", marginTop:6 }}>Go to the Send Reminders tab to get started</div>
            </div>
          ) : (
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8" }}>
                  {["Channel","Invoice / Client","Status","Sent At"].map(h => (
                    <th key={h} style={{ padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ...sentLog.map(s => ({
                    channel: s.channel,
                    message: `${s.invoiceNumber} — ${s.client?.name} — ${fmtKES(s.total)}`,
                    status:  "sent",
                    sent_at: s.sentAt,
                  })),
                  ...reminders,
                ].map((r, i) => (
                  <tr key={i} style={{ borderBottom:"1px solid #f7f8fb" }}
                    onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                    onMouseLeave={e => e.currentTarget.style.background=""}
                  >
                    <td style={td}>
                      <ChannelBadge channel={r.channel} />
                    </td>
                    <td style={{ ...td, color:"#374151", maxWidth:300 }}>{r.message?.slice(0,90) || "—"}</td>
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

function ChannelBadge({ channel }) {
  const map = {
    email:     { label:"📧 Email",     bg:"#eff6ff", color:"#1d4ed8", border:"#bfdbfe" },
    whatsapp:  { label:"💬 WhatsApp",  bg:"#f0fdf4", color:"#15803d", border:"#86efac" },
    sms:       { label:"📱 SMS",       bg:"#faf5ff", color:"#7c3aed", border:"#c4b5fd" },
  };
  const c = map[channel] || { label: channel, bg:"#f3f4f6", color:"#374151", border:"#e5e7eb" };
  return (
    <span style={{ background:c.bg, color:c.color, border:`1px solid ${c.border}`, borderRadius:7, padding:"4px 10px", fontSize:12, fontWeight:700 }}>
      {c.label}
    </span>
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

function WAIcon({ muted }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill={muted ? "#9ca3af" : "#22c55e"} style={{ flexShrink:0 }}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

function Spinner({ sm }) {
  const s = sm ? 12 : 32;
  const b = sm ? 2 : 3;
  return <div style={{ width:s, height:s, border:`${b}px solid #e5eaf0`, borderTopColor: sm ? "currentColor" : "#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite", flexShrink:0 }} />;
}

const td = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
