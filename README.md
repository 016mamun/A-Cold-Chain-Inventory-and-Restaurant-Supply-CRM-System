# FreshFlow — Cold Chain Inventory & Restaurant Supply CRM

> **University Final Year Project** | Full-stack B2B platform for perishable-goods distributors

A production-grade system replacing manual ledgers and generic ERPs with a domain-aware cold-chain management platform built around FEFO (First-Expired, First-Out) inventory allocation, B2B tiered pricing, automated flash-sale markdown, and spoilage analytics.

---

## Architecture Overview

```
/
├── backend/           ASP.NET Core Web API (.NET 8)
│   ├── FreshFlow.API/ Main API project (controllers, services, EF Core)
│   └── FreshFlow.Tests/ xUnit tests (unit + integration + concurrency)
├── frontend/          Next.js 14 (App Router) + TypeScript + Tailwind + Shadcn UI
├── docker-compose.yml PostgreSQL 16 + Adminer (local dev)
├── .env.example       Environment variable reference
└── README.md
```

## Modules

| Module | Description |
|---|---|
| **A** | Perishable Inventory & Temperature Log Engine (FEFO allocation) |
| **B** | B2B Restaurant Tiered CRM & Dynamic Pricing |
| **C** | Automated Wastage Mitigation & Markdown Engine |
| **D** | Spoilage Matrix & Sourcing Analytics Dashboard |

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React, TypeScript |
| UI | Tailwind CSS, Shadcn UI |
| Data Viz | Recharts |
| Backend | ASP.NET Core Web API (.NET 8) |
| Background Jobs | .NET `BackgroundService` / `PeriodicTimer` |
| Database | PostgreSQL 16 |
| ORM | Entity Framework Core 8 (Code-First) |
| Auth | ASP.NET Core Identity + JWT Bearer + RBAC |
| Testing | xUnit, FluentAssertions, Moq, Bogus |

---

## Quick Start (Local Development)

### Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8) (`dotnet --version` → 8.x)
- [Node.js 20+](https://nodejs.org/) (`node --version` → v20+)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for PostgreSQL)

### 1. Clone & Configure Environment

```bash
git clone <repo-url>
cd A-Cold-Chain-Inventory-and-Restaurant-Supply-CRM-System
cp .env.example .env
# Edit .env — change POSTGRES_PASSWORD and JWT_SECRET
```

### 2. Start the Database

```bash
docker-compose up -d
# PostgreSQL available at localhost:5432
# Adminer (DB GUI) available at http://localhost:8080
```

### 3. Run Backend

```bash
cd backend

# Install EF Core tools (first time only)
dotnet tool install --global dotnet-ef

# Apply migrations & seed data
dotnet ef database update --project FreshFlow.API

# Start the API
dotnet run --project FreshFlow.API
# API: http://localhost:5000
# Swagger: http://localhost:5000/swagger
```

### 4. Run Frontend

```bash
cd frontend
npm install
npm run dev
# Frontend: http://localhost:3000
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your values. **Never commit `.env`.**

| Variable | Description | Default |
|---|---|---|
| `POSTGRES_HOST` | PostgreSQL host | `localhost` |
| `POSTGRES_PORT` | PostgreSQL port | `5432` |
| `POSTGRES_DB` | Database name | `freshflow` |
| `POSTGRES_USER` | DB username | `freshflow_user` |
| `POSTGRES_PASSWORD` | DB password | *(required)* |
| `JWT_SECRET` | JWT signing secret (≥32 chars) | *(required)* |
| `JWT_ISSUER` | JWT issuer | `FreshFlowAPI` |
| `JWT_AUDIENCE` | JWT audience | `FreshFlowClients` |
| `JWT_EXPIRY_MINUTES` | Token lifetime | `60` |
| `NEXT_PUBLIC_API_URL` | Backend API URL for frontend | `http://localhost:5000` |

---

## Default Seed Accounts

After `dotnet ef database update`, the following accounts are seeded:

| Email | Password | Role |
|---|---|---|
| `admin@freshflow.io` | `Admin@1234!` | SystemAdministrator |

> Additional users can be created via `POST /api/auth/register` (SystemAdministrator only).

---

## RBAC Roles

| Role | Access |
|---|---|
| `WarehouseManager` | Batch intake, temperature logging, wastage logging |
| `SalesAgent` | Order management, catalog, analytics |
| `ProcurementOfficer` | Supplier management, analytics |
| `RestaurantClient` | B2B portal — catalog, own orders only |
| `SystemAdministrator` | Full access to all modules |

---

## API Reference

Swagger UI: **http://localhost:5000/swagger** (Development only)

Key endpoints:

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Get JWT token |
| `POST` | `/api/auth/register` | Create user (Admin) |
| `GET` | `/api/catalog` | Live-priced catalog (tier-aware) |
| `GET` | `/api/batches` | List inventory batches |
| `POST` | `/api/batches` | Warehouse batch intake |
| `POST` | `/api/temperaturelogs` | Log cold-room reading |
| `POST` | `/api/orders` | Place order (FEFO auto-allocation) |
| `GET` | `/api/orders/my` | My orders (RestaurantClient) |
| `POST` | `/api/wastelogs` | Log spoilage |
| `GET` | `/api/analytics/dashboard` | Spoilage + demand summary |
| `GET` | `/api/analytics/vendor-spoilage` | Vendor spoilage rates |
| `GET` | `/api/analytics/monthly-demand` | Seasonal demand volatility |

---

## Running Tests

```bash
cd backend
dotnet test FreshFlow.Tests --verbosity normal
```

Test coverage:
- **FEFO unit tests** — single batch, multi-batch FEFO ordering, split allocations, insufficient stock, closed batch exclusion
- **Concurrency stress tests** — N simultaneous orders against low-stock batch, asserts no double-allocation

---

## EF Core Migrations

```bash
cd backend

# Create a new migration (after model changes)
dotnet ef migrations add <MigrationName> --project FreshFlow.API

# Apply all pending migrations
dotnet ef database update --project FreshFlow.API

# Rollback last migration
dotnet ef migrations remove --project FreshFlow.API
```

---

## Pricing Tiers (Seeded Defaults)

| Tier | Min 3-Month Volume (BDT) | Discount |
|---|---|---|
| Bronze | ৳0 | 0% |
| Silver | ৳50,000 | 5% |
| Gold | ৳150,000 | 10% |
| Platinum | ৳500,000 | 15% |

Thresholds and discounts are configurable in the `PricingTiers` table — not hard-coded.

---

## Deployment

### Backend → Railway

1. Push to GitHub
2. Create Railway project → "Deploy from GitHub repo"
3. Set environment variables in Railway dashboard (see `.env.example`)
4. Railway auto-detects .NET and builds `FreshFlow.API`

### Frontend → Vercel

1. Import GitHub repo in Vercel dashboard
2. Set `NEXT_PUBLIC_API_URL` → your Railway backend URL
3. Vercel auto-builds from `/frontend`

---

## Project Structure

```
backend/FreshFlow.API/
├── Controllers/          # API endpoints
├── Data/                 # DbContext + DbSeeder
├── Models/               # EF Core entities
├── Services/             # Business logic (FEFO, pricing, analytics)
├── BackgroundJobs/       # MarkdownEvaluationJob, TierAggregationJob
└── appsettings.*.json

frontend/src/
├── app/                  # Next.js App Router pages
├── components/           # Shared UI components
├── lib/                  # API client, auth utilities
└── types/                # TypeScript interfaces
```

---

## Academic Context

This project fulfills the capstone/final year project requirement for [University Name], demonstrating:

- **Transaction safety**: All inventory mutations wrapped in EF Core DB transactions
- **Concurrency correctness**: Optimistic concurrency tokens (`RowVersion`) on `Batch` entity
- **FEFO algorithm**: Server-side allocation ordered by `ExpiryDate ASC`, never user-selectable
- **Live pricing**: Tier discounts computed on every request, no caching, baseline prices never mutated
- **Background scheduling**: Native .NET `BackgroundService` (no external cron/queue dependencies)
- **RBAC**: Role claims enforced at both API (`[Authorize(Roles=...)]`) and Next.js route guards

> Currency: BDT (Bangladeshi Taka ৳). Single jurisdiction, single currency.
