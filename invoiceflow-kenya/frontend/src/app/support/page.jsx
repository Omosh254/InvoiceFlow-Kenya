// src/app/support/page.jsx
"use client";
import Link from "next/link";
import { useState } from "react";

const FAQS = [
  {
    q: "How do I create my first invoice?",
    a: "After logging in, go to the Invoices page and click 'New Invoice'. Add a client, fill in the line items with descriptions and amounts, set a due date, and hit 'Create Invoice'. You can then send it via email or WhatsApp directly from the platform.",
  },
  {
    q: "How do I mark an invoice as paid?",
    a: "Open the invoice from your Invoices list, click the kebab (⋯) menu on the right, and select 'Mark as Paid'. You'll be prompted to enter the payment method, date, and an optional note.",
  },
  {
    q: "Can my clients pay online through InvoiceFlow?",
    a: "The current version supports manual payment recording only — you mark invoices as paid once your client has paid you (e.g. via M-Pesa, bank transfer, or cash). Online payment collection is planned for a future release.",
  },
  {
    q: "How do automatic reminders work?",
    a: "On Business and Pro plans, InvoiceFlow automatically sends email reminders to your clients 3 days before an invoice is due, and again if it becomes overdue. SMS reminders are also available. You can also send manual reminders anytime from the Reminders page.",
  },
  {
    q: "How do I share an invoice with my client?",
    a: "Every invoice has a unique public link. Click the kebab (⋯) menu on any invoice and select 'Copy Link'. Send this link to your client — they can view the professional invoice in their browser without needing an InvoiceFlow account.",
  },
  {
    q: "Can I set up recurring invoices?",
    a: "Yes! You can create recurring schedules for clients you invoice regularly. Go to Invoices → Recurring and set the frequency (weekly, monthly, quarterly, or yearly). InvoiceFlow will automatically generate the invoice on the due date.",
  },
  {
    q: "What invoice formats/currencies are supported?",
    a: "InvoiceFlow Kenya is built for Kenyan businesses and uses KES (Kenyan Shillings) as the default currency. Invoice PDFs are professional, branded, and ready to send to clients.",
  },
  {
    q: "How do I add team members to my account?",
    a: "Team member management is available on the Pro plan. Go to Settings → Team to invite colleagues. You can assign roles: Admin, Accountant, or Viewer, each with different permission levels.",
  },
  {
    q: "Can I change my invoice number format?",
    a: "Yes. Go to Settings → Business Profile to set your invoice prefix (e.g. 'INV', 'KE', or your company initials) and starting number. New invoices will auto-increment from that point.",
  },
  {
    q: "How do I cancel my subscription?",
    a: "You can cancel at any time from Settings → Subscription. Your account will remain active until the end of the billing period. Your data is kept for 90 days after cancellation so you can export your records.",
  },
];

const CATEGORIES = [
  { icon: "🚀", title: "Getting Started", desc: "Account setup, onboarding, first invoice", href: "#faq" },
  { icon: "🧾", title: "Invoices & Billing", desc: "Creating, sending, and managing invoices", href: "#faq" },
  { icon: "👥", title: "Clients", desc: "Adding clients, history, and contact info", href: "#faq" },
  { icon: "🔔", title: "Reminders", desc: "Automatic and manual payment reminders", href: "#faq" },
  { icon: "⚙️", title: "Account & Settings", desc: "Profile, password, team, subscription", href: "#faq" },
  { icon: "💳", title: "Plans & Pricing", desc: "Upgrade, cancel, billing questions", href: "#faq" },
];

export default function SupportPage() {
  const [openFaq, setOpenFaq] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div style={{ fontFamily: "Outfit, sans-serif", background: "#f6f8fa", minHeight: "100vh" }}>
      {/* NAV */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 6%", height: 68,
        background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(0,0,0,0.07)",
      }}>
        <Link href="/landing" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
          <img src="/logo-option-1.png" alt="InvoiceFlow logo" style={{ width: 36, height: 36, objectFit: "contain" }} />
          <span style={{ fontFamily: "Playfair Display, serif", fontSize: 20, fontWeight: 700, color: "#0d1117" }}>
            Invoice<span style={{ color: "#0d6e3f" }}>Flow</span>
          </span>
        </Link>
        <div style={{ display: "flex", gap: 10 }}>
          <Link href="/login" style={btnStyle("outline")}>Log in</Link>
          <Link href="/register" style={btnStyle("primary")}>Get started free</Link>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ background: "linear-gradient(135deg,#0d1117 0%,#0d2d1a 100%)", padding: "64px 6% 80px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "rgba(110,231,160,0.15)", border: "1px solid rgba(110,231,160,0.3)", color: "#6ee7a0", borderRadius: 20, padding: "5px 14px", fontSize: 12, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 20 }}>
          💬 Support Center
        </div>
        <h1 style={{ fontFamily: "Playfair Display, serif", fontSize: "clamp(28px,4vw,44px)", fontWeight: 900, color: "#fff", marginBottom: 14 }}>How can we help you?</h1>
        <p style={{ fontSize: 17, color: "rgba(255,255,255,0.6)", maxWidth: 480, margin: "0 auto" }}>
          Find answers in our FAQ or send us a message — we respond within 24 hours.
        </p>
      </section>

      <div style={{ maxWidth: 880, margin: "0 auto", padding: "0 24px 96px" }}>

        {/* CONTACT CARDS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, marginTop: -32, marginBottom: 64 }}>
          {[
            { icon: "📧", title: "Email Support", desc: "support@invoiceflow.co.ke", sub: "Response within 24 hours", href: "mailto:support@invoiceflow.co.ke", external: false },
            { icon: "💬", title: "WhatsApp", desc: "+254 714 292 147", sub: "Mon–Fri, 8am–6pm EAT", href: "https://wa.me/254714292147", external: true },
            { icon: "📖", title: "Documentation", desc: "Read the full guide", sub: "Detailed how-to articles", href: "#faq", external: false },
          ].map(card => (
            <a key={card.title} href={card.href} target={card.external ? "_blank" : undefined} rel={card.external ? "noopener noreferrer" : undefined} style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 14, padding: "24px 22px", textDecoration: "none", display: "block", transition: "all 0.2s", boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "#0d6e3f"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "#e1e8f0"; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{ fontSize: 28, marginBottom: 10 }}>{card.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#0d1117", marginBottom: 4 }}>{card.title}</div>
              <div style={{ fontSize: 13, color: "#0d6e3f", fontWeight: 600, marginBottom: 3 }}>{card.desc}</div>
              <div style={{ fontSize: 12, color: "#8896a8" }}>{card.sub}</div>
            </a>
          ))}
        </div>

        {/* CATEGORIES */}
        <div style={{ marginBottom: 64 }}>
          <h2 style={{ fontFamily: "Playfair Display, serif", fontSize: 26, fontWeight: 800, color: "#0d1117", marginBottom: 8 }}>Browse by Topic</h2>
          <p style={{ fontSize: 14, color: "#8896a8", marginBottom: 28 }}>Find answers faster by topic area.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
            {CATEGORIES.map(cat => (
              <a key={cat.title} href={cat.href} style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 12, padding: "18px 20px", textDecoration: "none", display: "flex", alignItems: "flex-start", gap: 14, transition: "all 0.2s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#0d6e3f"; e.currentTarget.style.background = "#f8fdf9"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#e1e8f0"; e.currentTarget.style.background = "#fff"; }}
              >
                <span style={{ fontSize: 22 }}>{cat.icon}</span>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#0d1117", marginBottom: 3 }}>{cat.title}</div>
                  <div style={{ fontSize: 12, color: "#8896a8", lineHeight: 1.5 }}>{cat.desc}</div>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div id="faq" style={{ marginBottom: 64 }}>
          <h2 style={{ fontFamily: "Playfair Display, serif", fontSize: 26, fontWeight: 800, color: "#0d1117", marginBottom: 8 }}>Frequently Asked Questions</h2>
          <p style={{ fontSize: 14, color: "#8896a8", marginBottom: 28 }}>Quick answers to common questions.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {FAQS.map((faq, i) => (
              <div key={i} style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 12, overflow: "hidden" }}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 22px", background: "none", border: "none", cursor: "pointer", textAlign: "left", gap: 16 }}
                >
                  <span style={{ fontSize: 15, fontWeight: 600, color: "#0d1117" }}>{faq.q}</span>
                  <span style={{ fontSize: 20, color: "#8896a8", flexShrink: 0, transform: openFaq === i ? "rotate(45deg)" : "none", transition: "transform 0.2s" }}>+</span>
                </button>
                {openFaq === i && (
                  <div style={{ padding: "0 22px 18px", fontSize: 14, color: "#4a5568", lineHeight: 1.8, borderTop: "1px solid #f0f4f8" }}>
                    <p style={{ marginTop: 14, marginBottom: 0 }}>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CONTACT FORM */}
        <div>
          <h2 style={{ fontFamily: "Playfair Display, serif", fontSize: 26, fontWeight: 800, color: "#0d1117", marginBottom: 8 }}>Still need help?</h2>
          <p style={{ fontSize: 14, color: "#8896a8", marginBottom: 28 }}>Send us a message and we'll get back to you within 24 hours.</p>

          {submitted ? (
            <div style={{ background: "#edf7f1", border: "1.5px solid #b6dfc5", borderRadius: 14, padding: "36px 32px", textAlign: "center" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
              <h3 style={{ fontFamily: "Playfair Display, serif", fontSize: 22, fontWeight: 800, color: "#0d1117", marginBottom: 8 }}>Message Sent!</h3>
              <p style={{ fontSize: 14, color: "#4a5568" }}>Thanks for reaching out. Our team will reply to <strong>{form.email}</strong> within 24 hours.</p>
              <button onClick={() => { setSubmitted(false); setForm({ name: "", email: "", subject: "", message: "" }); }} style={{ marginTop: 20, padding: "10px 22px", background: "#0d6e3f", color: "#fff", border: "none", borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 14, padding: "36px 40px", display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
                <div>
                  <label style={labelStyle}>Your Name *</label>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Jane Mwangi" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Email Address *</label>
                  <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="jane@business.co.ke" style={inputStyle} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Subject *</label>
                <select required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} style={inputStyle}>
                  <option value="">Select a topic...</option>
                  <option>Getting started</option>
                  <option>Invoice issue</option>
                  <option>Client management</option>
                  <option>Reminders & notifications</option>
                  <option>Billing & subscription</option>
                  <option>Account & settings</option>
                  <option>Bug report</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Message *</label>
                <textarea required rows={5} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Describe your issue or question in detail..." style={{ ...inputStyle, resize: "vertical", fontFamily: "Outfit, sans-serif" }} />
              </div>
              <button type="submit" style={{ alignSelf: "flex-start", padding: "12px 28px", background: "#0d6e3f", color: "#fff", border: "none", borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                Send Message →
              </button>
            </form>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <footer style={{ background: "#0d1117", padding: "32px 6%", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img src="/logo-option-1.png" alt="InvoiceFlow logo" style={{ width: 28, height: 28, objectFit: "contain" }} />
          <span style={{ fontFamily: "Playfair Display,serif", color: "#fff", fontSize: 16, fontWeight: 700 }}>InvoiceFlow Kenya</span>
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          {[["Privacy", "/privacy"], ["Terms", "/terms"], ["Support", "/support"]].map(([l, href]) => (
            <Link key={l} href={href} style={{ fontSize: 13, color: l === "Support" ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.4)", textDecoration: "none", fontWeight: l === "Support" ? 600 : 400 }}>{l}</Link>
          ))}
        </div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>© 2024 InvoiceFlow Kenya. Built in Nairobi 🇰🇪</div>
      </footer>
    </div>
  );
}

const labelStyle = { display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 };
const inputStyle = { width: "100%", padding: "10px 14px", border: "1.5px solid #e1e8f0", borderRadius: 9, fontSize: 14, color: "#0d1117", outline: "none", boxSizing: "border-box", fontFamily: "Outfit, sans-serif", background: "#fff" };
const btnStyle = (v) => ({
  display: "inline-flex", alignItems: "center",
  padding: "8px 18px", borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: "pointer",
  transition: "all 0.15s", textDecoration: "none",
  ...(v === "primary" ? { background: "#0d6e3f", color: "#fff", border: "none" } : {}),
  ...(v === "outline" ? { background: "transparent", color: "#0d1117", border: "1.5px solid #d0dce8" } : {}),
});
