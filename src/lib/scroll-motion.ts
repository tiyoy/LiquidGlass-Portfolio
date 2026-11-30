/**
 * Zero-jank GPU scroll motion engine:
 * 1. Top Sapphire reading progress bar runs 100% on GPU CSS animation-timeline
 *    in Chromium/Edge (0 JS scroll listeners!), with cached-maxScroll fallback
 *    for browsers without scroll-timeline support.
 * 2. One-shot IntersectionObserver choreography for [data-reveal] elements.
 * 3. Full prefers-reduced-motion compliance and progressive fallback safety.
 */

export function initScrollMotion() {
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const progressBar = document.getElementById('scroll-progress-bar');

  // 1. Reading Progress Bar — Skip JS scroll listener completely if native CSS scroll() timeline is supported
  const supportsCssScrollTimeline =
    typeof CSS !== 'undefined' && CSS.supports('animation-timeline', 'scroll()');

  if (progressBar && !supportsCssScrollTimeline) {
    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let ticking = false;

    const recalcBounds = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };

    const updateProgress = () => {
      ticking = false;
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateProgress);
      }
    };

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(recalcBounds);
      ro.observe(document.body);
    }
    window.addEventListener('resize', recalcBounds, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    updateProgress();
  }

  // 2. Scroll Reveal Choreography ([data-reveal])
  const revealAllNow = () => {
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      el.classList.add('is-revealed');
      el.style.removeProperty('--reveal-delay');
    });
  };

  if (reducedMotionMq.matches || !('IntersectionObserver' in window)) {
    revealAllNow();
    return;
  }

  reducedMotionMq.addEventListener('change', (e) => {
    if (e.matches) revealAllNow();
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.classList.add('is-revealed');
        observer.unobserve(el);
      }
    },
    {
      threshold: 0.05,
      rootMargin: '0px 0px -32px 0px',
    }
  );

  const observeElements = () => {
    document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)').forEach((el) => {
      const rawDelay = Number(el.dataset.revealDelay || '0');
      // Keep stagger snappy (capped at 160ms) so fast scrolling never feels sluggish
      const cappedDelay = Math.min(rawDelay, 160);
      if (cappedDelay > 0) {
        el.style.setProperty('--reveal-delay', `${cappedDelay}ms`);
      }

      if (el.dataset.revealScope === 'hero') {
        return;
      }
      observer.observe(el);
    });
  };

  const revealHeroElements = () => {
    document
      .querySelectorAll<HTMLElement>('[data-reveal][data-reveal-scope="hero"]')
      .forEach((el) => {
        const rawDelay = Number(el.dataset.revealDelay || '0');
        const cappedDelay = Math.min(rawDelay, 180);
        if (cappedDelay > 0) {
          el.style.setProperty('--reveal-delay', `${cappedDelay}ms`);
        }
        requestAnimationFrame(() => {
          el.classList.add('is-revealed');
        });
      });
  };

  observeElements();

  if (
    !document.getElementById('app-loader') ||
    (window as Window & { __cmPageReady?: boolean }).__cmPageReady
  ) {
    revealHeroElements();
  } else {
    window.addEventListener('cm:page-ready', revealHeroElements, { once: true });
  }

  window.addEventListener('cm:refresh-reveals', (event) => {
    const scopeSelector = (event as CustomEvent<{ scope?: string }>).detail?.scope;
    const root: ParentNode = scopeSelector
      ? (document.querySelector(scopeSelector) ?? document)
      : document;
    root.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)').forEach((el) => {
      if (el.classList.contains('hidden')) return;
      el.classList.add('is-revealed');
      observer.unobserve(el);
    });
  });
}
