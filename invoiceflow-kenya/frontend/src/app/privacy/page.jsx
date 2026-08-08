// src/app/privacy/page.jsx
"use client";
import Link from "next/link";

export default function PrivacyPage() {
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

      {/* CONTENT */}
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "64px 24px 96px" }}>
        {/* Header */}
        <div style={{ marginBottom: 48 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "#edf7f1", border: "1px solid #b6dfc5", color: "#0d6e3f", borderRadius: 20, padding: "5px 14px", fontSize: 12, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", marginBottom: 20 }}>
            🔒 Legal
          </div>
          <h1 style={{ fontFamily: "Playfair Display, serif", fontSize: "clamp(32px,4vw,48px)", fontWeight: 900, color: "#0d1117", marginBottom: 12, lineHeight: 1.2 }}>Privacy Policy</h1>
          <p style={{ fontSize: 15, color: "#8896a8" }}>Last updated: January 1, 2025 &nbsp;·&nbsp; Effective: January 1, 2025</p>
        </div>

        <div style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 16, padding: "40px 48px" }}>
          <p style={introStyle}>
            InvoiceFlow Kenya ("we", "us", or "our") is committed to protecting your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our invoicing platform.
          </p>

          {sections.map((s, i) => (
            <div key={i} style={{ marginBottom: 36 }}>
              <h2 style={h2Style}>{s.title}</h2>
              {s.content.map((para, j) => (
                <p key={j} style={paraStyle}>{para}</p>
              ))}
              {s.bullets && (
                <ul style={{ margin: "12px 0 0 0", padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
                  {s.bullets.map((b, k) => (
                    <li key={k} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 14, color: "#4a5568", lineHeight: 1.7 }}>
                      <span style={{ color: "#0d6e3f", fontWeight: 700, marginTop: 1 }}>✓</span>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          <div style={{ borderTop: "1px solid #e1e8f0", paddingTop: 28, marginTop: 8 }}>
            <h2 style={h2Style}>Contact Us</h2>
            <p style={paraStyle}>If you have any questions about this Privacy Policy, please contact us:</p>
            <div style={{ background: "#f6f8fa", border: "1px solid #e1e8f0", borderRadius: 10, padding: "16px 20px", fontSize: 14, color: "#4a5568", lineHeight: 1.9 }}>
              <strong style={{ color: "#0d1117" }}>InvoiceFlow Kenya</strong><br />
              📧 privacy@invoiceflow.co.ke<br />
              📍 Nairobi, Kenya<br />
              🇰🇪 Built under Kenyan law
            </div>
          </div>
        </div>

        <div style={{ marginTop: 32, display: "flex", gap: 16, flexWrap: "wrap" }}>
          <Link href="/terms" style={footerLink}>Terms of Service →</Link>
          <Link href="/support" style={footerLink}>Support →</Link>
          <Link href="/landing" style={{ ...footerLink, color: "#8896a8" }}>← Back to Home</Link>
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
            <Link key={l} href={href} style={{ fontSize: 13, color: l === "Privacy" ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.4)", textDecoration: "none", fontWeight: l === "Privacy" ? 600 : 400 }}>{l}</Link>
          ))}
        </div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>© 2024 InvoiceFlow Kenya. Built in Nairobi 🇰🇪</div>
      </footer>
    </div>
  );
}

const sections = [
  {
    title: "1. Information We Collect",
    content: ["We collect information you provide directly to us when you register, create invoices, or contact support."],
    bullets: [
      "Business information: company name, address, KRA PIN, contact details",
      "User account information: name, email address, password (hashed)",
      "Invoice data: client names, amounts, payment records, line items",
      "Client information: names, emails, phone numbers you add to the platform",
      "Usage data: pages visited, features used, login timestamps",
    ],
  },
  {
    title: "2. How We Use Your Information",
    content: ["We use the information we collect to provide, maintain, and improve our services."],
    bullets: [
      "Create and manage your InvoiceFlow account",
      "Generate and store invoices on your behalf",
      "Send payment reminders to your clients via email or SMS",
      "Provide customer support and respond to inquiries",
      "Improve our platform based on usage patterns",
      "Comply with legal obligations under Kenyan law",
    ],
  },
  {
    title: "3. Data Sharing & Disclosure",
    content: [
      "We do not sell your personal information to third parties. We may share your information only in the following circumstances:",
    ],
    bullets: [
      "With service providers (email delivery, SMS gateway) solely to operate our platform",
      "When required by Kenyan law or legal process",
      "To protect the rights and safety of InvoiceFlow, our users, and the public",
      "With your explicit consent",
    ],
  },
  {
    title: "4. Data Storage & Security",
    content: [
      "Your data is stored on secure servers with industry-standard encryption. We implement technical and organizational measures to protect your information against unauthorized access, alteration, or destruction.",
      "All passwords are hashed using bcrypt. All API communications use HTTPS/TLS encryption.",
    ],
  },
  {
    title: "5. Data Retention",
    content: [
      "We retain your account data for as long as your account is active. If you close your account, we will delete or anonymize your personal data within 90 days, unless we are required by law to retain it longer.",
      "Invoice records may be retained for up to 7 years to comply with Kenyan tax and accounting regulations.",
    ],
  },
  {
    title: "6. Your Rights",
    content: ["You have the following rights regarding your personal data:"],
    bullets: [
      "Access: Request a copy of the personal data we hold about you",
      "Correction: Request correction of inaccurate data",
      "Deletion: Request deletion of your account and associated data",
      "Portability: Export your invoice data in a standard format",
      "Objection: Object to certain types of processing",
    ],
  },
  {
    title: "7. Cookies",
    content: [
      "We use minimal cookies strictly necessary for authentication and session management. We do not use advertising or tracking cookies.",
    ],
  },
  {
    title: "8. Changes to This Policy",
    content: [
      "We may update this Privacy Policy from time to time. We will notify you of significant changes by email or by posting a notice on the platform at least 14 days before the changes take effect.",
    ],
  },
];

const h2Style = { fontFamily: "Playfair Display, serif", fontSize: 20, fontWeight: 800, color: "#0d1117", marginBottom: 12, marginTop: 0 };
const paraStyle = { fontSize: 14, color: "#4a5568", lineHeight: 1.8, marginBottom: 10, marginTop: 0 };
const introStyle = { fontSize: 15, color: "#4a5568", lineHeight: 1.8, marginBottom: 36, marginTop: 0, paddingBottom: 36, borderBottom: "1px solid #e1e8f0" };
const footerLink = { fontSize: 14, color: "#0d6e3f", textDecoration: "none", fontWeight: 600 };
const btnStyle = (v) => ({
  display: "inline-flex", alignItems: "center",
  padding: "8px 18px", borderRadius: 9, fontSize: 14, fontWeight: 600, cursor: "pointer",
  transition: "all 0.15s", textDecoration: "none",
  ...(v === "primary" ? { background: "#0d6e3f", color: "#fff", border: "none" } : {}),
  ...(v === "outline" ? { background: "transparent", color: "#0d1117", border: "1.5px solid #d0dce8" } : {}),
});
