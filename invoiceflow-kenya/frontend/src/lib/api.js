/**
 * src/lib/api.js
 * Axios instance with auth token injection and error normalisation.
 */
import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalise errors + auto-redirect on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(err?.response?.data || err);
  }
);

export default api;

/* ── Auth ─────────────────────────────────────────────────────────────────── */
export const authApi = {
  register: (data)        => api.post("/auth/register", data),
  login:    (data)        => api.post("/auth/login", data),
  me:       ()            => api.get("/auth/me"),
  refresh:  (token)       => api.post("/auth/refresh", { refreshToken: token }),
  changePassword: (data)  => api.post("/auth/change-password", data),
};

/* ── Invoices ─────────────────────────────────────────────────────────────── */
export const invoicesApi = {
  list:       (params)    => api.get("/invoices", { params }),
  get:        (id)        => api.get(`/invoices/${id}`),
  stats:      ()          => api.get("/invoices/stats"),
  create:     (data)      => api.post("/invoices", data),
  update:     (id, data)  => api.put(`/invoices/${id}`, data),
  delete:     (id)        => api.delete(`/invoices/${id}`),
  markPaid:   (id, data)  => api.patch(`/invoices/${id}/mark-paid`, data || {}),
  markUnpaid: (id)        => api.patch(`/invoices/${id}/mark-unpaid`),
  send:       (id, data)  => api.post(`/invoices/${id}/send`, data),
};

/* ── Clients ──────────────────────────────────────────────────────────────── */
export const clientsApi = {
  list:     (params)      => api.get("/clients", { params }),
  get:      (id)          => api.get(`/clients/${id}`),
  create:   (data)        => api.post("/clients", data),
  update:   (id, data)    => api.put(`/clients/${id}`, data),
  delete:   (id)          => api.delete(`/clients/${id}`),
  invoices: (id, params)  => api.get(`/clients/${id}/invoices`, { params }),
};

/* ── Dashboard ────────────────────────────────────────────────────────────── */
export const dashboardApi = {
  get: () => api.get("/dashboard"),
};

/* ── Reminders ────────────────────────────────────────────────────────────── */
export const remindersApi = {
  send: (data)    => api.post("/reminders/send", data),
  list: (params)  => api.get("/reminders", { params }),
};

/* ── Onboarding ───────────────────────────────────────────────────────────── */
export const onboardingApi = {
  status:   ()      => api.get("/onboarding/status"),
  save:     (data)  => api.post("/onboarding/save", data),
  complete: (data)  => api.post("/onboarding/complete", data),
};

/* ── Recurring Schedules ──────────────────────────────────────────────────── */
export const recurringApi = {
  list:   ()          => api.get("/recurring"),
  create: (data)      => api.post("/recurring", data),
  update: (id, data)  => api.put(`/recurring/${id}`, data),
  delete: (id)        => api.delete(`/recurring/${id}`),
};
