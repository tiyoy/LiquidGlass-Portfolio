export interface ServiceItem {
  number: string;
  slug: string;
  title: string;
  summary: string;
  icon: 'code' | 'cpu' | 'sparkles' | 'compass';
  deliverables: string[];
  topicValue: string;
}

export const SERVICES: ServiceItem[] = [
  {
    number: '01',
    slug: 'fullstack-web',
    title: 'Fullstack Web Development',
    summary:
      'Pengembangan aplikasi web end-to-end menggunakan Astro, Next.js, TypeScript, dan backend modern yang aman, skalabel, serta cepat di berbagai perangkat.',
    icon: 'code',
    deliverables: [
      'Arsitektur frontend + backend terintegrasi (REST API & database)',
      'Autentikasi, manajemen peran, dan keamanan data terstruktur',
      'Optimasi Core Web Vitals, SEO teknis, dan deployment produksi',
    ],
    topicValue: 'Fullstack Web Development',
  },
  {
    number: '02',
    slug: 'ai-integration',
    title: 'AI Integration & Agent Workflow',
    summary:
      'Merancang integrasi LLM dan alur kerja agen AI langsung ke dalam aplikasi bisnis atau produktivitas untuk mempercepat tugas berulang secara terukur.',
    icon: 'cpu',
    deliverables: [
      'Integrasi API model AI dengan prompt terstruktur & guardrails',
      'Otomasi alur konten, dokumen, dan asisten operasional web',
      'Evaluasi kualitas output serta kontrol latensi & biaya token',
    ],
    topicValue: 'AI Integration & Agent Workflow',
  },
  {
    number: '03',
    slug: 'uiux-3d-web',
    title: 'Modern UI/UX & Interactive 3D Web',
    summary:
      'Implementasi sistem desain presisi — termasuk estetika Liquid Glass modern, komponen aksesibel WCAG 2.2, hingga elemen visual interaktif Three.js.',
    icon: 'sparkles',
    deliverables: [
      'Design system konsisten dengan token warna & tipografi terstandar',
      'Elemen 3D WebGL ringan (Three.js) yang tetap menjaga performa muat',
      'Kepatuhan aksesibilitas keyboard, kontras tinggi, dan mobile-first',
    ],
    topicValue: 'Modern UI/UX & Interactive 3D Web',
  },
  {
    number: '04',
    slug: 'prototyping-consulting',
    title: 'Rapid Prototyping & Technical Consulting',
    summary:
      'Validasi ide produk secara cepat melalui MVP fungsional, audit performa situs eksisting, dan pendampingan modernisasi stack untuk UMKM, startup, maupun institusi.',
    icon: 'compass',
    deliverables: [
      'MVP siap uji dalam siklus iterasi singkat dan terukur',
      'Audit Lighthouse, struktur kode, serta optimasi aset & bundle',
      'Dokumentasi arsitektur agar mudah dilanjutkan oleh tim internal',
    ],
    topicValue: 'Rapid Prototyping & Consulting',
  },
];
