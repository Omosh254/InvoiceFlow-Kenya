/**
 * src/components/layout/AppLayout.jsx
 * Main authenticated app shell: sidebar + topbar + content.
 */
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { initials } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", icon: "📊", label: "Dashboard" },
  { href: "/invoices",  icon: "🧾", label: "Invoices" },
  { href: "/clients",   icon: "👥", label: "Clients" },
];

const BOTTOM_ITEMS = [
  { href: "/settings", icon: "⚙️", label: "Settings" },
];

export default function AppLayout({ children, title, actions, unpaidCount = 0 }) {
  const { user, logout } = useAuth();
  const router   = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "var(--surface2)" }}>
      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside style={{
        width: 232, minWidth: 232,
        background: "var(--ink)",
        display: "flex", flexDirection: "column",
        borderRight: "1px solid rgba(255,255,255,0.06)",
      }}>
        {/* Brand */}
        <div style={{ padding: "20px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <div style={{ width: 34, height: 34, background: "var(--green)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, flexShrink: 0 }}>🧾</div>
            <div style={{ fontFamily: "Playfair Display, serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>
              Invoice<span style={{ color: "#6ee7a0" }}>Flow</span>
            </div>
          </Link>
        </div>

        {/* Nav */}
        <nav style={{ padding: "14px 10px", flex: 1 }}>
          <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.25)", padding: "0 8px", marginBottom: 6 }}>Main</div>
          {NAV_ITEMS.map(item => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 10px", borderRadius: 8, marginBottom: 2,
                  textDecoration: "none",
                  color: active ? "#6ee7a0" : "rgba(255,255,255,0.5)",
                  background: active ? "rgba(13,168,98,0.18)" : "transparent",
                  fontSize: 13.5, fontWeight: 500,
                  transition: "all 0.15s",
                }}
              >
                <span style={{ fontSize: 15, width: 18, textAlign: "center", flexShrink: 0 }}>{item.icon}</span>
                <span>{item.label}</span>
                {item.href === "/invoices" && unpaidCount > 0 && (
                  <span style={{ marginLeft: "auto", background: "rgba(239,68,68,0.9)", color: "#fff", fontSize: 10, fontWeight: 700, borderRadius: 10, padding: "1px 6px" }}>
                    {unpaidCount}
                  </span>
                )}
              </Link>
            );
          })}

          <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.25)", padding: "0 8px", margin: "16px 0 6px" }}>Account</div>
          {BOTTOM_ITEMS.map(item => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 10px", borderRadius: 8, marginBottom: 2,
                  textDecoration: "none",
                  color: active ? "#6ee7a0" : "rgba(255,255,255,0.5)",
                  background: active ? "rgba(13,168,98,0.18)" : "transparent",
                  fontSize: 13.5, fontWeight: 500,
                }}
              >
                <span style={{ fontSize: 15, width: 18, textAlign: "center" }}>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div style={{ padding: "12px 10px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 8 }}>
            <div style={{ width: 30, height: 30, background: "var(--green)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Playfair Display, serif", fontSize: 13, fontWeight: 800, color: "#fff", flexShrink: 0 }}>
              {initials(user?.name || "U")}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.name || "User"}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)" }}>Owner · Starter Plan</div>
            </div>
            <button
              onClick={handleLogout}
              title="Log out"
              style={{ background: "transparent", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.3)", fontSize: 13, padding: 4 }}
            >↩</button>
          </div>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────────────────────────── */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Topbar */}
        <div style={{
          height: 58, background: "var(--surface)", borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "center", padding: "0 28px", gap: 16, flexShrink: 0,
        }}>
          <h1 style={{ fontFamily: "Playfair Display, serif", fontSize: 18, fontWeight: 700, flex: 1 }}>{title}</h1>
          {actions}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
          {children}
        </div>
      </main>
    </div>
  );
}
