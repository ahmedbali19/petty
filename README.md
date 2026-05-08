# 🐾 Pet'ty — Tunisia's Pet Sitting Marketplace

> The first trusted pet care marketplace in Tunisia. Connect verified pet sitters with responsible pet owners in Tunis, Ariana, Sousse, and Sfax.

[![CI/CD](https://github.com/YOUR_USERNAME/petty/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/petty/actions)

## 🏗️ Architecture

```
petty/
├── apps/
│   ├── api/          NestJS backend (REST + WebSocket)
│   └── web/          Next.js 14 frontend
├── docker-compose.yml
└── turbo.json        Turborepo monorepo config
```

**Stack:**
- **Frontend:** Next.js 14 (App Router) + Tailwind CSS + React Query + Zustand
- **Backend:** NestJS + Prisma + PostgreSQL + Redis + Socket.io
- **Auth:** Phone OTP + JWT access/refresh tokens
- **Payments:** Konnect / D17 / Flouci / Bank Transfer
- **Storage:** Supabase Storage
- **Deploy:** Vercel (web) + Railway (api)

## 🚀 Quick Start (Local Dev)

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- npm 10+

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/petty.git
cd petty
npm install
```

### 2. Start Services

```bash
docker compose up postgres redis -d
```

### 3. Configure Environment

```bash
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env with your values
```

### 4. Database Setup

```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma generate
npx ts-node prisma/seed.ts
```

### 5. Run Development Servers

```bash
# From root — starts both api (3001) and web (3000)
npm run dev
```

Visit:
- **Frontend:** http://localhost:3000
- **API Docs:** http://localhost:3001/api/docs
- **Prisma Studio:** `npm run db:studio`

## 📱 Test Accounts (after seed)

| Role | Phone |
|------|-------|
| Admin | +21600000001 |
| Sitter 1 | +21621000001 |
| Sitter 2 | +21621000002 |
| Owner | +21625000001 |

> OTP codes log to the console in dev mode — check your API terminal.

## 🔑 Key Features

- ✅ OTP phone authentication (+216 Tunisia)
- ✅ Sitter profile creation with services & pricing
- ✅ Identity verification (national ID + selfie)
- ✅ Geolocation-based search
- ✅ Booking engine with full lifecycle state machine
- ✅ In-app messaging with WebSocket (off-platform detection)
- ✅ Payment: Card (Konnect), D17, Flouci, Bank Transfer
- ✅ Escrow + automated payout scheduling
- ✅ Dual-sided review system
- ✅ Dispute resolution workflow
- ✅ Admin dashboard + verification queue
- ✅ Real-time notifications

## ☁️ Deployment

### GitHub → Push Your Code

```bash
gh auth login
gh repo create petty --public --push --source .
```

### Backend → Railway (Free)

1. Go to [railway.app](https://railway.app) → New Project
2. Connect GitHub repo → select `apps/api`
3. Add PostgreSQL and Redis services
4. Set environment variables from `apps/api/.env.example`
5. Deploy — Railway uses `railway.toml` automatically

### Frontend → Vercel (Free)

1. Go to [vercel.com](https://vercel.com) → Import Project
2. Connect GitHub repo → select `apps/web` as root
3. Set env var: `NEXT_PUBLIC_API_URL=https://your-railway-api-url/api`
4. Deploy

### Database → Supabase (Free)

1. Create project at [supabase.com](https://supabase.com)
2. Copy database URL → set `DATABASE_URL` in Railway
3. Copy service key → set `SUPABASE_SERVICE_KEY` in Railway
4. Run: `npx prisma migrate deploy`

## 🔒 Required Environment Variables

### API (`apps/api/.env`)

```env
DATABASE_URL=postgresql://...
JWT_SECRET=...                    # 64+ char random string
JWT_REFRESH_SECRET=...            # different 64+ char string
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...
SUPABASE_BUCKET=petty-uploads
REDIS_HOST=...
REDIS_PORT=6379
FRONTEND_URL=https://petty.vercel.app
TWILIO_ACCOUNT_SID=AC...          # For real SMS (optional in dev)
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=+1...
KONNECT_API_KEY=...               # For card payments
```

### Web (`apps/web/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## 🧪 API Documentation

Swagger UI available at `/api/docs` when the API is running.

**Key endpoints:**
```
POST /api/auth/send-otp          Send OTP to phone
POST /api/auth/verify-otp        Verify OTP → get JWT tokens
GET  /api/sitters/search         Search sitters
GET  /api/sitters/:id            Get sitter profile
POST /api/bookings               Create booking request
POST /api/payments/initiate      Initiate payment
GET  /api/admin/dashboard        Admin stats
```

## 📊 Business Model

- **Platform fee:** 15% charged to sitter per booking
- **Booking fee:** 3% charged to owner (optional)
- **Post-MVP:** Sitter Pro subscription (39 TND/mo), Featured placement

## 🗺️ Roadmap

- [ ] Native iOS/Android apps (React Native)
- [ ] Real-time GPS tracking for dog walks
- [ ] Vet clinic partnerships
- [ ] Subscription tier for sitters
- [ ] Morocco/Algeria expansion
- [ ] B2B corporate pet care

## 📄 License

MIT — Built with ❤️ for Tunisia 🇹🇳
