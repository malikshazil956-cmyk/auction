# Deployment & Setup Guide

## Architecture Overview
This application is a production-oriented, login-gated Japanese Vehicle Auction Request Portal for Tokyo Global Motor Export Co., Ltd.
- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide icons.
- **Backend**: Node.js, Express, strict TypeScript controllers.
- **Database Engine**:
  - Embedded Transactional Engine: Built-in SQLite/SQL.js with atomic disk persistence (`data/auction_portal.sqlite`), prepared statements, foreign key constraints, and transactions.
  - Production Supabase / PostgreSQL: Migration files in `/migrations` (`001_initial_schema.sql` and `002_rls_policies.sql`) for direct deployment to Supabase with Row Level Security (RLS).
- **Execution Boundary**: All live Japanese auction hall bids (USS, TAA, JU) are placed manually by authorized company auctioneers using licensed terminal memberships. No direct bot bidding is executed.

---

## Prerequisites
- Node.js >= 18.x (tested on v22)
- npm or bun

---

## Installation & Local Development
1. Clone the repository and install dependencies:
```bash
npm install
```

2. Copy environment template:
```bash
cp .env.example .env
```
*(Review `.env.example` and set your desired `JWT_SECRET`).*

3. Launch development server:
```bash
npm run dev
```
The server will bind to `http://0.0.0.0:3000`.

---

## Production Build & Run
1. Compile the frontend bundle:
```bash
npm run build
```

2. Start the production full-stack server:
```bash
npm run start
```
`server.ts` will serve the optimized SPA from `dist/` and expose all `/api/*` routes with security headers enabled (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, etc.).

---

## Deploying to Cloud Run / Docker
Add the standard Dockerfile:
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "start"]
```
Ensure persistent disk mounting for `/app/data` (to preserve SQLite database file) and `/app/uploads` (for encrypted private documents).
