/**
 * src/components/ui/index.jsx
 * All shared UI primitives in one file.
 * Import: import { Button, Badge, Input, Modal, Card } from "@/components/ui";
 */
"use client";
import { cx } from "@/lib/utils";

/* ── Button ─────────────────────────────────────────────────────────────── */
export function Button({
  children, variant = "primary", size = "md",
  className, disabled, loading, onClick, type = "button", ...props
}) {
  const base = "inline-flex items-center gap-2 font-medium cursor-pointer border transition-all duration-150 rounded-btn";
  const variants = {
    primary:  "bg-green text-white border-green hover:bg-green2 shadow-sm hover:shadow-md",
    outline:  "bg-transparent text-ink border-border2 hover:border-green hover:text-green",
    ghost:    "bg-transparent text-text2 border-transparent hover:bg-surface2 hover:text-ink",
    danger:   "bg-red-bg text-red border-red/20 hover:bg-red/15",
    success:  "bg-green-bg text-green border-green-bg2 hover:bg-green-bg2",
    white:    "bg-white text-green border-border hover:bg-green-bg",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-md",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={cx(base, variants[variant], sizes[size], disabled && "opacity-50 cursor-not-allowed", className)}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}

/* ── Badge ──────────────────────────────────────────────────────────────── */
export function Badge({ status, dueAt, children }) {
  const map = {
    "badge-paid":      "bg-green-bg text-green border border-green-bg2",
    "badge-unpaid":    "bg-amber-bg text-amber border border-amber/20",
    "badge-overdue":   "bg-red-bg text-red border border-red/20",
    "badge-cancelled": "bg-surface3 text-text3 border border-border",
  };

  let cls = "badge-unpaid";
  let label = children || "Unpaid";

  if (status === "paid")      { cls = "badge-paid";      label = children || "Paid ✓"; }
  if (status === "cancelled") { cls = "badge-cancelled";  label = children || "Cancelled"; }
  if (status === "unpaid" && dueAt) {
    const today = new Date().toISOString().slice(0,10);
    if (dueAt < today) { cls = "badge-overdue"; label = children || "Overdue"; }
  }

  return (
    <span className={cx("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold", map[cls])}>
      {label}
    </span>
  );
}

/* ── Input ──────────────────────────────────────────────────────────────── */
export function Input({ label, error, prefix, className, ...props }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-semibold text-text2">{label}</label>}
      <div className={cx("flex", prefix && "items-center")}>
        {prefix && (
          <span className="bg-surface3 border border-r-0 border-border2 rounded-l-input px-3 py-2 text-xs text-text3 font-semibold whitespace-nowrap">
            {prefix}
          </span>
        )}
        <input
          className={cx(
            "w-full bg-surface2 border border-border2 px-3 py-2 text-sm text-ink",
            "outline-none transition-all duration-150",
            "focus:border-green focus:ring-2 focus:ring-green/10",
            prefix ? "rounded-r-input" : "rounded-input",
            error && "border-red focus:border-red focus:ring-red/10",
            className
          )}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red mt-0.5">{error}</p>}
    </div>
  );
}

/* ── Select ─────────────────────────────────────────────────────────────── */
export function Select({ label, error, children, className, ...props }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-semibold text-text2">{label}</label>}
      <select
        className={cx(
          "w-full bg-surface2 border border-border2 rounded-input px-3 py-2 text-sm text-ink",
          "outline-none transition-all duration-150",
          "focus:border-green focus:ring-2 focus:ring-green/10",
          error && "border-red",
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red mt-0.5">{error}</p>}
    </div>
  );
}

/* ── Textarea ────────────────────────────────────────────────────────────── */
export function Textarea({ label, error, className, ...props }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-semibold text-text2">{label}</label>}
      <textarea
        className={cx(
          "w-full bg-surface2 border border-border2 rounded-input px-3 py-2 text-sm text-ink",
          "outline-none transition-all duration-150 resize-y min-h-20",
          "focus:border-green focus:ring-2 focus:ring-green/10",
          error && "border-red",
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red mt-0.5">{error}</p>}
    </div>
  );
}

/* ── Modal ──────────────────────────────────────────────────────────────── */
export function Modal({ open, onClose, title, subtitle, children, footer, maxWidth = "max-w-2xl" }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={cx("bg-white rounded-2xl shadow-2xl w-full max-h-[90vh] overflow-y-auto border border-border", maxWidth)}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-ink" style={{fontFamily:"Playfair Display,serif"}}>{title}</h2>
            {subtitle && <p className="text-xs text-text3 mt-1">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="text-text3 hover:text-ink text-lg leading-none ml-4 mt-0.5">✕</button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-border flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

/* ── Card ────────────────────────────────────────────────────────────────── */
export function Card({ children, className, ...props }) {
  return (
    <div
      className={cx("bg-white border border-border rounded-2xl", className)}
      {...props}
    >
      {children}
    </div>
  );
}

/* ── StatCard ─────────────────────────────────────────────────────────────── */
export function StatCard({ icon, label, value, sub, accent = "green" }) {
  const accents = {
    green: "bg-green-bg",
    amber: "bg-amber-bg",
    red:   "bg-red-bg",
    blue:  "bg-blue-bg",
  };
  return (
    <Card className="p-5">
      <div className={cx("w-9 h-9 rounded-lg flex items-center justify-center text-base mb-3", accents[accent])}>
        {icon}
      </div>
      <div className="text-xs text-text3 font-medium mb-1">{label}</div>
      <div className="text-2xl font-black text-ink" style={{fontFamily:"Playfair Display,serif"}}>{value}</div>
      {sub && <div className="text-xs text-text3 mt-1">{sub}</div>}
    </Card>
  );
}

/* ── Empty State ─────────────────────────────────────────────────────────── */
export function Empty({ icon, title, description, action }) {
  return (
    <div className="text-center py-16 px-6">
      <div className="text-5xl mb-4 opacity-40">{icon}</div>
      <h3 className="text-base font-bold text-text2 mb-2">{title}</h3>
      <p className="text-sm text-text3 mb-5">{description}</p>
      {action}
    </div>
  );
}

/* ── Spinner ─────────────────────────────────────────────────────────────── */
export function Spinner({ size = "md" }) {
  const sizes = { sm: "w-4 h-4 border-2", md: "w-6 h-6 border-2", lg: "w-10 h-10 border-3" };
  return (
    <div
      className={cx("rounded-full border-border2 border-t-green animate-spin", sizes[size])}
      aria-label="Loading"
    />
  );
}

/* ── Page Loader ─────────────────────────────────────────────────────────── */
export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Spinner size="lg" />
    </div>
  );
}

/* ── Divider ─────────────────────────────────────────────────────────────── */
export function Divider() {
  return <div className="h-px bg-border my-4" />;
}
