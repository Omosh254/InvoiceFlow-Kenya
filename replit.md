# InvoiceFlow Kenya

Simple invoicing for Kenyan businesses. Create invoices, track payments, send reminders.

## Architecture

- **Frontend**: Next.js 14 (App Router) — runs on port 5000
- **Backend**: Node.js + Express — runs on port 3001
- **Database**: Replit PostgreSQL (heliumdb)

## Project Layout

```
invoiceflow-kenya/
├── frontend/     Next.js 14 app (src/app, src/components, src/lib)
├── backend/      Express API (src/server.js, src/routes, src/models)
│   └── migrations/  DB schema migrations
└── ...
start.sh          Starts both backend (3001) and frontend (5000)
```

## Running the App

The `Start application` workflow runs `bash start.sh` which:
1. Starts the backend on `localhost:3001`
2. Starts the frontend (Next.js) on `0.0.0.0:5000`

## Environment

- Backend `.env` is at `invoiceflow-kenya/backend/.env`
- Frontend `.env.local` is at `invoiceflow-kenya/frontend/.env.local`
- DB credentials come from Replit's managed PostgreSQL secrets (PGHOST, PGPORT, etc.)

## Migrations

```bash
cd invoiceflow-kenya/backend && node migrations/run.js
```

## User Preferences

- Backend port: 3001 (localhost)
- Frontend port: 5000 (0.0.0.0) — required by Replit webview
