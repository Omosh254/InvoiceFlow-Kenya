/**
 * API Integration Tests
 * ──────────────────────────────────────────────────────────────────────────────
 * Tests the full request→controller→model→DB cycle using supertest.
 * Requires a running test database (DB_NAME=invoiceflow_test).
 *
 * Run: npm test
 */

"use strict";

process.env.NODE_ENV = "test";
process.env.DB_NAME = "invoiceflow_test";

const request = require("supertest");
const app = require("../src/app");
const db = require("../src/config/database");

let authToken;
let businessId;
let clientId;
let invoiceId;

// ─── SETUP + TEARDOWN ─────────────────────────────────────────────────────────
beforeAll(async () => {
  // Register a fresh test business
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send({
      businessName: "Test Business Kenya",
      name: "Test User",
      email: `test_${Date.now()}@test.co.ke`,
      password: "password123",
      phone: "+254700000000",
    });

  authToken = res.body.data.accessToken;
  businessId = res.body.data.user.business.id;
});

afterAll(async () => {
  await db.end();
});

// ─── AUTH TESTS ───────────────────────────────────────────────────────────────
describe("Auth API", () => {
  test("POST /auth/register → 201 with tokens", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        businessName: "Another Test Biz",
        name: "Jane Doe",
        email: `jane_${Date.now()}@test.co.ke`,
        password: "securepass123",
      });
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty("accessToken");
    expect(res.body.data).toHaveProperty("refreshToken");
  });

  test("POST /auth/register → 400 on missing fields", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "bad@test.com" });
    expect(res.status).toBe(400);
  });

  test("GET /auth/me → returns current user", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("email");
  });

  test("GET /auth/me → 401 without token", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });
});

// ─── CLIENT TESTS ─────────────────────────────────────────────────────────────
describe("Clients API", () => {
  test("POST /clients → creates client", async () => {
    const res = await request(app)
      .post("/api/v1/clients")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        name: "Savanna Tech Ltd",
        email: "billing@savtech.co.ke",
        phone: "+254711000001",
        mpesaPhone: "+254711000001",
        city: "Nairobi",
      });
    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe("Savanna Tech Ltd");
    clientId = res.body.data.id;
  });

  test("GET /clients → returns paginated list", async () => {
    const res = await request(app)
      .get("/api/v1/clients")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination).toBeDefined();
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test("GET /clients/:id → returns single client with stats", async () => {
    const res = await request(app)
      .get(`/api/v1/clients/${clientId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.invoiceCount).toBeDefined();
  });

  test("GET /clients/nonexistent → 404", async () => {
    const res = await request(app)
      .get("/api/v1/clients/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(404);
  });
});

// ─── INVOICE TESTS ────────────────────────────────────────────────────────────
describe("Invoices API", () => {
  test("POST /invoices → creates invoice with line items", async () => {
    const res = await request(app)
      .post("/api/v1/invoices")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        clientId,
        dueAt: "2025-12-31",
        taxRate: 16,
        items: [
          { description: "Web Design", quantity: 1, unitPrice: "50000" },
          { description: "Hosting",    quantity: 1, unitPrice: "5000"  },
        ],
        notes: "Thank you for your business",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.invoiceNumber).toMatch(/INV-\d{4}-\d{4}/);
    expect(res.body.data.items).toHaveLength(2);
    expect(parseFloat(res.body.data.subtotal)).toBe(55000);
    invoiceId = res.body.data.id;
  });

  test("GET /invoices → returns paginated list", async () => {
    const res = await request(app)
      .get("/api/v1/invoices")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination).toBeDefined();
  });

  test("GET /invoices?status=draft → filters by status", async () => {
    const res = await request(app)
      .get("/api/v1/invoices?status=draft")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    res.body.data.forEach(inv => expect(inv.status).toBe("draft"));
  });

  test("GET /invoices/:id → returns invoice with items", async () => {
    const res = await request(app)
      .get(`/api/v1/invoices/${invoiceId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.client).toBeDefined();
    expect(res.body.data.items.length).toBeGreaterThan(0);
  });

  test("GET /invoices/stats → returns stats object", async () => {
    const res = await request(app)
      .get("/api/v1/invoices/stats")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("collectionRate");
    expect(res.body.data).toHaveProperty("totalRevenue");
  });

  test("PUT /invoices/:id → updates notes", async () => {
    const res = await request(app)
      .put(`/api/v1/invoices/${invoiceId}`)
      .set("Authorization", `Bearer ${authToken}`)
      .send({ notes: "Updated payment terms" });
    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBe("Updated payment terms");
  });
});

// ─── PAYMENT TESTS ────────────────────────────────────────────────────────────
describe("Payments API", () => {
  test("POST /payments/manual → records full payment, marks invoice paid", async () => {
    // Get the invoice's total
    const invRes = await request(app)
      .get(`/api/v1/invoices/${invoiceId}`)
      .set("Authorization", `Bearer ${authToken}`);
    const total = invRes.body.data.total;

    const res = await request(app)
      .post("/api/v1/payments/manual")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        invoiceId,
        amount: total,
        method: "mpesa",
        reference: "MPSTEST001",
        notes: "Test payment",
      });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("completed");
  });

  test("GET /payments → returns payment list", async () => {
    const res = await request(app)
      .get("/api/v1/payments")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test("GET /payments/revenue → returns monthly data", async () => {
    const res = await request(app)
      .get("/api/v1/payments/revenue?months=3")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ─── DASHBOARD TESTS ──────────────────────────────────────────────────────────
describe("Dashboard API", () => {
  test("GET /dashboard → returns full dashboard data", async () => {
    const res = await request(app)
      .get("/api/v1/dashboard")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("stats");
    expect(res.body.data).toHaveProperty("recentInvoices");
    expect(res.body.data).toHaveProperty("monthlyRevenue");
    expect(res.body.data).toHaveProperty("topClients");
    expect(res.body.data).toHaveProperty("overdueInvoices");
  });
});
