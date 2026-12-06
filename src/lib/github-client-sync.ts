import {
  normalizeRepos,
  type PortfolioProject,
  type RawGitHubRepo,
} from './github-normalize';

export interface SyncedGitHubPayload {
  fetchedAt: number;
  totalPublicRepos: number;
  liveDemoCount: number;
  projects: PortfolioProject[];
  pinnedSlugs: string[];
  pinsSource?: 'live-api' | 'ssr-fallback';
  fromCache: boolean;
  rateLimited?: boolean;
}

const CACHE_KEY = 'cm-github-hybrid-v9';
const LEGACY_CACHE_KEYS = [
  'cm-github-hybrid-v1',
  'cm-github-hybrid-v2',
  'cm-github-hybrid-v3',
  'cm-github-hybrid-v4',
  'cm-github-hybrid-v5',
  'cm-github-hybrid-v6',
  'cm-github-hybrid-v7',
  'cm-github-hybrid-v8',
];
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 menit agar perubahan repo & pinned cepat terlihat namun tetap hemat rate limit

interface StoredCache {
  fetchedAt: number;
  totalPublicRepos: number;
  pinnedSlugs: string[];
  projects: PortfolioProject[];
}

function readCache(): StoredCache | null {
  try {
    for (const oldKey of LEGACY_CACHE_KEYS) {
      localStorage.removeItem(oldKey);
    }
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredCache;
    if (
      parsed &&
      typeof parsed.fetchedAt === 'number' &&
      Array.isArray(parsed.pinnedSlugs) &&
      Array.isArray(parsed.projects) &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCache(data: StoredCache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan jika storage penuh / private browsing
  }
}

async function fetchLivePinnedSlugs(forceRefresh: boolean): Promise<string[] | null> {
  try {
    const controller = new AbortController();
    const timeout = globalThis.setTimeout(() => controller.abort(), 4500);
    const endpoint = forceRefresh ? '/api/github-pinned?refresh=1' : '/api/github-pinned';
    const res = await fetch(endpoint, {
      signal: controller.signal,
      cache: forceRefresh ? 'no-store' : 'default',
    });
    globalThis.clearTimeout(timeout);

    if (!res.ok) return null;

    const data = (await res.json()) as { pinnedSlugs?: unknown; source?: string };
    if (!Array.isArray(data?.pinnedSlugs)) return null;

    const clean = data.pinnedSlugs
      .filter((slug): slug is string => typeof slug === 'string' && slug.trim().length > 0)
      .slice(0, 6);
    if (clean.length > 0 || data.source === 'live-github') {
      return clean;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchHybridGitHubProjects(
  username: string,
  forceRefresh = false,
  fallbackPinnedSlugs: string[] = []
): Promise<SyncedGitHubPayload | null> {
  if (!forceRefresh) {
    const cached = readCache();
    if (cached) {
      return {
        fetchedAt: cached.fetchedAt,
        totalPublicRepos: cached.totalPublicRepos,
        liveDemoCount: cached.projects.filter((p) => Boolean(p.liveUrl)).length,
        projects: cached.projects,
        pinnedSlugs: cached.pinnedSlugs,
        fromCache: true,
      };
    }
  }

  try {
    const controller = new AbortController();
    const timeout = globalThis.setTimeout(() => controller.abort(), 5000);

    // Ambil daftar repo GitHub & urutan pinned terbaru dari Vercel API secara paralel
    const reposPromise = fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      {
        signal: controller.signal,
        cache: forceRefresh ? 'no-store' : 'default',
      }
    );
    const pinsPromise = fetchLivePinnedSlugs(forceRefresh);

    const [res, livePinnedSlugs] = await Promise.all([reposPromise, pinsPromise]);
    globalThis.clearTimeout(timeout);

    const effectivePinnedSlugs = livePinnedSlugs ?? fallbackPinnedSlugs;

    if (res.status === 403 || res.status === 429) {
      return {
        fetchedAt: Date.now(),
        totalPublicRepos: 0,
        liveDemoCount: 0,
        projects: [],
        pinnedSlugs: effectivePinnedSlugs,
        pinsSource: livePinnedSlugs ? 'live-api' : 'ssr-fallback',
        fromCache: false,
        rateLimited: true,
      };
    }

    if (!res.ok) return null;

    const rawRepos = (await res.json()) as RawGitHubRepo[];
    if (!Array.isArray(rawRepos) || rawRepos.length === 0) return null;

    const projects = normalizeRepos(rawRepos, effectivePinnedSlugs);
    const payload: StoredCache = {
      fetchedAt: Date.now(),
      totalPublicRepos: rawRepos.length,
      pinnedSlugs: effectivePinnedSlugs,
      projects,
    };
    writeCache(payload);

    return {
      fetchedAt: payload.fetchedAt,
      totalPublicRepos: payload.totalPublicRepos,
      liveDemoCount: projects.filter((p) => Boolean(p.liveUrl)).length,
      projects,
      pinnedSlugs: effectivePinnedSlugs,
      pinsSource: livePinnedSlugs ? 'live-api' : 'ssr-fallback',
      fromCache: false,
    };
  } catch {
    return null;
  }
}

// ============================================================================
// XSS-Safe SVG & Card Builder (Matches PortfolioSection.astro 1:1, Zero innerHTML)
// ============================================================================

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgIcon(paths: string[], className: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);

  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

const ICONS = {
  pin: [
    'M12 17v5',
    'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
  ],
  folderGit: [
    'M9 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v5',
    'M13 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    'M18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    'M15 11.9 16.5 15',
  ],
  star: [
    'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z',
  ],
  fork: [
    'M12 18V9',
    'M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9',
    'M12 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  ],
  calendar: [
    'M8 2v4',
    'M16 2v4',
    'M3 10h18',
    'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  ],
  externalLink: [
    'M15 3h6v6',
    'M10 14 21 3',
    'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
  ],
  github: [
    'M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4',
    'M9 18c-4.51 2-5-2-7-2',
  ],
};

export function createProjectCardElement(
  project: PortfolioProject,
  index: number,
  username: string
): HTMLElement {
  const article = document.createElement('article');
  article.setAttribute('data-project-card', '');
  article.dataset.index = String(index);
  article.dataset.slug = project.slug;
  article.dataset.updated = project.updatedAt;
  article.dataset.stars = String(project.stars);
  article.dataset.liveUrl = project.liveUrl ?? '';
  article.dataset.pinned = project.pinned ? 'true' : 'false';
  article.dataset.language = project.language;
  article.dataset.category = project.category;
  article.dataset.hasLive = project.liveUrl ? 'true' : 'false';
  article.dataset.search =
    `${project.title} ${project.slug} ${project.description} ${project.language} ${project.category} ${project.tags.join(' ')}`.toLowerCase();
  article.className = `liquid-glass liquid-glass-interactive rounded-3xl p-5 sm:p-6 flex flex-col justify-between${project.pinned ? ' border-sapphire-border' : ''}`;

  const topWrap = document.createElement('div');

  // Top metadata row
  const topBar = document.createElement('div');
  topBar.className = 'flex items-center justify-between gap-2';

  const badgesWrap = document.createElement('div');
  badgesWrap.className = 'flex flex-wrap items-center gap-1.5';

  if (project.pinned) {
    const pinBadge = document.createElement('span');
    pinBadge.className =
      'inline-flex items-center gap-1 rounded-full bg-sapphire px-2.5 py-1 font-mono text-[11px] font-semibold text-on-sapphire';
    const pinTxt = document.createElement('span');
    pinTxt.textContent = 'Pinned';
    pinBadge.append(createSvgIcon(ICONS.pin, 'h-3 w-3'), pinTxt);
    badgesWrap.appendChild(pinBadge);
  }

  const catBadge = document.createElement('span');
  catBadge.className =
    'inline-flex items-center rounded-full bg-sapphire-tint border border-sapphire-border px-2.5 py-1 font-mono text-[11px] font-semibold text-sapphire-ink';
  catBadge.textContent = project.category;
  badgesWrap.appendChild(catBadge);

  const langWrap = document.createElement('span');
  langWrap.className = 'inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted shrink-0';
  const langDot = document.createElement('span');
  langDot.className = 'h-2.5 w-2.5 rounded-full shrink-0';
  langDot.style.backgroundColor = project.languageColor;
  langDot.setAttribute('aria-hidden', 'true');
  const langText = document.createElement('span');
  langText.textContent = project.language;
  langWrap.append(langDot, langText);

  topBar.append(badgesWrap, langWrap);

  // Title & Slug
  const titleBlock = document.createElement('div');
  titleBlock.className = 'mt-4';
  const h3 = document.createElement('h3');
  h3.className = 'font-display text-lg font-bold text-ink leading-snug';
  h3.textContent = project.title;

  const slugP = document.createElement('p');
  slugP.className = 'mt-1 inline-flex items-center gap-1 font-mono text-xs text-ink-muted';
  slugP.appendChild(createSvgIcon(ICONS.folderGit, 'h-3.5 w-3.5 shrink-0'));
  const slugSpan = document.createElement('span');
  slugSpan.className = 'truncate';
  slugSpan.textContent = `${username}/${project.slug}`;
  slugP.appendChild(slugSpan);

  titleBlock.append(h3, slugP);

  // Description
  const descP = document.createElement('p');
  descP.className = 'mt-3 text-sm text-ink-secondary leading-relaxed line-clamp-3';
  descP.textContent = project.description;

  topWrap.append(topBar, titleBlock, descP);

  // Tags
  if (project.tags.length > 0) {
    const ul = document.createElement('ul');
    ul.className = 'mt-4 flex flex-wrap gap-1.5';
    ul.setAttribute('role', 'list');
    for (const tag of project.tags.slice(0, 3)) {
      const li = document.createElement('li');
      li.className =
        'rounded-lg border border-border bg-surface/70 px-2 py-0.5 font-mono text-[11px] text-ink-muted';
      li.textContent = tag;
      ul.appendChild(li);
    }
    topWrap.appendChild(ul);
  }

  // Footer meta & buttons
  const footer = document.createElement('div');
  footer.className = 'mt-5 pt-4 border-t border-border';

  const metaRow = document.createElement('div');
  metaRow.className = 'flex items-center justify-between text-xs font-mono text-ink-muted';

  const leftMeta = document.createElement('div');
  leftMeta.className = 'flex items-center gap-3';

  const starSpan = document.createElement('span');
  starSpan.className = 'inline-flex items-center gap-1';
  starSpan.title = 'GitHub Stars';
  starSpan.appendChild(createSvgIcon(ICONS.star, 'h-3.5 w-3.5'));
  const starVal = document.createElement('span');
  starVal.textContent = String(project.stars);
  starSpan.appendChild(starVal);

  const forkSpan = document.createElement('span');
  forkSpan.className = 'inline-flex items-center gap-1';
  forkSpan.title = 'GitHub Forks';
  forkSpan.appendChild(createSvgIcon(ICONS.fork, 'h-3.5 w-3.5'));
  const forkVal = document.createElement('span');
  forkVal.textContent = String(project.forks);
  forkSpan.appendChild(forkVal);

  leftMeta.append(starSpan, forkSpan);

  const dateSpan = document.createElement('span');
  dateSpan.className = 'inline-flex items-center gap-1';
  dateSpan.appendChild(createSvgIcon(ICONS.calendar, 'h-3.5 w-3.5'));
  const dateVal = document.createElement('span');
  dateVal.textContent = project.updatedLabel;
  dateSpan.appendChild(dateVal);

  metaRow.append(leftMeta, dateSpan);

  const btnRow = document.createElement('div');
  btnRow.className = 'mt-4 flex items-center gap-2';

  if (project.liveUrl) {
    const liveA = document.createElement('a');
    liveA.href = project.liveUrl;
    liveA.target = '_blank';
    liveA.rel = 'noopener noreferrer';
    liveA.className =
      'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-sapphire px-4 text-xs font-semibold text-on-sapphire hover:bg-sapphire-hover transition-colors';
    const liveLbl = document.createElement('span');
    liveLbl.textContent = 'Live Demo';
    liveA.append(liveLbl, createSvgIcon(ICONS.externalLink, 'h-3.5 w-3.5'));
    btnRow.appendChild(liveA);
  }

  const repoA = document.createElement('a');
  repoA.href = project.repoUrl;
  repoA.target = '_blank';
  repoA.rel = 'noopener noreferrer';
  repoA.className = `inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-border bg-surface/80 px-4 text-xs font-semibold text-ink hover:border-sapphire-border hover:text-sapphire-ink transition-colors ${project.liveUrl ? 'flex-1' : 'w-full'}`;
  const repoLbl = document.createElement('span');
  repoLbl.textContent = 'Source Code';
  repoA.append(createSvgIcon(ICONS.github, 'h-3.5 w-3.5'), repoLbl);
  btnRow.appendChild(repoA);

  footer.append(metaRow, btnRow);
  article.append(topWrap, footer);
  return article;
}

export function buildProjectsFingerprint(
  items: Array<{
    slug: string;
    updatedAt: string;
    stars: number;
    liveUrl: string | null;
    pinned?: boolean;
  }>
): string {
  return items
    .map((i) => `${i.slug}|${i.updatedAt}|${i.stars}|${i.liveUrl ?? ''}|${i.pinned ? 1 : 0}`)
    .join(';');
}
