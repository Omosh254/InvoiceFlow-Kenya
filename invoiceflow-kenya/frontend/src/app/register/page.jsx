// src/app/register/page.jsx
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ businessName: "", name: "", email: "", password: "", phone: "" });
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.businessName || !form.name || !form.email || !form.password) return toast.error("Please fill in all required fields");
    if (form.password.length < 8) return toast.error("Password must be at least 8 characters");
    setLoading(true);
    try {
      await register(form);
      toast.success("Account created! Let's get you set up.");
      router.push("/onboarding");
    } catch (err) {
      toast.error(err?.error || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={wrapStyle}>
      <div style={cardStyle}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 32 }}>
          <div style={{ width: 38, height: 38, background: "#0d6e3f", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🧾</div>
          <span style={{ fontFamily: "Playfair Display,serif", fontSize: 20, fontWeight: 900, color: "#0d1117" }}>InvoiceFlow Kenya</span>
        </div>

        <h1 style={{ fontFamily: "Playfair Display,serif", fontSize: 26, fontWeight: 900, marginBottom: 6 }}>Create your account</h1>
        <p style={{ fontSize: 14, color: "#4a5568", marginBottom: 28 }}>Free to start. No credit card required.</p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Business name *" placeholder="e.g. Wanjiku Creative Studio" value={form.businessName} onChange={v => set("businessName", v)} />
          <Field label="Your full name *"  placeholder="e.g. Wanjiku Muthoni"        value={form.name}         onChange={v => set("name", v)} />
          <Field label="Email address *"  type="email" placeholder="you@business.co.ke" value={form.email} onChange={v => set("email", v)} />
          <Field label="Phone number"     type="tel"   placeholder="+254 700 000 000"   value={form.phone} onChange={v => set("phone", v)} />
          <Field label="Password *"       type="password" placeholder="At least 8 characters" value={form.password} onChange={v => set("password", v)} />

          <button type="submit" disabled={loading} style={{ ...submitStyle, opacity: loading ? 0.7 : 1, marginTop: 6 }}>
            {loading ? "Creating account..." : "Create Account →"}
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "#4a5568", marginTop: 24 }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "#0d6e3f", fontWeight: 600 }}>Log in</Link>
        </p>
      </div>
    </div>
  );
}

function Field({ label, placeholder, value, onChange, type = "text" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "#4a5568" }}>{label}</label>
      <input
        type={type} placeholder={placeholder} value={value}
        onChange={e => onChange(e.target.value)}
        style={{ background: "#f6f8fa", border: "1.5px solid #d0dce8", borderRadius: 9, padding: "9px 13px", fontSize: 14, color: "#0d1117", outline: "none", fontFamily: "Outfit,sans-serif" }}
      />
    </div>
  );
}

const wrapStyle = { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(ellipse 80% 60% at 50% 0%,#e8f5ee 0%,transparent 70%),linear-gradient(180deg,#fafffe 0%,#f0f9f4 100%)", padding: "40px 20px" };
const cardStyle = { background: "#fff", border: "1px solid #e1e8f0", borderRadius: 24, padding: "44px 40px", width: "100%", maxWidth: 440, boxShadow: "0 16px 48px rgba(0,0,0,0.10)" };
const submitStyle = { background: "#0d6e3f", color: "#fff", border: "none", borderRadius: 10, padding: "12px", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "Outfit,sans-serif", transition: "all 0.15s" };
