/**
 * Database Seeds — Realistic Kenyan SME Test Data
 * ──────────────────────────────────────────────────────────────────────────────
 * Creates:
 *   1 business  (Wanjiku Creative Studio)
 *   1 owner user (password: "password123")
 *   6 clients
 *   7 invoices with line items
 *   3 payments
 *
 * Usage: node seeds/run.js
 */

"use strict";

require("dotenv").config();

const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function seed() {
  const client = await pool.connect();

  try {
    console.log("🌱 Seeding InvoiceFlow Kenya database...\n");

    await client.query("BEGIN");

    // ── Clean existing seed data ──────────────────────────────────────────────
    await client.query(`
      DELETE FROM audit_logs; DELETE FROM reminders; DELETE FROM payments;
      DELETE FROM invoice_items; DELETE FROM invoices;
      DELETE FROM clients; DELETE FROM users; DELETE FROM businesses;
    `);

    // ── Business ──────────────────────────────────────────────────────────────
    const { rows: [biz] } = await client.query(`
      INSERT INTO businesses (name, email, phone, kra_pin, address, plan, invoice_prefix, default_vat_rate)
      VALUES ('Wanjiku Creative Studio', 'hello@wanjikustudio.co.ke', '+254712345678',
              'P051234567X', '14th Floor, Delta Towers, Westlands, Nairobi', 'starter', 'INV', 16.00)
      RETURNING id
    `);
    console.log("✅ Business created:", biz.id);

    // ── Owner user (password: password123) ────────────────────────────────────
    const passwordHash = await bcrypt.hash("password123", 12);
    const { rows: [user] } = await client.query(`
      INSERT INTO users (business_id, name, email, password_hash, phone, role)
      VALUES ($1, 'Wanjiku Muthoni', 'wanjiku@wanjikustudio.co.ke', $2, '+254712345678', 'owner')
      RETURNING id
    `, [biz.id, passwordHash]);
    console.log("✅ User created:", user.id);

    // ── Clients ───────────────────────────────────────────────────────────────
    const clientsData = [
      ["Savanna Tech Ltd",    "billing@savannatech.co.ke",  "+254712345001", "+254712345001", "Westlands, Nairobi"],
      ["Kilimanjaro Farms",   "accounts@kilimfarms.co.ke",  "+254723456002", "+254723456002", "Karen, Nairobi"],
      ["Maisha Logistics",    "finance@maishalog.co.ke",    "+254734567003", "+254734567003", "Industrial Area, Nairobi"],
      ["Pesa Digital Agency", "pesa@pesadigital.co.ke",     "+254745678004", "+254745678004", "Kilimani, Nairobi"],
      ["Umoja Supplies",      "umoja@umojasupplies.co.ke",  "+254756789005", "+254756789005", "Eastleigh, Nairobi"],
      ["Rafiki Events KE",    "bills@rafikievents.co.ke",   "+254767890006", "+254767890006", "Lavington, Nairobi"],
    ];

    const clientIds = [];
    for (const [name, email, phone, mpesa, address] of clientsData) {
      const { rows: [c] } = await client.query(`
        INSERT INTO clients (business_id, name, email, phone, mpesa_phone, address)
        VALUES ($1,$2,$3,$4,$5,$6) RETURNING id
      `, [biz.id, name, email, phone, mpesa, address]);
      clientIds.push(c.id);
    }
    console.log(`✅ ${clientIds.length} clients created`);

    // ── Invoices + Line Items ─────────────────────────────────────────────────
    const invoicesData = [
      {
        clientIdx: 0, number: "INV-2024-0001", status: "paid",
        issuedAt: "2024-11-01", dueAt: "2024-11-15",
        items: [
          { desc: "Web Development (Phase 1)", qty: 1, price: 7500000 },
          { desc: "Hosting Setup",             qty: 1, price: 1000000 },
        ],
      },
      {
        clientIdx: 1, number: "INV-2024-0002", status: "paid",
        issuedAt: "2024-11-05", dueAt: "2024-11-20",
        items: [{ desc: "Agricultural Consulting", qty: 3, price: 1500000 }],
      },
      {
        clientIdx: 2, number: "INV-2024-0003", status: "pending",
        issuedAt: "2024-11-10", dueAt: "2024-11-25",
        items: [
          { desc: "Fleet Management System",  qty: 1,  price: 10000000 },
          { desc: "Training Sessions",        qty: 5,  price:   400000 },
        ],
      },
      {
        clientIdx: 3, number: "INV-2024-0004", status: "overdue",
        issuedAt: "2024-10-28", dueAt: "2024-11-12",
        items: [{ desc: "Brand Identity Design", qty: 1, price: 3500000 }],
      },
      {
        clientIdx: 5, number: "INV-2024-0005", status: "pending",
        issuedAt: "2024-11-15", dueAt: "2024-11-30",
        items: [
          { desc: "Event Photography (6hrs)", qty: 6, price: 600000 },
          { desc: "Photo Editing Package",   qty: 1, price: 1200000 },
        ],
      },
      {
        clientIdx: 4, number: "INV-2024-0006", status: "paid",
        issuedAt: "2024-11-18", dueAt: "2024-12-03",
        items: [{ desc: "Office Supplies Q4", qty: 1, price: 6200000 }],
      },
      {
        clientIdx: 0, number: "INV-2024-0007", status: "draft",
        issuedAt: "2024-11-20", dueAt: "2024-12-05",
        items: [{ desc: "Mobile App MVP", qty: 1, price: 4500000 }],
      },
    ];

    const invoiceIds = [];
    for (const inv of invoicesData) {
      const subtotal = inv.items.reduce((s, i) => s + i.qty * i.price, 0);
      const tax = Math.round(subtotal * 0.16);
      const total = subtotal + tax;

      const { rows: [dbInv] } = await client.query(`
        INSERT INTO invoices
          (business_id, client_id, created_by, invoice_number, status,
           issued_at, due_at, subtotal_cents, tax_rate, tax_cents, total_cents)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,16.00,$9,$10)
        RETURNING id
      `, [biz.id, clientIds[inv.clientIdx], user.id,
          inv.number, inv.status, inv.issuedAt, inv.dueAt,
          subtotal, tax, total]);

      invoiceIds.push(dbInv.id);

      for (let i = 0; i < inv.items.length; i++) {
        const item = inv.items[i];
        await client.query(`
          INSERT INTO invoice_items (invoice_id, description, quantity, unit_price_cents, total_cents, sort_order)
          VALUES ($1,$2,$3,$4,$5,$6)
        `, [dbInv.id, item.desc, item.qty, item.price, item.qty * item.price, i]);
      }
    }
    console.log(`✅ ${invoiceIds.length} invoices + line items created`);

    // ── Payments for paid invoices ─────────────────────────────────────────────
    const paidInvoiceIdxs = [0, 1, 5]; // INV-0001, 0002, 0006
    for (const idx of paidInvoiceIdxs) {
      const { rows: [inv] } = await client.query(
        "SELECT id, total_cents FROM invoices WHERE id = $1", [invoiceIds[idx]]
      );
      await client.query(`
        INSERT INTO payments
          (invoice_id, business_id, recorded_by, amount_cents, method, status,
           mpesa_transaction_id, paid_at)
        VALUES ($1,$2,$3,$4,'mpesa','completed',$5,NOW())
      `, [inv.id, biz.id, user.id, inv.total_cents,
          `MPS${Math.random().toString(36).slice(2,10).toUpperCase()}`]);
    }
    console.log("✅ 3 payments recorded");

    // ── Update invoice counter ─────────────────────────────────────────────────
    await client.query(
      "UPDATE businesses SET invoice_counter = 7 WHERE id = $1", [biz.id]
    );

    await client.query("COMMIT");

    console.log("\n🎉 Seed complete!");
    console.log("─────────────────────────────────────────");
    console.log("Login credentials:");
    console.log("  Email:    wanjiku@wanjikustudio.co.ke");
    console.log("  Password: password123");
    console.log("─────────────────────────────────────────\n");

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Seed failed:", err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
