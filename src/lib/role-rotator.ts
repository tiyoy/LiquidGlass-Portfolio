const DEFAULT_ROLES = [
  'Independent Web Developer',
  'Fullstack Developer',
  'Tech & AI Enthusiast',
];

const FIRST_DELAY_MS = 2200;
const HOLD_MS = 2400;
const OUT_MS = 200;
const IN_MS = 360;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function initRoleRotator() {
  const output = document.getElementById('typing-role-output');
  if (!output) return;
  const outputEl = output;

  const win = window as Window & { __cmRoleRotatorInit?: boolean };
  if (win.__cmRoleRotatorInit) return;
  win.__cmRoleRotatorInit = true;

  let roles = DEFAULT_ROLES;
  try {
    const parsed = JSON.parse(outputEl.dataset.roles || '[]');
    if (Array.isArray(parsed) && parsed.length > 0) {
      const filtered = parsed.filter(
        (role: unknown): role is string => typeof role === 'string' && role.length > 0
      );
      if (filtered.length > 0) roles = filtered;
    }
  } catch {
    // Keep defaults
  }

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const heroSection = document.getElementById('beranda');
  const supportsAnimate = typeof outputEl.animate === 'function';

  let index = 0;
  let timerId: number | null = null;
  let visible = true;
  let running = false;
  let stopped = false;
  let activeAnimation: Animation | null = null;

  function clearTimer() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function setText(value: string) {
    outputEl.textContent = value;
  }

  function showStaticRoles() {
    stopped = true;
    clearTimer();
    activeAnimation?.cancel();
    activeAnimation = null;
    setText(roles.join(' · '));
  }

  function schedule(delay = HOLD_MS) {
    clearTimer();
    if (stopped || !visible || document.hidden) return;
    timerId = window.setTimeout(() => {
      void advance();
    }, delay);
  }

  async function advance() {
    timerId = null;
    if (stopped || !visible || document.hidden || running) return;

    running = true;
    try {
      if (!supportsAnimate) {
        index = (index + 1) % roles.length;
        setText(roles[index]);
        return;
      }

      const outAnimation = outputEl.animate(
        [
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-6px)' },
        ],
        { duration: OUT_MS, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
      );
      activeAnimation = outAnimation;
      await outAnimation.finished;

      if (stopped) {
        outAnimation.cancel();
        activeAnimation = null;
        return;
      }

      index = (index + 1) % roles.length;
      setText(roles[index]);

      const inAnimation = outputEl.animate(
        [
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: IN_MS, easing: EASE_OUT, fill: 'forwards' }
      );
      activeAnimation = inAnimation;
      await inAnimation.finished;

      outAnimation.cancel();
      inAnimation.cancel();
      activeAnimation = null;
    } catch {
      activeAnimation = null;
    } finally {
      running = false;
    }

    if (!stopped && visible && !document.hidden) {
      schedule(HOLD_MS);
    }
  }

  function resume() {
    if (stopped || running) return;
    if (!visible || document.hidden) return;
    if (timerId === null) schedule(600);
  }

  function applyMotionPreference() {
    if (mq.matches) {
      showStaticRoles();
      return;
    }

    stopped = false;
    index = 0;
    setText(roles[0]);
    schedule(FIRST_DELAY_MS);
  }

  if (heroSection) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true;
        if (!visible) {
          clearTimer();
        } else {
          resume();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(heroSection);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimer();
    } else {
      resume();
    }
  });

  mq.addEventListener('change', () => {
    applyMotionPreference();
  });

  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    stopped = true;
    clearTimer();
  });

  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (mq.matches) {
      showStaticRoles();
      return;
    }
    stopped = false;
    resume();
  });

  applyMotionPreference();
}
