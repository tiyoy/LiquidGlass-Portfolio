import {
  LANGUAGE_COLORS,
  PROJECT_OVERRIDES,
  type ProjectCategory,
} from '../data/project-overrides';
import { PROFILE } from '../data/profile';

export interface RawGitHubRepo {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived?: boolean;
  topics?: string[];
  updated_at: string;
  created_at: string;
}

export interface RawGitHubUser {
  login: string;
  public_repos: number;
  followers: number;
  following: number;
  html_url: string;
}

export interface PortfolioProject {
  slug: string;
  title: string;
  description: string;
  repoUrl: string;
  liveUrl: string | null;
  language: string;
  languageColor: string;
  category: ProjectCategory;
  stars: number;
  forks: number;
  updatedAt: string;
  updatedLabel: string;
  featured: boolean;
  pinned: boolean;
  pinOrder: number;
  tags: string[];
}

const MONTH_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MAX_PINNED_PROJECTS = 6;

export function formatRepoTitle(slug: string): string {
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function formatUpdatedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(new Date().getFullYear());
  return `${MONTH_ID[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function sanitizeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function inferCategory(repo: RawGitHubRepo): ProjectCategory {
  const text = `${repo.name} ${repo.description ?? ''}`.toLowerCase();
  if (
    text.includes('agent') ||
    text.includes('ai') ||
    text.includes('solver') ||
    text.includes('sudoku') ||
    text.includes('suwit')
  ) {
    return 'AI & Logic';
  }
  if (text.includes('spmb') || text.includes('tka') || text.includes('koreksi')) {
    return 'EdTech';
  }
  if (
    text.includes('pdf') ||
    text.includes('rekening') ||
    text.includes('utang') ||
    text.includes('calc')
  ) {
    return 'Utility';
  }
  if (
    text.includes('portfolio') ||
    text.includes('portofolio') ||
    text.includes('glass') ||
    text.includes('landing') ||
    text.includes('cafe') ||
    text.includes('resume') ||
    text.includes('wedding') ||
    text.includes('nikah')
  ) {
    return 'UI & Web';
  }
  return 'Web App';
}

export function mergePinnedSlugs(githubPinnedSlugs: string[] = []): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const slug of githubPinnedSlugs) {
    const clean = slug.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    merged.push(clean);
    if (merged.length >= MAX_PINNED_PROJECTS) break;
  }
  return merged;
}

export function normalizeRepos(
  rawRepos: RawGitHubRepo[],
  githubPinnedSlugs: string[] = []
): PortfolioProject[] {
  const mergedPins = mergePinnedSlugs(githubPinnedSlugs);
  const pinOrderMap = new Map<string, number>();
  mergedPins.forEach((slug, idx) => pinOrderMap.set(slug.toLowerCase(), idx));

  // Keep all original non-archived repos PLUS any explicitly pinned repo on GitHub
  const eligibleRepos = rawRepos.filter(
    (repo) => (!repo.fork && !repo.archived) || pinOrderMap.has(repo.name.toLowerCase())
  );

  const normalized = eligibleRepos.map((repo) => {
    const override = PROJECT_OVERRIDES[repo.name];
    // Override menang atas field homepage GitHub agar demo yang sudah pindah/mati tetap benar.
    const liveUrl = sanitizeHttpUrl(override?.liveUrl) ?? sanitizeHttpUrl(repo.homepage);
    const repoUrl =
      sanitizeHttpUrl(repo.html_url) ?? `${PROFILE.githubUrl}/${encodeURIComponent(repo.name)}`;
    const language = repo.language ?? 'Web';
    const languageColor = LANGUAGE_COLORS[language] ?? LANGUAGE_COLORS.Default;
    const category = override?.category ?? inferCategory(repo);

    // Prioritaskan deskripsi asli dari GitHub bila sudah terisi
    const githubDesc = repo.description?.trim();
    const description =
      githubDesc && githubDesc.length > 0
        ? githubDesc
        : override?.description ??
          `Proyek repositori ${language} yang dikembangkan dan dipublikasikan melalui GitHub @${PROFILE.githubUsername}.`;

    const tags =
      repo.topics && repo.topics.length > 0
        ? repo.topics.slice(0, 3)
        : override?.tags ?? [language, category];

    const pinIndex = pinOrderMap.get(repo.name.toLowerCase());
    const pinned = pinIndex !== undefined;
    const pinOrder = pinned ? pinIndex : Number.MAX_SAFE_INTEGER;

    const priorityScore =
      (override?.priority ?? 0) +
      (liveUrl ? 40 : 0) +
      (repo.stargazers_count ?? 0) * 5 +
      new Date(repo.updated_at).getTime() / 1e11;

    return {
      project: {
        slug: repo.name,
        title: override?.title ?? formatRepoTitle(repo.name),
        description,
        repoUrl,
        liveUrl,
        language,
        languageColor,
        category,
        stars: repo.stargazers_count ?? 0,
        forks: repo.forks_count ?? 0,
        updatedAt: repo.updated_at,
        updatedLabel: formatUpdatedDate(repo.updated_at),
        featured: pinned || (override?.featured ?? Boolean(liveUrl)),
        pinned,
        pinOrder,
        tags,
      } satisfies PortfolioProject,
      priorityScore,
    };
  });

  // Urutan: proyek Pinned dari GitHub (maks. 6 sesuai aturan GitHub) di posisi teratas, lalu skor prioritas
  normalized.sort((a, b) => {
    if (a.project.pinned !== b.project.pinned) {
      return a.project.pinned ? -1 : 1;
    }
    if (a.project.pinned && b.project.pinned) {
      return a.project.pinOrder - b.project.pinOrder;
    }
    return b.priorityScore - a.priorityScore;
  });

  return normalized.map((entry) => entry.project);
}
