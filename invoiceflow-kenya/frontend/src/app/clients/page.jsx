"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ClientHistoryPanel from "@/components/clients/ClientHistoryPanel";
import { clientsApi } from "@/lib/api";
import { fmtKES, fmtDate, initials } from "@/lib/utils";
import toast from "react-hot-toast";

const EMPTY_FORM = { name:"", email:"", phone:"", city:"", kraPin:"", contactPerson:"", notes:"" };
const COLORS = ["#16a34a","#0284c7","#7c3aed","#db2777","#d97706","#059669"];
const clientColor = (name) => COLORS[name.charCodeAt(0) % COLORS.length];

export default function ClientsPage() {
  const [clients,      setClients]     = useState([]);
  const [loading,      setLoading]     = useState(true);
  const [search,       setSearch]      = useState("");
  const [modal,        setModal]       = useState(false);
  const [editClient,   setEditClient]  = useState(null);
  const [form,         setForm]        = useState(EMPTY_FORM);
  const [saving,       setSaving]      = useState(false);
  const [viewMode,     setViewMode]    = useState("table");
  const [historyClient,setHistoryClient] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await clientsApi.list({ search, limit:200 });
      setClients(res.data.data || []);
    } catch { toast.error("Failed to load clients"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const openAdd  = ()  => { setForm(EMPTY_FORM); setEditClient(null); setModal(true); };
  const openEdit = (c, e) => {
    e?.stopPropagation();
    setForm({ name:c.name||"", email:c.email||"", phone:c.phone||"", city:c.city||"", kraPin:c.kraPin||"", contactPerson:c.contactPerson||"", notes:"" });
    setEditClient(c);
    setModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error("Client name is required");
    setSaving(true);
    try {
      if (editClient) {
        await clientsApi.update(editClient.id, form);
        toast.success("Client updated ✓");
      } else {
        await clientsApi.create(form);
        toast.success("Client added ✓");
      }
      setModal(false);
      load();
    } catch (e) { toast.error(e?.error || "Failed to save client"); }
    finally { setSaving(false); }
  };

  return (
    <AppLayout title="Clients" unpaidCount={0}
      actions={
        <div style={{ display:"flex", gap:8, alignItems:"center" }}>
          <div style={{ display:"flex", background:"#fff", border:"1px solid #e5eaf0", borderRadius:8, overflow:"hidden" }}>
            {["table","grid"].map(m => (
              <button key={m} onClick={() => setViewMode(m)} style={{ padding:"7px 12px", border:"none", background: viewMode===m ? "#f0fdf4" : "transparent", color: viewMode===m ? "#16a34a" : "#6b7280", fontSize:13, cursor:"pointer" }}>
                {m === "table" ? "≡" : "⊞"}
              </button>
            ))}
          </div>
          <button onClick={openAdd} style={primaryBtn}>＋ Add Client</button>
        </div>
      }
    >
      {/* Search bar */}
      <div style={{ marginBottom:20 }}>
        <div style={{ position:"relative", maxWidth:360 }}>
          <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"#9ca3af" }}>🔍</span>
          <input placeholder="Search by name, email, phone..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ width:"100%", background:"#fff", border:"1px solid #e5eaf0", borderRadius:10, padding:"9px 12px 9px 36px", fontSize:13, outline:"none" }} />
        </div>
      </div>

      {loading ? (
        <div style={{ display:"flex", justifyContent:"center", padding:60 }}>
          <div style={{ width:32, height:32, border:"3px solid #e5eaf0", borderTopColor:"#16a34a", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
        </div>
      ) : clients.length === 0 ? (
        <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", padding:"72px 24px", textAlign:"center" }}>
          <div style={{ fontSize:48, marginBottom:12, opacity:0.3 }}>👥</div>
          <div style={{ fontWeight:700, fontSize:16, color:"#374151", marginBottom:8 }}>No clients yet</div>
          <div style={{ fontSize:13, color:"#6b7280", marginBottom:24 }}>Add your first client to start creating invoices</div>
          <button onClick={openAdd} style={primaryBtn}>＋ Add Your First Client</button>
        </div>
      ) : viewMode === "table" ? (
        <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
          <table style={{ width:"100%", borderCollapse:"collapse" }}>
            <thead>
              <tr style={{ background:"#f9fafb", borderBottom:"1px solid #f0f4f8" }}>
                {["Client","Contact","Location","Invoices","Total Billed","Outstanding",""].map(h => (
                  <th key={h} style={{ padding:"11px 20px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", whiteSpace:"nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map(c => (
                <tr key={c.id}
                  onClick={() => setHistoryClient(c)}
                  style={{ borderBottom:"1px solid #f7f8fb", cursor:"pointer" }}
                  onMouseEnter={e => e.currentTarget.style.background="#f0fdf4"}
                  onMouseLeave={e => e.currentTarget.style.background=""}
                >
                  <td style={td}>
                    <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                      <div style={{ width:38, height:38, background:clientColor(c.name), borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontFamily:"Playfair Display,serif", fontWeight:800, fontSize:14, flexShrink:0 }}>
                        {initials(c.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight:700, color:"#111827", fontSize:14 }}>{c.name}</div>
                        {c.contactPerson && <div style={{ fontSize:11, color:"#9ca3af" }}>{c.contactPerson}</div>}
                      </div>
                    </div>
                  </td>
                  <td style={td}>
                    {c.email && <div style={{ fontSize:13, color:"#374151" }}>📧 {c.email}</div>}
                    {c.phone && <div style={{ fontSize:13, color:"#374151", marginTop:2 }}>📱 {c.phone}</div>}
                    {!c.email && !c.phone && <span style={{ color:"#d1d5db", fontSize:13 }}>—</span>}
                  </td>
                  <td style={{ ...td, color:"#6b7280", fontSize:13 }}>{c.city || "—"}</td>
                  <td style={{ ...td, fontWeight:600, textAlign:"center" }}>{c.invoiceCount || 0}</td>
                  <td style={{ ...td, fontWeight:700 }}>{fmtKES(c.totalBilledKES || 0)}</td>
                  <td style={td}>
                    <span style={{ fontWeight:700, color: parseFloat(c.outstandingKES||0)>0 ? "#d97706" : "#16a34a" }}>
                      {fmtKES(c.outstandingKES || 0)}
                    </span>
                  </td>
                  <td style={td}>
                    <div style={{ display:"flex", gap:6 }}>
                      <button onClick={(e) => { e.stopPropagation(); setHistoryClient(c); }}
                        style={{ background:"#f0fdf4", border:"1px solid #86efac", color:"#16a34a", borderRadius:7, padding:"5px 11px", fontSize:12, fontWeight:700, cursor:"pointer", whiteSpace:"nowrap" }}>
                        📋 History
                      </button>
                      <button onClick={(e) => openEdit(c, e)}
                        style={{ background:"#f9fafb", border:"1px solid #e5e7eb", color:"#374151", borderRadius:7, padding:"5px 12px", fontSize:12, fontWeight:600, cursor:"pointer" }}>
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding:"10px 20px", borderTop:"1px solid #f0f4f8", fontSize:12, color:"#9ca3af" }}>
            {clients.length} client{clients.length !== 1 ? "s" : ""} — click any row to view invoice history
          </div>
        </div>
      ) : (
        /* Grid view */
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))", gap:16 }}>
          {clients.map(c => (
            <div key={c.id}
              onClick={() => setHistoryClient(c)}
              style={{ background:"#fff", borderRadius:16, border:"1px solid #e5eaf0", padding:22, transition:"all 0.2s", cursor:"pointer", boxShadow:"0 1px 3px rgba(0,0,0,0.04)" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow="0 6px 16px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor="#86efac"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow="0 1px 3px rgba(0,0,0,0.04)"; e.currentTarget.style.borderColor="#e5eaf0"; }}
            >
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
                <div style={{ width:44, height:44, background:clientColor(c.name), borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontFamily:"Playfair Display,serif", fontWeight:800, fontSize:18 }}>
                  {initials(c.name)}
                </div>
                <div>
                  <div style={{ fontWeight:700, fontSize:15, color:"#111827" }}>{c.name}</div>
                  {c.city && <div style={{ fontSize:12, color:"#9ca3af" }}>📍 {c.city}</div>}
                </div>
              </div>
              {c.email && <div style={{ fontSize:12, color:"#6b7280", marginBottom:4 }}>📧 {c.email}</div>}
              {c.phone && <div style={{ fontSize:12, color:"#6b7280", marginBottom:12 }}>📱 {c.phone}</div>}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, paddingTop:14, borderTop:"1px solid #f0f4f8" }}>
                <Stat label="Invoices"  value={c.invoiceCount||0} />
                <Stat label="Billed"    value={fmtKES(c.totalBilledKES||0)} />
                <Stat label="Owed"      value={fmtKES(c.outstandingKES||0)} highlight={parseFloat(c.outstandingKES||0)>0} />
              </div>
              <div style={{ display:"flex", gap:8, marginTop:14 }}>
                <button onClick={(e) => { e.stopPropagation(); setHistoryClient(c); }}
                  style={{ flex:1, background:"#f0fdf4", border:"1px solid #86efac", color:"#16a34a", borderRadius:8, padding:"7px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
                  📋 View History
                </button>
                <button onClick={(e) => openEdit(c, e)}
                  style={{ flex:1, background:"#f9fafb", border:"1px solid #e5e7eb", color:"#374151", borderRadius:8, padding:"7px", fontSize:12, fontWeight:600, cursor:"pointer" }}>
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Client Invoice History Panel */}
      {historyClient && (
        <ClientHistoryPanel
          client={historyClient}
          onClose={() => setHistoryClient(null)}
          onRefresh={load}
        />
      )}

      {/* Add / Edit modal */}
      {modal && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:2000, padding:20 }} onClick={() => setModal(false)}>
          <div style={{ background:"#fff", borderRadius:20, width:"100%", maxWidth:520, maxHeight:"90vh", overflow:"auto", boxShadow:"0 24px 64px rgba(0,0,0,0.2)" }} onClick={e => e.stopPropagation()}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"20px 24px", borderBottom:"1px solid #f0f4f8" }}>
              <div>
                <h2 style={{ fontFamily:"Playfair Display,serif", fontSize:18, fontWeight:800, color:"#0d1117" }}>
                  {editClient ? "Edit Client" : "Add New Client"}
                </h2>
                <p style={{ fontSize:12, color:"#9ca3af", marginTop:2 }}>Fill in the client's details below</p>
              </div>
              <button onClick={() => setModal(false)} style={{ background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:8, width:32, height:32, cursor:"pointer", fontSize:16, color:"#6b7280" }}>✕</button>
            </div>

            <div style={{ padding:"24px" }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                <div style={{ gridColumn:"1/-1" }}>
                  <Field label="Business / Client Name *" placeholder="e.g. Savanna Tech Ltd" value={form.name} onChange={v => set("name", v)} />
                </div>
                <Field label="Email Address" type="email" placeholder="billing@client.co.ke" value={form.email} onChange={v => set("email", v)} />
                <Field label="Phone Number" type="tel" placeholder="+254 700 000 000" value={form.phone} onChange={v => set("phone", v)} />
                <Field label="City / Town" placeholder="Nairobi" value={form.city} onChange={v => set("city", v)} />
                <Field label="KRA PIN" placeholder="P000000000X" value={form.kraPin} onChange={v => set("kraPin", v)} />
                <div style={{ gridColumn:"1/-1" }}>
                  <Field label="Contact Person" placeholder="Primary contact name" value={form.contactPerson} onChange={v => set("contactPerson", v)} />
                </div>
              </div>
            </div>

            <div style={{ display:"flex", justifyContent:"flex-end", gap:10, padding:"16px 24px", borderTop:"1px solid #f0f4f8" }}>
              <button onClick={() => setModal(false)} style={{ background:"transparent", border:"1px solid #e5e7eb", color:"#6b7280", borderRadius:9, padding:"9px 20px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} style={{ ...primaryBtn, opacity: saving ? 0.7 : 1 }}>
                {saving ? "Saving..." : editClient ? "Save Changes" : "Add Client"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </AppLayout>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <div style={{ textAlign:"center" }}>
      <div style={{ fontWeight:700, fontSize:12, color: highlight ? "#d97706" : "#111827" }}>{value}</div>
      <div style={{ fontSize:10, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.06em" }}>{label}</div>
    </div>
  );
}

function Field({ label, type="text", placeholder, value, onChange }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
      <label style={{ fontSize:12, fontWeight:600, color:"#374151" }}>{label}</label>
      <input type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)}
        style={{ background:"#f9fafb", border:"1.5px solid #e5eaf0", borderRadius:9, padding:"9px 12px", fontSize:13, color:"#0d1117", outline:"none", transition:"border 0.15s" }}
        onFocus={e => e.target.style.borderColor="#16a34a"}
        onBlur={e => e.target.style.borderColor="#e5eaf0"}
      />
    </div>
  );
}

const primaryBtn = { background:"linear-gradient(135deg,#16a34a,#22c55e)", color:"#fff", border:"none", borderRadius:9, padding:"9px 18px", fontSize:13, fontWeight:700, cursor:"pointer", boxShadow:"0 2px 6px rgba(22,163,74,0.3)" };
const td = { padding:"14px 20px", fontSize:13.5, verticalAlign:"middle" };
