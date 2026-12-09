# Personal Portfolio — Cecep Maulana

Personal portfolio modern bergaya **Liquid Glass tanpa gradasi warna** dengan aksen **Biru Safir Solid (`#0F52BA`)**, **Lanyard ID 3D interaktif berbasis Three.js**, **Hybrid Auto-Sync GitHub API**, **Loading Screen reaktif (`0% - 100%`)**, serta **animasi scroll berbasis GPU**.

---

## Fitur Utama

- **Liquid Glass Modern (Strict Zero-Gradient & Zero-Emoji):** Permukaan kaca optik murni tanpa `linear-gradient`, `radial-gradient`, maupun `conic-gradient`, serta seluruh ikon menggunakan SVG *outline* konsisten (`@lucide/astro` + ikon SVG kustom).
- **Lanyard 3D Interaktif (Three.js):** Fisika 6-DOF *rigid-body* + pita kain Biru Safir solid dengan lubang slot kartu tembus pandang, ring dan penjepit logam *silver*, animasi *intro drop*, interaksi tarik/ayun/klik-balik via mouse, sentuhan, maupun tombol keyboard, serta **0% GPU idle sleep** saat diam.
- **Typing Teks Bergantian:** Merotasi peran `Independent Web Developer`, `Fullstack Developer`, dan `Tech & AI Enthusiast` dalam aksen Biru Safir solid, bebas pergeseran tata letak (`CLS = 0`), dan mematuhi `prefers-reduced-motion`.
- **Hybrid Auto-Sync Repositori GitHub (`https://github.com/tiyoy`):**
  - Halaman dimuat instan dari HTML statis hasil build (SSG).
  - Saat pengunjung menggulir mendekati section Portfolio, browser menyinkronkan repositori publik terbaru di latar belakang dengan cache `localStorage` 30 menit — sehingga repo publik baru (non-fork & tidak diarsipkan) otomatis tampil tanpa harus rebuild.
- **Loading Screen Reaktif `0% - 100%`:** Terikat langsung ke kesiapan tipografi, aset halaman, dan Lanyard 3D, dilengkapi *failsafe* maksimal 2,2 detik dan otomatis dilewati pada mode `prefers-reduced-motion`.
- **Animasi Scroll GPU & Reading Progress Bar:** Koreografi reveal berbasis `IntersectionObserver` (`transform` + `opacity` saja) dan garis progres baca Biru Safir di tepi atas layar.
- **5 Menu Navigasi + Mode Terang/Gelap:** `Beranda`, `Tentang Saya`, `Portfolio`, `Layanan`, dan `Kontak Saya` (dengan section `Testimoni` terintegrasi di alur halaman), responsif dari `375px` hingga `1440px+`.

---

## Tech Stack

- **Framework:** [Astro](https://astro.build/) `^7.4.13` (Static Site Generation)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) `^4.3.5` (`@tailwindcss/vite`)
- **3D WebGL:** [Three.js](https://threejs.org/) `^0.187.0`
- **Ikon:** `@lucide/astro` `^1.83.0` + SVG kustom
- **Tipografi Self-Hosted:** `@fontsource/space-grotesk`, `@fontsource/dm-sans`, `@fontsource/jetbrains-mono`
- **Optimasi Gambar & SEO:** `sharp`, `@astrojs/sitemap`, Open Graph, Canonical URL, JSON-LD `Person`
- **Bahasa:** TypeScript (`strict`)

---

## Prasyarat & Menjalankan Secara Lokal

Pastikan **Node.js `20+`** (direkomendasikan `22+` / `24+`) dan `npm` sudah terpasang.

```bash
# 1. Pasang seluruh dependensi
npm install

# 2. (Opsional) Salin contoh environment variable
cp .env.example .env

# 3. Jalankan server development (http://localhost:4321)
npm run dev
```

### Perintah Tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan lokal di `http://localhost:4321` |
| `npm run check` | Menjalankan pemeriksaan TypeScript & diagnostik komponen Astro |
| `npm run build` | Membangun versi produksi statis ke folder `dist/` |
| `npm run preview` | Menjalankan preview lokal dari hasil build produksi `dist/` (untuk uji performa asli) |

---

## Environment Variables & Keamanan Kredensial

Lihat berkas [.env.example](./.env.example):

```env
# Opsional (Build-Time Server Only)
GITHUB_TOKEN=

# Opsional (Publik Client-Side)
PUBLIC_CONTACT_ENDPOINT=
```

### Panduan Keamanan Saat Deploy
1. **`GITHUB_TOKEN` (Opsional & Aman di Build-Time):**
   - Hanya dibaca di `src/lib/github.ts` saat proses build (`astro build`). Karena **tidak memakai prefix `PUBLIC_`**, Astro tidak pernah memasukkan nilainya ke bundle browser (`dist/`).
   - Pada sinkronisasi otomatis di browser (`src/lib/github-client-sync.ts`), permintaan dilakukan ke **GitHub Public API tanpa token** sehingga tidak ada kredensial rahasia apa pun yang terekspos ke pengunjung.
   - Jika Anda tetap ingin mengisi `GITHUB_TOKEN` di dashboard Vercel (untuk menaikkan batas *rate limit* build dari 60 ke 5.000 request/jam), gunakan **Fine-Grained Personal Access Token** dengan izin **Read-only pada public repositories saja**.
   - Jangan pernah menambahkan prefix `PUBLIC_` pada `GITHUB_TOKEN` dan jangan pernah meng-commit berkas `.env` ke Git (`.env`, `.env.local`, dan `.env.production` sudah diabaikan di `.gitignore`).
2. **`PUBLIC_CONTACT_ENDPOINT` (Opsional):**
   - Diperuntukkan bagi URL endpoint formulir publik seperti Formspree atau Web3Forms. Jangan menaruh kunci rahasia API berhak tinggi di variabel berawalan `PUBLIC_`.
   - Jika dibiarkan kosong, formulir **Kontak Saya** otomatis menggunakan *fallback* `mailto:cecep.maulana060@gmail.com`.

---

## Kustomisasi Konten

Seluruh konten dipisahkan di folder `src/data/` agar mudah diubah tanpa menyentuh tata letak komponen:

- `src/data/profile.ts` — Nama, teks typing, bio, tech stack, email, akun sosial media, lokasi, dan item navbar.
- `src/data/services.ts` — Daftar 4 pilar layanan dan deliverables.
- `src/data/testimonials.ts` — Daftar testimoni klien/rekan kolaborasi.
- `src/data/project-overrides.ts` — Deskripsi & kategori pelengkap opsional untuk repositori GitHub yang deskripsinya masih kosong.
- `src/assets/tiyoy.jpeg` — Foto profil yang digunakan di Lanyard 3D dan section Tentang Saya.
- `astro.config.mjs` & `public/robots.txt` — Perbarui nilai `site` apabila Anda menggunakan domain kustom selain `https://tiyoy.vercel.app`.

---

## Deploy ke Vercel / Static Hosting

### Vercel (Direkomendasikan)
1. Push repositori proyek ini ke GitHub (pastikan berkas `.env` lokal tidak ikut ter-commit).
2. Buka [Vercel Dashboard](https://vercel.com/new) lalu impor repositori ini.
3. Framework preset otomatis terdeteksi sebagai **Astro** (`Build Command: npm run build`, `Output Directory: dist`).
4. (Opsional) Tambahkan `GITHUB_TOKEN` (read-only public) atau `PUBLIC_CONTACT_ENDPOINT` di **Project Settings → Environment Variables**.
5. Klik **Deploy**. Header *immutable caching* untuk aset `/_astro/*` dan header keamanan dasar sudah dikonfigurasi di `vercel.json`.

### Static Hosting Lain (Cloudflare Pages / Netlify / cPanel)
Jalankan `npm run build` lalu unggah seluruh isi folder `dist/` ke penyedia hosting statis pilihan Anda.

---

## Struktur Proyek

```text
Astro-Portfolio/
├── PRD.md                       # Product Requirements Document
├── README.md                    # Dokumentasi proyek
├── astro.config.mjs             # Konfigurasi Astro 7 + Tailwind v4 + Sitemap
├── vercel.json                  # Header cache immutable & keamanan untuk Vercel
├── .env.example                 # Contoh environment variable
├── public/
│   ├── favicon.svg
│   └── robots.txt
└── src/
    ├── assets/
    │   └── tiyoy.jpeg           # Foto profil teroptimasi WebP
    ├── styles/
    │   └── global.css           # Design tokens Liquid Glass, Biru Safir & motion
    ├── data/
    │   ├── profile.ts
    │   ├── services.ts
    │   ├── testimonials.ts
    │   ├── project-overrides.ts
    │   └── github-fallback.json
    ├── lib/
    │   ├── github-normalize.ts  # Normalisasi & pengurutan repo (shared SSG + client)
    │   ├── github.ts            # Fetch GitHub API saat build + cache dev
    │   ├── github-client-sync.ts # Hybrid background sync di browser (cache 30 menit)
    │   ├── lanyard-scene.ts     # Engine 3D Three.js + fisika 6-DOF lanyard
    │   └── scroll-motion.ts     # Progress bar & IntersectionObserver scroll reveal
    ├── layouts/
    │   └── BaseLayout.astro
    ├── components/
    │   ├── Head.astro
    │   ├── LoadingScreen.astro
    │   ├── Navbar.astro
    │   ├── HeroSection.astro
    │   ├── LanyardCanvas.astro
    │   ├── AboutSection.astro
    │   ├── PortfolioSection.astro
    │   ├── ServicesSection.astro
    │   ├── TestimonialsSection.astro
    │   ├── ContactSection.astro
    │   ├── Footer.astro
    │   └── icons/
    │       ├── GitHubIcon.astro
    │       ├── InstagramIcon.astro
    │       └── FacebookIcon.astro
    └── pages/
        └── index.astro
```
