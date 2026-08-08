// src/app/terms/page.jsx
"use client";
import Link from "next/link";

export default function TermsPage() {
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
            📄 Legal
          </div>
          <h1 style={{ fontFamily: "Playfair Display, serif", fontSize: "clamp(32px,4vw,48px)", fontWeight: 900, color: "#0d1117", marginBottom: 12, lineHeight: 1.2 }}>Terms of Service</h1>
          <p style={{ fontSize: 15, color: "#8896a8" }}>Last updated: January 1, 2025 &nbsp;·&nbsp; Effective: January 1, 2025</p>
        </div>

        <div style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 16, padding: "40px 48px" }}>
          <p style={introStyle}>
            Please read these Terms of Service carefully before using InvoiceFlow Kenya. By creating an account or using our platform, you agree to be bound by these terms. If you do not agree, please do not use the service.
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
                      <span style={{ color: "#0d6e3f", fontWeight: 700, marginTop: 1 }}>•</span>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          <div style={{ borderTop: "1px solid #e1e8f0", paddingTop: 28, marginTop: 8 }}>
            <h2 style={h2Style}>Contact Us</h2>
            <p style={paraStyle}>For questions about these Terms of Service, please contact:</p>
            <div style={{ background: "#f6f8fa", border: "1px solid #e1e8f0", borderRadius: 10, padding: "16px 20px", fontSize: 14, color: "#4a5568", lineHeight: 1.9 }}>
              <strong style={{ color: "#0d1117" }}>InvoiceFlow Kenya — Legal</strong><br />
              📧 legal@invoiceflow.co.ke<br />
              📍 Nairobi, Kenya<br />
              🇰🇪 Governed by the laws of Kenya
            </div>
          </div>
        </div>

        <div style={{ marginTop: 32, display: "flex", gap: 16, flexWrap: "wrap" }}>
          <Link href="/privacy" style={footerLink}>Privacy Policy →</Link>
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
            <Link key={l} href={href} style={{ fontSize: 13, color: l === "Terms" ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.4)", textDecoration: "none", fontWeight: l === "Terms" ? 600 : 400 }}>{l}</Link>
          ))}
        </div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>© 2024 InvoiceFlow Kenya. Built in Nairobi 🇰🇪</div>
      </footer>
    </div>
  );
}

const sections = [
  {
    title: "1. Acceptance of Terms",
    content: [
      "By accessing or using InvoiceFlow Kenya (\"Service\"), you agree to be bound by these Terms of Service and our Privacy Policy. These terms apply to all users, including free and paid accounts.",
      "We reserve the right to update these terms at any time. Continued use of the service after changes constitutes acceptance of the new terms.",
    ],
  },
  {
    title: "2. Description of Service",
    content: [
      "InvoiceFlow Kenya is a cloud-based invoicing and receivables management platform designed for Kenyan small and medium businesses. The service allows you to:",
    ],
    bullets: [
      "Create, send, and manage professional invoices in KES",
      "Track clients and their payment history",
      "Send automatic payment reminders via email and SMS",
      "Generate recurring invoices on a schedule",
      "Share public invoice links with clients",
    ],
  },
  {
    title: "3. Account Registration",
    content: [
      "To use InvoiceFlow Kenya, you must register for an account. You agree to provide accurate, current, and complete information during registration and to update such information as needed.",
      "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. Notify us immediately of any unauthorized use.",
    ],
  },
  {
    title: "4. Subscription Plans & Payment",
    content: [
      "InvoiceFlow Kenya offers the following plans:",
    ],
    bullets: [
      "Starter (Free): Up to 10 invoices per month — no payment required",
      "Business (KES 1,000/month): Unlimited invoices, automatic reminders, PDF downloads",
      "Pro (KES 2,500/month): All Business features plus analytics and team members",
    ],
  },
  {
    title: "5. Acceptable Use",
    content: [
      "You agree to use InvoiceFlow Kenya only for lawful business purposes. You must not:",
    ],
    bullets: [
      "Use the platform for fraudulent invoicing or misrepresentation",
      "Attempt to gain unauthorized access to other accounts or systems",
      "Upload malicious content or attempt to disrupt the service",
      "Use the platform to invoice for illegal goods or services",
      "Resell or sublicense access to the platform without written consent",
    ],
  },
  {
    title: "6. Data Ownership",
    content: [
      "You retain full ownership of all data you input into InvoiceFlow Kenya, including your business information, client details, and invoice records. We do not claim ownership of your data.",
      "You grant us a limited license to store and process your data solely to provide the service.",
    ],
  },
  {
    title: "7. Limitation of Liability",
    content: [
      "InvoiceFlow Kenya is provided \"as is\" without warranty of any kind. We do not guarantee uninterrupted or error-free service.",
      "To the maximum extent permitted by Kenyan law, InvoiceFlow Kenya shall not be liable for any indirect, incidental, or consequential damages arising from your use of the service, including loss of revenue or data.",
    ],
  },
  {
    title: "8. Termination",
    content: [
      "You may cancel your account at any time from the Settings page. Upon cancellation, your data will be retained for 90 days before permanent deletion, allowing you to export your records.",
      "We may suspend or terminate accounts that violate these Terms of Service, with or without prior notice.",
    ],
  },
  {
    title: "9. Governing Law",
    content: [
      "These Terms of Service are governed by the laws of the Republic of Kenya. Any disputes arising from these terms shall be subject to the exclusive jurisdiction of the courts of Nairobi, Kenya.",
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
