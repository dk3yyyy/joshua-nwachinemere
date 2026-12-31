(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const initEmailFallbacks = () => {
    for (const link of document.querySelectorAll('.about-actions a[href^="mailto:"]')) {
      const fallback = link.closest('.about-actions')?.nextElementSibling;
      if (!fallback?.matches('[data-email-fallback]')) continue;
      const copy = fallback.querySelector('.email-copy');
      let copyReset = 0;
      link.addEventListener('click', () => {
        window.setTimeout(() => {
          if (document.visibilityState !== 'visible') return;
          fallback.hidden = false;
          // On phones the other buttons push the fallback below the fold, so bring it
          // into view; on desktop this is a no-op when it is already visible.
          fallback.scrollIntoView({ block: 'nearest' });
        }, 1200);
      });
      copy?.addEventListener('click', async (event) => {
        const button = event.currentTarget;
        const address = link.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
        window.clearTimeout(copyReset);
        try {
          await navigator.clipboard.writeText(address);
          button.textContent = 'Copied';
        } catch {
          // No clipboard permission: show the address, selected, so it can still
          // be copied by hand.
          window.clearTimeout(copyReset);
          const span = document.createElement('span');
          span.className = 'email-address';
          span.textContent = address;
          button.replaceWith(span);
          const range = document.createRange();
          range.selectNodeContents(span);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          return;
        }
        // Clear again after the write: an earlier click's write may have resolved late.
        window.clearTimeout(copyReset);
        copyReset = window.setTimeout(() => { button.textContent = 'Copy email address'; }, 2000);
      });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEmailFallbacks, { once: true });
  } else {
    initEmailFallbacks();
  }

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

  // The friends behind the surname take turns, then come up together, for as long as
  // the name is on screen: robot, alien, both, then swap sides and round again.
  const initFriends = () => {
    const name = document.querySelector('.about-robot')?.closest('h1');
    if (!name) return;
    const acts = ['robot', 'alien', 'both'];
    const REST = 1100;
    let next = 0;
    let ending = false;
    let timer = 0;
    let onScreen = true;
    const queue = (delay) => {
      window.clearTimeout(timer);
      if (reduce.matches) return;
      timer = window.setTimeout(() => {
        if (!onScreen || name.dataset.act || reduce.matches) return;
        name.dataset.act = acts[next];
        next = (next + 1) % acts.length;
        ending = next === 0;
      }, delay);
    };
    name.addEventListener('animationend', (event) => {
      if (event.animationName !== 'robot-visit' && event.animationName !== 'both-visit') return;
      // Both finish on the same frame when together; the first one ends the act.
      if (!name.dataset.act) return;
      delete name.dataset.act;
      // Out of sight after the high-five: swap sides for the next round.
      if (ending) name.toggleAttribute('data-swapped');
      queue(REST);
    });
    reduce.addEventListener('change', () => {
      if (reduce.matches) {
        window.clearTimeout(timer);
        delete name.dataset.act;
      } else if (onScreen && !name.dataset.act) {
        queue(REST);
      }
    });
    if (canObserve) {
      new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen && !name.dataset.act) queue(REST);
      }).observe(name);
    }
    queue(skipIntro ? 400 : 1300);
  };
  const canObserve = 'IntersectionObserver' in window;

  if (canObserve) root.classList.add('has-reveal');

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initFriends, { once: true });
  else initFriends();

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
        // A figure visible on load gets its wipe immediately; delaying it would
        // briefly show the photo whole and then rewind the animation.
        if (photos.includes(target)) reveal(target);
        else window.setTimeout(() => reveal(target), skipIntro ? 0 : 500);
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
