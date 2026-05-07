// src/app/clients/page.jsx
"use client";
import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button, Modal, Input, Empty, Spinner } from "@/components/ui";
import { clientsApi } from "@/lib/api";
import { fmtKES, initials } from "@/lib/utils";
import toast from "react-hot-toast";

export default function ClientsPage() {
  const [clients,  setClients]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [modal,    setModal]    = useState(false);
  const [form,     setForm]     = useState({ name:"", email:"", phone:"", city:"", kraPin:"", contactPerson:"", notes:"" });
  const [saving,   setSaving]   = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await clientsApi.list({ search, limit: 100 });
      setClients(res.data.data || []);
    } catch { toast.error("Failed to load clients"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleCreate = async () => {
    if (!form.name) return toast.error("Client name is required");
    setSaving(true);
    try {
      await clientsApi.create(form);
      toast.success("Client added ✅");
      setModal(false);
      setForm({ name:"", email:"", phone:"", city:"", kraPin:"", contactPerson:"", notes:"" });
      load();
    } catch (e) { toast.error(e?.error || "Failed"); }
    finally { setSaving(false); }
  };

  return (
    <AppLayout title="Clients" unpaidCount={0}
      actions={<Button size="sm" onClick={() => setModal(true)}>＋ Add Client</Button>}
    >
      {/* Search */}
      <div style={{ marginBottom: 20 }}>
        <input
          placeholder="Search clients by name, email or phone..."
          value={search} onChange={e => setSearch(e.target.value)}
          style={{ background:"#fff", border:"1px solid #d0dce8", borderRadius:9, padding:"9px 14px", fontSize:13, outline:"none", width:"100%", maxWidth:360, fontFamily:"Outfit,sans-serif" }}
        />
      </div>

      {loading ? (
        <div style={{ display:"flex", justifyContent:"center", padding:48 }}><Spinner /></div>
      ) : clients.length === 0 ? (
        <Empty icon="👥" title="No clients yet" description="Add your first client to start creating invoices"
          action={<Button size="sm" onClick={() => setModal(true)}>Add Client</Button>}
        />
      ) : (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:14 }}>
          {clients.map(c => (
            <div key={c.id} style={{ background:"#fff", border:"1px solid #e1e8f0", borderRadius:16, padding:20, cursor:"pointer", transition:"all 0.2s" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow="0 4px 12px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor="#b6dfc5"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow=""; e.currentTarget.style.borderColor="#e1e8f0"; }}
            >
              <div style={{ width:44, height:44, background:"#edf7f1", border:"1px solid #d4efdf", borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Playfair Display,serif", fontSize:18, fontWeight:900, color:"#0d6e3f", marginBottom:12 }}>
                {initials(c.name)}
              </div>
              <div style={{ fontWeight:700, fontSize:15, marginBottom:3 }}>{c.name}</div>
              <div style={{ fontSize:12, color:"#8896a8" }}>{c.email || "No email"}</div>
              {c.city && <div style={{ fontSize:12, color:"#8896a8", marginTop:2 }}>📍 {c.city}</div>}
              <div style={{ display:"flex", gap:16, marginTop:14, paddingTop:14, borderTop:"1px solid #e1e8f0" }}>
                <div>
                  <div style={{ fontFamily:"Playfair Display,serif", fontWeight:900, fontSize:15 }}>{c.invoiceCount || 0}</div>
                  <div style={{ fontSize:10, color:"#8896a8", textTransform:"uppercase", letterSpacing:"0.06em" }}>Invoices</div>
                </div>
                <div>
                  <div style={{ fontFamily:"Playfair Display,serif", fontWeight:900, fontSize:12 }}>{fmtKES(c.totalBilledKES || 0)}</div>
                  <div style={{ fontSize:10, color:"#8896a8", textTransform:"uppercase", letterSpacing:"0.06em" }}>Billed</div>
                </div>
                <div>
                  <div style={{ fontFamily:"Playfair Display,serif", fontWeight:900, fontSize:12, color: parseFloat(c.outstandingKES || 0) > 0 ? "#b45309" : "#0d6e3f" }}>{fmtKES(c.outstandingKES || 0)}</div>
                  <div style={{ fontSize:10, color:"#8896a8", textTransform:"uppercase", letterSpacing:"0.06em" }}>Outstanding</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add client modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Add New Client" subtitle="Client details"
        footer={<><Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button><Button onClick={handleCreate} loading={saving}>Add Client</Button></>}
      >
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div style={{ gridColumn:"1/-1" }}><Input label="Business / Client name *" placeholder="e.g. Savanna Tech Ltd" value={form.name} onChange={e => set("name", e.target.value)} /></div>
            <Input label="Email"              type="email" placeholder="billing@client.co.ke" value={form.email} onChange={e => set("email", e.target.value)} />
            <Input label="Phone"              type="tel"   placeholder="+254 700 000 000"     value={form.phone} onChange={e => set("phone", e.target.value)} />
            <Input label="City"               placeholder="Nairobi"                            value={form.city}  onChange={e => set("city", e.target.value)} />
            <Input label="KRA PIN"            placeholder="P000000000X"                        value={form.kraPin} onChange={e => set("kraPin", e.target.value)} />
            <div style={{ gridColumn:"1/-1" }}><Input label="Contact person" placeholder="Primary contact name" value={form.contactPerson} onChange={e => set("contactPerson", e.target.value)} /></div>
          </div>
        </div>
      </Modal>
    </AppLayout>
  );
}
