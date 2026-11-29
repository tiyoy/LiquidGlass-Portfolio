export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  organization: string;
  projectContext: string;
  initials: string;
}

/**
 * Daftar testimoni terstruktur.
 * Pemilik dapat mengganti teks/nama klien di file ini kapan saja tanpa mengubah layout komponen.
 */
export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'testi-01',
    quote:
      'Komunikasi selama pengerjaan sangat jelas dan terstruktur. Aplikasi simulasi yang dibangun berjalan ringan di ponsel siswa maupun desktop sekolah, dan setiap revisi ditangani cepat tanpa merusak fitur yang sudah stabil.',
    author: 'Ahmad Fauzi',
    role: 'Koordinator Program Akademik',
    organization: 'Institusi Pendidikan',
    projectContext: 'Platform Simulasi & Kalkulator Akademik',
    initials: 'AF',
  },
  {
    id: 'testi-02',
    quote:
      'Cecep tidak hanya menulis kode sesuai permintaan, tetapi juga memberi saran arsitektur dan alur UX yang jauh lebih sederhana bagi pengguna akhir. Hasil website terasa sangat cepat dan rapi di layar mobile.',
    author: 'Rina Kusuma',
    role: 'Pemilik Usaha',
    organization: 'Layanan Otomotif & Katalog Digital',
    projectContext: 'Website Bisnis & Sistem Katalog',
    initials: 'RK',
  },
  {
    id: 'testi-03',
    quote:
      'Pendekatan integrasi AI dan utilitas web yang dibuat sangat praktis — langsung memangkas waktu kerja manual tim kami. Dokumentasi teknisnya pun bersih sehingga mudah dipelihara ke depan.',
    author: 'Dimas Pratama',
    role: 'Product Lead',
    organization: 'Tim Digital & Otomasi Konten',
    projectContext: 'Alur Kerja Agen AI & Utilitas Web',
    initials: 'DP',
  },
];
