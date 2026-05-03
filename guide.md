# CLAUDE.md — Savings Tracker

## Project Overview
Personal finance tracker untuk satu user (no auth). Tujuannya: mencatat aset, tracking tabungan, planning target finansial, dan visualisasi pertumbuhan aset.

## Tech Stack
- **Frontend**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Charts**: Recharts
- **Runtime**: Node.js 18+

## Project Structure
```
savings-tracker/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                    # Dashboard / overview
│   ├── assets/
│   │   └── page.tsx                # Halaman daftar aset
│   ├── cashflow/
│   │   └── page.tsx                # Catatan pengeluaran & pemasukan
│   ├── planning/
│   │   └── page.tsx                # Target finansial
│   ├── challenge/
│   │   └── page.tsx                # 52-Week VOO DCA Challenge
│   └── api/
│       ├── assets/
│       │   └── route.ts            # GET, POST
│       ├── assets/[id]/
│       │   └── route.ts            # PUT, DELETE
│       ├── cashflow/
│       │   └── route.ts
│       ├── cashflow/[id]/
│       │   └── route.ts
│       ├── goals/
│       │   └── route.ts
│       ├── goals/[id]/
│       │   └── route.ts
│       └── challenge/
│           ├── route.ts            # GET semua minggu
│           └── [id]/
│               └── route.ts       # PUT update status/tanggal/catatan
├── components/
│   ├── ui/                         # shadcn components
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   └── Header.tsx
│   ├── dashboard/
│   │   ├── NetWorthCard.tsx
│   │   ├── AssetAllocationChart.tsx
│   │   ├── CashflowSummary.tsx
│   │   └── GoalProgressList.tsx
│   ├── assets/
│   │   ├── AssetTable.tsx
│   │   ├── AssetForm.tsx
│   │   └── AssetHistoryChart.tsx
│   ├── cashflow/
│   │   ├── TransactionList.tsx
│   │   └── TransactionForm.tsx
│   └── planning/
│       ├── GoalCard.tsx
│       └── GoalForm.tsx
│   └── challenge/
│       ├── WeekGrid.tsx            # Grid 52 minggu (checkbox style)
│       ├── WeekRow.tsx             # Row per minggu di tabel
│       └── ChallengeStats.tsx     # Summary: USD terkumpul, progress, est. selesai
├── lib/
│   ├── db.ts                       # Prisma client singleton
│   └── utils.ts                    # format currency IDR & USD, date helpers
├── prisma/
│   └── schema.prisma
├── .env.example
└── package.json
```

## Database Schema (Prisma)

```prisma
model Asset {
  id          String      @id @default(cuid())
  name        String
  category    AssetCategory
  amount      Float
  notes       String?
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  snapshots   AssetSnapshot[]
}

model AssetSnapshot {
  id        String   @id @default(cuid())
  assetId   String
  amount    Float
  recordedAt DateTime @default(now())
  asset     Asset    @relation(fields: [assetId], references: [id], onDelete: Cascade)
}

model Transaction {
  id          String            @id @default(cuid())
  type        TransactionType   // INCOME | EXPENSE
  category    String
  amount      Float
  description String?
  date        DateTime
  createdAt   DateTime          @default(now())
}

model Goal {
  id            String   @id @default(cuid())
  name          String
  targetAmount  Float
  currentAmount Float    @default(0)
  targetDate    DateTime?
  notes         String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

enum AssetCategory {
  TABUNGAN
  SAHAM
  REKSA_DANA
  DEPOSITO
  CRYPTO
  PROPERTI
  LAINNYA
}

enum TransactionType {
  INCOME
  EXPENSE
}

model ChallengeWeek {
  id           String              @id @default(cuid())
  weekNumber   Int                 @unique  // 1–52
  amountUsd    Float               // target DCA minggu ini dalam USD
  amountIdr    Float               // ekuivalen IDR (kurs Rp17.300)
  status       ChallengeStatus     @default(BELUM)
  savedAt      DateTime?           // tanggal aktual nabung
  notes        String?
  createdAt    DateTime            @default(now())
  updatedAt    DateTime            @updatedAt
}

enum ChallengeStatus {
  BELUM
  SUDAH
  SKIP
}
```

## Features

### 1. Dashboard
- **Net Worth card** — total semua aset saat ini
- **Asset Allocation pie chart** — breakdown per kategori (Recharts)
- **Monthly cashflow summary** — pemasukan vs pengeluaran bulan ini
- **Goal progress list** — top 3 goals dengan progress bar

### 2. Asset Tracker (`/assets`)
- Tabel semua aset dengan filter per kategori
- Form tambah / edit / hapus aset
- Line chart historis nilai aset (per snapshot)
- Setiap kali aset diupdate, otomatis simpan snapshot untuk history

### 3. Cashflow (`/cashflow`)
- List transaksi (income / expense) dengan filter bulan & kategori
- Form tambah transaksi
- Summary card: total income, total expense, net bulan ini
- Bar chart pemasukan vs pengeluaran per bulan (6 bulan terakhir)

### 4. Planning (`/planning`)
- List goals dengan nama, target amount, current amount, target date
- Progress bar per goal (persentase tercapai)
- Form tambah / edit / hapus goal
- Estimasi kapan goal tercapai berdasarkan rata-rata saving rate

### 5. 52-Week VOO DCA Challenge (`/challenge`)
**Fokus utama: tracking USD, bukan IDR.**

- **Stats bar** di atas halaman:
    - USD terkumpul vs target ($1.746)
    - Progress bar keseluruhan (% minggu selesai)
    - Estimasi unit VOO yang sudah "dibeli" (accumulated USD ÷ harga VOO saat ini)
    - Sisa minggu & sisa USD yang harus ditabung
- **Week grid** — 52 kotak, tiap kotak menampilkan:
    - Nomor minggu
    - **Nominal USD** (besar/bold, ini yang utama)
    - Nominal IDR (kecil, secondary)
    - Status: `⬜ Belum` / `✅ Sudah` / `⏭ Skip`
    - Klik kotak → modal kecil untuk update status, isi tanggal nabung, dan catatan
- **Tabel list view** (toggle dari grid) — kolom: No, Minggu, USD, IDR, Status, Tanggal, Catatan
- **Warna kotak** berdasarkan USD amount:
    - < $10 → abu-abu muda
    - $10–$30 → biru muda
    - $31–$60 → biru sedang
    - > $60 → biru tua / indigo (minggu "berat")
    - Status SUDAH → overlay hijau
    - Status SKIP → overlay merah muda

**Seed data** — 52 minggu harus di-seed otomatis via `prisma/seed.ts` saat setup awal. Jangan biarkan tabel kosong. Data seed:

```ts
// prisma/seed.ts — ChallengeWeek seed data
const weeks = [
  { weekNumber: 1,  amountUsd: 2,   amountIdr: 34600 },
  { weekNumber: 2,  amountUsd: 3,   amountIdr: 51900 },
  { weekNumber: 3,  amountUsd: 4,   amountIdr: 69200 },
  { weekNumber: 4,  amountUsd: 23,  amountIdr: 397900 },
  { weekNumber: 5,  amountUsd: 9,   amountIdr: 155700 },
  { weekNumber: 6,  amountUsd: 12,  amountIdr: 207600 },
  { weekNumber: 7,  amountUsd: 29,  amountIdr: 501700 },
  { weekNumber: 8,  amountUsd: 17,  amountIdr: 294100 },
  { weekNumber: 9,  amountUsd: 20,  amountIdr: 346000 },
  { weekNumber: 10, amountUsd: 23,  amountIdr: 397900 },
  { weekNumber: 11, amountUsd: 26,  amountIdr: 449800 },
  { weekNumber: 12, amountUsd: 29,  amountIdr: 501700 },
  { weekNumber: 13, amountUsd: 32,  amountIdr: 553600 },
  { weekNumber: 14, amountUsd: 35,  amountIdr: 605500 },
  { weekNumber: 15, amountUsd: 5,   amountIdr: 86500 },
  { weekNumber: 16, amountUsd: 58,  amountIdr: 1003400 },
  { weekNumber: 17, amountUsd: 2,   amountIdr: 34600 },
  { weekNumber: 18, amountUsd: 3,   amountIdr: 51900 },
  { weekNumber: 19, amountUsd: 29,  amountIdr: 501700 },
  { weekNumber: 20, amountUsd: 9,   amountIdr: 155700 },
  { weekNumber: 21, amountUsd: 12,  amountIdr: 207600 },
  { weekNumber: 22, amountUsd: 52,  amountIdr: 899600 },
  { weekNumber: 23, amountUsd: 41,  amountIdr: 709300 },
  { weekNumber: 24, amountUsd: 58,  amountIdr: 1003400 },
  { weekNumber: 25, amountUsd: 47,  amountIdr: 813100 },
  { weekNumber: 26, amountUsd: 87,  amountIdr: 1505100 },
  { weekNumber: 27, amountUsd: 52,  amountIdr: 899600 },
  { weekNumber: 28, amountUsd: 58,  amountIdr: 1003400 },
  { weekNumber: 29, amountUsd: 15,  amountIdr: 259500 },
  { weekNumber: 30, amountUsd: 17,  amountIdr: 294100 },
  { weekNumber: 31, amountUsd: 20,  amountIdr: 346000 },
  { weekNumber: 32, amountUsd: 23,  amountIdr: 397900 },
  { weekNumber: 33, amountUsd: 26,  amountIdr: 449800 },
  { weekNumber: 34, amountUsd: 29,  amountIdr: 501700 },
  { weekNumber: 35, amountUsd: 32,  amountIdr: 553600 },
  { weekNumber: 36, amountUsd: 35,  amountIdr: 605500 },
  { weekNumber: 37, amountUsd: 58,  amountIdr: 1003400 },
  { weekNumber: 38, amountUsd: 41,  amountIdr: 709300 },
  { weekNumber: 39, amountUsd: 58,  amountIdr: 1003400 },
  { weekNumber: 40, amountUsd: 47,  amountIdr: 813100 },
  { weekNumber: 41, amountUsd: 41,  amountIdr: 709300 },
  { weekNumber: 42, amountUsd: 23,  amountIdr: 397900 },
  { weekNumber: 43, amountUsd: 52,  amountIdr: 899600 },
  { weekNumber: 44, amountUsd: 87,  amountIdr: 1505100 },
  { weekNumber: 45, amountUsd: 15,  amountIdr: 259500 },
  { weekNumber: 46, amountUsd: 87,  amountIdr: 1505100 },
  { weekNumber: 47, amountUsd: 41,  amountIdr: 709300 },
  { weekNumber: 48, amountUsd: 58,  amountIdr: 1003400 },
  { weekNumber: 49, amountUsd: 6,   amountIdr: 103800 },
  { weekNumber: 50, amountUsd: 6,   amountIdr: 103800 },
  { weekNumber: 51, amountUsd: 117, amountIdr: 2024100 },
  { weekNumber: 52, amountUsd: 35,  amountIdr: 605500 },
]
// Total: $1.746 / Rp 30.205.800
// Kurs referensi: Rp 17.300/USD
// Target VOO: ~3.3 unit (@ $530/unit)
```

Jalankan seed: `npx prisma db seed`
Tambahkan di `package.json`:
```json
"prisma": { "seed": "ts-node prisma/seed.ts" }
```

## UI / UX Guidelines
- Bahasa UI: **Indonesia** (label, placeholder, pesan error)
- Currency IDR: `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' })`
- Currency USD: `$XX` format (bukan Rupiah) — pakai `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`
- Di halaman `/challenge`, **USD adalah primary display**, IDR adalah secondary (kecil, abu-abu)
- Dark mode support (via Tailwind dark class)
- Sidebar navigation (desktop), bottom nav (mobile)
- Warna aksen: hijau untuk profit/income, merah untuk loss/expense

## API Conventions
- Semua response format: `{ data: ..., error: null }` atau `{ data: null, error: "message" }`
- Amount IDR dalam Rupiah (float), amount USD dalam dollar (float)
- Date format: ISO 8601

## API Routes

```
GET    /api/assets                    → semua aset
POST   /api/assets                    → tambah aset baru (+ buat snapshot)
PUT    /api/assets/[id]               → update aset (+ buat snapshot)
DELETE /api/assets/[id]               → hapus aset
GET    /api/assets/[id]/snapshots     → history snapshot

GET    /api/cashflow                  → semua transaksi (support ?month=&year=)
POST   /api/cashflow                  → tambah transaksi
PUT    /api/cashflow/[id]             → edit transaksi
DELETE /api/cashflow/[id]             → hapus transaksi

GET    /api/goals                     → semua goals
POST   /api/goals                     → tambah goal
PUT    /api/goals/[id]                → update goal / progress
DELETE /api/goals/[id]                → hapus goal

GET    /api/challenge                 → semua 52 minggu + computed stats:
                                        { weeks: [...], stats: {
                                            totalUsdTarget: 1746,
                                            totalUsdSaved: number,
                                            totalWeeksDone: number,
                                            percentDone: number,
                                            remainingUsd: number,
                                            estimatedVooUnits: number  // totalUsdSaved / vooPrice
                                        }}
PUT    /api/challenge/[id]            → update { status, savedAt, notes } sebuah minggu

GET    /api/dashboard                 → aggregate: net worth, cashflow bulan ini, top goals,
                                        challenge summary (usd saved + % done)
```

## Environment Variables
```env
DATABASE_URL="postgresql://user:password@localhost:5432/savings_tracker"
```

## Getting Started (untuk Claude Code)
1. `npx create-next-app@latest savings-tracker --typescript --tailwind --app`
2. `cd savings-tracker`
3. `npx shadcn@latest init`
4. `npm install prisma @prisma/client recharts ts-node`
5. `npx prisma init`
6. Isi `schema.prisma` sesuai schema di atas
7. `npx prisma migrate dev --name init`
8. `npx prisma db seed` ← seed 52 minggu challenge
9. Mulai build dari `app/page.tsx` (Dashboard) dulu

## Implementation Order (recommended)
1. Setup Prisma + koneksi DB + seed challenge weeks
2. Buat semua API routes (CRUD + challenge)
3. Dashboard page + komponen utama (termasuk challenge summary card)
4. Challenge page (`/challenge`) — ini prioritas setelah dashboard
5. Assets page
6. Cashflow page
7. Planning page
8. Polish: responsiveness, empty states, loading states