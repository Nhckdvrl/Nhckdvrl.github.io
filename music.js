/* Music for the season, for whoever asks for it. Fetched by script.js when the button in the
   header is first touched. NetEase's own player does the playing, and nothing of it is loaded
   before the button is pressed.

   A new page would take the player down with the old one. So while music is on, the page that
   started it stays, out of sight, and the next pages open in a frame over it: the song goes on.
   The address bar, the title and the back button follow the page in the frame. Without music,
   links work as they always do. */
(() => {
  'use strict';
  // One song for a season. `id` is the number in the song's address on music.163.com. The
  // seasons that have one are also named at .music-toggle in site.css, which shows the button.
  const SONGS = { winter: { id: 32272861, title: 'WHITE ALBUM' } };
  const root = document.documentElement, song = SONGS[root.dataset.season], title = document.title;
  if (!song) return;
  const remember = (on) => { try { if (on) sessionStorage.setItem('music', '1'); else sessionStorage.removeItem('music'); } catch (error) { /* this visit only */ } };
  const notes = { own: null, guest: null };   // the button on this page, and on the one in the frame
  let card = null, timer = 0, stage = null, covering = 0, scrolled = 0, moved = 0;

  /* ---------- The card ---------- */
  const isOpen = () => Boolean(card?.classList.contains('is-open'));
  const tell = () => {
    for (const note of [notes.own, notes.guest]) {
      if (!note) continue;
      const text = card ? 'Music controls' : `Play music: ${song.title}`;
      note.setAttribute('aria-label', text); note.title = text; note.setAttribute('aria-expanded', String(isOpen())); note.classList.toggle('is-on', Boolean(card));
    }
  };
  // The card folds into the button by itself; the music goes on until it is stopped.
  const show = (open) => { window.clearTimeout(timer); if (!card) return; card.classList.toggle('is-open', open); card.inert = !open; if (open) timer = window.setTimeout(show, 9000, false); tell(); };
  const stop = () => { window.clearTimeout(timer); card?.remove(); card = null; remember(false); tell(); (notes.guest || notes.own)?.focus({ preventScroll: true }); };
  function play(open) {
    if (card) return;
    card = document.createElement('div'); card.className = 'music-card'; card.setAttribute('role', 'region'); card.setAttribute('aria-label', 'Music');
    card.innerHTML = `<div class="music-frame"><iframe title="${song.title} on NetEase Cloud Music" allow="autoplay" src="https://music.163.com/outchain/player?type=2&amp;id=${song.id}&amp;auto=1&amp;height=66"></iframe></div><p><a href="https://music.163.com/#/song?id=${song.id}" target="_blank" rel="noopener">NetEase<span class="arrow" aria-hidden="true">↗</span></a><button type="button">Stop</button></p>`;
    document.body.append(card); card.inert = !open; card.querySelector('button').addEventListener('click', stop);
    card.addEventListener('pointerenter', () => window.clearTimeout(timer)); card.addEventListener('focusin', () => window.clearTimeout(timer));
    card.addEventListener('pointerleave', () => { window.clearTimeout(timer); timer = window.setTimeout(show, 2500, false); });
    card.addEventListener('keydown', (event) => { if (event.key === 'Escape') show(false); });
    remember(true); tell(); if (open) requestAnimationFrame(() => requestAnimationFrame(() => show(true)));
  }

  /* ---------- Pages over the page ---------- */
  const bare = (href) => { const url = new URL(href, location.href); return url.origin + url.pathname.replace(/index\.html$/, '') + url.search; };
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
  function uncover() {
    window.clearTimeout(covering); moved = Date.now(); root.classList.remove('is-covered'); window.scrollTo({ top: scrolled, behavior: 'instant' });
    stage.remove(); stage = null; notes.guest = null; document.title = title; tell();
  }
  window.addEventListener('popstate', (event) => {
    if (!event.state?.framed) { if (stage) uncover(); return; }
    if (!stage) { open(location.href, false); return; }
    // The frame goes back and forward by itself; this only steps in when it has lost the way.
    window.setTimeout(() => { if (stage && bare(stage.contentWindow.location.href) !== bare(location.href)) stage.contentWindow.location.replace(location.href); }, 900);
  });

  // Every page, this one or one in the frame, hands over its button.
  function join(view, note) {
    const guest = view !== window; notes[guest ? 'guest' : 'own'] = note; tell();
    view.document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link || link.target || link.hasAttribute('download') || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.hash && bare(link.href) === bare(view.location.href)) return;             // a place on the same page
      const inside = link.origin === location.origin && !link.pathname.includes('/assets/');
      if (guest) { if (!inside || !card) link.target = '_top'; return; }                    // other sites, and everything once the music is off, leave the frame
      if (inside && card) { event.preventDefault(); open(link.href, true); }
    });
    view.document.addEventListener('pointerdown', (event) => { if (isOpen() && !event.target.closest('.music-card, .music-toggle, a[href]')) show(false); }, { passive: true });
    // Scrolled by a hand, not by a page being put away or brought back.
    let from = view.scrollY; view.addEventListener('scroll', () => { if (!isOpen() || Date.now() - moved < 500) from = view.scrollY; else if (Math.abs(view.scrollY - from) > 80) show(false); }, { passive: true });
    view.document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && isOpen()) show(false); });
    if (guest && stage && view === stage.contentWindow) arrive(view);
  }
  window.music = { join, play, press: () => (card ? show(!isOpen()) : play(true)) };
})();
