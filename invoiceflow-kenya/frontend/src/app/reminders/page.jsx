"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { invoicesApi, remindersApi } from "@/lib/api";
import { fmtKES, fmtDate, isOverdue } from "@/lib/utils";
import toast from "react-hot-toast";

function waPhone(phone) {
  if (!phone) return null;
  const c = phone.replace(/[\s\-\(\)]/g, "");
  if (c.startsWith("+"))  return c.slice(1);
  if (c.startsWith("07") || c.startsWith("01")) return "254" + c.slice(1);
  return c;
}

function waLink(inv) {
  const phone = waPhone(inv.client?.phone);
  if (!phone) return null;
  const msg = encodeURIComponent(
    `Hello ${inv.client?.name},\n\nThis is a reminder that *Invoice ${inv.invoiceNumber}* for *${fmtKES(inv.total)}* ${isOverdue(inv.dueAt, inv.status) ? "was due on " + fmtDate(inv.dueAt) + " and is now overdue" : "is due on " + fmtDate(inv.dueAt)}.\n\nKindly arrange payment at your earliest convenience. Thank you! 🙏`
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
  const [selected,  setSelected]  = useState(new Set());
  const [bulkPanel, setBulkPanel] = useState(null); // "whatsapp" | "email" | null
  const [bulkSending, setBulkSending] = useState(false);
  const [bulkFailures, setBulkFailures] = useState([]); // [{ inv, reason }]
  const [waBlocked, setWaBlocked] = useState([]); // invoices whose WhatsApp tab was popup-blocked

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
      setSelected(new Set());
    } catch { toast.error("Failed to load reminders"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const today   = new Date().toISOString().slice(0,10);
  const overdue = unpaid.filter(i => i.dueAt < today);
  const upcoming = unpaid.filter(i => i.dueAt >= today);

  /* ── Selection helpers ── */
  const toggle = (id) => setSelected(s => { const n=new Set(s); n.has(id)?n.delete(id):n.add(id); return n; });
  const selectAllOverdue = () => {
    const ids = overdue.map(i=>i.id);
    const allSelected = ids.every(id=>selected.has(id));
    if (allSelected) setSelected(s => { const n=new Set(s); ids.forEach(id=>n.delete(id)); return n; });
    else setSelected(s => { const n=new Set(s); ids.forEach(id=>n.add(id)); return n; });
  };
  const clearSelection = () => setSelected(new Set());

  const selectedInvoices = unpaid.filter(i => selected.has(i.id));
  const selectedWithWA   = selectedInvoices.filter(i => waLink(i));
  const selectedWithEmail = selectedInvoices.filter(i => i.client?.email);
  const allOverdueSelected = overdue.length > 0 && overdue.every(i => selected.has(i.id));

  /* ── Single send ── */
  const sendEmail = async (inv) => {
    if (!inv.client?.email) return toast.error("This client has no email address on file");
    setSending(s => ({ ...s, [`${inv.id}_email`]: true }));
    try {
      await remindersApi.send({ invoiceId: inv.id, channel: "email" });
      toast.success(`📧 Email sent to ${inv.client?.name}`);
      setSentLog(l => [{ ...inv, sentAt: new Date().toISOString(), channel:"email" }, ...l]);
    } catch (e) {
      toast.error(e?.error || "Could not send email — check SMTP settings");
    } finally {
      setSending(s => ({ ...s, [`${inv.id}_email`]: false }));
    }
  };

  const sendWhatsApp = (inv) => {
    const link = waLink(inv);
    if (!link) return toast.error("This client has no phone number on file");
    const win = window.open(link, "_blank");
    if (!win) return toast.error(`Popup blocked — allow popups for this site to open WhatsApp for ${inv.client?.name}`);
    setSentLog(l => [{ ...inv, sentAt: new Date().toISOString(), channel:"whatsapp" }, ...l]);
    toast.success(`💬 WhatsApp opened for ${inv.client?.name}`);
  };

  /* ── Bulk email ── */
  const runBulkEmail = async (invoices) => {
    if (!invoices.length) return;
    setBulkSending(true);
    let ok = 0;
    const failures = [];
    for (const inv of invoices) {
      if (!inv.client?.email) {
        failures.push({ inv, reason: "No email address on file for this client" });
        continue;
      }
      try {
        await remindersApi.send({ invoiceId: inv.id, channel: "email" });
        setSentLog(l => [{ ...inv, sentAt: new Date().toISOString(), channel:"email" }, ...l]);
        ok++;
      } catch (e) {
        failures.push({ inv, reason: e?.error || e?.message || "Could not send email — check SMTP settings" });
      }
    }
    setBulkFailures(failures);
    setBulkSending(false);
    if (failures.length === 0) {
      toast.success(`📧 Sent ${ok} of ${invoices.length} email reminder${ok!==1?"s":""}`);
      setBulkPanel(null);
      clearSelection();
    } else {
      if (ok > 0) toast.success(`📧 Sent ${ok} of ${invoices.length} email reminder${ok!==1?"s":""}`);
      toast.error(`${failures.length} reminder${failures.length!==1?"s":""} failed — see details below`);
    }
  };

  const doBulkEmail = () => runBulkEmail(selectedWithEmail);
  const retryFailedEmails = () => runBulkEmail(bulkFailures.map(f => f.inv));

  return (
    <AppLayout title="Reminders" unpaidCount={unpaid.length}>
      {/* Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:28 }}>
        <SumCard icon="🚨" label="Overdue"         value={overdue.length}  sub="past due date" color="#dc2626" bg="#fef2f2" />
        <SumCard icon="⏳" label="Upcoming Unpaid"  value={upcoming.length} sub="due soon"      color="#d97706" bg="#fffbeb" />
        <SumCard icon="💬" label="Reminders Sent"   value={reminders.length + sentLog.length} sub="all time" color="#16a34a" bg="#f0fdf4" />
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
          {/* Toolbar */}
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 22px", borderBottom:"1px solid #f0f4f8", flexWrap:"wrap", gap:10 }}>
            <div>
              <div style={{ fontFamily:"Playfair Display,serif", fontSize:16, fontWeight:800, color:"#0d1117" }}>Unpaid Invoices</div>
              <div style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>
                {selected.size > 0
                  ? <><strong style={{ color:"#16a34a" }}>{selected.size} selected</strong> — use the bulk actions below</>
                  : "Select invoices with checkboxes, or use Quick Select for all overdue"}
              </div>
            </div>
            {overdue.length > 0 && (
              <button onClick={selectAllOverdue}
                style={{ background: allOverdueSelected ? "#fef2f2" : "#fff7ed", border:`1.5px solid ${allOverdueSelected?"#fca5a5":"#fde68a"}`, color: allOverdueSelected ? "#dc2626" : "#d97706", borderRadius:9, padding:"8px 14px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
                {allOverdueSelected ? "✕ Deselect Overdue" : "⚡ Select All Overdue"}
              </button>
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
                  <th style={th}>
                    <input type="checkbox"
                      checked={allOverdueSelected}
                      onChange={selectAllOverdue}
                      title="Select/deselect all overdue"
                      style={{ width:15, height:15, cursor:"pointer", accentColor:"#dc2626" }}
                    />
                  </th>
                  {["Invoice","Client & Contact","Amount","Due Date","Send Reminder"].map(h => (
                    <th key={h} style={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {unpaid.map(inv => {
                  const ovd      = isOverdue(inv.dueAt, inv.status);
                  const sentThis = sentLog.filter(s => s.id === inv.id);
                  const wa       = waLink(inv);
                  const isSelected = selected.has(inv.id);

                  return (
                    <tr key={inv.id}
                      style={{ borderBottom:"1px solid #f7f8fb", background: isSelected ? "#f0fdf4" : "" }}
                      onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background="#fafbfc"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = isSelected ? "#f0fdf4" : ""; }}
                    >
                      <td style={{ ...tdCell, width:40 }}>
                        <input type="checkbox"
                          checked={isSelected}
                          onChange={() => toggle(inv.id)}
                          style={{ width:15, height:15, cursor:"pointer", accentColor:"#16a34a" }}
                        />
                      </td>
                      <td style={tdCell}>
                        <span style={{ fontWeight:700, color:"#16a34a", fontSize:13 }}>{inv.invoiceNumber}</span>
                        {ovd && <span style={{ fontSize:10, background:"#fef2f2", color:"#dc2626", borderRadius:4, padding:"1px 6px", display:"inline-block", marginLeft:6, fontWeight:700 }}>OVERDUE</span>}
                      </td>
                      <td style={tdCell}>
                        <div style={{ fontWeight:600, color:"#111827" }}>{inv.client?.name}</div>
                        <div style={{ display:"flex", gap:10, marginTop:3, flexWrap:"wrap" }}>
                          {inv.client?.email
                            ? <span style={{ fontSize:11, color:"#6b7280" }}>📧 {inv.client.email}</span>
                            : <span style={{ fontSize:11, color:"#dc2626" }}>⚠ No email</span>}
                          {inv.client?.phone
                            ? <span style={{ fontSize:11, color:"#16a34a" }}>📱 {inv.client.phone}</span>
                            : <span style={{ fontSize:11, color:"#9ca3af" }}>No phone</span>}
                        </div>
                      </td>
                      <td style={tdCell}><span style={{ fontWeight:700 }}>{fmtKES(inv.total)}</span></td>
                      <td style={{ ...tdCell, color: ovd ? "#dc2626" : "#6b7280", fontWeight: ovd ? 700 : 400 }}>
                        {fmtDate(inv.dueAt)}
                        {ovd && <div style={{ fontSize:10, color:"#dc2626", marginTop:1 }}>
                          {Math.floor((Date.now()-new Date(inv.dueAt))/86400000)} day{Math.floor((Date.now()-new Date(inv.dueAt))/86400000)!==1?"s":""} overdue
                        </div>}
                      </td>
                      <td style={tdCell}>
                        <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                          <button onClick={() => sendEmail(inv)} disabled={sending[`${inv.id}_email`] || !inv.client?.email}
                            title={inv.client?.email ? "Send email" : "No email"}
                            style={{ background: inv.client?.email?"#eff6ff":"#f3f4f6", border:`1.5px solid ${inv.client?.email?"#93c5fd":"#e5e7eb"}`, color: inv.client?.email?"#1d4ed8":"#9ca3af", borderRadius:7, padding:"6px 12px", fontSize:12, fontWeight:600, cursor: inv.client?.email?"pointer":"not-allowed", opacity: sending[`${inv.id}_email`]?0.6:1, display:"flex", alignItems:"center", gap:5 }}>
                            {sending[`${inv.id}_email`] ? <><Spinner sm/>Sending...</> : "📧 Email"}
                          </button>
                          <button onClick={() => sendWhatsApp(inv)} disabled={!wa}
                            title={wa ? "Open WhatsApp" : "No phone number"}
                            style={{ background: wa?"#f0fdf4":"#f3f4f6", border:`1.5px solid ${wa?"#86efac":"#e5e7eb"}`, color: wa?"#15803d":"#9ca3af", borderRadius:7, padding:"6px 12px", fontSize:12, fontWeight:600, cursor: wa?"pointer":"not-allowed", display:"flex", alignItems:"center", gap:5 }}>
                            <WAIcon muted={!wa}/> WhatsApp
                          </button>
                          {sentThis.length > 0 && sentThis.map((s,i) => (
                            <span key={i} style={{ background:"#f0fdf4", border:"1px solid #86efac", color:"#16a34a", borderRadius:20, padding:"2px 8px", fontSize:10, fontWeight:700 }}>
                              {s.channel==="whatsapp"?"💬":"📧"} Sent
                            </span>
                          ))}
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
                    <th key={h} style={th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ...sentLog.map(s => ({ channel:s.channel, message:`${s.invoiceNumber} — ${s.client?.name} — ${fmtKES(s.total)}`, status:"sent", sent_at:s.sentAt })),
                  ...reminders,
                ].map((r,i) => (
                  <tr key={i} style={{ borderBottom:"1px solid #f7f8fb" }}
                    onMouseEnter={e => e.currentTarget.style.background="#fafbfc"}
                    onMouseLeave={e => e.currentTarget.style.background=""}>
                    <td style={tdCell}><ChannelBadge channel={r.channel} /></td>
                    <td style={{ ...tdCell, color:"#374151", maxWidth:300 }}>{r.message?.slice(0,90)||"—"}</td>
                    <td style={tdCell}>
                      {r.status==="sent"
                        ? <span style={{ background:"#f0fdf4", color:"#16a34a", border:"1px solid #86efac", borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700 }}>Sent ✓</span>
                        : <span style={{ background:"#fef2f2", color:"#dc2626", border:"1px solid #fca5a5", borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700 }}>Failed</span>}
                    </td>
                    <td style={{ ...tdCell, color:"#6b7280" }}>{fmtDate(r.sent_at||r.sentAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Floating Bulk Action Bar ── */}
      {selected.size > 0 && (
        <div style={{
          position:"fixed", bottom:28, left:"50%", transform:"translateX(-50%)",
          background:"#0d1117", borderRadius:16, boxShadow:"0 8px 32px rgba(0,0,0,0.35)",
          padding:"14px 22px", zIndex:500, display:"flex", alignItems:"center", gap:14,
          animation:"slideUp 0.2s ease",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:28, height:28, background:"#16a34a", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:13, color:"#fff" }}>
              {selected.size}
            </div>
            <span style={{ color:"#e5e7eb", fontSize:13, fontWeight:600 }}>
              invoice{selected.size!==1?"s":""} selected
            </span>
          </div>

          <div style={{ width:1, height:28, background:"#374151" }} />

          {/* WA button */}
          <button onClick={() => { setWaBlocked([]); setBulkPanel("whatsapp"); }} disabled={selectedWithWA.length===0}
            style={{ display:"flex", alignItems:"center", gap:7, background:"#16a34a", border:"none", color:"#fff", borderRadius:9, padding:"9px 16px", fontSize:13, fontWeight:700, cursor: selectedWithWA.length?"pointer":"not-allowed", opacity: selectedWithWA.length?1:0.5 }}>
            <WAIcon white /> WhatsApp {selectedWithWA.length > 0 && <span style={{ background:"rgba(255,255,255,0.25)", borderRadius:6, padding:"1px 7px", fontSize:11 }}>{selectedWithWA.length}</span>}
          </button>

          {/* Email button */}
          <button onClick={() => { setBulkFailures([]); setBulkPanel("email"); }} disabled={selectedWithEmail.length===0}
            style={{ display:"flex", alignItems:"center", gap:7, background:"#2563eb", border:"none", color:"#fff", borderRadius:9, padding:"9px 16px", fontSize:13, fontWeight:700, cursor: selectedWithEmail.length?"pointer":"not-allowed", opacity: selectedWithEmail.length?1:0.5 }}>
            📧 Email {selectedWithEmail.length > 0 && <span style={{ background:"rgba(255,255,255,0.25)", borderRadius:6, padding:"1px 7px", fontSize:11 }}>{selectedWithEmail.length}</span>}
          </button>

          <button onClick={clearSelection} style={{ background:"transparent", border:"1px solid #374151", color:"#9ca3af", borderRadius:8, padding:"8px 12px", fontSize:12, fontWeight:600, cursor:"pointer" }}>
            ✕ Clear
          </button>
        </div>
      )}

      {/* ── Bulk WhatsApp Panel ── */}
      {bulkPanel === "whatsapp" && (
        <>
          <div onClick={() => setBulkPanel(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.4)", zIndex:1000 }} />
          <div style={{
            position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)",
            background:"#fff", borderRadius:20, boxShadow:"0 24px 80px rgba(0,0,0,0.25)",
            zIndex:1001, width:"min(560px,96vw)", maxHeight:"80vh", display:"flex", flexDirection:"column",
          }}>
            <div style={{ padding:"20px 24px 16px", borderBottom:"1px solid #f0f4f8" }}>
              <div style={{ fontFamily:"Playfair Display,serif", fontSize:18, fontWeight:800, color:"#0d1117" }}>💬 Bulk WhatsApp Reminders</div>
              <div style={{ fontSize:12, color:"#9ca3af", marginTop:3 }}>
                {selectedWithWA.length} client{selectedWithWA.length!==1?"s":""} with phone numbers — click each to open WhatsApp, or send all at once.
              </div>
            </div>
            <div style={{ overflowY:"auto", padding:"16px 24px", flex:1 }}>
              {selectedWithWA.map(inv => (
                <div key={inv.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 0", borderBottom:"1px solid #f7f8fb", gap:12 }}>
                  <div>
                    <div style={{ fontWeight:700, fontSize:13, color:"#111827" }}>{inv.client?.name}</div>
                    <div style={{ fontSize:11, color:"#9ca3af" }}>{inv.invoiceNumber} · {fmtKES(inv.total)}
                      {isOverdue(inv.dueAt, inv.status) && <span style={{ color:"#dc2626", marginLeft:6, fontWeight:700 }}>OVERDUE</span>}
                    </div>
                  </div>
                  <a href={waLink(inv)} target="_blank" rel="noopener noreferrer"
                    onClick={() => setSentLog(l => [{ ...inv, sentAt:new Date().toISOString(), channel:"whatsapp" }, ...l])}
                    style={{ display:"flex", alignItems:"center", gap:6, background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:8, padding:"7px 13px", fontSize:12, fontWeight:700, textDecoration:"none", whiteSpace:"nowrap" }}>
                    <WAIcon /> Open WhatsApp
                  </a>
                </div>
              ))}
              {selectedInvoices.length > selectedWithWA.length && (
                <div style={{ marginTop:10, padding:"8px 12px", background:"#fafafa", borderRadius:8, fontSize:12, color:"#9ca3af" }}>
                  ⚠ {selectedInvoices.length - selectedWithWA.length} selected invoice{selectedInvoices.length-selectedWithWA.length!==1?"s":""} skipped — those clients have no phone number.
                </div>
              )}
              {waBlocked.length > 0 && (
                <div style={{ marginTop:14, background:"#fef2f2", border:"1px solid #fca5a5", borderRadius:10, padding:"12px 14px" }}>
                  <div style={{ fontSize:12, fontWeight:700, color:"#dc2626", marginBottom:4 }}>
                    ⚠ {waBlocked.length} chat{waBlocked.length!==1?"s":""} did not open — blocked by your browser's popup blocker
                  </div>
                  <div style={{ fontSize:11, color:"#991b1b", marginBottom:8 }}>
                    These were NOT logged as sent. Open each one below, or allow popups for this site and retry.
                  </div>
                  {waBlocked.map(inv => (
                    <div key={inv.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"7px 0", borderBottom:"1px solid #fee2e2", gap:12 }}>
                      <div>
                        <div style={{ fontSize:12, fontWeight:700, color:"#111827" }}>{inv.client?.name}</div>
                        <div style={{ fontSize:11, color:"#9ca3af" }}>{inv.invoiceNumber} · {fmtKES(inv.total)}</div>
                      </div>
                      <a href={waLink(inv)} target="_blank" rel="noopener noreferrer"
                        onClick={() => {
                          setSentLog(l => [{ ...inv, sentAt:new Date().toISOString(), channel:"whatsapp" }, ...l]);
                          setWaBlocked(b => b.filter(x => x.id !== inv.id));
                        }}
                        style={{ display:"flex", alignItems:"center", gap:6, background:"#f0fdf4", border:"1.5px solid #86efac", color:"#16a34a", borderRadius:8, padding:"6px 12px", fontSize:12, fontWeight:700, textDecoration:"none", whiteSpace:"nowrap" }}>
                        <WAIcon /> Open WhatsApp
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ padding:"14px 24px", borderTop:"1px solid #f0f4f8", display:"flex", gap:10 }}>
              <button onClick={() => setBulkPanel(null)} style={{ flex:1, padding:"10px", border:"1.5px solid #e5e7eb", borderRadius:9, background:"#f9fafb", color:"#6b7280", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                Close
              </button>
              <button onClick={async () => {
                const targets = waBlocked.length > 0 ? waBlocked : selectedWithWA;
                const blocked = [];
                let opened = 0;
                for (const inv of targets) {
                  const win = window.open(waLink(inv), "_blank");
                  if (!win) {
                    blocked.push(inv);
                    continue;
                  }
                  opened++;
                  setSentLog(l => [{ ...inv, sentAt:new Date().toISOString(), channel:"whatsapp" }, ...l]);
                  await new Promise(r => setTimeout(r, 500));
                }
                setWaBlocked(blocked);
                if (blocked.length === 0) {
                  toast.success(`💬 Opened ${opened} WhatsApp chat${opened!==1?"s":""}`);
                  setBulkPanel(null);
                  clearSelection();
                } else {
                  if (opened > 0) toast.success(`💬 Opened ${opened} of ${targets.length} WhatsApp chat${targets.length!==1?"s":""}`);
                  toast.error(`${blocked.length} chat${blocked.length!==1?"s":""} blocked by your browser's popup blocker — open them individually below`);
                }
              }} style={{ flex:2, padding:"10px", border:"none", borderRadius:9, background: waBlocked.length>0 ? "linear-gradient(135deg,#dc2626,#ef4444)" : "linear-gradient(135deg,#16a34a,#22c55e)", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer" }}>
                {waBlocked.length > 0 ? `🔄 Retry ${waBlocked.length} Blocked` : `🚀 Open All in WhatsApp (${selectedWithWA.length})`}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── Bulk Email Panel ── */}
      {bulkPanel === "email" && (
        <>
          <div onClick={() => { if (!bulkSending) { setBulkPanel(null); setBulkFailures([]); } }} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.4)", zIndex:1000 }} />
          <div style={{
            position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)",
            background:"#fff", borderRadius:20, boxShadow:"0 24px 80px rgba(0,0,0,0.25)",
            zIndex:1001, width:"min(500px,96vw)",
          }}>
            <div style={{ padding:"22px 26px 18px", borderBottom:"1px solid #f0f4f8" }}>
              <div style={{ fontFamily:"Playfair Display,serif", fontSize:18, fontWeight:800, color:"#0d1117" }}>📧 Bulk Email Reminders</div>
              <div style={{ fontSize:12, color:"#9ca3af", marginTop:3 }}>
                Sending email reminders to {selectedWithEmail.length} client{selectedWithEmail.length!==1?"s":""}.
              </div>
            </div>
            <div style={{ padding:"16px 26px" }}>
              {selectedWithEmail.map(inv => (
                <div key={inv.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:"1px solid #f7f8fb" }}>
                  <div>
                    <div style={{ fontWeight:600, fontSize:13, color:"#111827" }}>{inv.client?.name}</div>
                    <div style={{ fontSize:11, color:"#9ca3af" }}>{inv.client?.email} · {inv.invoiceNumber}</div>
                  </div>
                  <span style={{ fontWeight:700, fontSize:13, color:"#374151" }}>{fmtKES(inv.total)}</span>
                </div>
              ))}
              {selectedInvoices.length > selectedWithEmail.length && (
                <div style={{ marginTop:10, fontSize:12, color:"#9ca3af" }}>
                  ⚠ {selectedInvoices.length - selectedWithEmail.length} skipped — no email address.
                </div>
              )}
              {bulkFailures.length > 0 && (
                <div style={{ marginTop:14, background:"#fef2f2", border:"1px solid #fca5a5", borderRadius:10, padding:"12px 14px", maxHeight:180, overflowY:"auto" }}>
                  <div style={{ fontSize:12, fontWeight:700, color:"#dc2626", marginBottom:8 }}>
                    ⚠ {bulkFailures.length} reminder{bulkFailures.length!==1?"s":""} failed to send
                  </div>
                  {bulkFailures.map(({ inv, reason }) => (
                    <div key={inv.id} style={{ padding:"6px 0", borderBottom:"1px solid #fee2e2" }}>
                      <div style={{ fontSize:12, fontWeight:600, color:"#111827" }}>
                        {inv.invoiceNumber} — {inv.client?.name}
                      </div>
                      <div style={{ fontSize:11, color:"#dc2626", marginTop:1 }}>{reason}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ padding:"14px 26px", borderTop:"1px solid #f0f4f8", display:"flex", gap:10 }}>
              <button onClick={() => { setBulkPanel(null); setBulkFailures([]); }} disabled={bulkSending}
                style={{ flex:1, padding:"10px", border:"1.5px solid #e5e7eb", borderRadius:9, background:"#f9fafb", color:"#6b7280", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                {bulkFailures.length > 0 ? "Close" : "Cancel"}
              </button>
              {bulkFailures.length > 0 ? (
                <button onClick={retryFailedEmails} disabled={bulkSending}
                  style={{ flex:2, padding:"10px", border:"none", borderRadius:9, background:"linear-gradient(135deg,#dc2626,#ef4444)", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer", opacity:bulkSending?0.7:1 }}>
                  {bulkSending ? "Retrying…" : `🔄 Retry ${bulkFailures.length} Failed`}
                </button>
              ) : (
                <button onClick={doBulkEmail} disabled={bulkSending}
                  style={{ flex:2, padding:"10px", border:"none", borderRadius:9, background:"linear-gradient(135deg,#2563eb,#3b82f6)", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer", opacity:bulkSending?0.7:1 }}>
                  {bulkSending ? "Sending…" : `📧 Send ${selectedWithEmail.length} Email${selectedWithEmail.length!==1?"s":""}`}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideUp { from { opacity:0; transform:translateX(-50%) translateY(12px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
      `}</style>
    </AppLayout>
  );
}

function ChannelBadge({ channel }) {
  const map = {
    email:    { label:"📧 Email",    bg:"#eff6ff", color:"#1d4ed8", border:"#bfdbfe" },
    whatsapp: { label:"💬 WhatsApp", bg:"#f0fdf4", color:"#15803d", border:"#86efac" },
    sms:      { label:"📱 SMS",      bg:"#faf5ff", color:"#7c3aed", border:"#c4b5fd" },
  };
  const c = map[channel] || { label:channel, bg:"#f3f4f6", color:"#374151", border:"#e5e7eb" };
  return <span style={{ background:c.bg, color:c.color, border:`1px solid ${c.border}`, borderRadius:7, padding:"4px 10px", fontSize:12, fontWeight:700 }}>{c.label}</span>;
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

function WAIcon({ muted, white }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill={white ? "#fff" : muted ? "#9ca3af" : "#22c55e"} style={{ flexShrink:0 }}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

function Spinner({ sm }) {
  const s = sm ? 12 : 32;
  const b = sm ? 2  : 3;
  return <div style={{ width:s, height:s, border:`${b}px solid #e5eaf0`, borderTopColor: sm?"currentColor":"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite", flexShrink:0 }} />;
}

const th     = { padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" };
const tdCell = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
