import type { APIRoute } from 'astro';
import { PROFILE } from '../../data/profile';
import { FALLBACK_GITHUB_PINNED_REPOS } from '../../data/project-overrides';
import { mergePinnedSlugs } from '../../lib/github-normalize';
import { fetchGitHubPinnedSlugs } from '../../lib/github-pinned';

// Jalankan endpoint ini sebagai Vercel Serverless Function (halaman utama tetap static SSG)
export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get('refresh') === '1';

  const token =
    (typeof process !== 'undefined' ? process.env.GITHUB_TOKEN : undefined) ??
    (import.meta.env.GITHUB_TOKEN as string | undefined);

  const result = await fetchGitHubPinnedSlugs(PROFILE.githubUsername, token);
  const githubPinnedSlugs = result.ok ? result.slugs : FALLBACK_GITHUB_PINNED_REPOS;
  const pinnedSlugs = mergePinnedSlugs(githubPinnedSlugs);

  const cacheControl =
    forceRefresh || !result.ok
      ? 'no-store'
      : 'public, max-age=60, s-maxage=180, stale-while-revalidate=600';

  return new Response(
    JSON.stringify({
      username: PROFILE.githubUsername,
      githubPinnedSlugs,
      pinnedSlugs,
      source: result.ok ? 'live-github' : 'fallback',
      method: result.method,
      fetchedAt: Date.now(),
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': cacheControl,
        'X-Content-Type-Options': 'nosniff',
      },
    }
  );
};
