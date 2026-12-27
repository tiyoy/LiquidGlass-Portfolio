export type ProjectCategory = 'Web App' | 'AI & Logic' | 'EdTech' | 'Utility' | 'UI & Web';

export interface ProjectOverride {
  title?: string;
  description?: string;
  category: ProjectCategory;
  featured?: boolean;
  priority?: number;
  tags?: string[];
  /** URL demo resmi — dipakai saat field homepage GitHub sudah mati atau keliru. */
  liveUrl?: string;
}

/**
 * Fallback urutan maksimal 6 repo yang di-pin di profil https://github.com/tiyoy.
 * Hanya dipakai apabila pembacaan pin live dari GitHub sedang offline/timeout.
 */
export const FALLBACK_GITHUB_PINNED_REPOS: string[] = [
  'teras-quran',
  'RekeningKu',
  'TiyoyPDF',
  'LiquidGlass-Portfolio',
  'dompet-digital',
  'paylater',
];

/**
 * Enrichment non-destruktif untuk seluruh repositori original `https://github.com/tiyoy`.
 * Deskripsi asli dari GitHub selalu diprioritaskan jika sudah terisi;
 * file ini mengisi deskripsi akurat sesuai isi kode/README untuk repo yang deskripsinya masih kosong di GitHub.
 */
export const PROJECT_OVERRIDES: Record<string, ProjectOverride> = {
  'LiquidGlass-Portfolio': {
    title: 'LiquidGlass Portfolio',
    description:
      'Personal portfolio modern bergaya Liquid Glass tanpa gradasi warna dengan aksen Biru Safir, Lanyard 3D Three.js, dan Hybrid Auto-Sync GitHub.',
    category: 'UI & Web',
    featured: true,
    priority: 102,
    tags: ['Astro', 'Tailwind CSS', 'Three.js'],
  },
  'teras-quran': {
    title: 'Teras Quran',
    description:
      'Aplikasi web Al-Quran digital 30 juz offline-first yang ringan dan cepat, dibangun dengan Astro.js, Preact, Tailwind CSS v4, dan Firebase.',
    category: 'Web App',
    featured: true,
    priority: 100,
    tags: ['Astro', 'TypeScript', 'Offline-First'],
  },
  TiyoyPDF: {
    title: 'TiyoyPDF',
    description:
      'Professional PDF Tools gratis dan privat berbasis Next.js & Tauri untuk mengolah dokumen PDF langsung di browser tanpa unggah ke server.',
    category: 'Utility',
    featured: true,
    priority: 96,
    tags: ['TypeScript', 'Next.js', 'Privacy-First'],
  },
  arisanku: {
    title: 'ArisanKu',
    description:
      'Aplikasi pengelolaan arisan digital berbasis Vite, React, dan TypeScript untuk pencatatan peserta, jadwal undian, serta transparansi iuran.',
    category: 'Web App',
    featured: true,
    priority: 92,
    // Deployment aktif (homepage GitHub lama arisanku-sigma.vercel.app sudah 404).
    liveUrl: 'https://arisanku-tiyoy.vercel.app',
    tags: ['TypeScript', 'React', 'Vite'],
  },
  RekeningKu: {
    title: 'RekeningKu',
    description:
      'Direktori pembayaran digital fullstack (Next.js, Firebase, Cloudinary) untuk menampilkan serta membagikan nomor rekening bank, e-wallet, dan QRIS.',
    category: 'Utility',
    featured: true,
    priority: 88,
    tags: ['Next.js', 'Firebase', 'TypeScript'],
  },
  'dompet-digital': {
    title: 'Dompet Digital',
    description:
      'Aplikasi PWA pengelolaan keuangan pribadi harian, bulanan, dan tahunan yang ringan, offline-first, dan 100% client-side tanpa framework frontend.',
    category: 'Web App',
    featured: true,
    priority: 90,
    tags: ['JavaScript', 'PWA Offline', 'Finance'],
  },
  'Alquran-Digital': {
    title: 'Al-Quran Digital',
    description:
      'Platform Al-Quran digital berbasis web dengan pencarian surah praktis dan pengalaman baca ringan di perangkat mobile maupun desktop.',
    category: 'Web App',
    featured: true,
    priority: 84,
    tags: ['JavaScript', 'Web App', 'Vercel'],
  },
  'kalkulator-skor-spmb': {
    title: 'Kalkulator Skor SPMB',
    description:
      'Alat bantu menghitung estimasi skor SPMB SMA/SMK di Jawa Barat secara cepat dan transparan.',
    category: 'EdTech',
    featured: true,
    priority: 85,
    tags: ['JavaScript', 'EdTech', 'Vercel'],
  },
  'yt-agent-studio': {
    title: 'YouTube Agent Studio',
    description:
      'AI command center lokal untuk kreator YouTube (single-file HTML) guna menyusun prompt riset, naskah, dan alur produksi konten siap kirim ke ChatGPT/Claude.',
    category: 'AI & Logic',
    featured: true,
    priority: 80,
    tags: ['AI Workflow', 'Prompting', 'Creator Tool'],
  },
  sikoreksi: {
    title: 'SiKoreksi',
    description:
      'Aplikasi web mobile-first offline untuk merancang Lembar Jawaban Komputer (LJK), memindai, dan mengoreksi hasil ulangan siswa secara otomatis.',
    category: 'EdTech',
    featured: true,
    priority: 78,
    tags: ['JavaScript', 'EdTech', 'Offline LJK'],
  },
  paylater: {
    title: 'PayLater — Buku Kasbon PWA',
    description:
      'Aplikasi pencatatan kasbon dan piutang kantin/toko berbasis Next.js PWA (Offline-First) dengan sinkronisasi otomatis Google Firebase Firestore.',
    category: 'Web App',
    featured: true,
    priority: 77,
    tags: ['Next.js', 'PWA Offline', 'Firebase'],
  },
  'buku-utang': {
    title: 'Buku Utang',
    description:
      'Aplikasi pencatatan utang-piutang harian mobile-first berbasis web untuk memantau transaksi dan status pembayaran secara tertib.',
    category: 'Utility',
    featured: true,
    priority: 76,
    tags: ['JavaScript', 'Utility', 'Vercel'],
  },
  kasbon: {
    title: 'KasbonTracker PWA',
    description:
      'Aplikasi PWA pencatat kasbon dan hutang harian serta rekap mingguan siap tagih via WhatsApp dengan pendekatan Offline-First, Mobile-First, dan Smart Expression Parser.',
    category: 'Utility',
    featured: true,
    priority: 86,
    tags: ['JavaScript', 'PWA Offline', 'Utility'],
  },
  'ambay-garage': {
    title: 'Ambay Garage',
    description:
      'Website profil dan sistem katalog layanan bengkel otomotif berbasis Next.js dan TypeScript dengan tampilan modern dan responsif.',
    category: 'UI & Web',
    featured: true,
    priority: 74,
    tags: ['Next.js', 'TypeScript', 'Vercel'],
  },
  'simulasi-tka-sd': {
    title: 'Simulasi TKA SD',
    description:
      'Platform latihan simulasi Tes Kemampuan Akademik jenjang SD/MI berbasis web interaktif untuk persiapan ujian siswa.',
    category: 'EdTech',
    featured: false,
    priority: 64,
    tags: ['HTML', 'EdTech', 'Simulasi'],
  },
  'simulasi-skor-spmb-kelas-industri': {
    title: 'Simulasi Skor SPMB Kelas Industri',
    description:
      'Untuk menghitung skor SPMB tingkat SMK Jalur Prestasi Akademik Persiapan Kelas Industri.',
    category: 'EdTech',
    featured: false,
    priority: 60,
    tags: ['EdTech', 'Kalkulator'],
  },
  'responsive-resume-cv': {
    title: 'Responsive Resume CV',
    description:
      'Template CV dan resume berbasis web yang responsif, rapi saat dicetak, serta mudah dikustomisasi untuk kebutuhan lamaran kerja.',
    category: 'UI & Web',
    featured: false,
    priority: 58,
    tags: ['HTML', 'Open Source', 'Template'],
  },
  'Cryptarithm-Solver': {
    title: 'Cryptarithm Solver',
    description:
      'Pemecah teka-teki aritmetika sandi (cryptarithm) interaktif berbasis JavaScript menggunakan algoritma pencarian solusi di browser.',
    category: 'AI & Logic',
    featured: false,
    priority: 54,
    tags: ['JavaScript', 'Algorithm', 'Solver'],
  },
  'javascript-sudoku': {
    title: 'JavaScript Sudoku',
    description:
      'Permainan Sudoku interaktif berbasis JavaScript murni dengan validasi langkah dan pengecekan papan secara langsung.',
    category: 'AI & Logic',
    featured: false,
    priority: 50,
    tags: ['JavaScript', 'Logic Game'],
  },
  'cikaret-cafe': {
    title: 'Cikaret Cafe',
    description:
      'Website profil dan daftar menu digital untuk bisnis kafe lokal dengan akses cepat di perangkat seluler.',
    category: 'UI & Web',
    featured: false,
    priority: 46,
    tags: ['HTML', 'Landing Page'],
  },
  portfolio: {
    title: 'Liquid Glass Static Portfolio',
    description:
      'Eksplorasi personal portfolio statis bergaya Liquid Glass menggunakan HTML, CSS, dan JavaScript murni tanpa framework.',
    category: 'UI & Web',
    featured: false,
    priority: 44,
    tags: ['HTML', 'CSS', 'JavaScript'],
  },
  'tiyoy.github.io': {
    title: 'Personal Portfolio (GitHub Pages)',
    description:
      'Website personal portfolio utama yang dipublikasikan melalui GitHub Pages dengan tata letak ringkas dan responsif.',
    category: 'UI & Web',
    featured: false,
    priority: 42,
    tags: ['HTML', 'GitHub Pages'],
  },
  'glassmorphism-indonesia-covid': {
    title: 'Glassmorphism Covid-19 Monitor',
    description:
      'Dashboard pemantauan data Covid-19 Indonesia dengan pendekatan antarmuka kaca transparan (glassmorphism).',
    category: 'UI & Web',
    featured: false,
    priority: 40,
    tags: ['CSS', 'Glassmorphism'],
  },
  'glassmorphism-calculator': {
    title: 'Glassmorphism Calculator',
    description:
      'Kalkulator web interaktif dengan eksplorasi visual permukaan kaca transparan dan tata letak tombol presisi.',
    category: 'Utility',
    featured: false,
    priority: 38,
    tags: ['JavaScript', 'Glassmorphism'],
  },
  'landingpage-tiyoyid': {
    title: 'Landing Page TiyoyID',
    description:
      'Landing page layanan jasa pembuatan website TiyoyID dengan tampilan profil layanan dan informasi pemesanan.',
    category: 'UI & Web',
    featured: false,
    priority: 36,
    tags: ['JavaScript', 'Landing Page'],
  },
  'cek-covid19': {
    title: 'Cek COVID-19 Indonesia',
    description:
      'Portal web informasi jumlah kasus, data sebaran per provinsi, serta panduan pencegahan COVID-19 di Indonesia.',
    category: 'Web App',
    featured: false,
    priority: 35,
    tags: ['HTML', 'Web Info'],
  },
  'game-suwit-jawa': {
    title: 'Game Suwit Jawa',
    description:
      'Permainan tradisional Suwit Jawa berbasis web interaktif yang dibangun menggunakan HTML, CSS, dan JavaScript.',
    category: 'AI & Logic',
    featured: false,
    priority: 34,
    tags: ['JavaScript', 'Mini Game'],
  },
  wedding: {
    title: 'Undangan Pernikahan Arctic Rose',
    description:
      'Template website undangan pernikahan digital bertema Arctic Rose lengkap dengan detail acara dan galeri responsif.',
    category: 'UI & Web',
    featured: false,
    priority: 33,
    tags: ['CSS', 'Undangan Digital'],
  },
  'fitri-irsal': {
    title: 'Undangan Digital Fitri & Irsal',
    description:
      'Website undangan pernikahan digital Fitri & Irsal lengkap dengan jadwal acara, lokasi, dan fitur amplop digital.',
    category: 'UI & Web',
    featured: false,
    priority: 32,
    tags: ['CSS', 'Undangan Digital'],
  },
  'mutant-nikah': {
    title: 'Landing Page Undangan Digital',
    description:
      'Website landing page undangan pernikahan statis dengan tata letak responsif.',
    category: 'UI & Web',
    featured: false,
    priority: 31,
    tags: ['CSS', 'Landing Page'],
  },
  portofolioku: {
    title: 'Portofolioku',
    description:
      'Website profil dan portofolio pribadi versi awal dengan navigasi satu halaman yang bersih dan responsif.',
    category: 'UI & Web',
    featured: false,
    priority: 30,
    tags: ['CSS', 'Portfolio'],
  },
  'portofolio-glassmorphism': {
    title: 'Portofolio Glassmorphism',
    description:
      'Eksperimen website portofolio pribadi dengan gaya visual glassmorphism berbasis CSS modern.',
    category: 'UI & Web',
    featured: false,
    priority: 28,
    tags: ['CSS', 'Glassmorphism'],
  },
  idul_fitri: {
    title: 'Ucapan Idul Fitri 1443 H',
    description:
      'Halaman kartu ucapan digital interaktif Hari Raya Idul Fitri 1443 H dengan animasi efek CSS dan JavaScript.',
    category: 'UI & Web',
    featured: false,
    priority: 24,
    tags: ['CSS', 'JavaScript'],
  },
  'ucapan-lebaran': {
    title: 'Ucapan Lebaran — Kartu Idul Fitri Interaktif',
    description:
      'Kartu ucapan Hari Raya Idul Fitri berbasis web dengan tahun Hijriah dinamis, animasi menulis, musik takbiran, dan link personal pengirim-penerima.',
    category: 'UI & Web',
    featured: false,
    priority: 22,
    tags: ['CSS', 'Web Card'],
  },
  mutant: {
    title: 'Kartu Ucapan Ulang Tahun Interaktif',
    description:
      'Halaman ucapan ulang tahun interaktif berbasis JavaScript dengan rangkaian animasi teks dan efek visual di browser.',
    category: 'UI & Web',
    featured: false,
    priority: 20,
    tags: ['JavaScript', 'Interactive'],
  },
  ultah: {
    title: 'Web Ucapan Selamat Ulang Tahun',
    description:
      'Halaman web ucapan selamat ulang tahun dengan animasi efek interaktif menggunakan CSS dan JavaScript.',
    category: 'UI & Web',
    featured: false,
    priority: 18,
    tags: ['CSS', 'Interactive'],
  },
  'ucapan-buat-doi': {
    title: 'Kartu Ucapan Digital Personal',
    description:
      'Halaman kartu ucapan digital interaktif berbasis HTML sederhana untuk dikirimkan secara personal.',
    category: 'UI & Web',
    featured: false,
    priority: 16,
    tags: ['HTML', 'Web Card'],
  },
};

export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#0F52BA',
  JavaScript: '#B45309',
  HTML: '#C2410C',
  CSS: '#4338CA',
  Astro: '#1D4ED8',
  Python: '#15803D',
  Default: '#475569',
};
