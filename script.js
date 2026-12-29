// The site works without JavaScript; this only layers on motion and small details.
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Every season brings its own scene and downloads no other. Spring and autumn share the water.
  const { season } = document.documentElement.dataset, here = document.currentScript?.src;
  const scenes = { winter: 'winter', spring: 'pond', summer: 'summer', autumn: 'pond' };
  if (scenes[season] && document.currentScript) {
    const scene = document.createElement('script');
    scene.src = document.currentScript.src.replace('script.js', `${scenes[season]}.js`);
    document.head.append(scene);
  }

  // Sections below the first screen fade in as they enter the viewport.
  // Anything already on screen stays visible, so the first paint is never held back.
  const items = document.querySelectorAll('.reveal');
  if (!reduce && items.length && 'IntersectionObserver' in window) {
    const fold = window.innerHeight;
    items.forEach((item) => { if (item.getBoundingClientRect().top < fold) item.classList.add('is-visible'); });
    document.documentElement.classList.add('js-reveal');
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((item) => { if (!item.classList.contains('is-visible')) observer.observe(item); });
  }

  // Pointer position drives the soft spotlight on cards, at most once per frame.
  document.querySelectorAll('.card').forEach((card) => {
    let pending = 0, x = 0, y = 0;
    card.addEventListener('pointermove', (event) => {
      x = event.clientX; y = event.clientY;
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${x - rect.left}px`);
        card.style.setProperty('--my', `${y - rect.top}px`);
      });
    }, { passive: true });
  });

  // By day the beam of light leans a little towards the pointer.
  const sky = document.querySelector('.sky');
  if (sky && !reduce && window.matchMedia('(hover: hover)').matches) {
    let pending = 0, x = 0;
    window.addEventListener('pointermove', (event) => {
      x = event.clientX;
      if (pending || document.documentElement.dataset.theme !== 'day') return;
      pending = requestAnimationFrame(() => { pending = 0; sky.style.setProperty('--lean', (x / window.innerWidth * 2 - 1).toFixed(3)); });
    }, { passive: true });
  }

  // A small light glides under the navigation links and rests on the current page.
  const nav = document.querySelector('.nav-shell nav');
  if (nav) {
    const links = [...nav.querySelectorAll('a')];
    const current = nav.querySelector('a.active');
    const glider = document.createElement('span');
    glider.className = 'nav-glider';
    glider.setAttribute('aria-hidden', 'true');
    nav.prepend(glider);
    nav.classList.add('has-glider');
    const moveTo = (link) => {
      if (!link) { glider.style.opacity = '0'; return; }
      glider.style.opacity = '1';
      glider.style.transform = `translateX(${link.offsetLeft + link.offsetWidth / 2}px)`;
    };
    const rest = () => moveTo(current);
    links.forEach((link) => {
      link.addEventListener('pointerenter', () => moveTo(link));
      link.addEventListener('focus', () => moveTo(link));
    });
    nav.addEventListener('pointerleave', rest);
    nav.addEventListener('focusout', (event) => { if (!nav.contains(event.relatedTarget)) rest(); });
    // On narrow screens the row scrolls; keep the current page in view.
    if (current && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    }
    // Place without animating, then enable transitions.
    glider.style.transition = 'none';
    rest();
    requestAnimationFrame(() => requestAnimationFrame(() => { glider.style.transition = ''; }));
    window.addEventListener('resize', rest, { passive: true });
    document.fonts?.ready.then(rest);
  }

  // The bar settles into a firmer surface once the page scrolls, and long
  // articles show reading progress.
  const header = document.querySelector('.nav-shell');
  const progress = document.querySelector('.read-progress');
  const article = document.querySelector('.latent-prose');
  const light = document.createElement('i');
  light.className = 'scroll-light'; light.setAttribute('aria-hidden', 'true');
  if (!progress) document.body.append(light);
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const scrolled = window.scrollY > 12;
    header?.classList.toggle('is-scrolled', scrolled);
    document.documentElement.classList.toggle('is-scrolled', scrolled);
    const length = document.documentElement.scrollHeight - window.innerHeight;
    if (!progress && length > 0) light.style.transform = `translateX(${(Math.min(1, window.scrollY / length) * window.innerWidth).toFixed(1)}px)`;
    if (progress && article) {
      const rect = article.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const ratio = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
      progress.style.setProperty('--progress', ratio.toFixed(4));
    }
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // Day / night switch. By default the visitor's clock decides: day from 06:00 to 18:00,
  // night otherwise. A choice that differs from the clock is remembered; switching back
  // to what the clock says returns to the default. The inline script in each <head>
  // applies the same rule before the first paint.
  const root = document.documentElement;
  const PICK = 'xd-theme-pick';
  const clockTheme = () => { const hour = new Date().getHours(); return hour >= 6 && hour < 18 ? 'day' : 'night'; };
  let memory = null; // stands in when storage is blocked
  const picked = () => { try { return localStorage.getItem(PICK); } catch (error) { return memory; } };
  const toggle = document.querySelector('.theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    const next = theme === 'day' ? 'night' : 'day';
    if (toggle) {
      toggle.setAttribute('aria-label', `Switch to ${next} mode`);
      toggle.title = `Switch to ${next} mode`;
    }
    themeColor?.setAttribute('content', theme === 'day' ? { winter: '#b0c5d6', spring: '#e2d9de', summer: '#4aa5e8', autumn: '#cdc6cb' }[season] || '#e6eef4' : '#070c16');
  };
  if (toggle) {
    applyTheme(root.dataset.theme === 'day' ? 'day' : 'night');
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const theme = root.dataset.theme === 'day' ? 'night' : 'day';
      memory = theme === clockTheme() ? null : theme;
      try {
        if (memory) localStorage.setItem(PICK, memory);
        else localStorage.removeItem(PICK);
      } catch (error) { /* private mode: switch for this page only */ }
      if (reduce || !document.startViewTransition) { applyTheme(theme); return; }
      // The new theme spreads out from the button as a widening circle.
      const rect = toggle.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add('theme-switching');
      const transition = document.startViewTransition(() => applyTheme(theme));
      transition.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      }).catch(() => {});
      transition.finished.finally(() => root.classList.remove('theme-switching'));
    });
    // An open page follows the clock too, and pages restored from history catch up.
    const sync = () => {
      const pick = picked(), theme = pick === 'day' || pick === 'night' ? pick : clockTheme();
      if (theme !== root.dataset.theme) applyTheme(theme);
    };
    window.setInterval(sync, 30000);
    window.addEventListener('pageshow', sync);
    window.addEventListener('storage', (event) => { if (event.key === PICK || event.key === null) sync(); });   // chosen in another tab, or in a page over this one
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  }

  // Music for the season, sung by Pearlfin (music.js) once Home has loaded; nothing plays before
  // someone presses her note. `id` is the number in the song's address on music.163.com, and a
  // season without a song has no note. While music is on, pages open over Home, so this may be one.
  const SONGS = { winter: { id: 32272861, name: 'WHITE ALBUM' } };
  let host = null; try { host = window.parent !== window ? window.parent.music : null; } catch (error) { /* framed by another site */ }
  // Such pages share Home's place in the browser's history. Reloaded, a page is on its own, and
  // going back from there changes the address only; the page that belongs to it has to be loaded.
  const own = location.pathname; window.addEventListener('popstate', () => { if (!window.music && !host && location.pathname !== own) location.reload(); });
  if (host) host.join(window);
  else if (SONGS[season] && here && document.querySelector('.pet-dock')) {
    const bring = () => { const code = document.createElement('script'); code.src = here.replace('script.js', 'music.js'); Object.assign(code.dataset, SONGS[season]); document.head.append(code); };
    const soon = () => { if (window.requestIdleCallback) window.requestIdleCallback(bring, { timeout: 3000 }); else window.setTimeout(bring, 300); };
    if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon, { once: true });
  }

  // Papers: Abstract and BibTeX open one at a time; BibTeX copies with one click.
  document.querySelectorAll('.paper-toggle').forEach((button) => {
    const drawer = document.getElementById(button.getAttribute('aria-controls'));
    if (!drawer) return;
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.closest('.card-actions')?.querySelectorAll('.paper-toggle').forEach((other) => {
        if (other === button) return;
        other.setAttribute('aria-expanded', 'false');
        const otherDrawer = document.getElementById(other.getAttribute('aria-controls'));
        if (otherDrawer) otherDrawer.hidden = true;
      });
      button.setAttribute('aria-expanded', String(open));
      drawer.hidden = !open;
    });
  });
  document.querySelectorAll('.copy-bib').forEach((button) => {
    button.addEventListener('click', async () => {
      const text = button.parentElement.querySelector('code')?.textContent || '';
      try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
      catch (error) { button.textContent = 'Select and copy'; }
      window.setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    });
  });

  // Long articles: the margin contents follow the section being read.
  const tocLinks = [...document.querySelectorAll('.article-toc a[href^="#"]')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map((link) => [link.getAttribute('href').slice(1), link]));
    const headings = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    const mark = (id) => tocLinks.forEach((link) => link.classList.toggle('is-current', link === byId.get(id)));
    const spy = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) mark(visible[0].target.id);
    }, { rootMargin: '-15% 0px -70% 0px' });
    headings.forEach((heading) => spy.observe(heading));
    // Step aside when the footer comes into view, so the two never overlap.
    const toc = document.querySelector('.article-toc');
    const footer = document.querySelector('.footer');
    if (toc && footer) {
      new IntersectionObserver(([entry]) => toc.classList.toggle('is-away', entry.isIntersecting)).observe(footer);
    }
  }

  // Email: assembled here from reversed parts, so the address never sits in the HTML.
  document.querySelectorAll('[data-mail-user][data-mail-host]').forEach((link) => {
    const flip = (value) => [...value].reverse().join('');
    const address = `${flip(link.dataset.mailUser)}@${flip(link.dataset.mailHost)}`;
    link.href = `mailto:${address}`;
    const text = link.querySelector('.mail-text');
    if (text) { text.textContent = address; text.classList.add('is-plain'); }
  });

  // Local time in Nagoya, shown in the footer.
  const clocks = document.querySelectorAll('[data-clock]');
  if (clocks.length) {
    const format = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false });
    const tick = () => clocks.forEach((clock) => { clock.textContent = `${format.format(new Date())} JST`; });
    tick();
    window.setInterval(tick, 30000);
  }
})();
