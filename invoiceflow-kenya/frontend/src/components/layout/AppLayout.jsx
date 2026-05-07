"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { initials } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard",  icon: <GridIcon /> },
  { href: "/invoices",  label: "Invoices",   icon: <DocIcon />,    badge: true },
  { href: "/clients",   label: "Clients",    icon: <UsersIcon /> },
  { href: "/payments",  label: "Payments",   icon: <WalletIcon /> },
  { href: "/reminders", label: "Reminders",  icon: <BellIcon /> },
];

export default function AppLayout({ children, title, actions, unpaidCount = 0 }) {
  const { user, logout } = useAuth();
  const router   = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div style={{ display:"flex", height:"100vh", overflow:"hidden", background:"#f4f6f9" }}>

      {/* ── Sidebar ─────────────────────────── */}
      <aside style={{
        width: collapsed ? 64 : 220,
        minWidth: collapsed ? 64 : 220,
        background: "#0d1117",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.2s ease, min-width 0.2s ease",
        overflow: "hidden",
      }}>
        {/* Brand */}
        <div style={{ padding:"0 12px", height:60, display:"flex", alignItems:"center", borderBottom:"1px solid rgba(255,255,255,0.07)", flexShrink:0 }}>
          <Link href="/dashboard" style={{ display:"flex", alignItems:"center", gap:10, textDecoration:"none", minWidth:0 }}>
            <div style={{ width:36, height:36, background:"linear-gradient(135deg,#16a34a,#22c55e)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>🧾</div>
            {!collapsed && (
              <span style={{ fontFamily:"Playfair Display,serif", fontSize:16, fontWeight:800, color:"#fff", whiteSpace:"nowrap" }}>
                Invoice<span style={{ color:"#4ade80" }}>Flow</span>
              </span>
            )}
          </Link>
          <button onClick={() => setCollapsed(c => !c)} style={{ marginLeft:"auto", background:"transparent", border:"none", cursor:"pointer", color:"rgba(255,255,255,0.3)", padding:6, flexShrink:0, display:"flex", alignItems:"center" }}>
            <CollapseIcon collapsed={collapsed} />
          </button>
        </div>

        {/* Nav */}
        <nav style={{ padding:"10px 8px", flex:1, overflowY:"auto" }}>
          {!collapsed && <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.12em", textTransform:"uppercase", color:"rgba(255,255,255,0.25)", padding:"0 6px", marginBottom:6, marginTop:4 }}>Menu</div>}
          {NAV.map(item => {
            const active = pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined} style={{
                display:"flex", alignItems:"center", gap:10,
                padding: collapsed ? "10px" : "9px 10px",
                justifyContent: collapsed ? "center" : "flex-start",
                borderRadius:9, marginBottom:2,
                textDecoration:"none",
                color: active ? "#4ade80" : "rgba(255,255,255,0.5)",
                background: active ? "rgba(34,197,94,0.15)" : "transparent",
                fontSize:13.5, fontWeight:500,
                transition:"all 0.15s",
                position:"relative",
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = active ? "#4ade80" : "rgba(255,255,255,0.8)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = active ? "rgba(34,197,94,0.15)" : "transparent"; e.currentTarget.style.color = active ? "#4ade80" : "rgba(255,255,255,0.5)"; }}
              >
                <span style={{ flexShrink:0, width:18, display:"flex", alignItems:"center", justifyContent:"center" }}>{item.icon}</span>
                {!collapsed && <span style={{ whiteSpace:"nowrap" }}>{item.label}</span>}
                {!collapsed && item.badge && unpaidCount > 0 && (
                  <span style={{ marginLeft:"auto", background:"#ef4444", color:"#fff", fontSize:10, fontWeight:700, borderRadius:10, padding:"1px 7px", lineHeight:1.6 }}>
                    {unpaidCount}
                  </span>
                )}
                {collapsed && item.badge && unpaidCount > 0 && (
                  <span style={{ position:"absolute", top:6, right:6, width:8, height:8, background:"#ef4444", borderRadius:"50%" }} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div style={{ padding:"8px", borderTop:"1px solid rgba(255,255,255,0.07)", flexShrink:0 }}>
          <Link href="/settings" title={collapsed ? "Settings" : undefined} style={{
            display:"flex", alignItems:"center", gap:10,
            padding: collapsed ? "10px" : "8px 10px",
            justifyContent: collapsed ? "center" : "flex-start",
            borderRadius:9, marginBottom:6,
            textDecoration:"none",
            color: pathname.startsWith("/settings") ? "#4ade80" : "rgba(255,255,255,0.4)",
            background: pathname.startsWith("/settings") ? "rgba(34,197,94,0.15)" : "transparent",
            fontSize:13, fontWeight:500,
          }}>
            <GearIcon />
            {!collapsed && <span>Settings</span>}
          </Link>
          <div style={{ display:"flex", alignItems:"center", gap:8, padding: collapsed ? "6px" : "8px 8px", borderRadius:9, background:"rgba(255,255,255,0.04)" }}>
            <div style={{ width:30, height:30, background:"linear-gradient(135deg,#16a34a,#22c55e)", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Playfair Display,serif", fontSize:12, fontWeight:800, color:"#fff", flexShrink:0 }}>
              {initials(user?.name || "U")}
            </div>
            {!collapsed && (
              <>
                <div style={{ minWidth:0, flex:1 }}>
                  <div style={{ fontSize:12, fontWeight:600, color:"#fff", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user?.name || "User"}</div>
                  <div style={{ fontSize:10, color:"rgba(255,255,255,0.3)" }}>Starter Plan</div>
                </div>
                <button onClick={() => { logout(); router.push("/login"); }} title="Log out" style={{ background:"transparent", border:"none", cursor:"pointer", color:"rgba(255,255,255,0.25)", padding:4, fontSize:15, display:"flex", alignItems:"center" }}>
                  <LogoutIcon />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────── */}
      <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        {/* Topbar */}
        <div style={{ height:60, background:"#fff", borderBottom:"1px solid #e5eaf0", display:"flex", alignItems:"center", padding:"0 28px", gap:16, flexShrink:0, boxShadow:"0 1px 3px rgba(0,0,0,0.04)" }}>
          <h1 style={{ fontFamily:"Playfair Display,serif", fontSize:20, fontWeight:800, flex:1, color:"#0d1117" }}>{title}</h1>
          {actions}
        </div>
        {/* Content */}
        <div style={{ flex:1, overflowY:"auto", padding:28 }}>
          {children}
        </div>
      </main>
    </div>
  );
}

function GridIcon() {
  return <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>;
}
function DocIcon() {
  return <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>;
}
function UsersIcon() {
  return <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>;
}
function WalletIcon() {
  return <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 01-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 000 4h4v-4h-4z"/></svg>;
}
function BellIcon() {
  return <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg>;
}
function GearIcon() {
  return <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>;
}
function LogoutIcon() {
  return <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>;
}
function CollapseIcon({ collapsed }) {
  return collapsed
    ? <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
    : <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>;
}
