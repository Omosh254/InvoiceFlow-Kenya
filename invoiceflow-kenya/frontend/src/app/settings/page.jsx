// src/app/settings/page.jsx
"use client";
import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button, Input, Select } from "@/components/ui";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const { user } = useAuth();
  const [reminders,  setReminders]  = useState(true);
  const [vatEnabled, setVatEnabled] = useState(true);

  const Toggle = ({ value, onChange }) => (
    <button onClick={() => onChange(!value)} style={{ width:44, height:24, borderRadius:12, background:value?"#0d6e3f":"#d0dce8", border:"none", cursor:"pointer", position:"relative", transition:"background 0.2s", flexShrink:0 }}>
      <div style={{ position:"absolute", width:18, height:18, borderRadius:"50%", background:"#fff", top:3, left:value?23:3, transition:"left 0.2s", boxShadow:"0 1px 4px rgba(0,0,0,0.2)" }}/>
    </button>
  );

  const Section = ({ title, children }) => (
    <div style={{ background:"#fff", border:"1px solid #e1e8f0", borderRadius:16, marginBottom:14, overflow:"hidden" }}>
      <div style={{ padding:"14px 22px", borderBottom:"1px solid #e1e8f0", fontFamily:"Playfair Display,serif", fontSize:15, fontWeight:700 }}>{title}</div>
      <div style={{ padding:"20px 22px" }}>{children}</div>
    </div>
  );

  return (
    <AppLayout title="Settings">
      <div style={{ maxWidth:680 }}>

        <Section title="🏢 Business Profile">
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div style={{ gridColumn:"1/-1" }}><Input label="Business Name" defaultValue={user?.businessName || ""} /></div>
            <Input label="Email"    type="email" defaultValue={user?.email || ""} />
            <Input label="Phone"    type="tel"   placeholder="+254 700 000 000" />
            <div style={{ gridColumn:"1/-1" }}><Input label="Business Address" placeholder="14 Westlands Road, Nairobi" /></div>
            <Input label="KRA PIN"  placeholder="P000000000X" />
            <Select label="Currency" defaultValue="KES">
              <option>KES</option><option>USD</option><option>EUR</option><option>GBP</option>
            </Select>
            <div style={{ gridColumn:"1/-1" }}><Button size="sm" onClick={() => toast.success("Profile saved ✅")}>Save Profile</Button></div>
          </div>
        </Section>

        <Section title="🔔 Reminders & Notifications">
          {[
            { key:"reminders",  label:"Auto Payment Reminders",  desc:"Send email reminders 3 days before and on due date", val:reminders,  set:setReminders },
            { key:"vat",        label:"VAT Enabled (16%)",        desc:"Automatically add 16% VAT to all new invoices",       val:vatEnabled, set:setVatEnabled },
          ].map(t => (
            <div key={t.key} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 0", borderBottom:"1px solid #f0f4f8" }}>
              <div>
                <div style={{ fontSize:14, fontWeight:600 }}>{t.label}</div>
                <div style={{ fontSize:12, color:"#8896a8", marginTop:3 }}>{t.desc}</div>
              </div>
              <Toggle value={t.val} onChange={t.set} />
            </div>
          ))}
        </Section>

        <Section title="📋 Invoice Settings">
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <Input label="Invoice Prefix" defaultValue="INV" />
            <Select label="Default Payment Terms" defaultValue="30">
              <option value="7">7 days</option><option value="14">14 days</option>
              <option value="30">30 days</option><option value="60">60 days</option>
            </Select>
            <div style={{ gridColumn:"1/-1" }}>
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:12, fontWeight:600, color:"#4a5568" }}>Default Invoice Notes</label>
                <textarea defaultValue="Thank you for your business. Payment due within agreed terms." style={{ background:"#f6f8fa", border:"1.5px solid #d0dce8", borderRadius:9, padding:"9px 12px", fontSize:13, color:"#0d1117", outline:"none", fontFamily:"Outfit,sans-serif", minHeight:70, resize:"vertical" }} />
              </div>
            </div>
            <div style={{ gridColumn:"1/-1" }}><Button size="sm" onClick={() => toast.success("Settings saved ✅")}>Save Settings</Button></div>
          </div>
        </Section>

        <Section title="💳 Subscription Plan">
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
            {[
              { name:"Starter",  price:"Free",       active:true,  features:"10 invoices/month" },
              { name:"Business", price:"KES 1,000",  active:false, features:"Unlimited + reminders" },
              { name:"Pro",      price:"KES 2,500",  active:false, features:"Analytics + teams" },
            ].map(p => (
              <div key={p.name} style={{ background:p.active?"#edf7f1":"#f6f8fa", border:`1px solid ${p.active?"#b6dfc5":"#e1e8f0"}`, borderRadius:10, padding:"14px 16px" }}>
                {p.active && <div style={{ fontSize:10, color:"#0d6e3f", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>Current plan</div>}
                <div style={{ fontFamily:"Playfair Display,serif", fontSize:15, fontWeight:800 }}>{p.name}</div>
                <div style={{ fontFamily:"Playfair Display,serif", fontSize:18, fontWeight:900, color:p.active?"#0d6e3f":"#0d1117", margin:"4px 0" }}>{p.price}<span style={{ fontSize:11, fontWeight:400, color:"#8896a8" }}>{p.price!=="Free"?"/mo":""}</span></div>
                <div style={{ fontSize:12, color:"#4a5568", marginBottom: p.active?0:10 }}>{p.features}</div>
                {!p.active && <Button variant="outline" size="sm" style={{ width:"100%", marginTop:8 }} onClick={() => toast.success("Contact us at hello@invoiceflow.co.ke")}>Upgrade</Button>}
              </div>
            ))}
          </div>
        </Section>

      </div>
    </AppLayout>
  );
}
