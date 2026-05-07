# InvoiceFlow Kenya — Backend API

> Node.js + Express + PostgreSQL backend for the InvoiceFlow Kenya SaaS platform.
> Built for Kenyan SMEs to create invoices, track M-Pesa payments, and send reminders automatically.

---

## Stack

| Layer        | Technology                          |
|--------------|-------------------------------------|
| Runtime      | Node.js 20+                         |
| Framework    | Express 4                           |
| Database     | PostgreSQL 15+                      |
| Auth         | JWT (access + refresh tokens)       |
| Payments     | Safaricom Daraja API (M-Pesa)       |
| Email        | Nodemailer (Gmail / SMTP)           |
| SMS/WhatsApp | Africa's Talking                    |
| Scheduler    | node-cron (Africa/Nairobi timezone) |
| Logging      | Winston                             |
| Testing      | Jest + Supertest                    |

---

## Project Structure

```
invoiceflow-backend/
├── src/
│   ├── server.js              ← Entry point — boot sequence
│   ├── app.js                 ← Express config, middleware, routes
│   ├── config/
│   │   ├── database.js        ← PostgreSQL pool + helpers
│   │   └── logger.js          ← Winston logger
│   ├── middleware/
│   │   ├── auth.js            ← JWT authenticate + role authorize
│   │   ├── errorHandler.js    ← Global error handler + AppError
│   │   └── requestId.js       ← Request ID + validation helper
│   ├── models/
│   │   ├── invoiceModel.js    ← Invoice CRUD + stats
│   │   ├── clientModel.js     ← Client CRUD + search
│   │   └── paymentModel.js    ← Payment recording + M-Pesa tracking
│   ├── controllers/
│   │   ├── authController.js       ← Register, login, refresh
│   │   ├── invoiceController.js    ← Invoice endpoints
│   │   ├── clientController.js     ← Client endpoints
│   │   ├── paymentController.js    ← Payment + M-Pesa endpoints
│   │   ├── dashboardController.js  ← Aggregated stats
│   │   └── reminderController.js   ← On-demand reminders
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── invoiceRoutes.js
│   │   ├── clientRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── reminderRoutes.js
│   └── services/
│       ├── mpesaService.js    ← Daraja API (STK Push, callback)
│       ├── reminderService.js ← Email, SMS, WhatsApp sending
│       └── cronService.js     ← Scheduled jobs
├── migrations/
│   ├── 001_initial_schema.js  ← Full PostgreSQL schema
│   └── run.js                 ← Migration runner
├── seeds/
│   └── run.js                 ← Test data seeder
├── tests/
│   └── api.test.js            ← Integration tests
├── .env.example
└── package.json
```

---

## Quick Start

### 1. Prerequisites

```bash
# PostgreSQL 15+
brew install postgresql@15   # macOS
sudo apt install postgresql  # Ubuntu

# Node.js 20+
nvm install 20 && nvm use 20
```

### 2. Database Setup

```sql
-- Run in psql
CREATE DATABASE invoiceflow_kenya;
CREATE DATABASE invoiceflow_test;  -- for tests
```

### 3. Environment Variables

```bash
cp .env.example .env
# Edit .env with your credentials
```

### 4. Install & Migrate

```bash
npm install
npm run migrate    # Creates all tables, indexes, triggers
npm run seed       # Loads test data
```

### 5. Run

```bash
npm run dev        # Development (nodemon, hot reload)
npm start          # Production
npm test           # Integration tests
```

---

## API Reference

**Base URL:** `http://localhost:5000/api/v1`

All protected endpoints require:
```
Authorization: Bearer <access_token>
```

---

### Auth

| Method | Endpoint                     | Auth | Description                  |
|--------|------------------------------|------|------------------------------|
| POST   | `/auth/register`             | ✗    | Register business + owner    |
| POST   | `/auth/login`                | ✗    | Login, get tokens            |
| POST   | `/auth/refresh`              | ✗    | Refresh access token         |
| GET    | `/auth/me`                   | ✓    | Get current user             |
| POST   | `/auth/change-password`      | ✓    | Change password              |

**Register request:**
```json
{
  "businessName": "Wanjiku Creative Studio",
  "name": "Wanjiku Muthoni",
  "email": "wanjiku@studio.co.ke",
  "password": "securepass123",
  "phone": "+254712345678"
}
```

---

### Invoices

| Method | Endpoint              | Auth | Description                        |
|--------|-----------------------|------|------------------------------------|
| GET    | `/invoices`           | ✓    | List invoices (filterable)         |
| POST   | `/invoices`           | ✓    | Create invoice                     |
| GET    | `/invoices/stats`     | ✓    | Revenue & status stats             |
| GET    | `/invoices/:id`       | ✓    | Get invoice + line items           |
| PUT    | `/invoices/:id`       | ✓    | Update invoice                     |
| DELETE | `/invoices/:id`       | ✓    | Cancel invoice                     |
| POST   | `/invoices/:id/send`  | ✓    | Send to client (email/WhatsApp)    |

**Query params for GET /invoices:**
- `status` — `draft | sent | pending | paid | overdue | cancelled`
- `clientId` — filter by client UUID
- `search` — search by client name or invoice number
- `from` / `to` — date range (YYYY-MM-DD)
- `page` / `limit` — pagination

**Create invoice request:**
```json
{
  "clientId": "uuid-here",
  "dueAt": "2024-12-31",
  "taxRate": 16,
  "discount": "0",
  "notes": "Payment via M-Pesa Paybill 247247",
  "items": [
    { "description": "Web Development", "quantity": 1, "unitPrice": "85000" },
    { "description": "Hosting (annual)", "quantity": 1, "unitPrice": "12000" }
  ]
}
```

---

### Clients

| Method | Endpoint                  | Auth | Description              |
|--------|---------------------------|------|--------------------------|
| GET    | `/clients`                | ✓    | List clients (searchable)|
| POST   | `/clients`                | ✓    | Create client            |
| GET    | `/clients/:id`            | ✓    | Get client + stats       |
| PUT    | `/clients/:id`            | ✓    | Update client            |
| DELETE | `/clients/:id`            | ✓    | Deactivate client        |
| GET    | `/clients/:id/invoices`   | ✓    | List client's invoices   |

**Query params for GET /clients:**
- `search` — fuzzy search on name, email, phone
- `page` / `limit`

---

### Payments

| Method | Endpoint                              | Auth | Description                    |
|--------|---------------------------------------|------|--------------------------------|
| GET    | `/payments`                           | ✓    | List payments                  |
| POST   | `/payments/manual`                    | ✓    | Record manual payment          |
| GET    | `/payments/revenue`                   | ✓    | Monthly revenue chart data     |
| POST   | `/payments/mpesa/stk-push`            | ✓    | Initiate M-Pesa STK Push       |
| POST   | `/payments/mpesa/callback`            | ✗    | ⚠️  Safaricom webhook          |
| GET    | `/payments/mpesa/status/:checkoutId`  | ✓    | Check M-Pesa payment status    |

**Record manual payment:**
```json
{
  "invoiceId": "uuid-here",
  "amount": "63800",
  "method": "mpesa",
  "reference": "PGH57WLOU2",
  "notes": "Paid via M-Pesa"
}
```

**Initiate M-Pesa STK Push:**
```json
{
  "invoiceId": "uuid-here",
  "phone": "+254712345678",
  "amount": "63800"
}
```

---

### Dashboard

| Method | Endpoint      | Auth | Description              |
|--------|---------------|------|--------------------------|
| GET    | `/dashboard`  | ✓    | Full dashboard snapshot  |

**Response includes:**
- `stats` — total revenue, pending, overdue, collection rate
- `recentInvoices` — last 5 invoices
- `monthlyRevenue` — last 6 months chart data
- `topClients` — top 5 by total billed
- `overdueInvoices` — all overdue with days-overdue count

---

### Reminders

| Method | Endpoint           | Auth | Description                |
|--------|--------------------|------|----------------------------|
| POST   | `/reminders/send`  | ✓    | Send payment reminder      |
| GET    | `/reminders`       | ✓    | List reminder history      |

**Send reminder:**
```json
{
  "invoiceId": "uuid-here",
  "channel": "whatsapp",
  "message": "Hi, please settle Invoice INV-2024-0003..."
}
```
`channel` options: `email | sms | whatsapp | all`

---

## M-Pesa Integration

### How it works

```
1. Your server calls POST /payments/mpesa/stk-push
2. mpesaService calls Daraja STK Push API
3. Customer receives popup on phone: "Pay KES 85,000 to InvoiceFlow?"
4. Customer enters M-Pesa PIN
5. Safaricom calls your MPESA_CALLBACK_URL
6. DB trigger auto-marks invoice as paid
7. Frontend polls GET /payments/mpesa/status/:checkoutId for result
```

### Daraja Setup (Safaricom Developer Portal)

1. Register at https://developer.safaricom.co.ke
2. Create an app → get Consumer Key + Secret
3. Request **Lipa Na M-Pesa Online (STK Push)** API access
4. Set your callback URL (must be HTTPS in production)
5. Add credentials to `.env`

### Test credentials (sandbox)

```
MPESA_SHORTCODE=174379
MPESA_PASSKEY=bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919
Test phone: +254708374149  (triggers success)
```

---

## Scheduled Jobs (Cron)

| Time (EAT)  | Job                                      |
|-------------|------------------------------------------|
| 08:00 daily | Mark invoices as overdue                 |
| 09:00 daily | Send reminders for overdue invoices      |
| 09:30 daily | Send pre-due reminders (3 days before)   |
| Every hour  | Heartbeat health log                     |

---

## Error Response Format

All errors follow a consistent shape:
```json
{
  "success": false,
  "error": "Human-readable message here",
  "code": "OPTIONAL_MACHINE_CODE"
}
```

Common HTTP codes:
- `400` Bad request / validation failed
- `401` Unauthenticated
- `403` Unauthorized (wrong role)
- `404` Resource not found
- `409` Conflict (duplicate)
- `422` Validation errors
- `429` Rate limited
- `500` Server error

---

## Deployment (Railway / Render)

```bash
# Set environment variables in Railway dashboard
# Then:
railway up

# Or with Docker:
docker build -t invoiceflow-api .
docker run -p 5000:5000 --env-file .env invoiceflow-api
```

---

## Seed Login

After running `npm run seed`:
```
Email:    wanjiku@wanjikustudio.co.ke
Password: password123
```
