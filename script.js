// The site works without JavaScript; this only layers on motion and small details.
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const zh = () => root.lang.startsWith('zh');
  const say = (en, cn) => (zh() ? cn : en);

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
    document.addEventListener('xd:lang', rest);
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
  const PICK = 'xd-theme-pick';
  const clockTheme = () => { const hour = new Date().getHours(); return hour >= 6 && hour < 18 ? 'day' : 'night'; };
  let memory = null; // stands in when storage is blocked
  const picked = () => { try { return localStorage.getItem(PICK); } catch (error) { return memory; } };
  const toggle = document.querySelector('.theme-toggle');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const labelTheme = () => {
    if (!toggle) return;
    const next = root.dataset.theme === 'day' ? say('Switch to night mode', '切换到夜间模式') : say('Switch to day mode', '切换到日间模式');
    toggle.setAttribute('aria-label', next);
    toggle.title = next;
  };
  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    labelTheme();
    themeColor?.setAttribute('content', theme === 'day' ? '#e6eef4' : '#070c16');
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
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  }

  // Language. Both editions sit in the page and <html lang> decides which one shows; the inline
  // script in each <head> sets it from the last choice, or from the browser on a first visit.
  const langToggle = document.querySelector('.lang-toggle');
  const title = document.querySelector('title[data-zh]');
  const enTitle = document.title;
  const translate = () => {
    if (title) document.title = say(enTitle, title.dataset.zh);
    for (const name of ['alt', 'aria-label']) {
      document.querySelectorAll(`[data-zh-${name}]`).forEach((node) => {
        if (!node.hasAttribute(`data-en-${name}`)) node.setAttribute(`data-en-${name}`, node.getAttribute(name));
        node.setAttribute(name, node.getAttribute(`data-${say('en', 'zh')}-${name}`));
      });
    }
    labelTheme();
    if (langToggle) langToggle.title = say('切换到中文', 'Switch to English');
    langToggle?.setAttribute('aria-label', langToggle.title);
  };
  translate();
  if (langToggle) {
    const remember = (lang) => { try { localStorage.setItem('xd-lang', lang); } catch (error) { /* private mode: this page only */ } };
    // A link with ?lang=zh or ?lang=en opens that edition and counts as a choice.
    const asked = new URLSearchParams(location.search).get('lang');
    if (asked === 'zh' || asked === 'en') remember(asked);
    langToggle.hidden = false;
    // The Chinese faces start loading as soon as the pointer comes near the button.
    const faces = () => Promise.all(['400 20px "Song SC"', '400 14px "Hei SC"', '500 14px "Hei SC"'].map((face) => document.fonts?.load(face, '中')));
    langToggle.addEventListener('pointerenter', () => { faces().catch(() => {}); });
    // The two editions differ in length, so the block being read is held in place.
    const hold = () => {
      const line = Math.max(0, document.querySelector('.nav-shell').getBoundingClientRect().bottom) + 6;
      const block = window.scrollY < 40 ? null : [...document.querySelectorAll('main :is(h1, h2, h3, p, li, figure)')].find((node) => node.offsetParent && !node.closest('.pet-dock, .split-head, .about-photo') && node.getBoundingClientRect().bottom > line);
      const top = block?.getBoundingClientRect().top;
      return () => { if (block) window.scrollBy({ top: block.getBoundingClientRect().top - top, behavior: 'instant' }); };
    };
    let busy = false;
    langToggle.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      const next = say('zh', 'en');
      remember(next);
      if (asked) history.replaceState(history.state, '', location.pathname + location.hash);
      const pause = (ms) => new Promise((resolve) => { window.setTimeout(resolve, ms); });
      root.classList.add('is-translating');
      await Promise.all([pause(reduce ? 0 : 170), next === 'zh' ? Promise.race([faces().catch(() => {}), pause(1200)]) : null]);
      const settle = hold();
      root.style.overflowAnchor = 'none';       // or the browser moves the page on its own as well
      root.lang = next === 'zh' ? 'zh-CN' : 'en';
      translate();
      settle();
      requestAnimationFrame(() => requestAnimationFrame(() => { root.style.overflowAnchor = ''; }));
      document.dispatchEvent(new Event('xd:lang'));
      root.classList.remove('is-translating');
      busy = false;
    });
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
    const label = button.innerHTML;
    button.addEventListener('click', async () => {
      const text = button.parentElement.querySelector('code')?.textContent || '';
      try { await navigator.clipboard.writeText(text); button.textContent = say('Copied', '已复制'); }
      catch (error) { button.textContent = say('Select and copy', '请手动复制'); }
      window.setTimeout(() => { button.innerHTML = label; }, 1600);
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
    const tick = () => clocks.forEach((clock) => { clock.textContent = format.format(new Date()) + say(' JST', ''); });
    tick();
    document.addEventListener('xd:lang', tick);
    window.setInterval(tick, 30000);
  }
})();
