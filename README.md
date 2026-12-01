# SocietyCare — Smart Society Complaint & Maintenance System

**SocietyCare** is a full-stack AI-powered Society Complaint, Maintenance Dispatch & Helpdesk application built for housing societies, apartments, and residential complexes (**Greenwood Residency CHS**).

- **Live Resident Portal:** [`https://societycare-0abo.onrender.com/report`](https://societycare-0abo.onrender.com/report)
- **Live Admin / Staff Portal:** [`https://societycare-0abo.onrender.com/login`](https://societycare-0abo.onrender.com/login)

---

## Key Features

### 1. Resident Public Portal (`/report`)
- **No Login Required:** Residents submit complaints or rule questions directly from mobile or desktop (supports scanning a Notice Board QR Code).
- **Live Complaint Tracking:** Track ticket status (`Open`, `In Progress`, `Resolved`, `Closed`), assigned technician, and official timeline using Complaint ID + registered Email.
- **Resident Follow-Up & Re-open:** Residents can post follow-up messages on their complaint and **re-open** resolved/closed complaints directly from the tracking card.
- **Inline Zod Validation:** Immediate field-level validation with clear error highlights on every input.

### 2. AI Triage, Auto-Resolve & Assistance (`Gemini 3 Flash` + Smart Fallback)
- **Auto-Resolve Knowledge Base Queries:** Questions about water timings, visitor parking, garbage collection, shifting/renovation rules, or maintenance billing are automatically answered from `server/knowledge-base.md`, marked `Resolved`, and emailed to the resident.
- **Automatic Department Dispatch:** Physical issues (`plumbing`, `electrical`, `cleaning_waste`, `security_parking`) are classified and auto-assigned via **PgBoss** background queues to the technician with the fewest open tickets.
- **Emergency Detection:** Urgent hazards (sparks, gas leaks, lift stuck) trigger `EMERGENCY` priority and immediate email alerts to Secretary/Admins.
- **Secretary & Staff AI Tools:** One-click **AI Summarize** for long complaint threads and **Polish with AI** to turn rough technician notes into polite resident replies.

### 3. Notifications, Security & Observability
- **Email Notifications (SendGrid):** Sends automated confirmation, status updates (`In Progress` / `Resolved`), staff replies, emergency alerts, and resident follow-up/re-open notifications.
- **Role-Based Access Control (Better Auth):** Secretary (`admin`) sees all complaints & staff management; Maintenance Staff (`agent`) only access tickets assigned to them. Admin accounts are protected against deletion (`403 Forbidden`).
- **Sentry Error Monitoring (`@sentry/node` & `@sentry/react`):** Captures backend exceptions, React ErrorBoundary crashes, tracing, and session replays.
- **Mobile-Responsive UI & Browser Tab Badge:** Responsive layout down to `375px` mobile screens, custom SocietyCare favicon, and live `(N)` pending count in the browser tab title.

---

## Architecture (Monorepo)

- **`core/`** (`@societycare/core`): Shared TypeScript constants (`TICKET_CATEGORIES`, `TICKET_PRIORITIES`, `TICKET_STATUSES`, `CATEGORY_META`, `SOCIETY_WINGS`) and Zod schemas (`publicComplaintSchema`, `trackComplaintSchema`, `publicReplySchema`, `loginSchema`, `createReplySchema`, `createStaffSchema`, etc.).
- **`server/`**: Express REST API + Prisma ORM (PostgreSQL) + Better Auth + PgBoss background queues + Gemini AI + SendGrid + Gmail IMAP sync + Sentry.
- **`client/`**: React 19 + Vite + Tailwind CSS v4 + React Router + Lucide Icons + `@sentry/react`.
- **`tests/`**: Unit (`node:test`), Security/RBAC API tests, and Playwright E2E browser tests (including mobile `375x812` layout verification).

---

## Quick Local Setup

### Prerequisites
- Node.js 20+
- Docker Desktop (for local PostgreSQL) or a cloud PostgreSQL URL (e.g., Neon)

### Steps
1. Copy `.env.example` to `.env` and fill in optional keys (`GEMINI_API_KEY`, `SENDGRID_API_KEY`, `SENTRY_DSN`, etc.):
   ```bash
   cp .env.example .env
   ```
2. Start local PostgreSQL container (port `5433`):
   ```bash
   docker compose up -d
   ```
3. Install dependencies, build packages, push Prisma schema, and seed demo users:
   ```bash
   npm install
   npm run build:core
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Start backend (`:3001`) and frontend (`:5173`) dev servers:
   ```bash
   npm run dev
   ```
   - Resident Portal: `http://localhost:5173/report`
   - Staff / Secretary Login: `http://localhost:5173/login`

---

## Demo Login Credentials

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Secretary (Admin)** | Alok | `admin@societycare.local` | `password123` |
| **Plumber (Agent)** | Ramesh Kumar | `plumber@societycare.local` | `password123` |
| **Electrician (Agent)** | Suresh Verma | `electrician@societycare.local` | `password123` |
| **Housekeeping (Agent)** | Mahesh Patil | `cleaning@societycare.local` | `password123` |
| **Security (Agent)** | Vikram Singh | `security@societycare.local` | `password123` |
| **Handyman / Carpenter (Agent)** | Manoj Tiwari | `maintenance@societycare.local` | `password123` |

---

## Testing & Verification

```bash
# Typecheck across core, server, and client
npm run typecheck

# Unit tests (Zod schemas, category metadata, AI ticket classifier)
npm run test:unit

# Security & RBAC tests (401/403 isolation, admin protection, internal note privacy, CORS)
npm run test:security

# Playwright E2E browser tests (Desktop + 375px Mobile flows)
npm run test:e2e

# Watch Playwright tests live in browser
npm run test:e2e:headed

# Run all suites sequentially
npm run test:all
```

---

## Cloud Deployment (Render + Neon PostgreSQL)

1. Push the repository to GitHub (includes `render.yaml` blueprint).
2. Create a PostgreSQL database on **Neon.tech** (or Render PostgreSQL) and set `DATABASE_URL` in Render Environment Variables.
3. Configure Render Web Service:
   - **Root Directory:** *(leave blank)*
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. **Prevent Free-Tier Cold Starts (Keep Warm):**
   - This repository includes `.github/workflows/keep-warm.yml` to ping `/api/health` every 10 minutes.
   - For stricter 5-minute uptime guarantees on Render's free tier, add an HTTP monitor on **[UptimeRobot](https://uptimerobot.com)** pointing to `https://societycare-0abo.onrender.com/api/health`.
