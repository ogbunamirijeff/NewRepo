/* =========================================================================
   VELOUR GHOST — APPLICATION (Drop 001)
   Hash-routed single page app. No dependencies, no build step.
   Copy follows the brand bible: plain, modern, product first.
   ========================================================================= */
(function () {
  'use strict';
  const D = window.VG_CATALOG, A = window.VGArt, CFG = window.VG_CONFIG;
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const html = document.documentElement, main = $('#main');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  const money = v => new Intl.NumberFormat(CFG.locale || 'en-US', { style: 'currency', currency: D.currency, maximumFractionDigits: 0 }).format(v);
  const OPEN = !!(CFG.store && CFG.store.open);

  const P = {}; D.products.forEach(p => P[p.slug] = p);
  const priceLabel = p => p.price == null ? 'Price announced before launch' : money(p.price);
  const editionLabel = p => p.sold == null ? `Edition of ${p.edition}` : `${String(p.sold).padStart(2, '0')} of ${p.edition} claimed`;
  const garmentLabel = p => `${p.weight} washed black ${p.garment === 'longsleeve' ? 'long sleeve' : p.garment}`;
  let enteredResolve; const entered = new Promise(r => enteredResolve = r);

  /* ---------- fragments ---------- */
  const arch = (tag, text, cls = '', attrs = '') => `<${tag} class="arch ${cls}" ${attrs}>${String(text).split(' ').map(w => `<span>${w}</span>`).join(' ')}</${tag}>`;
  const wordmark = (stack = false, chrome = false) => {
    const o = `<span class="wm__o">${A.mark()}</span>`;
    const cls = `wm${stack ? ' wm--stack' : ''}${chrome ? ' wm--chrome' : ''}`;
    return stack
      ? `<span class="${cls}" aria-label="velour ghost"><span aria-hidden="true"><span class="wm__t">velour</span></span><span aria-hidden="true"><span class="wm__t">gh</span>${o}<span class="wm__t">st</span></span></span>`
      : `<span class="${cls}" aria-label="velour ghost"><span class="wm__t" aria-hidden="true">velour&nbsp;gh</span>${o}<span class="wm__t" aria-hidden="true">st</span></span>`;
  };
  const artDiv = (key, opts) => `<div class="art" data-art="${key}"${opts ? ` data-opts='${JSON.stringify(opts)}'` : ''}></div>`;
  const shotDiv = (kind, slug) => `<div class="art" data-${kind}="${slug}"></div>`;

  function photo(p, key) { return p.images && p.images[key] ? p.images[key] : null; }
  function paint(el) {
    if (el.dataset.painted === '1') return; el.dataset.painted = '1';
    try {
      if (el.dataset.art) { el.innerHTML = A.render(el.dataset.art, el.dataset.opts ? JSON.parse(el.dataset.opts) : {}); return; }
      const [kind] = ['back', 'front', 'closeup', 'fabric'].filter(k => el.dataset[k]);
      const p = P[el.dataset[kind]]; const src = photo(p, kind === 'closeup' ? 'artwork' : kind);
      if (src) { el.innerHTML = `<img src="${esc(src)}" alt="${esc(p.name)}, ${kind}" loading="lazy">`; return; }
      if (kind === 'back' || kind === 'front') el.innerHTML = A.garment(p, kind);
      if (kind === 'closeup') el.innerHTML = A.render(p.art, { viewBox: p.closeup.join(' '), label: `${p.name}, artwork close-up` });
      if (kind === 'fabric') el.innerHTML = A.detail(p);
    } catch (e) { console.error(e); }
  }
  const artIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { paint(e.target); artIO.unobserve(e.target); } }), { rootMargin: '600px' }) : null;
  const lazyArt = root => $$('.art', root).forEach(el => { if (el.dataset.painted !== '1') artIO ? artIO.observe(el) : paint(el); });

  function piece(p, i = 0) {
    return `<a class="piece" href="#/product/${p.slug}" data-reveal style="--d:${i * .08}s">
      <figure class="piece__fig"><span class="piece__tag label">${p.code}</span><span class="piece__ed label">${editionLabel(p)}</span>
        <div class="piece__back">${shotDiv('back', p.slug)}</div><div class="piece__front" aria-hidden="true">${shotDiv('front', p.slug)}</div></figure>
      <div class="piece__cap">${arch('h3', esc(p.name))}<p>${esc(garmentLabel(p))}</p><span class="price">${priceLabel(p)}</span></div></a>`;
  }

  function waitlistForm(prefix, pre = {}) {
    return `<form class="form" data-waitlist novalidate>
      <div class="field"><label for="${prefix}-email">Email</label><input id="${prefix}-email" name="email" type="email" autocomplete="email" required placeholder="you@example.com"></div>
      <div class="field"><label for="${prefix}-phone">Phone for text alerts <span style="text-transform:none;letter-spacing:0;font-weight:400;color:var(--ink-3)">(optional)</span></label><input id="${prefix}-phone" name="phone" type="tel" autocomplete="tel" placeholder="+1 555 010 0199"><small>US numbers. One text when pre-orders open.</small></div>
      <label class="check"><input type="checkbox" name="sms" id="${prefix}-sms"> <span>Text me when Drop 001 opens. Message and data rates may apply. Reply STOP to opt out.</span></label>
      <fieldset class="field"><legend>Pieces you're interested in</legend><div class="checks">${D.products.map(p => `<label class="check"><input type="checkbox" name="pieces" value="${p.code}" ${pre.code === p.code ? 'checked' : ''}> <span>${esc(p.name)} <span style="color:var(--ink-3)">· ${p.code}</span></span></label>`).join('')}</div></fieldset>
      ${pre.size ? `<input type="hidden" name="size" value="${esc(pre.size)}">` : ''}
      <button class="btn btn--solid btn--block" type="submit">Get first access</button>
      <div class="form__msg" aria-live="polite"></div>
    </form>`;
  }

  function footer() {
    return `<footer class="ftr">
      <div class="ftr__top"><p class="ftr__sign">Velour Never Dies.</p>
        <nav class="ftr__links" aria-label="Footer"><a href="${esc(CFG.instagram.url)}" target="_blank" rel="noopener">Instagram ${esc(CFG.instagram.handle)} ↗</a><a href="#/info/shipping">Shipping</a><a href="#/info/returns">Returns</a><a href="#/info/privacy">Privacy</a><a href="#/info/terms">Terms</a><a href="#/info/contact">Contact</a></nav></div>
      <div class="ftr__giant" aria-hidden="true">${wordmark(false, true)}</div>
      <div class="ftr__base"><span>© ${new Date().getFullYear()} Velour Ghost</span><span>Recovered from the dark.</span></div>
    </footer>`;
  }

  /* =======================================================================
     VIEWS
     ======================================================================= */
  function home() {
    const d = D.drop, hero = P['the-last-masquerade'];
    return {
      title: 'Velour Ghost — Drop 001',
      html: `
      <section class="hero" aria-labelledby="hero-h">
        <div class="hero__copy">
          <span class="label" data-reveal>Drop ${d.code} · ${esc(d.name)}</span>
          ${arch('h1', 'Three heavyweight pieces.', 'arch--offset', 'id="hero-h" data-reveal style="--d:.1s"')}
          <p class="lede" data-reveal style="--d:.2s">Recovered from the dark.</p>
          <p class="hero__date" data-reveal style="--d:.25s">Pre-orders open <b>${esc(d.launchLabel)}</b>. Numbered editions of 20 and 25.</p>
          <div class="hero__btns" data-reveal style="--d:.3s"><button class="btn btn--solid" type="button" data-open="notify">Get notified</button><a class="btn" href="#/shop">View the collection</a></div>
        </div>
        <div class="hero__art">${artDiv('masquerade', { dense: 1, vig: false, label: 'The Last Masquerade artwork' })}<span class="hero__cap">${hero.code} · ${esc(hero.name)}</span></div>
      </section>
      <section class="sec" aria-labelledby="drop-h">
        <div class="sec__head">${arch('h2', `Drop ${d.code}`, '', 'id="drop-h" data-reveal')}<p data-reveal>A hoodie, a tee and a long sleeve. Heavyweight washed black cotton, full-back prints, numbered by hand.</p></div>
        <div class="drop">${D.products.map(piece).join('')}</div>
      </section>
      <section class="craft" aria-label="How the pieces are made">
        <div data-reveal><h3>Heavy cloth.</h3><p>400 gsm hoodie, 280 gsm tee, 240–280 gsm long sleeve. Washed black.</p></div>
        <div data-reveal style="--d:.08s"><h3>Black on black.</h3><p>Ivory engraving, one red mark and green eyes. Nothing else.</p></div>
        <div data-reveal style="--d:.16s"><h3>A second look.</h3><p>Every piece carries details you find after it arrives.</p></div>
      </section>
      <section class="sec signup" aria-labelledby="sign-h">
        <div>${arch('h2', 'Get first access.', '', 'id="sign-h" data-reveal')}<p class="body" data-reveal>Join the list for Drop ${d.code}. We'll email you before pre-orders open on ${esc(d.launchLabel)}. No other mail.</p></div>
        <div data-reveal>${waitlistForm('home')}</div>
      </section>
      ${footer()}`
    };
  }

  function shop() {
    const d = D.drop;
    return {
      title: `Shop Drop ${d.code} — Velour Ghost`, desc: `Drop ${d.code}: The Last Masquerade hoodie, Vessel of Venom tee and Specimen 001 long sleeve.`,
      html: `<section class="sec" style="padding-top:calc(var(--top) + 48px)" aria-labelledby="shop-h">
        <div class="sec__head"><div style="display:grid;gap:16px"><span class="label">Drop ${d.code} · ${esc(d.name)}</span>${arch('h1', 'Three heavyweight pieces.', 'arch--offset', 'id="shop-h" style="font-size:clamp(44px,6vw,96px)"')}</div>
          <p>${OPEN ? 'Pre-orders are open.' : `Pre-orders open ${esc(d.launchLabel)}. Join the list to hear first.`}</p></div>
        <div class="drop">${D.products.map(piece).join('')}</div>
      </section>${footer()}`
    };
  }

  function product(slug) {
    const p = P[slug]; if (!p) return notFound();
    const d = D.drop, mock = !p.images;
    const cap = t => `${t}${mock ? ' · mockup' : ''}`;
    const others = D.products.filter(x => x.slug !== slug);
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.code, description: p.line, brand: { '@type': 'Brand', name: 'Velour Ghost' } };
    if (p.price != null) ld.offers = { '@type': 'Offer', price: p.price, priceCurrency: D.currency, availability: OPEN ? 'https://schema.org/PreOrder' : 'https://schema.org/PreSale' };
    return {
      title: `${p.name} — Velour Ghost`, desc: `${p.name}. ${garmentLabel(p)}. ${p.line}`, jsonld: ld,
      html: `<article class="rec" aria-labelledby="rec-h">
        <div class="rec__gallery" id="gallery" aria-label="Images of ${esc(p.name)}">
          <figure class="shot shot--garment" data-zoom="0">${shotDiv('back', slug)}<figcaption>${cap('Back')}</figcaption><button class="shot__zoom" type="button" data-zoom-btn="0">View full screen</button></figure>
          <figure class="shot shot--garment" data-zoom="1">${shotDiv('front', slug)}<figcaption>${cap('Front')}</figcaption><button class="shot__zoom" type="button" data-zoom-btn="1">View full screen</button></figure>
          <figure class="shot shot--art" data-zoom="2">${shotDiv('closeup', slug)}<figcaption>${cap('Artwork close-up')}</figcaption><button class="shot__zoom" type="button" data-zoom-btn="2">View full screen</button></figure>
          <figure class="shot" data-zoom="3">${shotDiv('fabric', slug)}<figcaption>${cap('Print and fabric close-up')}</figcaption><button class="shot__zoom" type="button" data-zoom-btn="3">View full screen</button></figure>
        </div>
        <div class="rec__count" aria-hidden="true"><span id="gal-idx">1 / 4</span><i><b class="on"></b><b></b><b></b><b></b></i></div>
        <div class="rec__info">
          <nav class="crumbs" aria-label="Breadcrumb"><a href="#/shop">Drop ${d.code}</a><span>/</span><span>${p.code}</span></nav>
          <span class="label">${p.code} · ${esc(p.role)}</span>
          ${arch('h1', esc(p.name), 'rec__name arch--offset', 'id="rec-h"')}
          <p class="rec__line">${esc(p.line)}</p>
          <div class="rec__price"><strong>${priceLabel(p)}</strong><span>${editionLabel(p)}<br>Numbered by hand</span></div>
          <dl class="data">
            <div><dt>Code</dt><dd>${p.code}</dd></div>
            <div><dt>Garment</dt><dd>${esc(garmentLabel(p))}, ${esc(p.fit.toLowerCase())}</dd></div>
            <div><dt>Edition</dt><dd>${p.edition} pieces. Not remade once sold.</dd></div>
            <div><dt>Inks</dt><dd>${esc(p.inks)}</dd></div>
            <div><dt>Red mark</dt><dd>${esc(p.redMark)}</dd></div>
            <div><dt>Drop</dt><dd>${d.code}, pre-orders open ${esc(d.launchLabel)}</dd></div>
          </dl>
          <form id="rec-form" novalidate>
            <fieldset class="sizes"><legend>Size <a class="link" href="#fit" data-fit style="text-transform:none;letter-spacing:0;font-weight:400">Size and fit</a></legend>
              <div class="sizes__list">${p.sizes.map(s => `<input type="radio" name="size" id="s-${s}" value="${s}"><label class="sz" for="s-${s}">${s}</label>`).join('')}</div></fieldset>
            <div class="rec__cta" style="margin-top:22px">
              ${OPEN && p.price != null
                ? `<button class="btn btn--solid btn--block" id="rec-add" type="submit" disabled>Select a size</button><small>Shipping calculated at checkout.</small>`
                : `<button class="btn btn--solid btn--block" id="rec-notify" type="button">Notify me</button><small>Pre-orders open ${esc(d.launchLabel)}. Pick a size to tell us what you'd order.</small>`}
            </div>
          </form>
          <div class="acc">
            <details open><summary>Details</summary><div class="acc__body"><p>${esc(p.description)}</p><ul>${p.construction.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div></details>
            <details><summary>On every piece</summary><div class="acc__body"><dl>${D.everyPiece.map(([t, v]) => `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></details>
            <details id="fit"><summary>Size and fit</summary><div class="acc__body"><p>${esc(p.fit)} fit. Take your usual size for the intended drape.</p><p>Exact measurements are published once samples are approved.</p></div></details>
            <details><summary>Shipping</summary><div class="acc__body"><p>Ships to the United States first. More regions follow once US delivery is running.</p><p><a class="link" href="#/info/shipping">Shipping</a> · <a class="link" href="#/info/returns">Returns</a></p></div></details>
          </div>
        </div>
      </article>
      <section class="more" aria-labelledby="more-h">${arch('h2', `Also in Drop ${d.code}`, '', 'id="more-h" style="font-size:clamp(34px,4vw,60px)"')}<div class="more__grid">${others.map(piece).join('')}</div></section>
      ${footer()}`
    };
  }

  function about() {
    return {
      title: 'About — Velour Ghost', desc: 'The dark looks good on us. Velour Ghost is a dark luxury streetwear label built around the graphic.',
      html: `<section class="about" aria-labelledby="about-h">
          <div class="about__text">
            <span class="label">About</span>
            ${arch('h1', 'The dark looks good on us.', 'arch--offset', 'id="about-h"')}
            <p class="body" style="font-size:18px">Velour Ghost is a dark luxury streetwear label built around the graphic. Heavy cloth, black on black, and artwork that holds up to a second look.</p>
            <p class="body">We release in drops of three pieces. Each piece is made in a small numbered edition and is not remade once it sells out.</p>
            <div><button class="btn" type="button" data-open="notify">Get first access</button></div>
          </div>
          <div class="about__art">${artDiv('venom', { label: 'Vessel of Venom artwork' })}</div>
        </section>
        <section class="signoff">${A.mark()}<p>Velour Never Dies.</p></section>
        ${footer()}`
    };
  }

  const INFO = {
    shipping: ['Shipping', () => `<div class="notice"><b>Draft policy</b>Confirm carriers, timelines and rates before launch. Edit in assets/js/app.js under INFO.</div>
      <h2>Where we ship</h2><p>${CFG.shipping.regions.join(', ')} first. More regions follow once US delivery is running.</p>
      <h2>Pre-orders</h2><p>Pre-orders open ${esc(D.drop.launchLabel)}. Each piece is checked, numbered and packed by hand. We'll email a dispatch date with your order.</p>
      <h2>Costs</h2><p>Shipping is calculated at checkout. Duties are prepaid on US orders.</p>`],
    returns: ['Returns', () => `<div class="notice"><b>Draft policy</b>Confirm the returns window and conditions before launch.</div>
      <h2>Window</h2><p>Unworn pieces with their tags and packaging can be returned within 14 days of delivery.</p>
      <h2>Editions</h2><p>Editions are small and not remade, so exchanges depend on what is left.</p>
      <h2>How</h2><p>Contact us with your order number to start a return.</p>`],
    privacy: ['Privacy', () => `<div class="notice"><b>Draft policy</b>Have this reviewed before launch.</div>
      <h2>What this site stores</h2><p>Whether you've passed the opening screen is kept for this visit only. If the store is open, your bag is saved in your own browser. This site sets no tracking cookies.</p>
      <h2>Waitlist</h2><p>If you join the list, your email (and phone number, if you give one and agree to texts) is used only to tell you about Velour Ghost releases. You can unsubscribe at any time.</p>
      <h2>Payments</h2><p>Payments are handled by our checkout provider. We never see or store your card details.</p>`],
    terms: ['Terms', () => `<div class="notice"><b>Draft terms</b>Replace with full terms of sale before launch.</div>
      <h2>Artwork</h2><p>All artwork, characters and type on this site belong to Velour Ghost and may not be reproduced without permission.</p>
      <h2>Editions</h2><p>Edition sizes are stated on each product page.</p>
      <h2>Prices</h2><p>Prices are in ${D.currency}.</p>`],
    contact: ['Contact', () => `${CFG.contactEmail ? `<h2>Email</h2><p>${esc(CFG.contactEmail)}</p>` : `<div class="notice"><b>No contact address yet</b>Set <code>contactEmail</code> in assets/js/config.js to show it here.</div>`}
      <h2>Instagram</h2><p><a class="link" href="${esc(CFG.instagram.url)}" target="_blank" rel="noopener">${esc(CFG.instagram.handle)} ↗</a></p>`]
  };
  function info(page) {
    const d = INFO[page]; if (!d) return notFound();
    return { title: `${d[0]} — Velour Ghost`, html: `<section class="info">${arch('h1', d[0])}<div class="info__body">${d[1]()}</div></section>${footer()}` };
  }
  function notFound() {
    return { title: 'Not found — Velour Ghost', html: `<section class="sec" style="min-height:80vh;display:grid;align-content:center;gap:24px;padding-top:var(--top)">${arch('h1', 'Nothing here.', 'arch--offset', 'style="font-size:clamp(48px,8vw,120px)"')}<p class="body">This page doesn't exist.</p><div><a class="btn" href="#/">Go home</a></div></section>${footer()}` };
  }

  /* =======================================================================
     ROUTER
     ======================================================================= */
  const ROUTES = [[/^\/?$/, home], [/^\/shop\/?$/, shop], [/^\/product\/([\w-]+)\/?$/, product], [/^\/about\/?$/, about], [/^\/info\/([\w-]+)\/?$/, info]];
  let currentPath = null, first = true, busy = false;
  const pathOf = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];

  async function route() {
    const path = pathOf();
    if (path === 'notify') { history.replaceState(null, '', '#' + (currentPath || '/')); if (first) render('/'); openSheet('notify'); return; }
    if (!path.startsWith('/')) { const t = document.getElementById(path); if (t) { if (t.tagName === 'DETAILS') t.open = true; t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); } if (currentPath) history.replaceState(null, '', '#' + currentPath); return; }
    if (busy) return; busy = true;
    closeAll();
    const fade = $('#fade');
    if (!first && !reduced) { fade.classList.add('is-on'); await wait(350); }
    render(path);
    if (!first && !reduced) { await wait(40); fade.classList.remove('is-on'); }
    first = false; busy = false;
    if (pathOf() !== path && pathOf().startsWith('/')) route();
  }

  function render(path) {
    let view = null, arg, fn;
    for (const [re, f] of ROUTES) { const m = path.match(re); if (m) { fn = f; arg = m[1]; break; } }
    view = (fn || notFound)(arg);
    main.innerHTML = view.html;
    document.title = view.title;
    $('meta[name="description"]').setAttribute('content', view.desc || 'Velour Ghost is a dark luxury streetwear label. Drop 001: three heavyweight pieces. Pre-orders open March 2027.');
    $$('script[data-route-ld]').forEach(s => s.remove());
    if (view.jsonld) { const s = document.createElement('script'); s.type = 'application/ld+json'; s.dataset.routeLd = '1'; s.textContent = JSON.stringify(view.jsonld); document.head.appendChild(s); }
    window.scrollTo(0, 0);
    currentPath = path;
    const seg = path.split('/')[1] || '';
    $$('.hdr__nav a').forEach(a => a.classList.toggle('is-active', (seg === 'product' ? 'shop' : seg) === a.dataset.nav));
    enhance(main);
    if (fn === product && P[arg]) initProduct(arg);
    if (!first) main.focus({ preventScroll: true });
  }

  /* =======================================================================
     ENHANCEMENTS
     ======================================================================= */
  const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: .05 }) : null;
  function enhance(root) {
    lazyArt(root);
    const targets = $$('[data-reveal]', root);
    entered.then(() => targets.forEach(t => revealIO ? revealIO.observe(t) : t.classList.add('is-in')));
    $$('[data-waitlist]', root).forEach(f => f.addEventListener('submit', submitWaitlist));
  }
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY, hdr = $('#hdr');
    if (y > 200 && y > lastY + 4) hdr.classList.add('is-hidden'); else if (y < lastY - 4 || y < 200) hdr.classList.remove('is-hidden');
    lastY = y;
  }, { passive: true });

  /* ---------- product page ---------- */
  function initProduct(slug) {
    const p = P[slug], form = $('#rec-form'); let size = null;
    form.addEventListener('change', e => {
      if (e.target.name !== 'size') return; size = e.target.value;
      const add = $('#rec-add'); if (add) { add.disabled = false; add.textContent = `Add to bag · ${money(p.price)}`; }
    });
    form.addEventListener('submit', e => { e.preventDefault(); if (!size || !OPEN) return; addToBag(slug, size); toast(`${p.name}, size ${size}, added to your bag`); openSheet('bag'); });
    const nb = $('#rec-notify'); if (nb) nb.addEventListener('click', () => openSheet('notify', { code: p.code, size }));
    $('[data-fit]').addEventListener('click', e => { e.preventDefault(); const f = $('#fit'); f.open = true; f.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); });
    const gal = $('#gallery');
    gal.addEventListener('click', e => { const f = e.target.closest('[data-zoom]'); if (f) openLightbox(slug, +f.dataset.zoom); });
    gal.addEventListener('scroll', () => { const i = Math.round(gal.scrollLeft / gal.clientWidth); $('#gal-idx').textContent = `${i + 1} / 4`; $$('.rec__count i b').forEach((b, k) => b.classList.toggle('on', k === i)); }, { passive: true });
  }

  /* ---------- lightbox ---------- */
  const SHOTS = [['back', 'Back'], ['front', 'Front'], ['closeup', 'Artwork close-up'], ['fabric', 'Print and fabric close-up']];
  let lb = null;
  function openLightbox(slug, i) {
    lb = { slug, i };
    const show = () => {
      const [kind, name] = SHOTS[lb.i], st = $('#lightbox-stage');
      $('#lightbox').classList.remove('is-zoomed');
      st.innerHTML = `<div>${shotDiv(kind, slug)}</div>`; paint($('.art', st));
      $('#lightbox-count').textContent = `${lb.i + 1} / ${SHOTS.length} · ${name}`;
    };
    lb.show = show; show(); openSheet('lightbox');
  }
  $('#lightbox-prev').addEventListener('click', () => { lb.i = (lb.i + SHOTS.length - 1) % SHOTS.length; lb.show(); });
  $('#lightbox-next').addEventListener('click', () => { lb.i = (lb.i + 1) % SHOTS.length; lb.show(); });
  $('#lightbox-stage').addEventListener('click', e => { const inner = $('#lightbox-stage > div'); if (!inner) return; const r = inner.getBoundingClientRect(); inner.style.setProperty('--ox', ((e.clientX - r.left) / r.width * 100) + '%'); inner.style.setProperty('--oy', ((e.clientY - r.top) / r.height * 100) + '%'); $('#lightbox').classList.toggle('is-zoomed'); });

  /* ---------- bag (hidden until the store opens) ---------- */
  let bag = OPEN ? store.get('vg-bag', []).filter(i => P[i.slug] && P[i.slug].price != null) : [];
  const bagCount = () => bag.reduce((a, i) => a + i.qty, 0);
  function addToBag(slug, size) { const f = bag.find(i => i.slug === slug && i.size === size); f ? f.qty = Math.min(f.qty + 1, 3) : bag.push({ slug, size, qty: 1 }); saveBag(); }
  function saveBag() { store.set('vg-bag', bag); updateBag(); }
  function updateBag() {
    const n = bagCount();
    $$('.bag-count').forEach(e => e.textContent = n);
    $$('[data-open="bag"]').forEach(b => { b.hidden = !OPEN; b.setAttribute('aria-label', `Bag, ${n} item${n === 1 ? '' : 's'}`); });
    if (!$('#bag').hidden) renderBag();
  }
  function renderBag(note = '') {
    const items = $('#bag-items'), foot = $('#bag-foot');
    if (!bag.length) { items.innerHTML = `<p class="body">Your bag is empty.</p><p style="margin-top:20px"><a class="btn" href="#/shop">View Drop ${D.drop.code}</a></p>`; foot.innerHTML = ''; return; }
    items.innerHTML = bag.map((i, k) => { const p = P[i.slug]; return `<div class="bitem"><div class="bitem__img">${shotDiv('back', p.slug)}</div><div><h3>${esc(p.name)}</h3><div class="bitem__meta">${p.code} · Size ${esc(i.size)}</div><div class="bitem__row"><div class="qty" role="group" aria-label="Quantity"><button type="button" data-qty="${k}|-1" aria-label="Decrease quantity">−</button><span>${i.qty}</span><button type="button" data-qty="${k}|1" aria-label="Increase quantity">+</button></div><span>${money(p.price * i.qty)}</span></div><button class="bitem__remove" type="button" data-remove="${k}">Remove</button></div></div>`; }).join('');
    $$('.art', items).forEach(paint);
    const total = bag.reduce((a, i) => a + i.qty * P[i.slug].price, 0);
    foot.innerHTML = `<div class="bag__line"><span>Subtotal</span><span>${money(total)}</span></div><p class="bag__note">Shipping calculated at checkout.</p><div id="bag-note">${note}</div><button class="btn btn--solid btn--block" type="button" id="checkout">Check out</button>`;
  }
  async function checkout() {
    const note = $('#bag-note');
    if (!CFG.store.checkoutEndpoint) { note.innerHTML = `<div class="notice"><b>Checkout isn't connected yet</b>No order was placed and nothing was charged.</div>`; return; }
    try {
      const res = await fetch(CFG.store.checkoutEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currency: D.currency, items: bag.map(i => ({ sku: `${P[i.slug].code}-${i.size}`, slug: i.slug, size: i.size, qty: i.qty })) }) });
      const data = res.ok ? await res.json() : null; if (!data || !data.url) throw 0; location.href = data.url;
    } catch (e) { note.innerHTML = `<div class="notice"><b>Checkout unavailable</b>We couldn't reach checkout. Nothing was charged. Try again in a moment.</div>`; }
  }

  /* ---------- waitlist ---------- */
  async function submitWaitlist(e) {
    e.preventDefault();
    const f = e.target, msg = $('.form__msg', f), email = f.email.value.trim(), phone = f.phone.value.trim(), sms = f.sms.checked;
    const pieces = $$('input[name="pieces"]:checked', f).map(i => i.value);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.innerHTML = `<div class="notice"><b>Check your email</b>Enter an email address like name@example.com.</div>`; f.email.focus(); return; }
    if (sms && !phone) { msg.innerHTML = `<div class="notice"><b>Add a phone number</b>Add your number to get a text, or untick the text option.</div>`; f.phone.focus(); return; }
    if (phone && !sms) { msg.innerHTML = `<div class="notice"><b>Tick the text option</b>To get a text, tick the box to agree to texts. Or clear the phone number.</div>`; f.sms.focus(); return; }
    if (!CFG.waitlist.endpoint) { msg.innerHTML = `<div class="notice"><b>Sign-up isn't connected yet</b>Nothing was stored or sent. The list opens soon.</div>`; return; }
    const btn = $('button[type="submit"]', f); btn.disabled = true;
    try {
      const res = await fetch(CFG.waitlist.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, phone: phone || null, smsConsent: sms, pieces, size: f.size ? f.size.value : null }) });
      if (!res.ok) throw 0;
      msg.innerHTML = `<div class="notice notice--ok"><b>You're on the list</b>We'll email you before pre-orders open on ${esc(D.drop.launchLabel)}.</div>`; f.reset();
    } catch (err) { msg.innerHTML = `<div class="notice"><b>Couldn't sign you up</b>The list didn't respond. Try again in a moment.</div>`; }
    btn.disabled = false;
  }

  /* =======================================================================
     OVERLAYS
     ======================================================================= */
  let openId = null, lastFocus = null;
  function openSheet(id, pre) {
    if (openId && openId !== id) closeSheet(true);
    const el = $('#' + id); if (!el) return;
    if (!openId) lastFocus = document.activeElement;
    openId = id; el.hidden = false; document.body.classList.add('lock');
    $$(`[data-open="${id}"]`).forEach(b => b.setAttribute('aria-expanded', 'true'));
    if (id === 'notify') { $('#notify-body').innerHTML = `<p class="body" style="margin-bottom:22px">Drop ${D.drop.code} pre-orders open ${esc(D.drop.launchLabel)}. Join the list and we'll tell you first.</p>${waitlistForm('sheet', pre || {})}`; $$('[data-waitlist]', el).forEach(f => f.addEventListener('submit', submitWaitlist)); }
    if (id === 'bag') renderBag();
    const f = id === 'notify' ? $('#sheet-email') : el.querySelector('a[href], button:not([disabled]), input'); setTimeout(() => f && f.focus(), 30);
  }
  function closeSheet(silent) {
    if (!openId) return; $('#' + openId).hidden = true;
    $$(`[data-open="${openId}"]`).forEach(b => b.setAttribute('aria-expanded', 'false'));
    openId = null; document.body.classList.remove('lock');
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function closeAll() { closeSheet(true); }

  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); const id = o.dataset.open; openId === id ? closeSheet() : openSheet(id); return; }
    const c = e.target.closest('[data-close]'); if (c) { e.preventDefault(); closeSheet(); return; }
    const q = e.target.closest('[data-qty]'); if (q) { const [k, d] = q.dataset.qty.split('|').map(Number); bag[k].qty = clamp(bag[k].qty + d, 1, 3); saveBag(); return; }
    const rm = e.target.closest('[data-remove]'); if (rm) { bag.splice(+rm.dataset.remove, 1); saveBag(); return; }
    if (e.target.closest('#checkout')) { checkout(); return; }
    const a = e.target.closest('a[href^="#/"]'); if (a && openId) closeSheet(true);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openId) { closeSheet(); return; }
    if (e.key === 'Tab') {
      const box = openId ? $('#' + openId) : (!html.classList.contains('entered') ? $('#gate') : null); if (!box) return;
      const f = $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), summary', box).filter(x => x.offsetParent !== null);
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    if (lb && openId === 'lightbox') { if (e.key === 'ArrowRight') $('#lightbox-next').click(); if (e.key === 'ArrowLeft') $('#lightbox-prev').click(); }
  });

  let tT; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('is-on'); clearTimeout(tT); tT = setTimeout(() => el.classList.remove('is-on'), 2600); }

  /* =======================================================================
     HOLD TO ENTER — the screen darkens, a faint eye appears, the archive opens.
     ======================================================================= */
  function gate() {
    const g = $('#gate'), hold = $('#gate-hold');
    const done = () => { html.classList.add('entered'); document.body.classList.remove('lock'); enteredResolve(); };
    $('#gate-eye').innerHTML = A.mark();
    if (html.classList.contains('entered')) { g.hidden = true; done(); return; }
    document.body.classList.add('lock');
    setTimeout(() => { g.classList.add('is-ready'); hold.focus({ preventScroll: true }); }, reduced ? 0 : 400);
    const HOLD = 1100; let p = 0, holding = false, raf = null, last = 0, opened = false;
    const open = () => {
      if (opened) return; opened = true; cancelAnimationFrame(raf);
      g.style.setProperty('--p', 1); g.classList.add('is-open');
      try { sessionStorage.setItem('vg-entered', '1'); } catch (e) { }
      setTimeout(() => { g.classList.add('is-gone'); done(); }, reduced ? 0 : 950);
      setTimeout(() => { g.hidden = true; }, reduced ? 20 : 1900);
    };
    const tick = t => {
      const dt = t - last; last = t;
      p = holding ? Math.min(1, p + dt / HOLD) : Math.max(0, p - dt / 450);
      g.style.setProperty('--p', p.toFixed(3));
      if (p >= 1) return open();
      raf = (holding || p > 0) ? requestAnimationFrame(tick) : null;
    };
    const start = () => { if (reduced) return open(); holding = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const stop = () => { holding = false; if (!raf && p > 0) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    hold.addEventListener('pointerdown', e => { e.preventDefault(); try { hold.setPointerCapture(e.pointerId); } catch (x) { } start(); });
    ['pointerup', 'pointercancel'].forEach(ev => hold.addEventListener(ev, stop));
    hold.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(); } });
    hold.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') stop(); });
    hold.addEventListener('click', e => e.preventDefault());
    hold.addEventListener('contextmenu', e => e.preventDefault());
    $('#gate-skip').addEventListener('click', open);
    g.addEventListener('keydown', e => { if (e.key === 'Escape') open(); });
  }

  /* ---------- boot ---------- */
  $('.hdr__logo').innerHTML = wordmark();
  updateBag();
  gate();
  addEventListener('hashchange', route);
  route();
})();
