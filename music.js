/* Music for the season, for whoever asks for it. It is Pearlfin's: the note beside her starts
   it, the player is her speech bubble, and she sways and hums while it is on. Fetched by
   script.js once Home has loaded, in the seasons that have a song. NetEase's own player does
   the playing, and nothing of it is loaded before the note is pressed.

   A new page would take the player down with the old one. So while music is on, Home stays, out
   of sight, and the next pages open in a frame over it: the song goes on and Pearlfin comes
   along, in the corner of the window. The address bar, the title and the back button follow the
   page in the frame. Without music, links work as they always do. */
(() => {
  'use strict';
  const { id, name } = document.currentScript.dataset, root = document.documentElement, title = document.title;
  const dock = document.querySelector('.pet-dock'), place = dock?.querySelector('.pet-stage');
  if (!place || !id) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const path = (href) => new URL(href, location.href).pathname.replace(/index\.html$/, ''), home = path(location.href);
  const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 17.4V6.1l9.6-2.2v11.3"/><circle cx="6.8" cy="17.4" r="2.4"/><circle cx="16.4" cy="15.2" r="2.4"/></svg>';
  let card = null, timer = 0, stage = null, covering = 0, scrolled = 0, moved = 0, seat = null;

  /* ---------- Pearlfin and her note ---------- */
  const note = document.createElement('button'), hum = document.createElement('span');
  note.className = 'pet-music'; note.type = 'button'; note.innerHTML = `<span aria-hidden="true">${name}</span>${NOTE}`; hum.className = 'pet-hum'; hum.setAttribute('aria-hidden', 'true'); hum.innerHTML = NOTE.repeat(3);
  place.append(hum, note); dock.classList.add('has-song');
  const isOpen = () => Boolean(card?.classList.contains('is-open'));
  const tell = () => { const text = card ? 'Music controls' : `Play music: ${name}`; note.setAttribute('aria-label', text); note.setAttribute('aria-expanded', String(isOpen())); dock.classList.toggle('is-singing', Boolean(card)); };
  // She swims from her seat on the page to the corner of the window, and back.
  const swim = (go) => {
    const a = dock.getBoundingClientRect(), held = dock.contains(document.activeElement) ? document.activeElement : null; go(); const z = dock.getBoundingClientRect(); held?.focus({ preventScroll: true });
    if (!a.width || !z.width || reduced.matches || Math.hypot(a.left - z.left, a.top - z.top) < 3) return;
    dock.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - z.left}px, ${a.top - z.top}px) scale(${a.width / z.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.3, .8, .2, 1)' });
  };
  const comeAlong = () => { if (seat) return; swim(() => { seat = document.createComment('Pearlfin'); dock.before(seat); dock.classList.add('is-out'); document.body.append(dock); }); };
  const sitDown = () => { if (!seat || card || stage) return; swim(() => { dock.classList.remove('is-out'); seat.replaceWith(dock); seat = null; }); };

  /* ---------- Her speech bubble ---------- */
  // It folds back into her by itself; the music goes on until it is stopped.
  const show = (open) => { window.clearTimeout(timer); if (!card) return; card.classList.toggle('is-open', open); card.inert = !open; if (open) timer = window.setTimeout(show, 9000, false); tell(); };
  const stop = () => { window.clearTimeout(timer); card?.remove(); card = null; tell(); note.focus({ preventScroll: true }); sitDown(); };
  function play() {
    comeAlong();
    card = document.createElement('div'); card.className = 'music-card'; card.setAttribute('role', 'region'); card.setAttribute('aria-label', 'Music'); card.inert = true;
    card.innerHTML = `<div class="music-frame"><iframe title="${name} on NetEase Cloud Music" allow="autoplay" src="https://music.163.com/outchain/player?type=2&amp;id=${id}&amp;auto=1&amp;height=66"></iframe></div><p><a href="https://music.163.com/#/song?id=${id}" target="_blank" rel="noopener">NetEase<span class="arrow" aria-hidden="true">↗</span></a><button type="button">Stop</button></p>`;
    document.body.append(card); card.querySelector('button').addEventListener('click', stop);
    for (const type of ['pointerenter', 'focusin']) card.addEventListener(type, () => window.clearTimeout(timer));
    card.addEventListener('pointerleave', () => { window.clearTimeout(timer); timer = window.setTimeout(show, 2500, false); });
    tell(); requestAnimationFrame(() => requestAnimationFrame(() => show(true)));
  }
  note.addEventListener('click', () => (card ? show(!isOpen()) : play()));
  dock.querySelector('.pet-hide')?.addEventListener('click', () => { if (card) stop(); });        // no singing from nowhere

  /* ---------- Pages over Home ---------- */
  function open(href, push) {
    if (stage) stage.contentWindow.location.href = href;
    else { stage = document.createElement('iframe'); stage.className = 'music-stage'; stage.src = href; document.body.append(stage); }
    if (push) history.pushState({ framed: true }, '', href);
  }
  function arrive(guest) {
    document.title = stage.title = guest.document.title;
    if (guest.location.href !== location.href) history.replaceState({ framed: true }, '', guest.location.href);
    if (!stage.classList.contains('is-there')) { scrolled = window.scrollY; stage.classList.add('is-there'); covering = window.setTimeout(() => { moved = Date.now(); root.classList.add('is-covered'); }, 340); }
    guest.focus();
  }
  function uncover(top) {
    window.clearTimeout(covering); moved = Date.now(); root.classList.remove('is-covered'); window.scrollTo({ top, behavior: 'instant' });
    stage.remove(); stage = null; document.title = title; sitDown();
  }
  window.addEventListener('popstate', (event) => {
    if (!event.state?.framed) { if (stage) uncover(scrolled); return; }
    if (!stage) { if (card) open(location.href, false); else location.reload(); return; }      // forward again, with the music or without
    // The frame goes back and forward by itself; this only steps in when it has lost the way.
    window.setTimeout(() => { if (stage && path(stage.contentWindow.location.href) !== path(location.href)) stage.contentWindow.location.replace(location.href); }, 900);
  });

  // Home, and every page that opens over it.
  function join(view) {
    const guest = view !== window;
    view.document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || link.target || link.hasAttribute('download') || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const inside = link.origin === location.origin && !link.pathname.includes('/assets/');
      if (inside && link.hash && path(link.href) === path(view.location.href)) return;             // a place on the same page
      if (!inside || !card) { if (guest) link.target = '_top'; return; }                             // other sites, and everything once the music is off, leave the frame
      if (path(link.href) !== home) { if (!guest) { event.preventDefault(); open(link.href, true); } return; }
      event.preventDefault();                                                                       // Home is still there
      if (guest) { history.pushState(null, '', link.href); uncover(0); } else window.scrollTo({ top: 0 });
    });
    view.document.addEventListener('pointerdown', (event) => { if (isOpen() && !event.target.closest('.music-card, .pet-dock, a[href]')) show(false); }, { passive: true });
    // Scrolled by a hand, not by a page being put away or brought back.
    let from = view.scrollY; view.addEventListener('scroll', () => { if (!isOpen() || Date.now() - moved < 500) from = view.scrollY; else if (Math.abs(view.scrollY - from) > 80) show(false); }, { passive: true });
    view.document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && isOpen()) show(false); });
    if (guest && stage && view === stage.contentWindow) arrive(view);
  }
  tell(); join(window); window.music = { join };
})();
