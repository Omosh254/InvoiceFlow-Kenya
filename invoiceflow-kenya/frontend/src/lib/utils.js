/**
 * src/lib/utils.js
 * Shared formatting utilities used across the app.
 */

/** Format a number as Kenyan Shillings: "KES 85,000" */
export const fmtKES = (amount, currency = "KES") => {
  const n = parseFloat(amount) || 0;
  return `${currency} ${n.toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

/** Format ISO date string as "15 Nov 2024" */
export const fmtDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-KE", {
    day: "numeric", month: "short", year: "numeric",
  });
};

/** True if a date string is before today */
export const isOverdue = (dueAt, status) => {
  if (status === "paid") return false;
  return dueAt < new Date().toISOString().slice(0, 10);
};

/** Return status display info */
export const statusInfo = (status, dueAt) => {
  if (status === "paid") return { label: "Paid", cls: "badge-paid" };
  if (status === "cancelled") return { label: "Cancelled", cls: "badge-cancelled" };
  if (isOverdue(dueAt, status)) return { label: "Overdue", cls: "badge-overdue" };
  return { label: "Unpaid", cls: "badge-unpaid" };
};

/** Simple classname joiner */
export const cx = (...classes) => classes.filter(Boolean).join(" ");

/** Truncate a string to maxLen chars */
export const truncate = (str, maxLen = 40) =>
  str && str.length > maxLen ? str.slice(0, maxLen) + "…" : str || "";

/** Get initials from a name: "Wanjiku Muthoni" → "WM" */
export const initials = (name = "") =>
  name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();

/** Today's date as YYYY-MM-DD */
export const today = () => new Date().toISOString().slice(0, 10);

/** Add N days to a date string, return YYYY-MM-DD */
export const addDays = (dateStr, days) => {
  const d = new Date(dateStr || today());
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
