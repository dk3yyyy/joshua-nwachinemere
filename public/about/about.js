(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Content is fully visible without this script and under reduced motion.
  if (reduce.matches) return;
  root.classList.add('has-motion');

  let skipIntro = false;
  try {
    const navigation = performance.getEntriesByType('navigation')[0];
    skipIntro = navigation?.type === 'back_forward';
  } catch {
    // Treat it as a normal visit.
  }

  if (!skipIntro) {
    root.classList.add('has-intro');
    window.setTimeout(() => root.classList.remove('has-intro'), 1500);
  }

  const canObserve = 'IntersectionObserver' in window;
  if (canObserve) root.classList.add('has-reveal');

  const initReveals = () => {
    const textTargets = [...document.querySelectorAll('.about-story > div, .about-prose, .about-copy, .about-stack-head, .about-contact-inner')];
    const photos = [...document.querySelectorAll('.about-photo')];
    if (!canObserve || (!textTargets.length && !photos.length)) return;

    const reveal = (target) => target.classList.add('is-inview');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal(entry.target);
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    for (const target of [...textTargets, ...photos]) {
      const rect = target.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        window.setTimeout(() => reveal(target), skipIntro ? 0 : 500);
      } else {
        observer.observe(target);
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initReveals, { once: true });
  } else {
    initReveals();
  }
})();
