import fallbackData from '../data/github-fallback.json';
import { PROFILE } from '../data/profile';
import { FALLBACK_GITHUB_PINNED_REPOS } from '../data/project-overrides';
import {
  mergePinnedSlugs,
  normalizeRepos,
  type PortfolioProject,
  type RawGitHubRepo,
  type RawGitHubUser,
} from './github-normalize';

export type { PortfolioProject, RawGitHubRepo, RawGitHubUser };

export interface GitHubPortfolioSummary {
  projects: PortfolioProject[];
  pinnedSlugs: string[];
  totalPublicRepos: number;
  originalRepoCount: number;
  liveDemoCount: number;
  totalStars: number;
  source: 'live-api' | 'fallback-snapshot';
}

let cachedSummary: GitHubPortfolioSummary | null = null;
let cachedAt = 0;
const DEV_CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Mengambil daftar repo yang di-pin pada profil GitHub pengguna.
 * 1) Jika GITHUB_TOKEN tersedia: memakai GitHub GraphQL API `pinnedItems`.
 * 2) Tanpa token: membaca halaman profil publik `https://github.com/<username>`
 *    (hanya mengakui daftar bila judul bagiannya benar-benar "Pinned", bukan "Popular repositories").
 */
async function fetchGitHubPinnedSlugs(
  username: string,
  token: string | undefined
): Promise<string[]> {
  if (token && token.trim().length > 0) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'Content-Type': 'application/json',
          'User-Agent': 'Cecep-Maulana-Astro-Portfolio',
        },
        body: JSON.stringify({
          query: `query($login: String!) {
            user(login: $login) {
              pinnedItems(first: 6, types: REPOSITORY) {
                nodes { ... on Repository { name } }
              }
            }
          }`,
          variables: { login: username },
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = (await res.json()) as {
          data?: { user?: { pinnedItems?: { nodes?: Array<{ name?: string }> } } };
        };
        const names =
          json.data?.user?.pinnedItems?.nodes
            ?.map((n) => n?.name)
            .filter((n): n is string => Boolean(n)) ?? [];
        if (names.length > 0) return names;
      }
    } catch {
      // Lanjut ke pembacaan halaman profil publik
    }
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://github.com/${encodeURIComponent(username)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CecepMaulanaPortfolio/1.0)' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];

    const html = await res.text();
    const headingMatch = html.match(
      /<h2[^>]*class="[^"]*f4 mb-2 text-normal[^"]*"[^>]*>([\s\S]*?)<\/h2>/i
    );
    const headingText = headingMatch
      ? headingMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
      : '';

    // Hanya ambil jika pengguna memang mem-pin repo (bukan daftar default "Popular repositories")
    if (!headingText.startsWith('pinned')) {
      return [];
    }

    const olMatch = html.match(
      /<ol[^>]*class="[^"]*js-pinned-items-reorder-list[^"]*"[^>]*>([\s\S]*?)<\/ol>/i
    );
    if (!olMatch) return [];

    const escapedUser = username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const itemRe = new RegExp(`href="/${escapedUser}/([^"/?#]+)"`, 'gi');
    const pinned: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = itemRe.exec(olMatch[1])) !== null) {
      const slug = match[1];
      if (slug && !pinned.includes(slug)) {
        pinned.push(slug);
      }
    }
    return pinned;
  } catch {
    return [];
  }
}

export async function getGitHubPortfolio(): Promise<GitHubPortfolioSummary> {
  if (cachedSummary && Date.now() - cachedAt < DEV_CACHE_TTL_MS) {
    return cachedSummary;
  }

  const username = PROFILE.githubUsername;
  const token = import.meta.env.GITHUB_TOKEN as string | undefined;

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Cecep-Maulana-Astro-Portfolio',
  };
  if (token && token.trim().length > 0) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  let rawUser: RawGitHubUser = fallbackData.user as RawGitHubUser;
  let rawRepos: RawGitHubRepo[] = fallbackData.repos as RawGitHubRepo[];
  let source: 'live-api' | 'fallback-snapshot' = 'fallback-snapshot';

  const pinnedPromise = fetchGitHubPinnedSlugs(username, token);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, {
        headers,
        signal: controller.signal,
      }),
      fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, {
        headers,
        signal: controller.signal,
      }),
    ]);

    clearTimeout(timeout);

    if (userRes.ok && reposRes.ok) {
      const fetchedUser = (await userRes.json()) as RawGitHubUser;
      const fetchedRepos = (await reposRes.json()) as RawGitHubRepo[];
      if (Array.isArray(fetchedRepos) && fetchedRepos.length > 0) {
        rawUser = fetchedUser;
        rawRepos = fetchedRepos;
        source = 'live-api';
      }
    }
  } catch {
    // Fallback otomatis ke snapshot tervalidasi apabila build offline / terkena rate limit
  }

  const githubPinnedSlugs = await pinnedPromise;
  const effectiveGithubPins =
    githubPinnedSlugs.length > 0 ? githubPinnedSlugs : FALLBACK_GITHUB_PINNED_REPOS;
  const mergedPinnedSlugs = mergePinnedSlugs(effectiveGithubPins);
  const projects = normalizeRepos(rawRepos, mergedPinnedSlugs);
  const liveDemoCount = projects.filter((p) => Boolean(p.liveUrl)).length;
  const totalStars = rawRepos.reduce((sum, repo) => sum + (repo.stargazers_count ?? 0), 0);

  cachedSummary = {
    projects,
    pinnedSlugs: mergedPinnedSlugs,
    totalPublicRepos: rawUser.public_repos ?? rawRepos.length,
    originalRepoCount: projects.length,
    liveDemoCount,
    totalStars,
    source,
  };
  cachedAt = Date.now();

  return cachedSummary;
}
