export interface GitHubPinnedFetchResult {
  slugs: string[];
  ok: boolean;
  method: 'graphql' | 'profile-html' | 'none';
}

/**
 * Mengambil daftar repo yang di-pin pada profil GitHub pengguna secara live.
 * 1) Jika GITHUB_TOKEN tersedia: memakai GitHub GraphQL API `pinnedItems`.
 * 2) Tanpa token: membaca halaman profil publik `https://github.com/<username>`
 *    (hanya mengakui daftar bila judul bagiannya benar-benar "Pinned", bukan "Popular repositories").
 */
export async function fetchGitHubPinnedSlugs(
  username: string,
  token?: string
): Promise<GitHubPinnedFetchResult> {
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
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = (await res.json()) as {
          data?: { user?: { pinnedItems?: { nodes?: Array<{ name?: string }> } } };
        };
        const nodes = json.data?.user?.pinnedItems?.nodes;
        if (Array.isArray(nodes)) {
          const names = nodes
            .map((n) => n?.name)
            .filter((n): n is string => typeof n === 'string' && n.length > 0);
          return { slugs: names, ok: true, method: 'graphql' };
        }
      }
    } catch {
      // Lanjut ke pembacaan halaman profil publik
    }
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(`https://github.com/${encodeURIComponent(username)}`, {
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'User-Agent': 'Mozilla/5.0 (compatible; CecepMaulanaPortfolio/1.0)',
      },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return { slugs: [], ok: false, method: 'none' };

    const html = await res.text();
    const headingMatch = html.match(
      /<h2[^>]*class="[^"]*f4 mb-2 text-normal[^"]*"[^>]*>([\s\S]*?)<\/h2>/i
    );
    const headingText = headingMatch
      ? headingMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().toLowerCase()
      : '';

    // Hanya ambil jika pengguna memang mem-pin repo (bukan daftar default "Popular repositories")
    if (!headingText.startsWith('pinned')) {
      return { slugs: [], ok: Boolean(headingMatch), method: 'profile-html' };
    }

    const olMatch = html.match(
      /<ol[^>]*class="[^"]*js-pinned-items-reorder-list[^"]*"[^>]*>([\s\S]*?)<\/ol>/i
    );
    if (!olMatch) return { slugs: [], ok: false, method: 'none' };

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
    return { slugs: pinned, ok: true, method: 'profile-html' };
  } catch {
    return { slugs: [], ok: false, method: 'none' };
  }
}
