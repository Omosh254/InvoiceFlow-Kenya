# 🧾 InvoiceFlow Kenya — Full Stack MVP

> Simple invoicing for Kenyan businesses. Create invoices, track payments, send reminders.
> Built with Next.js + Node.js/Express + PostgreSQL.

---

## Project Structure

```
invoiceflow-kenya/
├── frontend/                  ← Next.js 14 (App Router)
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.jsx          Root layout + auth provider
│   │   │   ├── page.jsx            Root (redirects to landing or dashboard)
│   │   │   ├── landing/page.jsx    Public marketing/landing page
│   │   │   ├── login/page.jsx      Login form
│   │   │   ├── register/page.jsx   Registration form
│   │   │   ├── onboarding/page.jsx 3-step onboarding flow
│   │   │   ├── dashboard/page.jsx  Main dashboard + first-run experience
│   │   │   ├── invoices/page.jsx   Invoice list + create/edit/mark paid
│   │   │   ├── clients/page.jsx    Client management
│   │   │   └── settings/page.jsx   Settings & profile
│   │   ├── components/
│   │   │   ├── ui/index.jsx        Button, Badge, Input, Modal, Card, etc.
│   │   │   ├── layout/AppLayout    Sidebar + topbar shell
│   │   │   └── invoices/           InvoiceModal (create/edit)
│   │   └── lib/
│   │       ├── api.js              Axios client + all API calls
│   │       ├── AuthContext.jsx     Global auth state
│   │       └── utils.js            fmtKES, fmtDate, initials, etc.
│   ├── .env.example
│   ├── next.config.js
│   └── package.json
│
├── backend/                   ← Node.js + Express + PostgreSQL
│   ├── src/
│   │   ├── server.js               Entry point
│   │   ├── app.js                  Express config (no payment routes)
│   │   ├── config/
│   │   │   ├── database.js         pg.Pool + transaction helper
│   │   │   └── logger.js           Winston
│   │   ├── middleware/
│   │   │   ├── auth.js             JWT authenticate + authorize
│   │   │   └── errorHandler.js     Global error handler
│   │   ├── models/
│   │   │   ├── invoiceModel.js     Invoice CRUD + markPaid/Unpaid + stats
│   │   │   └── clientModel.js      Client CRUD + search
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── invoiceController.js  (includes PATCH mark-paid)
│   │   │   ├── clientController.js
│   │   │   ├── dashboardController.js
│   │   │   ├── onboardingController.js
│   │   │   └── reminderController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── invoiceRoutes.js
│   │   │   ├── clientRoutes.js
│   │   │   ├── dashboardRoutes.js
│   │   │   ├── onboardingRoutes.js
│   │   │   └── reminderRoutes.js
│   │   └── services/
│   │       ├── cronService.js       Auto-reminders (08:00/09:00/09:30 EAT)
│   │       └── reminderService.js   Email + SMS + WhatsApp dispatch
│   ├── migrations/
│   │   ├── 001_initial_schema.js   Full DB schema
│   │   ├── 002_mvp_simplify.js     paid/unpaid status, onboarding cols
│   │   └── run.js                  Migration runner
│   ├── seeds/run.js                 Demo data
│   ├── .env.example
│   └── package.json
│
├── docker-compose.yml          Run everything with one command
└── README.md                   This file
```

---

## Quick Start (Without Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL 15+

### 1. Database Setup
```sql
-- In psql:
CREATE DATABASE invoiceflow_kenya;
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env: fill in DB_PASSWORD, JWT_SECRET, etc.

npm install
npm run migrate    # Creates all tables, indexes, triggers
npm run seed       # Optional: loads demo data
npm run dev        # Starts on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env.local
# Edit .env.local: set NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1

npm install
npm run dev        # Starts on http://localhost:3000
```

### 4. Open
- **App:** http://localhost:3000
- **API:** http://localhost:5000/api/v1
- **Health check:** http://localhost:5000/health

---

## Quick Start (With Docker)

```bash
# From the root invoiceflow-kenya/ directory:
docker-compose up --build

# First time only — run migrations:
docker-compose exec backend npm run migrate
docker-compose exec backend npm run seed   # optional demo data
```

Then open http://localhost:3000

---

## Demo Login (after seeding)

```
Email:    wanjiku@wanjikustudio.co.ke
Password: password123
```

---

## API Endpoints

Base URL: `http://localhost:5000/api/v1`

| Method | Path                                | Auth | Description                       |
|--------|-------------------------------------|------|-----------------------------------|
| POST   | `/auth/register`                    | No   | Create business account           |
| POST   | `/auth/login`                       | No   | Login, get JWT tokens             |
| GET    | `/auth/me`                          | Yes  | Get current user                  |
| GET    | `/dashboard`                        | Yes  | Full dashboard data               |
| GET    | `/invoices`                         | Yes  | List invoices (filterable)        |
| POST   | `/invoices`                         | Yes  | Create invoice                    |
| GET    | `/invoices/:id`                     | Yes  | Get invoice + line items          |
| PUT    | `/invoices/:id`                     | Yes  | Update invoice                    |
| DELETE | `/invoices/:id`                     | Yes  | Cancel invoice                    |
| PATCH  | `/invoices/:id/mark-paid`           | Yes  | **Mark as paid (manual)**         |
| PATCH  | `/invoices/:id/mark-unpaid`         | Yes  | Undo mark-paid                    |
| POST   | `/invoices/:id/send`                | Yes  | Send to client (email/WhatsApp)   |
| GET    | `/clients`                          | Yes  | List clients                      |
| POST   | `/clients`                          | Yes  | Create client                     |
| PUT    | `/clients/:id`                      | Yes  | Update client                     |
| POST   | `/reminders/send`                   | Yes  | Send payment reminder             |
| GET    | `/onboarding/status`                | Yes  | Get onboarding state              |
| POST   | `/onboarding/complete`              | Yes  | Complete onboarding               |

---

## Invoice Status

Invoices have exactly **two** statuses:
- `unpaid` — default on creation
- `paid`   — set manually via `PATCH /invoices/:id/mark-paid`

No payment gateway. No M-Pesa. Mark-as-paid is intentionally manual for MVP simplicity.

---

## Monetization Tiers

| Plan     | Price       | Limits                        |
|----------|-------------|-------------------------------|
| Starter  | Free        | 10 invoices/month             |
| Business | KES 1,000/mo | Unlimited + auto-reminders   |
| Pro      | KES 2,500/mo | Analytics + team members     |

---

## Tech Stack

| Layer      | Technology                       |
|------------|----------------------------------|
| Frontend   | Next.js 14 (App Router), React 18 |
| Styling    | Inline CSS + CSS variables        |
| HTTP       | Axios                             |
| Backend    | Node.js 20, Express 4             |
| Database   | PostgreSQL 15                     |
| Auth       | JWT (access + refresh tokens)     |
| Email      | Nodemailer (SMTP)                 |
| SMS        | Africa's Talking API              |
| Scheduler  | node-cron (Africa/Nairobi TZ)     |
| Logging    | Winston                           |
| Container  | Docker + Docker Compose           |

---

## Environment Variables

### Backend `.env`
```
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=invoiceflow_kenya
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_64_char_secret
JWT_REFRESH_SECRET=your_refresh_secret
SMTP_HOST=smtp.gmail.com
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
AT_API_KEY=africastalking_key    # for SMS/WhatsApp
AT_USERNAME=sandbox
```

### Frontend `.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

---

## Deployment

### Backend → Railway / Render
```bash
# Set environment variables in dashboard
# Deploy command: npm start
# Build command:  npm install && npm run migrate
```

### Frontend → Vercel
```bash
vercel deploy
# Set NEXT_PUBLIC_API_URL to your Railway/Render backend URL
```

---

Built in Kenya 🇰🇪 — InvoiceFlow Kenya v2.0 MVP
