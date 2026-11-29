export type ProjectCategory = 'Web App' | 'AI & Logic' | 'EdTech' | 'Utility' | 'UI & Web';

export interface ProjectOverride {
  title?: string;
  description?: string;
  category: ProjectCategory;
  featured?: boolean;
  priority?: number;
  tags?: string[];
}

/**
 * Enrichment non-destruktif untuk repositori GitHub `https://github.com/tiyoy`.
 * Deskripsi bawaan GitHub selalu diprioritaskan jika sudah terisi;
 * file ini melengkapi deskripsi ringkas & kategori untuk repo yang deskripsinya masih kosong di GitHub.
 */
export const PROJECT_OVERRIDES: Record<string, ProjectOverride> = {
  'teras-quran': {
    title: 'Teras Quran',
    description:
      'Aplikasi web baca Al-Quran modern dengan navigasi surah cepat, tipografi ayat yang nyaman, dan tata letak responsif.',
    category: 'Web App',
    featured: true,
    priority: 100,
    tags: ['TypeScript', 'Web App', 'Vercel'],
  },
  TiyoyPDF: {
    title: 'TiyoyPDF',
    description:
      'Utilitas pengolahan dokumen PDF langsung di sisi browser secara privat tanpa mengunggah file ke server eksternal.',
    category: 'Utility',
    featured: true,
    priority: 96,
    tags: ['TypeScript', 'Privacy-First', 'PDF Toolkit'],
  },
  arisanku: {
    title: 'Arisanku',
    description:
      'Aplikasi pengelolaan arisan digital untuk pencatatan peserta, jadwal giliran, dan transparansi iuran kelompok.',
    category: 'Web App',
    featured: true,
    priority: 92,
    tags: ['TypeScript', 'Finance', 'Vercel'],
  },
  RekeningKu: {
    title: 'RekeningKu',
    description:
      'Manajemen daftar rekening pribadi dengan tampilan ringkas, pengelompokan rapi, dan fitur salin cepat satu klik.',
    category: 'Utility',
    featured: true,
    priority: 88,
    tags: ['TypeScript', 'Productivity', 'Vercel'],
  },
  'Alquran-Digital': {
    title: 'Al-Quran Digital',
    description:
      'Platform Al-Quran digital berbasis web dengan pencarian surah praktis dan pengalaman baca ringan di perangkat mobile.',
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
    priority: 82,
    tags: ['JavaScript', 'EdTech', 'Vercel'],
  },
  'yt-agent-studio': {
    title: 'YT Agent Studio',
    description:
      'Eksperimen studio alur kerja berbasis agen AI untuk riset topik, penyusunan naskah, dan otomasi produksi konten.',
    category: 'AI & Logic',
    featured: true,
    priority: 80,
    tags: ['AI Agent', 'Automation', 'Workflow'],
  },
  'buku-utang': {
    title: 'Buku Utang',
    description:
      'Aplikasi pencatatan utang-piutang harian berbasis web untuk memantau status pembayaran secara tertib.',
    category: 'Utility',
    featured: true,
    priority: 76,
    tags: ['JavaScript', 'Utility', 'Vercel'],
  },
  'ambay-garage': {
    title: 'Ambay Garage',
    description:
      'Website profil dan katalog layanan bengkel otomotif dengan navigasi layanan terstruktur dan tampilan modern.',
    category: 'UI & Web',
    featured: true,
    priority: 74,
    tags: ['TypeScript', 'Business Web', 'Vercel'],
  },
  sikoreksi: {
    title: 'SiKoreksi',
    description:
      'Alat bantu koreksi dan rekapitulasi penilaian berbasis web untuk mempercepat proses evaluasi akademik.',
    category: 'EdTech',
    featured: false,
    priority: 70,
    tags: ['JavaScript', 'EdTech'],
  },
  'simulasi-tka-sd': {
    title: 'Simulasi TKA SD',
    description:
      'Platform latihan simulasi Tes Kemampuan Akademik jenjang SD/MI dengan antarmuka ujian interaktif.',
    category: 'EdTech',
    featured: false,
    priority: 64,
    tags: ['HTML', 'EdTech', 'Simulasi'],
  },
  'simulasi-skor-spmb-kelas-industri': {
    title: 'Simulasi Skor SPMB Kelas Industri',
    description:
      'Alat hitung skor SPMB tingkat SMK Jalur Prestasi Akademik untuk persiapan Kelas Industri.',
    category: 'EdTech',
    featured: false,
    priority: 60,
    tags: ['EdTech', 'Kalkulator'],
  },
  'responsive-resume-cv': {
    title: 'Responsive Resume CV',
    description:
      'Template CV dan resume berbasis web yang responsif, rapi saat dicetak, dan mudah disesuaikan.',
    category: 'UI & Web',
    featured: false,
    priority: 58,
    tags: ['HTML', 'Open Source', 'Template'],
  },
  'Cryptarithm-Solver': {
    title: 'Cryptarithm Solver',
    description:
      'Pemecah teka-teki aritmetika sandi (cryptarithm) interaktif menggunakan algoritma pencarian solusi di browser.',
    category: 'AI & Logic',
    featured: false,
    priority: 54,
    tags: ['JavaScript', 'Algorithm', 'Solver'],
  },
  'javascript-sudoku': {
    title: 'JavaScript Sudoku',
    description:
      'Permainan Sudoku interaktif berbasis JavaScript murni dengan validasi langkah secara langsung.',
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
  'glassmorphism-indonesia-covid': {
    title: 'Glassmorphism Covid-19 Monitor',
    description:
      'Eksplorasi dashboard pemantauan data Covid-19 Indonesia dengan pendekatan antarmuka kaca transparan.',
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
  'mutant-nikah': {
    title: 'Landing Page Undangan Digital',
    description:
      'Website landing page undangan pernikahan statis dengan tata letak responsif.',
    category: 'UI & Web',
    featured: false,
    priority: 32,
    tags: ['CSS', 'Landing Page'],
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
