export interface SocialLink {
  label: string;
  handle: string;
  href: string;
  icon: 'github' | 'mail' | 'instagram' | 'facebook';
}

export interface TechGroup {
  category: string;
  summary: string;
  icon: 'layers' | 'server' | 'cpu' | 'terminal';
  items: string[];
}

export const PROFILE = {
  name: 'Cecep Maulana',
  shortName: 'Cecep Maulana',
  brandWordmark: 'Cecep Maulana',
  githubUsername: 'tiyoy',
  githubUrl: 'https://github.com/tiyoy',
  liveSiteUrl: 'https://tiyoy.vercel.app',
  email: 'cecep.maulana060@gmail.com',
  outlookEmail: 'tiyoy_gatez@live.com',
  instagramHandle: '@cecep.maulana_',
  instagramUrl: 'https://instagram.com/cecep.maulana_',
  facebookHandle: '@tiyoy.gatez',
  facebookUrl: 'https://facebook.com/tiyoy.gatez',
  location: 'Kabupaten Bogor, Indonesia',
  availability: 'Tersedia untuk proyek & kolaborasi',
  responseTime: 'Respons dalam < 24 jam kerja',
  badgeId: `ID-${new Date().getFullYear()}-CM`,
  // Typing text bergantian di Hero Section (aksen Biru Safir solid tanpa gradasi)
  typingRoles: [
    'Independent Web Developer',
    'Fullstack Developer',
    'Tech & AI Enthusiast',
  ] as const,
  heroEyebrow: `Personal Portfolio · ${new Date().getFullYear()}`,
  heroHeadline: 'Cecep Maulana',
  heroDescription:
    'Membangun aplikasi web fullstack yang cepat, terstruktur, dan mudah dipakai — memadukan arsitektur modern, integrasi AI praktis, serta presisi antarmuka yang bersih.',
  aboutHeadline: 'Membangun perangkat lunak yang bekerja nyata, bukan sekadar tampilan.',
  aboutParagraphs: [
    'Saya Cecep Maulana, seorang Independent Web Developer dan Fullstack Developer sekaligus Tech & AI Enthusiast. Fokus utama saya adalah merancang dan mengembangkan produk digital dari tahap konsep hingga siap pakai di produksi.',
    'Berbagai proyek yang saya kembangkan di GitHub berangkat dari kebutuhan nyata — mulai dari aplikasi edukasi dan simulasi skor akademik, utilitas pengolahan dokumen privat di browser, pencatatan keuangan ringan, hingga eksplorasi alur kerja berbasis agen AI.',
    'Saya percaya antarmuka yang baik harus tenang, tajam secara tipografi, cepat dimuat, dan ramah aksesibilitas — tanpa hiasan berlebihan yang mengganggu fungsi utama pengguna.',
  ],
  engineeringPrinciples: [
    {
      index: 'A1',
      title: 'Arsitektur Ringan & Cepat',
      description: 'Mengutamakan performa muat nyata, zero-bloat JavaScript, serta struktur kode modular bertipe ketat.',
    },
    {
      index: 'A2',
      title: 'AI yang Berdampak Praktis',
      description: 'Memanfaatkan LLM dan agen otomasi untuk mempercepat alur kerja nyata, bukan sekadar gimik fitur.',
    },
    {
      index: 'A3',
      title: 'Presisi UI & Aksesibilitas',
      description: 'Kontras warna terukur, tata letak responsif di seluruh layar, serta navigasi penuh via keyboard.',
    },
  ],
  techStack: [
    {
      category: 'Frontend & UI',
      summary: 'Antarmuka modern, responsif, dan terukur secara performa.',
      icon: 'layers',
      items: ['Astro', 'Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Three.js'],
    },
    {
      category: 'Backend & Data',
      summary: 'API bersih, skema data rapi, dan keamanan akses terkelola.',
      icon: 'server',
      items: ['Node.js', 'REST API', 'PostgreSQL', 'Supabase', 'Prisma', 'Auth & RLS'],
    },
    {
      category: 'AI & Automation',
      summary: 'Integrasi kecerdasan buatan untuk otomasi dan produktivitas.',
      icon: 'cpu',
      items: ['LLM Integration', 'AI Agent Workflows', 'Prompt Engineering', 'AI Tooling'],
    },
    {
      category: 'Workflow & Delivery',
      summary: 'Alur rilis terstandar dengan pengujian dan optimasi SEO.',
      icon: 'terminal',
      items: ['Git & GitHub', 'Vercel', 'Vite', 'WCAG Accessibility', 'Core Web Vitals'],
    },
  ] satisfies TechGroup[],
  socials: [
    {
      label: 'GitHub',
      handle: '@tiyoy',
      href: 'https://github.com/tiyoy',
      icon: 'github',
    },
    {
      label: 'Instagram',
      handle: '@cecep.maulana_',
      href: 'https://instagram.com/cecep.maulana_',
      icon: 'instagram',
    },
    {
      label: 'Facebook',
      handle: '@tiyoy.gatez',
      href: 'https://facebook.com/tiyoy.gatez',
      icon: 'facebook',
    },
  ] satisfies SocialLink[],
} as const;

export const NAV_ITEMS = [
  { id: 'beranda', label: 'Beranda', href: '#beranda' },
  { id: 'tentang-saya', label: 'Tentang Saya', href: '#tentang-saya' },
  { id: 'portfolio', label: 'Portfolio', href: '#portfolio' },
  { id: 'layanan', label: 'Layanan', href: '#layanan' },
  { id: 'kontak', label: 'Kontak Saya', href: '#kontak' },
] as const;
