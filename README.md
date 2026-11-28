# SocietyCare — Smart Society Complaint & Maintenance System

SocietyCare is a full-stack monorepo application for housing societies, hostels, and apartment complexes.

## Architecture
- **`core/`** (`@societycare/core`): Shared TypeScript constants (`plumbing`, `electrical`, `cleaning_waste`, `security_parking`, `billing_rules`, `general`) and Zod validation schemas.
- **`server/`**: Express + Prisma (PostgreSQL) + Better Auth + PgBoss background queues + Gemini AI triage + Gmail IMAP/SMTP sync.
- **`client/`**: React + Vite + Tailwind CSS v4 frontend.

## Quick Local Setup
1. Copy `.env.example` to `.env` (optional: add `GEMINI_API_KEY` and Gmail credentials; smart fallback works even without them).
2. Start PostgreSQL:
   ```bash
   docker compose up -d
   ```
3. Install dependencies, push schema, and seed demo data:
   ```bash
   npm install
   npm run build:core
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
4. Start dev server + client:
   ```bash
   npm run dev
   ```
   - Resident Public Portal (no login): `http://localhost:5173/report`
   - Staff / Secretary Login: `http://localhost:5173/login`

## Demo Credentials
- **Secretary (Admin):** `admin@societycare.local` / `password123`
- **Plumber:** `plumber@societycare.local` / `password123`
- **Electrician:** `electrician@societycare.local` / `password123`
