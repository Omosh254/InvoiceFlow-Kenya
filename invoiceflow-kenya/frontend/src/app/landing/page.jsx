// src/app/landing/page.jsx
"use client";
import Link from "next/link";
import { useState, useEffect } from "react";

const PREVIEW_INVOICES = [
  { id: "INV-2024-0001", client: "Savanna Tech Ltd",    amount: "KES 98,600",  status: "paid" },
  { id: "INV-2024-0002", client: "Kilimanjaro Farms",   amount: "KES 52,200",  status: "paid" },
  { id: "INV-2024-0003", client: "Maisha Logistics",    amount: "KES 139,200", status: "unpaid" },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <div style={{ fontFamily: "Outfit, sans-serif", overflowX: "hidden" }}>
      {/* NAV */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 6%", height: 68,
        background: "rgba(255,255,255,0.92)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(0,0,0,0.07)",
        boxShadow: scrolled ? "0 4px 12px rgba(0,0,0,0.08)" : "none",
        transition: "box-shadow 0.2s",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img src="/logo-option-1.png" alt="InvoiceFlow logo" style={{ width: 36, height: 36, objectFit: "contain" }} />
          <span style={{ fontFamily: "Playfair Display, serif", fontSize: 20, fontWeight: 700, color: "#0d1117" }}>
            Invoice<span style={{ color: "#0d6e3f" }}>Flow</span>
          </span>
        </div>
        <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
          <a href="#problem" style={navLinkStyle}>Why InvoiceFlow</a>
          <a href="#how"     style={navLinkStyle}>How it works</a>
          <a href="#pricing" style={navLinkStyle}>Pricing</a>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/login"    style={btnStyle("outline")}>Log in</Link>
          <Link href="/register" style={btnStyle("primary")}>Get started free →</Link>
        </div>
      </nav>

      {/* HERO */}
      <section style={{
        minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
        textAlign: "center", padding: "120px 6% 80px",
        background: "radial-gradient(ellipse 80% 60% at 50% 0%, #e8f5ee 0%, transparent 70%), linear-gradient(180deg,#fafffe 0%,#f0f9f4 100%)",
        position: "relative",
      }}>
        <div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "#edf7f1", border: "1px solid #b6dfc5", color: "#0d6e3f", borderRadius: 20, padding: "5px 14px", fontSize: 12, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 24 }}>
            🇰🇪 Built for Kenyan businesses
          </div>
          <h1 style={{ fontFamily: "Playfair Display, serif", fontSize: "clamp(36px,5.5vw,68px)", fontWeight: 900, color: "#0d1117", maxWidth: 820, margin: "0 auto 20px", lineHeight: 1.15 }}>
            Create invoices and track payments —{" "}
            <em style={{ color: "#0d6e3f", fontStyle: "normal" }}>without the stress</em>
          </h1>
          <p style={{ fontSize: "clamp(16px,2vw,19px)", color: "#4a5568", maxWidth: 560, margin: "0 auto 36px" }}>
            Simple invoicing for Kenyan SMEs. Stay organized, follow up faster, and never miss a payment again.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/register" style={{ ...btnStyle("primary"), padding: "14px 28px", fontSize: 16, borderRadius: 12 }}>Start Free Trial →</Link>
            <a href="#how" style={{ ...btnStyle("outline"), padding: "14px 28px", fontSize: 16, borderRadius: 12 }}>See how it works</a>
          </div>
          <p style={{ fontSize: 12, color: "#8896a8", marginTop: 14 }}>✓ No credit card required &nbsp;·&nbsp; ✓ Setup in 60 seconds &nbsp;·&nbsp; ✓ Cancel anytime</p>

          {/* Mini preview */}
          <div style={{ marginTop: 60, maxWidth: 780, margin: "60px auto 0", background: "#fff", border: "1px solid #e1e8f0", borderRadius: 20, padding: 24, boxShadow: "0 16px 48px rgba(0,0,0,0.10)" }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
              {["#ef4444","#f59e0b","#22c55e"].map(c => <div key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c }} />)}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 16 }}>
              {[["💰","Total Revenue","KES 685,420"],["⏳","Outstanding","KES 235,480"],["✅","Paid This Month","14 invoices"],["📊","Collection Rate","74%"]].map(([ic,l,v])=>(
                <div key={l} style={{ background: "#f6f8fa", border: "1px solid #e1e8f0", borderRadius: 8, padding: "12px 14px" }}>
                  <div style={{ fontSize: 10, color: "#8896a8", marginBottom: 4 }}>{l}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0d1117", fontFamily: "Playfair Display,serif" }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ border: "1px solid #e1e8f0", borderRadius: 8, overflow: "hidden" }}>
              {PREVIEW_INVOICES.map(inv => (
                <div key={inv.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", borderBottom: "1px solid #f0f4f8" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#0d6e3f" }}>{inv.id}</span>
                  <span style={{ fontSize: 12, color: "#4a5568", flex: 1, paddingLeft: 12 }}>{inv.client}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, marginRight: 12 }}>{inv.amount}</span>
                  <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: inv.status === "paid" ? "#edf7f1" : "#fef3c7", color: inv.status === "paid" ? "#0d6e3f" : "#b45309" }}>{inv.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM */}
      <section id="problem" style={{ background: "#0d1117", padding: "96px 6%" }}>
        <div style={{ color: "#6ee7a0", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>The problem</div>
        <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: "clamp(28px,3.5vw,44px)", fontWeight: 900, color: "#fff", maxWidth: 680, marginBottom: 52 }}>Most Kenyan businesses are losing money they've already earned</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24 }}>
          {[
            { icon: "📋", title: "Lost track of who owes you", desc: "Invoices pile up on WhatsApp and email. You have no idea which ones are paid." },
            { icon: "📞", title: "Chasing clients manually", desc: "Hours on the phone following up. Awkward conversations. Still no payment." },
            { icon: "📊", title: "Zero financial visibility", desc: "You don't know your monthly revenue. Tax season is chaos. Records are everywhere." },
          ].map(p => (
            <div key={p.title} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: 28 }}>
              <div style={{ fontSize: 32, marginBottom: 14 }}>{p.icon}</div>
              <div style={{ fontFamily: "Outfit,sans-serif", fontSize: 17, fontWeight: 700, color: "#fff", marginBottom: 8 }}>{p.title}</div>
              <div style={{ fontSize: 14, color: "rgba(255,255,255,0.55)", lineHeight: 1.7 }}>{p.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" style={{ background: "#f6f8fa", padding: "96px 6%", textAlign: "center" }}>
        <div style={{ color: "#0d6e3f", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>How it works</div>
        <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: "clamp(28px,3.5vw,44px)", fontWeight: 900, color: "#0d1117", marginBottom: 52 }}>Up and running in 3 steps</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 32, position: "relative" }}>
          <div style={{ position: "absolute", top: 40, left: "16%", right: "16%", height: 2, background: "linear-gradient(90deg,#d4efdf,#0d6e3f,#d4efdf)" }} />
          {[
            { n: "1", title: "Create your invoice",   desc: "Add your client, services, and amount. Professional invoice generated instantly." },
            { n: "2", title: "Send to your client",   desc: "Share directly via email or WhatsApp. Client receives a clean, professional PDF." },
            { n: "3", title: "Track & mark paid",     desc: "See all outstanding invoices. When paid, mark it done with one click." },
          ].map(s => (
            <div key={s.n} style={{ textAlign: "center", position: "relative" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#0d6e3f", color: "#fff", fontFamily: "Playfair Display,serif", fontSize: 22, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px", position: "relative", zIndex: 1, boxShadow: "0 4px 16px rgba(13,110,63,0.3)" }}>{s.n}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#0d1117", marginBottom: 8 }}>{s.title}</div>
              <div style={{ fontSize: 14, color: "#4a5568" }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ padding: "96px 6%" }}>
        <div style={{ color: "#0d6e3f", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>Features</div>
        <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: "clamp(28px,3.5vw,44px)", fontWeight: 900, color: "#0d1117", marginBottom: 52 }}>Everything you need, nothing you don't</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 20 }}>
          {[
            { icon: "🧾", title: "Smart invoice creation",   desc: "Generate professional invoices in seconds. Auto-numbered, client-linked." },
            { icon: "✅", title: "One-click mark as paid",   desc: "When cash lands, mark it paid instantly. Records stay clean automatically." },
            { icon: "👥", title: "Client management",        desc: "Keep all your clients organized. See their full invoice history at a glance." },
            { icon: "🔔", title: "Automatic reminders",      desc: "InvoiceFlow reminds clients 3 days before and on the due date automatically." },
            { icon: "📈", title: "Clear dashboard",          desc: "See exactly what's paid, outstanding, and overdue — in one view." },
            { icon: "📤", title: "Send via email or WhatsApp", desc: "Share invoices directly from the platform. Professional and fast." },
          ].map(f => (
            <div key={f.title} style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 16, padding: 28, cursor: "default", transition: "all 0.2s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#0d6e3f"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "#e1e8f0"; e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{ fontSize: 28, marginBottom: 14 }}>{f.icon}</div>
              <div style={{ fontFamily: "Outfit,sans-serif", fontSize: 17, fontWeight: 700, marginBottom: 7 }}>{f.title}</div>
              <div style={{ fontSize: 14, color: "#4a5568", lineHeight: 1.7 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" style={{ background: "#f6f8fa", padding: "96px 6%", textAlign: "center" }}>
        <div style={{ color: "#0d6e3f", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 12 }}>Pricing</div>
        <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: "clamp(28px,3.5vw,44px)", fontWeight: 900, color: "#0d1117", marginBottom: 8 }}>Simple, transparent pricing</h2>
        <p style={{ fontSize: 17, color: "#4a5568", marginBottom: 52 }}>Start free. Upgrade when you're ready.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20, maxWidth: 860, margin: "0 auto" }}>
          {[
            { name: "Starter",  price: "Free",          period: "",        desc: "Perfect for getting started",  features: ["Up to 10 invoices/month","Client management","Manual mark-as-paid","Email support"],                                     cta: "Start Free",       featured: false },
            { name: "Business", price: "KES 1,000",     period: "/month",  desc: "For growing businesses",       features: ["Unlimited invoices","Automatic reminders","Invoice history","Priority support","PDF downloads"],                        cta: "Start Free Trial", featured: true  },
            { name: "Pro",      price: "KES 2,500",     period: "/month",  desc: "For established teams",        features: ["Everything in Business","Advanced analytics","Multiple team members","Custom invoice branding","Dedicated support"],     cta: "Contact Us",       featured: false },
          ].map(p => (
            <div key={p.name} style={{ background: "#fff", border: `${p.featured ? "2px" : "1.5px"} solid ${p.featured ? "#0d6e3f" : "#e1e8f0"}`, borderRadius: 16, padding: 32, position: "relative", boxShadow: p.featured ? "0 0 0 4px #edf7f1" : "none" }}>
              {p.featured && <div style={{ position: "absolute", top: -13, left: "50%", transform: "translateX(-50%)", background: "#0d6e3f", color: "#fff", padding: "3px 14px", borderRadius: 20, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Most Popular</div>}
              <div style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#8896a8", marginBottom: 10 }}>{p.name}</div>
              <div style={{ marginBottom: 4 }}>
                <span style={{ fontFamily: "Playfair Display,serif", fontSize: 42, fontWeight: 900, color: "#0d1117" }}>{p.price}</span>
                <span style={{ fontSize: 14, color: "#8896a8" }}>{p.period}</span>
              </div>
              <p style={{ fontSize: 14, color: "#4a5568", marginBottom: 20 }}>{p.desc}</p>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10, marginBottom: 28, textAlign: "left" }}>
                {p.features.map(f => <li key={f} style={{ fontSize: 14, display: "flex", alignItems: "center", gap: 9 }}><span style={{ fontWeight: 700, color: "#0d6e3f" }}>✓</span>{f}</li>)}
              </ul>
              <Link href="/register" style={{ ...btnStyle(p.featured ? "primary" : "outline"), display: "block", textAlign: "center", width: "100%", padding: "11px" }}>{p.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      {/* FINAL CTA */}
      <section style={{ background: "linear-gradient(135deg,#0d1117 0%,#0d2d1a 100%)", padding: "96px 6%", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "relative", zIndex: 1, maxWidth: 620, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: "clamp(28px,4vw,48px)", fontWeight: 900, color: "#fff", marginBottom: 16 }}>Start creating invoices in under 60 seconds</h2>
          <p style={{ fontSize: 18, color: "rgba(255,255,255,0.65)", marginBottom: 36 }}>Join hundreds of Kenyan businesses already using InvoiceFlow to get paid faster.</p>
          <Link href="/register" style={{ ...btnStyle("white"), padding: "14px 32px", fontSize: 16, borderRadius: 12 }}>Get Started Free — It's Free →</Link>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginTop: 16 }}>No credit card required · Cancel anytime</p>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: "#0d1117", padding: "32px 6%", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img src="/logo-option-1.png" alt="InvoiceFlow logo" style={{ width: 28, height: 28, objectFit: "contain" }} />
          <span style={{ fontFamily: "Playfair Display,serif", color: "#fff", fontSize: 16, fontWeight: 700 }}>InvoiceFlow Kenya</span>
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          {[["Privacy","/privacy"],["Terms","/terms"],["Support","/support"]].map(([l,href]) => <Link key={l} href={href} style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>{l}</Link>)}
        </div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>© 2026 InvoiceFlow Kenya. Built in Nairobi 🇰🇪</div>
      </footer>
    </div>
  );
}

const navLinkStyle = { fontSize: 14, fontWeight: 500, color: "#4a5568", textDecoration: "none" };
const btnStyle = (v) => ({
  display: "inline-flex", alignItems: "center", gap: 7,
  padding: "8px 18px", borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: "pointer",
  transition: "all 0.15s", border: "none", textDecoration: "none",
  ...(v === "primary" ? { background: "#0d6e3f", color: "#fff" } : {}),
  ...(v === "outline" ? { background: "transparent", color: "#0d1117", border: "1.5px solid #d0dce8" } : {}),
  ...(v === "white"   ? { background: "#fff", color: "#0d6e3f" } : {}),
});
