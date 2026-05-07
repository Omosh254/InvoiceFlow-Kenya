// src/app/login/page.jsx
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error("Please fill in all fields");
    setLoading(true);
    try {
      await login(form.email, form.password);
      router.push("/dashboard");
    } catch (err) {
      toast.error(err?.error || "Invalid email or password");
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

        <h1 style={{ fontFamily: "Playfair Display,serif", fontSize: 26, fontWeight: 900, marginBottom: 6 }}>Welcome back</h1>
        <p style={{ fontSize: 14, color: "#4a5568", marginBottom: 28 }}>Log in to your account</p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={fieldStyle}>
            <label style={labelStyle}>Email address</label>
            <input style={inputStyle} type="email" placeholder="you@business.co.ke" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </div>
          <div style={fieldStyle}>
            <label style={labelStyle}>Password</label>
            <input style={inputStyle} type="password" placeholder="Enter your password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          </div>
          <button type="submit" disabled={loading} style={{ ...submitStyle, opacity: loading ? 0.7 : 1 }}>
            {loading ? "Logging in..." : "Log in →"}
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "#4a5568", marginTop: 24 }}>
          Don't have an account?{" "}
          <Link href="/register" style={{ color: "#0d6e3f", fontWeight: 600 }}>Create one free</Link>
        </p>
      </div>
    </div>
  );
}

const wrapStyle = { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(ellipse 80% 60% at 50% 0%,#e8f5ee 0%,transparent 70%),linear-gradient(180deg,#fafffe 0%,#f0f9f4 100%)", padding: "40px 20px" };
const cardStyle = { background: "#fff", border: "1px solid #e1e8f0", borderRadius: 24, padding: "48px 40px", width: "100%", maxWidth: 420, boxShadow: "0 16px 48px rgba(0,0,0,0.10)" };
const fieldStyle = { display: "flex", flexDirection: "column", gap: 5 };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "#4a5568" };
const inputStyle = { background: "#f6f8fa", border: "1.5px solid #d0dce8", borderRadius: 9, padding: "10px 13px", fontSize: 14, color: "#0d1117", outline: "none", fontFamily: "Outfit,sans-serif", transition: "border-color 0.15s" };
const submitStyle = { background: "#0d6e3f", color: "#fff", border: "none", borderRadius: 10, padding: "12px", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "Outfit,sans-serif", marginTop: 4, transition: "all 0.15s" };
