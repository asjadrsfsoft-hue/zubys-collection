# Zuby's Collection — Full-Stack Pakistani Fashion E-Commerce Platform

A complete, production-structured e-commerce platform for **Zuby's Collection** built with React, Tailwind CSS, Framer Motion, Recharts, Node.js, Express, Prisma ORM, and SQLite.

## Architecture Overview

- **Frontend (`frontend/`)**: React 19 + Vite 6 + Tailwind CSS + Framer Motion + Lucide Icons + Recharts
- **Backend (`backend/`)**: Node.js + Express 4 + Prisma 6 + Zod validation + JWT HTTP-only cookies + Sharp WebP image pipeline + Helmet & Rate Limiting
- **Database (`database/zubys.db`)**: 23 normalized relational SQLite tables with foreign keys, WAL mode, migrations, idempotent seeding, and native SQLite hot-backup support (`node:sqlite`)

## Quick Start (Local Development)

### 1. Install Dependencies
```powershell
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and set a strong `JWT_SECRET` (already generated automatically for local dev).

### 3. Run Database Migrations & Seed Catalog
```powershell
npm --prefix backend run db:migrate
npm --prefix backend run db:seed
```

### 4. Create Initial Administrator Account (Secure Setup)
No admin password is ever hardcoded in source code. Create your administrator securely either via CLI:
```powershell
npm --prefix backend run create-admin
```
Or by starting the app and visiting `http://localhost:5173/admin/login` (first-run setup appears automatically when zero admin accounts exist).

### 5. Run Backend & Frontend Locally
From `D:\Asjad\website`, run both servers together with a single command:

```powershell
npm run dev
```

Or run them in separate PowerShell terminals:

**Terminal 1 — Backend API (`http://localhost:4000`):**
```powershell
npm run dev:backend
```

**Terminal 2 — Frontend Storefront (`http://localhost:5173`):**
```powershell
npm run dev:frontend
```

To run the production-built frontend + API together on a single port (`http://localhost:4000`):
```powershell
npm run build
npm start
```

## Useful Commands

| Command | Description |
| --- | --- |
| `npm run build` | Builds optimized production frontend bundle into `frontend/dist` |
| `npm run db:backup` | Creates a timestamped hot SQLite backup in `database/backups/` |
| `npm run create-admin` | Securely creates or updates a `SUPER_ADMIN` user |
| `npm run test:api` | Runs end-to-end automated API & SQLite integration tests |

See [docs/API.md](docs/API.md) and [docs/DATABASE.md](docs/DATABASE.md) for complete reference documentation.
