<div align="center">

# KARYA

**All-in-One SaaS Freelancer Toolbox untuk Digital & Creative Freelancers**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-karya--ten--eta.vercel.app-2E4BFF?style=for-the-badge&logo=vercel&logoColor=white)](https://karya-ten-eta.vercel.app/)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-111111?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare D1](https://img.shields.io/badge/Cloudflare-D1%20SQL-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Midtrans](https://img.shields.io/badge/Payment-Midtrans%20Snap-002855?style=for-the-badge)](https://midtrans.com/)

<br />

![KARYA Promotional Showcase Poster](./public/images/karya-showcase-poster.jpg)

[Buka Aplikasi Live](https://karya-ten-eta.vercel.app/) · [Daftar Akun Workspace](https://karya-ten-eta.vercel.app/auth?mode=register) · [Health Status API](https://karya-ten-eta.vercel.app/api/health)

</div>

---

## Tentang KARYA

**KARYA** adalah aplikasi web SaaS *full-stack* yang dirancang khusus untuk **Digital & Creative Freelancers** (Developer, UI/UX Designer, Digital Marketer, dan Content & AI Creator). KARYA menyatukan manajemen proyek klien, pelacakan waktu kerja *billable*, penagihan invoice PDF, pembukuan pengeluaran & pajak, portal progres klien, hingga radar tren industri berbasis RSS dalam satu ruang kerja privat per akun.

Dirancang dengan pendekatan **editorial minimalis** (`#EDECE8`, `#111111`, `#2E4BFF`, `#0B1A3A`), KARYA memadukan pengalaman *landing page* interaktif 3D berbasis scroll yang ringan dengan *backend* produksi yang aman, cepat, dan siap skala.

---

## Fitur Utama

### Pengalaman Frontend & Interaksi
- **Scroll-Driven 3D Card Choreography**: Animasi 18 kartu fitur 3D menggunakan CSS 3D Transforms + GSAP ScrollTrigger + Lenis pada desktop/tablet, serta koreografi 3D ringan khusus perangkat sentuh pada mobile (`<768px`) dengan dukungan `prefers-reduced-motion`.
- **Responsif Lintas Perangkat**: Teruji tanpa *horizontal overflow* mulai dari layar ponsel kecil (`360px`), ponsel standar (`390px`), tablet (`820px`), hingga desktop (`1440px+`).
- **Bilingual (`ID` / `EN`) & Mode Terang / Gelap**: Preferensi bahasa dan tema tersimpan persisten di seluruh halaman (Landing Page, Autentikasi, Workspace, dan Portal Klien).

### Fungsionalitas Backend & Workspace SaaS
- **Workspace Privat Per Akun**: Setiap pengguna memiliki ruang kerja terisolasi dengan paket **Gratis (Rp 0/bln)** dan **Premium (Rp 99.000/bln)**.
- **Manajemen Proyek, Milestone & Proposal PDF**: Kelola status proyek (`Lead`, `Berjalan`, `Review`, `Selesai`), *checklist deliverable/milestone* dengan *progress bar*, hingga ekspor **Proposal / Scope of Work (SOW) PDF**.
- **Portal Progres Klien (Read-Only Link)**: Bagikan tautan publik aman (`/portal/[token]`) agar klien dapat memantau tahapan pengerjaan, progres milestone, status invoice, dan informasi rekening tanpa perlu login.
- **Time Tracker & Effective Hourly Rate**: Stopwatch real-time dengan pencatatan sesi *billable/non-billable* serta analitik **Effective Hourly Rate (Rp/jam)** per proyek untuk akun Premium.
- **Keuangan, Invoice PDF, Expense & Pajak**:
  - Penerbitan Invoice bernomor urut otomatis (`INV-YYYY-NNN`), ekspor **Invoice PDF**, pengiriman invoice langsung via email, dan template pengingat WhatsApp.
  - Pencatatan pengeluaran operasional, perhitungan otomatis **Sisihan Pajak** & **Laba Bersih**, serta ekspor laporan **CSV / Excel** (Invoice, Pengeluaran, dan Laporan Gabungan).
- **Update Tren Industri (RSS Live)**: Agregasi feed RSS nyata dalam bahasa **Indonesia** (Google News ID per bidang, CNN Indonesia Teknologi, CNBC Indonesia Tech, Detik Inet) maupun **Global (EN)**, lengkap dengan fitur **Bookmark + Catatan** dan **URL RSS Kustom** untuk akun Premium.
- **Kalkulator Tarif Freelancer**: Simulasi tarif per jam dan harga proyek berdasarkan target pendapatan bulanan, biaya operasional, jam kerja efektif, dan margin revisi.
- **Pembayaran Midtrans Snap & Email Transaksional Resend**: Upgrade paket Premium diverifikasi langsung melalui Midtrans Snap & webhook SHA-512; pengiriman invoice dan tautan reset kata sandi didukung Resend API.

---

## Arsitektur & Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Framework & UI** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4 |
| **Animasi & Scroll** | GSAP, `@gsap/react`, ScrollTrigger, Lenis Smooth Scroll, CSS 3D Transforms |
| **Database Dual-Mode** | **Cloudflare D1** (SQL Cloud via REST API di Production) & **Node SQLite** (`node:sqlite` lokal) |
| **Autentikasi & Sesi** | Password hashing `crypto.scrypt`, cookie sesi `HttpOnly` + `Secure` + `SameSite=Lax`, token reset 1 jam |
| **Pembayaran** | Midtrans Snap API + verifikasi status transaksi & webhook signature SHA-512 |
| **Email Transaksional** | Resend API (Invoice Email & Reset Kata Sandi) |
| **Feed Tren** | `rss-parser` dengan caching berbasis tier dan validasi URL publik |
| **Deployment** | Vercel (Production CI/CD dari GitHub `main`) |

---

## Keamanan Produksi (OWASP Hardened)

KARYA telah melalui audit dan pengerasan keamanan berbasis **OWASP Top 10:2025**:
- **Server-Side Access Control**: Verifikasi kepemilikan `user_id` pada seluruh query CRUD dan pengecekan paket Premium langsung dari sesi server (termasuk endpoint `/api/rss`).
- **SSRF Protection**: Validasi ketat protokol `https:` port 443 serta pengecekan resolusi DNS (`dns.lookup`) pada URL RSS kustom untuk memblokir seluruh IP private, loopback, IPv6 ULA, dan cloud metadata (`169.254.169.254`).
- **Brute-Force Rate Limiting**: Pembatasan percobaan berbasis IP & email (`HTTP 429` + `Retry-After`) pada `/api/auth/login`, `/api/auth/register`, `/api/auth/forgot-password`, dan `/api/auth/reset-password`.
- **Security Headers**: `Content-Security-Policy (CSP)`, `Strict-Transport-Security (HSTS)`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, dan `Permissions-Policy`.
- **Sanitasi Email & Secret Hygiene**: HTML escaping pada seluruh template email transaksional; nol kredensial di dalam repositori (seluruh API key tersimpan terenkripsi di environment variables).

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js **v22.5+** (direkomendasikan v24 / v26 untuk `node:sqlite` bawaan)
- npm

### Instalasi

```bash
git clone https://github.com/adivavav/karya.git
cd karya
npm install
cp .env.example .env.local
npm run dev
```

Buka `http://localhost:3000` di browser. Secara default di lokal, database SQLite akan otomatis dibuat di `data/karya.db`.

### Variabel Environment (`.env.local` / Vercel Environment Variables)

Lihat [.env.example](./.env.example) untuk daftar lengkapnya:

```env
# Database Cloud Permanen (Opsional di lokal, disarankan di production)
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_D1_DATABASE_ID=
CLOUDFLARE_API_TOKEN=

# Pembayaran Midtrans Snap
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_IS_PRODUCTION=false

# Email Transaksional Resend
RESEND_API_KEY=
EMAIL_FROM="KARYA <onboarding@resend.dev>"

# Konfigurasi Production
APP_URL=https://karya-ten-eta.vercel.app
COOKIE_SECURE=true
```

---

## Struktur Proyek

```text
app/
  page.tsx                  # Landing page 3D scroll-driven
  auth/page.tsx             # Masuk, Daftar Akun, Lupa & Reset Kata Sandi
  workspace/page.tsx        # Ruang kerja SaaS privat (8 modul)
  portal/[token]/page.tsx   # Portal Progres Klien (read-only)
  api/
    auth/*                  # Login, Register, Logout, Me, Forgot & Reset Password
    workspace/route.ts      # CRUD Proyek, Milestone, Time, Invoice, Expense, Bookmark, Profil
    billing/*               # Midtrans Snap Checkout, Status Check, & Webhook SHA-512
    invoices/send/route.ts  # Pengiriman Invoice via Resend
    portal/[token]/route.ts # API Portal Klien
    rss/route.ts            # Agregasi RSS Indonesia & Global (tier-enforced + SSRF-safe)
    health/route.ts         # Production health & integration status check
components/
  LandingStage.tsx          # Koreografi 3D GSAP + Lenis (Desktop & Mobile)
  ToolCard.tsx              # Kartu fitur 3D interaktif 2-sisi
  WorkspaceApp.tsx          # Antarmuka Workspace SaaS lengkap
  Navbar.tsx                # Navigasi adaptif + switcher ID/EN & Light/Dark
  PreferencesProvider.tsx   # State persisten tema & bahasa
lib/
  db.ts                     # Dual SQL adapter (Cloudflare D1 REST & local SQLite)
  serverAuth.ts             # Password hashing scrypt & sesi cookie
  midtrans.ts               # Integrasi Midtrans Snap & verifikasi signature
  email.ts                  # Integrasi Resend & HTML escaping
  rateLimit.ts              # Sliding-window rate limiter untuk autentikasi
```

---

<div align="center">
  Dibangun oleh <a href="https://github.com/adivavav"><strong>adivavav</strong></a> · Live di <a href="https://karya-ten-eta.vercel.app/"><strong>karya-ten-eta.vercel.app</strong></a>
</div>
