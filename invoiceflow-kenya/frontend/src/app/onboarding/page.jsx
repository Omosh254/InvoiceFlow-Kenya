// src/app/onboarding/page.jsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { onboardingApi } from "@/lib/api";
import toast from "react-hot-toast";

const SELL_OPTIONS = [
  { k: "services",   icon: "🛠️",  label: "Services"       },
  { k: "products",   icon: "📦",  label: "Products"       },
  { k: "consulting", icon: "💼",  label: "Consulting"     },
  { k: "creative",   icon: "🎨",  label: "Creative work"  },
  { k: "food",       icon: "🍽️", label: "Food & drink"  },
  { k: "other",      icon: "✨",  label: "Other"          },
];

const CURRENCIES = [
  { k: "KES", flag: "🇰🇪" }, { k: "USD", flag: "🇺🇸" },
  { k: "EUR", flag: "🇪🇺" }, { k: "GBP", flag: "🇬🇧" },
  { k: "UGX", flag: "🇺🇬" }, { k: "TZS", flag: "🇹🇿" },
];

export default function OnboardingPage() {
  const router  = useRouter();
  const [step,  setStep]  = useState(0);
  const [data,  setData]  = useState({ businessName: "", whatYouSell: "", currency: "KES" });
  const [saving, setSaving] = useState(false);

  const steps = [
    { label: "Step 1 of 3", title: "What's your business name?", sub: "This will appear on all your invoices." },
    { label: "Step 2 of 3", title: "What do you sell?",           sub: "We'll tailor the experience for you." },
    { label: "Step 3 of 3", title: "Your preferred currency",     sub: "You can change this in settings anytime." },
  ];

  const canNext = [
    data.businessName.trim().length > 1,
    !!data.whatYouSell,
    !!data.currency,
  ][step];

  const handleComplete = async () => {
    setSaving(true);
    try {
      await onboardingApi.complete(data);
      toast.success(`Welcome to InvoiceFlow, ${data.businessName}! 🎉`);
      router.push("/dashboard");
    } catch {
      toast.error("Could not save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(ellipse 80% 60% at 50% 0%,#e8f5ee 0%,transparent 70%),linear-gradient(180deg,#fafffe 0%,#f0f9f4 100%)", padding: "40px 20px" }}>
      <div style={{ background: "#fff", border: "1px solid #e1e8f0", borderRadius: 24, padding: "48px 40px", width: "100%", maxWidth: 480, boxShadow: "0 16px 48px rgba(0,0,0,0.10)" }}>

        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 32 }}>
          <div style={{ width: 38, height: 38, background: "#0d6e3f", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🧾</div>
          <span style={{ fontFamily: "Playfair Display,serif", fontSize: 18, fontWeight: 900, color: "#0d1117" }}>InvoiceFlow Kenya</span>
        </div>

        {/* Progress dots */}
        <div style={{ display: "flex", gap: 8, marginBottom: 32 }}>
          {[0,1,2].map(i => (
            <div key={i} style={{ height: 4, flex: 1, borderRadius: 2, background: i < step ? "#0d6e3f" : i === step ? "#16a862" : "#e1e8f0", transition: "background 0.3s" }} />
          ))}
        </div>

        {/* Step header */}
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "#0d6e3f", marginBottom: 8 }}>{steps[step].label}</div>
        <h2 style={{ fontFamily: "Playfair Display,serif", fontSize: 26, fontWeight: 900, color: "#0d1117", marginBottom: 6 }}>{steps[step].title}</h2>
        <p style={{ fontSize: 14, color: "#4a5568", marginBottom: 28 }}>{steps[step].sub}</p>

        {/* Step 1 — Business name */}
        {step === 0 && (
          <input
            autoFocus placeholder="e.g. Wanjiku Creative Studio"
            value={data.businessName}
            onChange={e => setData(d => ({ ...d, businessName: e.target.value }))}
            style={inputStyle}
          />
        )}

        {/* Step 2 — What you sell */}
        {step === 1 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {SELL_OPTIONS.map(opt => (
              <div key={opt.k} onClick={() => setData(d => ({ ...d, whatYouSell: opt.k }))}
                style={{ border: `2px solid ${data.whatYouSell === opt.k ? "#0d6e3f" : "#e1e8f0"}`, borderRadius: 10, padding: "14px 10px", cursor: "pointer", textAlign: "center", transition: "all 0.15s", background: data.whatYouSell === opt.k ? "#edf7f1" : "#fff" }}
              >
                <div style={{ fontSize: 24, marginBottom: 6 }}>{opt.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#0d1117" }}>{opt.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Step 3 — Currency */}
        {step === 2 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {CURRENCIES.map(c => (
              <div key={c.k} onClick={() => setData(d => ({ ...d, currency: c.k }))}
                style={{ border: `2px solid ${data.currency === c.k ? "#0d6e3f" : "#e1e8f0"}`, borderRadius: 10, padding: "14px 10px", cursor: "pointer", textAlign: "center", transition: "all 0.15s", background: data.currency === c.k ? "#edf7f1" : "#fff" }}
              >
                <div style={{ fontSize: 24, marginBottom: 6 }}>{c.flag}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#0d1117" }}>{c.k}</div>
              </div>
            ))}
          </div>
        )}

        {/* Navigation */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 28 }}>
          {step > 0
            ? <button onClick={() => setStep(s => s - 1)} style={backBtnStyle}>← Back</button>
            : <div />
          }
          {step < 2
            ? <button disabled={!canNext} onClick={() => setStep(s => s + 1)} style={{ ...nextBtnStyle, opacity: canNext ? 1 : 0.4 }}>Continue →</button>
            : <button disabled={!canNext || saving} onClick={handleComplete} style={{ ...nextBtnStyle, opacity: canNext && !saving ? 1 : 0.5 }}>
                {saving ? "Saving..." : "🚀 Let's go →"}
              </button>
          }
        </div>
      </div>
    </div>
  );
}

const inputStyle = { width: "100%", background: "#f6f8fa", border: "1.5px solid #d0dce8", borderRadius: 9, padding: "11px 14px", fontSize: 15, color: "#0d1117", outline: "none", fontFamily: "Outfit,sans-serif" };
const backBtnStyle = { background: "transparent", border: "1px solid #d0dce8", color: "#4a5568", padding: "8px 16px", borderRadius: 8, fontSize: 13, cursor: "pointer", fontFamily: "Outfit,sans-serif" };
const nextBtnStyle = { background: "#0d6e3f", color: "#fff", border: "none", padding: "10px 20px", borderRadius: 9, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "Outfit,sans-serif" };
