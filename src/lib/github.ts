import fallbackData from '../data/github-fallback.json';
import { PROFILE } from '../data/profile';
import { FALLBACK_GITHUB_PINNED_REPOS } from '../data/project-overrides';
import { fetchGitHubPinnedSlugs } from './github-pinned';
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

  const pinnedResult = await pinnedPromise;
  const effectiveGithubPins = pinnedResult.ok
    ? pinnedResult.slugs
    : FALLBACK_GITHUB_PINNED_REPOS;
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
