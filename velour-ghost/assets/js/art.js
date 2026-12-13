/* =========================================================================
   VELOUR GHOST — ART ENGINE
   Every image on this site is drawn here as original engraved SVG artwork.
   No stock photography. Each piece is seeded, so it renders identically
   every time. Swap in real photography per product via catalog.js `images`.
   ========================================================================= */
(function () {
  'use strict';

  const BONE = '#E6DCC6', BLACK = '#101010', WASH = '#151414', RED = '#7F0E12', GREEN = '#3CFF7C';

  const PALETTES = {
    dark:  { bg: BLACK, fill: BLACK, ink: BONE, red: RED, green: GREEN, glow: true },
    wash:  { bg: WASH, fill: WASH, ink: BONE, red: RED, green: GREEN, glow: true },
    paper: { bg: BONE, fill: BONE, ink: '#17110f', red: RED, green: '#1f7a43', glow: false }
  };

  let UID = 0;
  const n = v => Math.round(v * 10) / 10;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function seedOf(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  /* ---------- primitives ---------- */
  const L = (x1, y1, x2, y2, a = '') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ${a}/>`;
  const P = (d, a = '') => `<path d="${d}" ${a}/>`;
  const C = (cx, cy, r, a = '') => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" ${a}/>`;
  const E = (cx, cy, rx, ry, a = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" ${a}/>`;
  const T = (x, y, s, a = '') => `<text x="${n(x)}" y="${n(y)}" ${a}>${esc(s)}</text>`;
  const MONO = `font-family="'Instrument Sans',Arial,sans-serif"`;
  const GROT = `font-family="Archivo,'Arial Narrow',sans-serif"`;

  function poly(pts, close = true) { return 'M' + pts.map(q => n(q[0]) + ' ' + n(q[1])).join('L') + (close ? 'Z' : ''); }
  function smooth(pts, closed = false, t = 1) {
    const N = pts.length; if (N < 2) return '';
    const get = i => closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))];
    let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
    const end = closed ? N : N - 1;
    for (let i = 0; i < end; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      d += `C${n(p1[0] + (p2[0] - p0[0]) / 6 * t)} ${n(p1[1] + (p2[1] - p0[1]) / 6 * t)} ${n(p2[0] - (p3[0] - p1[0]) / 6 * t)} ${n(p2[1] - (p3[1] - p1[1]) / 6 * t)} ${n(p2[0])} ${n(p2[1])}`;
    }
    return d + (closed ? 'Z' : '');
  }
  function mirror(right, cx = 400) { return right.concat(right.slice(1, -1).reverse().map(([x, y]) => [2 * cx - x, y])); }
  function scaleAbout(pts, cx, cy, s, sy = s) { return pts.map(([x, y]) => [cx + (x - cx) * s, cy + (y - cy) * sy]); }
  function contours(pts, cx, cy, count, minS, attr, sy) {
    let o = '';
    for (let i = 1; i < count; i++) {
      const s = 1 - (1 - minS) * i / (count - 1);
      o += P(smooth(scaleAbout(pts, cx, cy, s, sy ? 1 - (1 - sy) * i / (count - 1) : s), true), attr);
    }
    return o;
  }
  function blob(cx, cy, r0, k, r, amp = .22) {
    const pts = []; const ph = r() * 6;
    for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2; const rr = r0 * (1 + Math.sin(a * 3 + ph) * amp * .5 + (r() - .5) * amp); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    return pts;
  }
  function branch(r, x, y, ang, len, depth, w, attr, out) {
    if (depth <= 0 || len < 3) return;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const mx = (x + x2) / 2 + (r() - .5) * len * .3, my = (y + y2) / 2 + (r() - .5) * len * .3;
    out.push(`<path d="M${n(x)} ${n(y)}Q${n(mx)} ${n(my)} ${n(x2)} ${n(y2)}" stroke-width="${n(Math.max(.35, w))}" ${attr}/>`);
    const k = r() < .8 ? 2 : 3;
    for (let i = 0; i < k; i++) branch(r, x2, y2, ang + (i - (k - 1) / 2) * (.35 + r() * .45) + (r() - .5) * .3, len * (.62 + r() * .2), depth - 1, w * .68, attr, out);
  }
  const pupil = (x, y, rx, ry, pal, extra = '') =>
    `<g class="vg-eye" ${pal.glow ? `filter="url(#__P__glow)"` : ''}>${E(x, y, rx, ry, `fill="${pal.green}" ${extra}`)}</g>`;

  function defs(p, pal) {
    const bg = pal.bg || pal.fill || BLACK;
    return `<filter id="${p}rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.4"/></filter>
<filter id="${p}glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="${p}red" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="0 0 0 0 .545  0 0 0 0 .063  0 0 0 0 .094  0 0 0 .55 0"/></filter>
<filter id="${p}xerox" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.35" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
<pattern id="${p}h1" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="5" stroke="${pal.ink}" stroke-width=".8"/></pattern>
<pattern id="${p}h2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-50)"><line x1="0" y1="0" x2="0" y2="4" stroke="${pal.ink}" stroke-width=".7"/></pattern>
<pattern id="${p}hb" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><line x1="0" y1="0" x2="0" y2="5" stroke="${bg}" stroke-width="1.6"/></pattern>
<pattern id="${p}dot" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="3.5" cy="3.5" r="1.4" fill="${pal.ink}"/></pattern>
<pattern id="${p}grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${pal.ink}" stroke-width=".5"/></pattern>
<radialGradient id="${p}spot" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="${pal.ink}" stop-opacity=".07"/><stop offset="1" stop-color="${pal.ink}" stop-opacity="0"/></radialGradient>
<radialGradient id="${p}vig" cx="50%" cy="45%" r="75%"><stop offset=".62" stop-color="${bg}" stop-opacity="0"/><stop offset="1" stop-color="${bg}" stop-opacity=".95"/></radialGradient>
<linearGradient id="${p}fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stop-color="${bg}" stop-opacity="0"/><stop offset="1" stop-color="${bg}" stop-opacity="1"/></linearGradient>
<radialGradient id="${p}gl" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${pal.green}" stop-opacity=".55"/><stop offset="1" stop-color="${pal.green}" stop-opacity="0"/></radialGradient>`;
  }

  /* =======================================================================
     CHAPTER I — THE CREATURES
     ======================================================================= */
  const ART = {};

  ART.coil = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill, cx = 400, cy = 520; let s = '';
    if (pal.bg) s += C(cx, cy, 420, `fill="url(#${p}spot)"`);
    for (let i = 0; i < 7; i++) s += C(cx, cy, 392 - i * 7, `fill="none" stroke="${I}" stroke-width=".6" opacity="${n(.08 + i * .03)}" ${i % 2 ? 'stroke-dasharray="2 5"' : ''}`);
    const K = 440, turns = 4.3, a0 = .3;
    const pt = t => { const a = a0 + t * turns * Math.PI * 2, rad = 40 + t * 292; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, a]; };
    const inner = [], outer = [];
    for (let k = 0; k <= K; k++) {
      const t = k / K, [x, y, a] = pt(t), th = 6 + t * 56;
      const ix = x - Math.cos(a) * th / 2, iy = y - Math.sin(a) * th / 2, ox = x + Math.cos(a) * th / 2, oy = y + Math.sin(a) * th / 2;
      inner.push([ix, iy]); outer.push([ox, oy]);
    }
    s += P(poly(outer.concat(inner.slice().reverse())), `fill="${F}"`);
    for (let k = 0; k <= K; k += 1) {
      const band = (k % 36) < 3 && k > 40;
      s += L(inner[k][0], inner[k][1], outer[k][0], outer[k][1], `stroke="${band ? pal.red : I}" stroke-width="${band ? 1.6 : .7}" opacity="${band ? .95 : n(.35 + (k % 2) * .4)}"`);
      if (k % 7 === 0 && k > 20) { const [ox, oy] = outer[k]; const a = pt(k / K)[2]; s += C(ox + Math.cos(a) * 6, oy + Math.sin(a) * 6, 1.8 + (k / K) * 1.6, `fill="${I}" opacity=".85"`); }
    }
    s += P(poly(outer, false), `fill="none" stroke="${I}" stroke-width="1.6"`) + P(poly(inner, false), `fill="none" stroke="${I}" stroke-width="1.2"`);
    // head
    const [hx, hy] = pt(1), [px, py] = pt(.985); const deg = Math.atan2(hy - py, hx - px) * 180 / Math.PI;
    const head = [[-10, -34], [50, -36], [104, -20], [132, 0], [104, 20], [50, 36], [-10, 34]];
    let h = P(smooth(head, true), `fill="${F}" stroke="${I}" stroke-width="2"`);
    h += contours(head, 50, 0, 8, .25, `fill="none" stroke="${I}" stroke-width=".6" opacity=".5"`);
    h += P(`M132 0L178 0M178 0L196 -12M178 0L196 12`, `stroke="${pal.red}" stroke-width="2.2" fill="none" stroke-linecap="round"`);
    h += `<g transform="rotate(90 78 -16)">${pupil(78, -16, 2.2, 9, pal)}</g><g transform="rotate(90 78 16)">${pupil(78, 16, 2.2, 9, pal)}</g>`;
    s += `<g transform="translate(${n(hx)} ${n(hy)}) rotate(${n(deg - 6)})">${h}</g>`;
    s += C(cx, cy, 22, `fill="${F}" stroke="${I}" stroke-width="1"`) + C(cx, cy, 4, `fill="${pal.red}"`);
    return s;
  };

  ART.leopard = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    if (pal.bg) s += E(400, 470, 380, 440, `fill="url(#${p}spot)"`);
    // whiskers (behind)
    [-1, 1].forEach(sd => { for (let k = 0; k < 8; k++) { const y0 = 600 + k * 6, x0 = 400 + sd * 50; s += P(`M${x0} ${y0}Q${400 + sd * 220} ${y0 - 40 + k * 16} ${400 + sd * 420} ${y0 - 120 + k * 44}`, `fill="none" stroke="${I}" stroke-width=".7" opacity="${n(.35 + r() * .4)}"`); } });
    // ears
    [-1, 1].forEach(sd => {
      const ear = [[520, 252], [548, 160], [606, 132], [640, 196], [610, 288]].map(([x, y]) => [400 + sd * (x - 400), y]);
      s += P(smooth(ear, true), `fill="${F}" stroke="${I}" stroke-width="1.8"`);
      s += P(smooth(scaleAbout(ear, 400 + sd * 182, 215, .58), true), `fill="url(#${p}h1)" stroke="${I}" stroke-width=".8" opacity=".8"`);
    });
    const head = mirror([[400, 214], [484, 220], [562, 258], [616, 338], [634, 440], [616, 542], [562, 632], [490, 696], [400, 724]]);
    const hd = smooth(head, true);
    s += `<clipPath id="${p}hc"><path d="${hd}"/></clipPath>` + P(hd, `fill="${F}" stroke="${I}" stroke-width="2.2"`);
    let inner = '';
    // shadow hatching
    inner += `<rect x="150" y="200" width="200" height="540" fill="url(#${p}h2)" opacity=".28"/>`;
    // fur strokes
    for (let i = 0; i < 360; i++) {
      const a = r() * Math.PI * 2, k = .78 + r() * .24, x = 400 + Math.cos(a) * 230 * k, y = 468 + Math.sin(a) * 256 * k, l = 8 + r() * 12;
      inner += L(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, `stroke="${I}" stroke-width=".6" opacity="${n(.25 + r() * .45)}"`);
    }
    // rosettes
    let placed = 0, tries = 0; const pts = [];
    while (placed < 64 && tries++ < 2000) {
      const x = 180 + r() * 440, y = 230 + r() * 480;
      if (((x - 400) / 225) ** 2 + ((y - 468) / 252) ** 2 > .92) continue;
      if (Math.abs(x - 400) < 92 && y > 380 && y < 680) continue;
      if (Math.abs(x - 400) < 26 && y < 380) continue;
      const rr = 8 + r() * 12;
      if (pts.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + rr + 8)) continue;
      pts.push([x, y, rr]); placed++;
      const col = r() < .05 ? pal.red : I;
      for (let j = 0; j < 4; j++) {
        const a1 = j * Math.PI / 2 + r() * .6, a2 = a1 + .85 + r() * .3;
        inner += P(`M${n(x + Math.cos(a1) * rr)} ${n(y + Math.sin(a1) * rr)}A${n(rr)} ${n(rr)} 0 0 1 ${n(x + Math.cos(a2) * rr)} ${n(y + Math.sin(a2) * rr)}`, `fill="none" stroke="${col}" stroke-width="${n(2.4 + r() * 1.6)}" stroke-linecap="round"`);
      }
      inner += C(x, y, rr * .35, `fill="${I}" opacity=".18"`);
    }
    s += `<g clip-path="url(#${p}hc)">${inner}</g>`;
    // tear lines
    [-1, 1].forEach(sd => s += P(`M${400 + sd * 50} 430Q${400 + sd * 56} 520 ${400 + sd * 40} 610`, `fill="none" stroke="${I}" stroke-width="2"`));
    // eyes
    [-1, 1].forEach(sd => {
      const x = 400 + sd * 78;
      s += P(`M${x - 42 * sd} 430Q${x} 394 ${x + 40 * sd} 416Q${x} 446 ${x - 42 * sd} 430Z`, `fill="${pal.green}" opacity="${pal.glow ? .85 : .5}" stroke="${I}" stroke-width="1.6"`);
      s += E(x, 422, 3.4, 14, `fill="${BLACK}"`);
    });
    // sewn third eye
    s += P(`M400 288Q416 322 400 356Q384 322 400 288Z`, `fill="${F}" stroke="${I}" stroke-width="1.3"`) + L(400, 292, 400, 352, `stroke="${pal.red}" stroke-width="1.8"`);
    for (let k = 0; k < 6; k++) s += L(392, 298 + k * 10, 408, 302 + k * 10, `stroke="${I}" stroke-width="1.2"`);
    // muzzle
    s += P(`M366 540L434 540L400 578Z`, `fill="${I}" opacity=".85"`) + L(400, 578, 400, 610, `stroke="${I}" stroke-width="1.6"`);
    s += P(`M338 622Q370 646 400 610Q430 646 462 622`, `fill="none" stroke="${I}" stroke-width="1.6"`);
    [-1, 1].forEach(sd => { for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) s += C(400 + sd * (36 + b * 11), 586 + a * 10 + b * 2, 1.5, `fill="${I}" opacity=".8"`); });
    return s;
  };

  ART.lagoon = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill, H = 560; let s = '';
    for (let i = 0; i < 46; i++) { const y = r() * H; s += L(0, y, 800, y, `stroke="${I}" stroke-width="${n(.3 + r() * .6)}" opacity="${n(.03 + r() * .1)}"`); }
    s += C(612, 170, 66, `fill="${I}" opacity=".12"`) + C(612, 170, 66, `fill="url(#${p}dot)" opacity=".55"`) + C(612, 170, 66, `fill="none" stroke="${I}" stroke-width=".8" opacity=".6"`);
    // distant humps
    [[80, 26], [128, 18], [166, 12], [196, 8]].forEach(([x, rr]) => s += P(`M${x - rr} ${H}A${rr} ${rr * .9} 0 0 1 ${x + rr} ${H}`, `fill="${F}" stroke="${I}" stroke-width="1"`));
    // mangrove roots
    for (let i = 0; i < 9; i++) { const y0 = 250 + i * 26 + r() * 10, x1 = 20 + r() * 120; s += P(`M-10 ${n(y0)}C${n(40 + r() * 40)} ${n(y0 + 20)} ${n(x1 + 20)} ${n(H - 120)} ${n(x1)} ${H}`, `fill="none" stroke="${I}" stroke-width="${n(.8 + r() * 1.4)}" opacity="${n(.35 + r() * .4)}"`); }
    // skull
    const upper = [[140, 476], [232, 444], [332, 414], [432, 382], [502, 350], [566, 342], [618, 368], [648, 420], [658, 476], [652, H]];
    const jaw = [[652, H], [600, 520], [520, 478], [400, 482], [280, 480], [170, 488]];
    const shape = upper.concat(jaw.slice(1));
    const sd = smooth(shape, true);
    s += `<clipPath id="${p}lc"><path d="${sd}"/></clipPath>` + P(sd, `fill="${F}" stroke="${I}" stroke-width="2"`);
    s += `<g clip-path="url(#${p}lc)">` + contours(shape, 540, 430, 11, .15, `fill="none" stroke="${I}" stroke-width=".6" opacity=".45"`) + `<rect x="420" y="330" width="260" height="240" fill="url(#${p}h1)" opacity=".3"/></g>`;
    for (let x = 176; x < 520; x += 12 + r() * 6) { const y = 484 - (x - 170) * .004; s += P(`M${n(x)} ${n(y)}L${n(x + 3)} ${n(y + 18 + r() * 14)}L${n(x + 6)} ${n(y)}`, `fill="${I}" opacity=".9"`); }
    const low = [[168, 506], [300, 514], [430, 528], [560, 556], [580, H]];
    s += P(smooth(low, false) + `L168 ${H}Z`, `fill="${F}" stroke="${I}" stroke-width="1.6"`);
    for (let x = 186; x < 540; x += 13 + r() * 6) { const y = 508 + (x - 168) * .1; s += P(`M${n(x)} ${n(y)}L${n(x + 3)} ${n(y - 14 - r() * 10)}L${n(x + 6)} ${n(y)}`, `fill="${I}" opacity=".85"`); }
    // ridge plates
    for (let k = 0; k < 9; k++) { const x = 380 + k * 30, y = 395 - k * 6 + (k > 5 ? (k - 5) * 14 : 0); s += P(`M${x} ${y}l10 -20l10 20`, `fill="${F}" stroke="${I}" stroke-width="1.1"`); }
    s += C(552, 404, 24, `fill="${BLACK}" stroke="${I}" stroke-width="1.6"`) + C(552, 404, 30, `fill="none" stroke="${I}" stroke-width=".7" opacity=".6"`);
    s += pupil(552, 404, 2.6, 11, pal);
    // waterline
    s += L(0, H, 800, H, `stroke="${I}" stroke-width="1.2" opacity=".8"`);
    // reflection + water
    for (let y = H + 6; y < 1000; y += 5 + (y - H) * .012) {
      const k = (y - H) / 440, ym = H - (y - H) * 1.05;
      let x = -20 - r() * 40;
      while (x < 820) {
        const len = 6 + r() * 40 * (1 + k);
        const inSkull = ym > 340 && x > 150 + (H - ym) * .2 && x < 655;
        const op = inSkull ? .55 - k * .35 : .05 + r() * .12 * (1 - k);
        if (r() < (inSkull ? .85 : .5)) s += L(x, y, x + len, y, `stroke="${I}" stroke-width="${n(.6 + r() * .8)}" opacity="${n(Math.max(.03, op))}"`);
        x += len + 4 + r() * 18 * (1 + k);
      }
      if (Math.abs(ym - 404) < 6) s += L(540 + (r() - .5) * 10, y, 566, y, `stroke="${pal.green}" stroke-width="2" opacity=".8"`);
    }
    s += `<rect x="0" y="${H - 30}" width="800" height="60" fill="${pal.bg || F}" opacity=".18"/>`;
    return s;
  };

  ART.zuma = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    for (let i = 0; i < 90; i++) s += C(r() * 800, r() * 420, r() * 1.1 + .2, `fill="${I}" opacity="${n(r() * .7)}"`);
    const yTop = x => 1000 - 830 * Math.sqrt(Math.max(0, 1 - ((x - 400) / 360) ** 2));
    const dome = `M40 1000A360 830 0 0 1 760 1000Z`;
    s += `<clipPath id="${p}zc"><path d="${dome}"/></clipPath>` + P(dome, `fill="${pal.bg ? WASH : F}" stroke="${I}" stroke-width="1.6"`);
    let g = '';
    for (let i = 0; i < 110; i++) {
      const x0 = 44 + i * 6.5 + (r() - .5) * 4, y0 = yTop(x0) + 4 + r() * 40, x1 = x0 + (x0 - 400) * .12;
      g += P(`M${n(x0)} ${n(y0)}Q${n(x0 + (r() - .5) * 18)} ${n((y0 + 1000) / 2)} ${n(x1)} 1000`, `fill="none" stroke="${I}" stroke-width="${n(.4 + r() * .9)}" opacity="${n(.12 + r() * .45)}" stroke-dasharray="${n(20 + r() * 120)} ${n(4 + r() * 30)}"`);
    }
    for (let i = 0; i < 14; i++) { const x0 = 100 + r() * 600, y0 = yTop(x0) + 20 + r() * 80; g += P(`M${n(x0)} ${n(y0)}Q${n(x0 + (r() - .5) * 20)} ${n(y0 + 200)} ${n(x0 + (x0 - 400) * .1)} ${n(y0 + 300 + r() * 300)}`, `fill="none" stroke="${BLACK}" stroke-width="${n(5 + r() * 12)}" opacity=".45" stroke-linecap="round"`); }
    g += `<rect x="40" y="170" width="360" height="830" fill="url(#${p}h2)" opacity=".18"/>`;
    // face
    g += P(`M290 470Q330 440 380 462M420 462Q470 440 510 470`, `fill="none" stroke="${I}" stroke-width="2.4"`);
    [330, 470].forEach(x => { g += E(x, 506, 56, 30, `fill="${BLACK}" opacity=".8"`) + E(x, 506, 56, 30, `fill="url(#${p}h1)" opacity=".5"`) + E(x, 506, 56, 30, `fill="none" stroke="${I}" stroke-width=".8" opacity=".6"`); });
    g += P(`M400 470L396 600Q384 640 372 646M400 600Q412 640 428 646`, `fill="none" stroke="${I}" stroke-width="1.8"`);
    const crack = [[318, 712]]; for (let x = 330; x <= 482; x += 12) crack.push([x, 712 + (r() - .5) * 12]);
    g += P(poly(crack, false), `fill="none" stroke="${I}" stroke-width="2"`) + P(poly(crack.map(([x, y]) => [x, y + 5]), false), `fill="none" stroke="${pal.red}" stroke-width="1.2" opacity=".9"`);
    s += `<g clip-path="url(#${p}zc)">${g}</g>`;
    s += pupil(330, 508, 2.2, 3.2, pal) + pupil(470, 508, 2.2, 3.2, pal);
    s += L(0, 952, 800, 952, `stroke="${pal.red}" stroke-width="1.4"`);
    // figure for scale
    s += `<g transform="translate(600 925)" fill="${I}">${C(0, 0, 3.4)}<path d="M-3 5L3 5L4 22L1.5 22L0 34L-1.5 22L-4 22Z"/></g>`;
    s += T(612, 912, '1.7 M', `${MONO} font-size="9" fill="${I}" opacity=".7"`) + L(606, 925, 606, 959, `stroke="${I}" stroke-width=".5" opacity=".6"`);
    return s;
  };

  ART.rider = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    s += `<clipPath id="${p}mc">${C(420, 420, 300)}</clipPath>`;
    s += C(420, 420, 300, `fill="${I}" opacity="${pal.bg ? .92 : .2}"`);
    s += `<g clip-path="url(#${p}mc)">${C(470, 380, 300, `fill="url(#${p}hb)" opacity=".7"`)}${C(520, 350, 300, `fill="url(#${p}hb)" opacity=".8"`)}</g>`;
    for (let i = 0; i < 40; i++) s += C(r() * 800, r() * 1000, r() * 1 + .3, `fill="${I}" opacity="${n(r() * .5)}"`);
    const S = `fill="${F}" stroke="${I}" stroke-width="1.3"`;
    const leg = (pts) => P(poly(pts, false), `fill="none" stroke="${I}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"`) + P(poly(pts, false), `fill="none" stroke="${F}" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round"`);
    s += leg([[300, 640], [282, 760], [300, 900], [286, 912]]) + leg([[345, 650], [350, 770], [338, 905], [326, 914]]);
    s += leg([[540, 640], [574, 750], [548, 900], [536, 912]]) + leg([[505, 650], [520, 770], [502, 905], [490, 914]]);
    // tail
    for (let i = 0; i < 26; i++) s += P(`M590 585Q${n(640 + r() * 30)} ${n(660 + r() * 40)} ${n(612 + r() * 60)} ${n(770 + r() * 70)}`, `fill="none" stroke="${I}" stroke-width=".7" opacity="${n(.4 + r() * .5)}"`);
    const body = [[262, 560], [330, 528], [470, 522], [560, 540], [604, 596], [584, 652], [470, 672], [330, 664], [262, 640], [244, 600]];
    const bd = smooth(body, true);
    s += `<clipPath id="${p}bc"><path d="${bd}"/></clipPath>` + P(bd, S);
    let q = ''; for (let k = -10; k < 30; k++) { q += L(200 + k * 22, 500, 380 + k * 22, 700, `stroke="${I}" stroke-width=".7" opacity=".55"`) + L(380 + k * 22, 500, 200 + k * 22, 700, `stroke="${I}" stroke-width=".7" opacity=".55"`); }
    s += `<g clip-path="url(#${p}bc)">${q}</g>`;
    for (let x = 270; x < 590; x += 7) { const y = 652 + Math.sin((x - 270) / 320 * Math.PI) * 18; s += L(x, y, x + (r() - .5) * 3, y + 22 + r() * 8, `stroke="${I}" stroke-width=".8" opacity=".8"`); if (x % 49 < 7) s += C(x, y + 34, 3, `fill="${pal.red}"`); }
    // neck & head
    const neck = [[250, 604], [236, 520], [214, 440], [186, 380], [160, 356], [128, 392], [92, 440], [86, 462], [104, 470], [150, 458], [180, 470], [212, 540], [292, 566]];
    s += P(smooth(neck, true), S);
    s += P(smooth([[150, 362], [132, 330], [146, 300], [164, 346]], true), S);
    s += P(`M140 388Q130 420 98 452`, `fill="none" stroke="${I}" stroke-width=".8" opacity=".7"`);
    s += pupil(138, 398, 2, 6, pal, 'transform="rotate(30 138 398)"');
    for (let i = 0; i < 18; i++) s += P(`M${n(196 + i * 3)} ${n(380 + i * 9)}q${n(16 + r() * 10)} 4 ${n(22 + r() * 16)} 16`, `fill="none" stroke="${I}" stroke-width=".8" opacity=".7"`);
    // rider
    s += P(smooth([[402, 382], [470, 380], [500, 470], [528, 610], [440, 622], [356, 604], [380, 470]], true), S);
    for (let k = 0; k < 7; k++) s += P(`M${410 + k * 12} 400Q${400 + k * 16} 500 ${380 + k * 22} 612`, `fill="none" stroke="${I}" stroke-width=".7" opacity=".6"`);
    s += E(436, 352, 20, 24, S);
    for (let k = 0; k < 9; k++) s += E(436 + k * 1.4, 330 - k * 15, 26 - k * 1.8, 10, S);
    for (let i = 0; i < 14; i++) s += P(`M${448} ${200}Q${n(500 + i * 6)} ${n(170 + i * 4)} ${n(540 + i * 9)} ${n(220 + i * 8 + r() * 20)}`, `fill="none" stroke="${pal.red}" stroke-width="1" opacity="${n(.5 + r() * .5)}"`);
    s += pupil(428, 352, 6, 1.6, pal);
    s += L(330, 180, 382, 880, `stroke="${I}" stroke-width="2.2"`) + P(`M331 192L392 214L333 236Z`, `fill="${pal.red}"`) + P(`M326 170L330 150L336 170Z`, `fill="${I}"`);
    s += L(0, 912, 800, 912, `stroke="${I}" stroke-width="1" opacity=".7"`);
    for (let i = 0; i < 40; i++) { const y = 915 + r() * 85; s += L(r() * 800, y, r() * 800, y, `stroke="${I}" stroke-width=".5" opacity="${n(r() * .25)}"`); }
    return s;
  };

  /* =======================================================================
     CHAPTER II — FORBIDDEN SCIENCE
     ======================================================================= */
  function tentacle(r, x, y, ang, len, w, I, F, seg = 26) {
    const pts = []; let a = ang, cx = x, cy = y; const ph = r() * 6, amp = .08 + r() * .1;
    for (let i = 0; i <= seg; i++) { pts.push([cx, cy]); a += Math.sin(i * .5 + ph) * amp; cx += Math.cos(a) * len / seg; cy += Math.sin(a) * len / seg; }
    let s = '';
    for (let k = 0; k < 4; k++) { const part = pts.slice(0, Math.round(pts.length * (1 - k * .22))); s += P(smooth(part), `fill="none" stroke="${I}" stroke-width="${n(w * (1 - k * .24) + 1.2)}" stroke-linecap="round"`) + P(smooth(part), `fill="none" stroke="${F}" stroke-width="${n(w * (1 - k * .24))}" stroke-linecap="round"`); }
    pts.forEach((q, i) => { if (i % 3 === 1 && i < seg - 2) s += C(q[0], q[1], Math.max(.8, w * .22 * (1 - i / seg)), `fill="none" stroke="${I}" stroke-width=".6"`); });
    return s;
  }

  ART.contact = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    for (let i = 0; i < 13; i++) s += C(400, 515, 40 + i * 30, `fill="none" stroke="${I}" stroke-width=".6" opacity="${n(.42 - i * .028)}" ${i % 3 === 1 ? 'stroke-dasharray="1 6"' : ''}`);
    // alien hand
    s += P(smooth(blob(400, 160, 70, 16, r, .1), true), `fill="${F}" stroke="${I}" stroke-width="1.8"`);
    s += contours(blob(400, 160, 70, 16, rng(9), .1), 400, 160, 6, .3, `fill="none" stroke="${I}" stroke-width=".5" opacity=".5"`);
    for (let f = 0; f < 6; f++) {
      let a = Math.PI / 2 + (f / 5 - .5) * 1.5, x = 400 + Math.cos(a) * 62, y = 160 + Math.sin(a) * 62;
      const pts = [[x, y]];
      for (let j = 0; j < 5; j++) { const target = Math.atan2(492 - y, 400 - x); a += (target - a) * .38; const len = 66 - j * 6; x += Math.cos(a) * len; y += Math.sin(a) * len; pts.push([x, y]); }
      s += P(poly(pts, false), `fill="none" stroke="${I}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"`) + P(poly(pts, false), `fill="none" stroke="${F}" stroke-width="6.4" stroke-linejoin="round" stroke-linecap="round"`);
      pts.slice(1, -1).forEach(q => s += C(q[0], q[1], 5, `fill="${F}" stroke="${I}" stroke-width="1"`));
      const t = pts[pts.length - 1]; s += C(t[0], t[1], 2.4, `fill="${f === 2 ? pal.red : I}"`);
    }
    // human hand
    s += P(`M386 820L386 590Q386 566 400 566Q414 566 414 590L414 740`, `fill="${F}" stroke="${I}" stroke-width="1.8"`);
    s += P(smooth([[386, 700], [340, 700], [318, 740], [320, 800], [340, 860], [380, 900], [440, 900], [470, 860], [472, 790], [460, 730], [414, 724]], false), `fill="${F}" stroke="${I}" stroke-width="1.8"`);
    [[350, 724, 760], [370, 742, 770], [410, 750, 770], [440, 742, 760]].forEach(([x, y1, y2]) => s += P(`M${x} ${y1}Q${x + 22} ${y1 + 8} ${x + 26} ${y2}`, `fill="none" stroke="${I}" stroke-width="1" opacity=".7"`));
    s += P(`M391 586Q400 580 409 586`, `fill="none" stroke="${I}" stroke-width=".8" opacity=".7"`);
    for (let k = 0; k < 20; k++) s += P(`M${300 + k * 9} 980Q${n(330 + k * 6)} 920 ${n(340 + k * 5)} ${n(890 + r() * 10)}`, `fill="none" stroke="${I}" stroke-width=".5" opacity=".35"`);
    // spark
    s += `<g ${pal.glow ? `filter="url(#${p}glow)"` : ''}>${C(400, 528, 5, `fill="${pal.green}"`)}${L(400, 500, 400, 556, `stroke="${pal.green}" stroke-width="1.2"`)}${L(372, 528, 428, 528, `stroke="${pal.green}" stroke-width="1.2"`)}</g>`;
    const tick = (x, y, sx, sy) => P(`M${x} ${y + sy * 24}V${y}H${x + sx * 24}`, `fill="none" stroke="${I}" stroke-width="1.2"`);
    s += tick(40, 40, 1, 1) + tick(760, 40, -1, 1) + tick(40, 960, 1, -1) + tick(760, 960, -1, -1);
    s += T(52, 76, 'SIGNAL 77', `${MONO} font-size="11" letter-spacing="2" fill="${I}"`) + T(52, 92, '03:17:44 — NO ORIGIN', `${MONO} font-size="9" fill="${I}" opacity=".6"`);
    s += T(748, 944, 'CONTACT / 01', `${MONO} font-size="11" letter-spacing="2" text-anchor="end" fill="${pal.red}"`);
    return s;
  };

  ART.organism = ({ p, pal, r, o }) => {
    const I = pal.ink, F = pal.fill, cx = 400, cy = 500; let s = '';
    if (pal.bg) s += C(cx, cy, 420, `fill="url(#${p}spot)"`);
    const sp = 18 + (o.variant || 0) * 2;
    for (let i = 0; i < sp; i++) {
      const a = i / sp * Math.PI * 2 + .1, x1 = cx + Math.cos(a) * 250, y1 = cy + Math.sin(a) * 250, L2 = 360 + (i % 3) * 30 + r() * 30, x2 = cx + Math.cos(a) * L2, y2 = cy + Math.sin(a) * L2;
      s += L(x1, y1, x2, y2, `stroke="${I}" stroke-width="${i % 3 ? 1 : 2}"`);
      for (let k = 1; k < 4; k++) { const rr = 250 + (L2 - 250) * k / 4, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr, w = 8 - k * 1.6; s += L(px - Math.sin(a) * w, py + Math.cos(a) * w, px + Math.sin(a) * w, py - Math.cos(a) * w, `stroke="${I}" stroke-width=".8"`); }
      s += C(x2, y2, i % 3 ? 2.4 : 4, `fill="${i % 6 === 0 ? pal.red : I}"`);
    }
    const sides = 9 + (o.variant || 0) % 4;
    s += P(poly(Array.from({ length: sides }, (_, i) => [cx + Math.cos(i / sides * Math.PI * 2) * 262, cy + Math.sin(i / sides * Math.PI * 2) * 262])), `fill="${F}" stroke="${I}" stroke-width="1.6"`);
    for (let R = 245; R > 60; R -= 23) {
      s += C(cx, cy, R, `fill="none" stroke="${I}" stroke-width=".6" opacity=".55"`);
      const k = Math.floor(2 * Math.PI * R / 19);
      for (let j = 0; j < k; j++) { const a = j / k * Math.PI * 2 + R; const x = cx + Math.cos(a) * (R - 11), y = cy + Math.sin(a) * (R - 11); const red = r() < .025; s += C(x, y, 5.6, `fill="${red ? pal.red : 'none'}" stroke="${I}" stroke-width=".7" opacity="${red ? 1 : .8}"`); }
    }
    s += C(cx, cy, 52, `fill="${F}" stroke="${I}" stroke-width="1.6"`);
    for (let k = 1; k < 5; k++) s += C(cx, cy, 52 - k * 9, `fill="none" stroke="${I}" stroke-width=".6" opacity=".6"`);
    s += E(cx, cy, 16, 26, `fill="${BLACK}" stroke="${I}" stroke-width="1"`) + pupil(cx, cy, 3, 16, pal);
    s += T(400, 960, `ORGANISM ${o.code || 'U-01'} — RADIAL SYMMETRY 1:${sides}`, `${MONO} font-size="11" letter-spacing="2.5" text-anchor="middle" fill="${I}" opacity=".7"`);
    return s;
  };

  ART.anatomy = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    s += `<rect width="800" height="1000" fill="url(#${p}grid)" opacity=".07"/>`;
    const head = mirror([[400, 70], [470, 90], [500, 160], [490, 240], [450, 300], [400, 318]]);
    s += P(smooth(head, true), `fill="${F}" stroke="${I}" stroke-width="1.8"`) + contours(head, 400, 160, 9, .2, `fill="none" stroke="${I}" stroke-width=".5" opacity=".5"`, .1);
    [-1, 1].forEach(sd => s += P(`M${400 + sd * 16} 222Q${400 + sd * 60} 190 ${400 + sd * 76} 230Q${400 + sd * 50} 262 ${400 + sd * 16} 222Z`, `fill="${BLACK}" stroke="${I}" stroke-width="1.2"`) + pupil(400 + sd * 50, 228, 2, 7, pal));
    s += P(`M386 316L380 380M414 316L420 380`, `stroke="${I}" stroke-width="1.4" fill="none"`);
    const torso = mirror([[400, 376], [456, 390], [480, 470], [470, 600], [452, 700], [430, 780], [400, 800]]);
    s += P(smooth(torso, true), `fill="${F}" stroke="${I}" stroke-width="1.8"`);
    for (let i = 0; i < 9; i++) { const y = 414 + i * 20; s += P(`M400 ${y}Q${452 - i} ${y - 6} ${464 - i * 1.5} ${y + 22}M400 ${y}Q${348 + i} ${y - 6} ${336 + i * 1.5} ${y + 22}`, `fill="none" stroke="${I}" stroke-width=".9" opacity=".75"`); }
    for (let y = 390; y < 790; y += 13) s += `<rect x="395" y="${y}" width="10" height="9" rx="2" fill="${F}" stroke="${I}" stroke-width=".7"/>`;
    s += P(smooth(blob(430, 480, 26, 12, r, .3), true), `fill="${pal.red}" opacity=".9"`) + P(smooth(blob(372, 470, 18, 12, r, .3), true), `fill="none" stroke="${pal.red}" stroke-width="1.4"`);
    s += E(370, 600, 26, 40, `fill="${pal.green}" opacity="${pal.glow ? .18 : .2}" stroke="${I}" stroke-width=".8"`);
    let sp = []; for (let t = 0; t < 1; t += .01) { const a = t * Math.PI * 9, rr = 6 + t * 30; sp.push([432 + Math.cos(a) * rr, 650 + Math.sin(a) * rr * .8]); } s += P(poly(sp, false), `fill="none" stroke="${I}" stroke-width=".9"`);
    [-1, 1].forEach(sd => { s += P(`M${400 + sd * 54} 400Q${400 + sd * 120} 520 ${400 + sd * 130} 700Q${400 + sd * 134} 820 ${400 + sd * 150} 930`, `fill="none" stroke="${I}" stroke-width="5"`) + P(`M${400 + sd * 54} 400Q${400 + sd * 120} 520 ${400 + sd * 130} 700Q${400 + sd * 134} 820 ${400 + sd * 150} 930`, `fill="none" stroke="${F}" stroke-width="3"`); for (let k = 0; k < 4; k++) s += L(400 + sd * (150 + k * 4), 930, 400 + sd * (140 + k * 12), 975, `stroke="${I}" stroke-width="1.2"`); });
    [-1, 1].forEach(sd => { s += P(`M${400 + sd * 24} 796L${400 + sd * 40} 980`, `stroke="${I}" stroke-width="5" fill="none"`) + P(`M${400 + sd * 24} 796L${400 + sd * 40} 980`, `stroke="${F}" stroke-width="3" fill="none"`); });
    const labels = [[400, 120, 'L', 'CRANIAL VAULT'], [350, 228, 'L', 'OCULAR SAC'], [440, 430, 'R', 'RESPIRATORY LATTICE'], [430, 480, 'R', 'SECOND HEART'], [372, 470, 'L', 'VESTIGIAL HEART'], [370, 600, 'L', 'UNKNOWN GLAND'], [432, 650, 'R', 'SPIRAL GUT'], [400, 720, 'R', 'SPINAL COLUMN ×31']];
    labels.forEach(([x, y, side, txt], i) => {
      const lx = side === 'L' ? 70 : 730, ly = 100 + i * 105;
      s += P(`M${x} ${y}L${side === 'L' ? lx + 120 : lx - 120} ${ly}H${lx}`, `fill="none" stroke="${I}" stroke-width=".6" opacity=".7"`) + C(x, y, 2.5, `fill="${i === 3 ? pal.red : I}"`);
      s += T(lx, ly - 6, `${String(i + 1).padStart(2, '0')}  ${txt}`, `${MONO} font-size="10" letter-spacing="1.2" fill="${I}" text-anchor="${side === 'L' ? 'start' : 'end'}"`);
    });
    s += T(400, 40, 'FIG. 3 — ANATOMY OF THE UNKNOWN', `${MONO} font-size="11" letter-spacing="3" text-anchor="middle" fill="${pal.red}"`);
    return s;
  };

  ART.classified = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    const paper = pal.bg === BONE ? '#d4c9b5' : BONE, ink = '#17110f';
    s += `<g transform="rotate(5 400 500)"><rect x="190" y="160" width="440" height="620" fill="${paper}" opacity=".35"/></g>`;
    let d = `<rect x="170" y="140" width="460" height="660" fill="${paper}"/>`;
    d += `<rect x="170" y="140" width="460" height="660" fill="url(#${p}h2)" opacity=".06"/>`;
    d += T(200, 186, 'CLASSIFIED BIOLOGY', `${MONO} font-size="17" font-weight="600" letter-spacing="3" fill="${ink}"`) + T(600, 186, 'FILE 7/7', `${MONO} font-size="11" text-anchor="end" fill="${ink}"`);
    d += L(200, 198, 600, 198, `stroke="${ink}" stroke-width="1.2"`);
    d += `<rect x="200" y="220" width="170" height="210" fill="#0b0b0b"/>`;
    const mini = render('organism', { pal: 'dark', mis: false, vig: false, code: 'X-7', variant: 3, inner: true });
    d += `<svg x="200" y="220" width="170" height="210" viewBox="100 200 600 600" preserveAspectRatio="xMidYMid slice">${mini}</svg>`;
    d += T(200, 448, 'PLATE 7 — RECOVERED TISSUE', `${MONO} font-size="8.5" fill="${ink}"`);
    for (let y = 228; y < 430; y += 13) { const w = 160 + r() * 60; d += `<rect x="392" y="${y}" width="${n(Math.min(w, 208))}" height="${r() < .22 ? 10 : 4}" fill="${ink}" opacity="${r() < .22 ? .95 : .55}"/>`; }
    for (let y = 474; y < 770; y += 14) { const red = r() < .2; d += `<rect x="200" y="${y}" width="${n(240 + r() * 160)}" height="${red ? 11 : 4}" fill="${ink}" opacity="${red ? .95 : .5}"/>`; }
    d += `<g transform="rotate(-14 470 620)" ${pal.glow ? `filter="url(#${p}rough)"` : ''}><rect x="340" y="588" width="260" height="64" fill="none" stroke="${RED}" stroke-width="4"/><text x="470" y="634" ${GROT} font-weight="900" font-size="38" letter-spacing="6" text-anchor="middle" fill="${RED}" textLength="230" lengthAdjust="spacingAndGlyphs">RESTRICTED</text></g>`;
    s += `<g transform="rotate(-3 400 470)">${d}</g>`;
    s += P(`M548 110L548 190Q548 206 532 206Q516 206 516 190L516 128Q516 118 526 118Q536 118 536 128L536 186`, `fill="none" stroke="${I}" stroke-width="2.2" opacity=".9"`);
    s += T(400, 900, 'DECLASSIFICATION DATE: NEVER', `${MONO} font-size="11" letter-spacing="3" text-anchor="middle" fill="${I}" opacity=".7"`);
    return s;
  };

  /* =======================================================================
     CHAPTER III — BODY OF HORROR
     ======================================================================= */
  const boneLine = (pts, w, I, F) => P(poly(pts, false), `fill="none" stroke="${I}" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"`) + P(poly(pts, false), `fill="none" stroke="${F}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);

  ART.ribcage = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    if (pal.bg) s += E(400, 440, 360, 440, `fill="url(#${p}spot)"`);
    s += P(smooth(blob(432, 392, 52, 14, r, .2), true), `fill="${pal.red}" opacity=".75"`);
    const hv = []; branch(r, 432, 350, -Math.PI / 2, 40, 6, 2.5, `stroke="${pal.red}" fill="none" opacity=".8"`, hv); s += hv.join('');
    for (let y = 150; y < 900; y += y < 520 ? 22 : 30) { const w = y < 520 ? 22 : 34, h = y < 520 ? 16 : 24; s += `<rect x="${400 - w / 2}" y="${y}" width="${w}" height="${h}" rx="4" fill="${F}" stroke="${I}" stroke-width="1.1"/>` + L(400 - w / 2 - 10, y + h / 2, 400 + w / 2 + 10, y + h / 2, `stroke="${I}" stroke-width="1"`); }
    s += `<rect x="388" y="226" width="24" height="250" rx="10" fill="${F}" stroke="${I}" stroke-width="1.4"/>`;
    for (let k = 0; k < 6; k++) s += L(390, 262 + k * 36, 410, 262 + k * 36, `stroke="${I}" stroke-width=".8"`);
    [-1, 1].forEach(sd => {
      s += boneLine([[400 + sd * 10, 216], [400 + sd * 110, 196], [400 + sd * 200, 182]], 9, I, F);
      for (let i = 0; i < 12; i++) {
        const W = 110 + Math.sin((i + 2) / 14 * Math.PI) * 120, y0 = 244 + i * 20, y1 = 290 + i * 38;
        const free = i > 9;
        const pts = [[400 + sd * (free ? 22 : 12), y0 + (free ? 160 : 0)], [400 + sd * W * .7, y0 - 10 + (free ? 150 : 0)], [400 + sd * W, y1], [400 + sd * W * .86, y1 + 60 + i * 2]];
        const d = smooth(pts);
        s += P(d, `fill="none" stroke="${I}" stroke-width="10.5" stroke-linecap="round"`) + P(d, `fill="none" stroke="${F}" stroke-width="7.5" stroke-linecap="round"`) + P(d, `fill="none" stroke="${I}" stroke-width=".5" opacity=".5"`);
      }
    });
    [-1, 1].forEach(sd => s += P(`M400 880Q${400 + sd * 120} 820 ${400 + sd * 220} 860Q${400 + sd * 240} 940 ${400 + sd * 160} 990`, `fill="none" stroke="${I}" stroke-width="1.6"`));
    [[612, 300, '01 — COSTA VERA'], [640, 520, '02 — COSTA FLUCTUANS'], [160, 400, '03 — STERNUM']].forEach(([x, y, t], i) => { const tx = i < 2 ? 730 : 70; s += L(x, y, tx, y - 40, `stroke="${I}" stroke-width=".6"`) + T(tx, y - 48, t, `${MONO} font-size="10" letter-spacing="1" fill="${I}" text-anchor="${i < 2 ? 'end' : 'start'}"`); });
    if (pal.bg) s += `<rect y="640" width="800" height="360" fill="url(#${p}fade)"/>`;
    return s;
  };

  ART.heart = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill, R = pal.red; let s = '';
    if (pal.bg) s += E(400, 460, 360, 460, `fill="url(#${p}spot)"`);
    const roots = []; for (let k = 0; k < 7; k++) branch(r, 410 + (k - 3) * 6, 690, Math.PI / 2 + (k - 3) * .22, 70 + r() * 30, 6, 2.2, `stroke="${R}" fill="none" opacity=".85"`, roots); s += roots.join('');
    const up = []; for (let k = 0; k < 3; k++) branch(r, 420 + k * 50, 200 - k * 10, -Math.PI / 2 + (k - 1) * .3, 60, 5, 2, `stroke="${I}" fill="none" opacity=".55"`, up); s += up.join('');
    const tube = (d, w) => P(d, `fill="none" stroke="${I}" stroke-width="${w + 3}" stroke-linecap="round"`) + P(d, `fill="none" stroke="${F}" stroke-width="${w}" stroke-linecap="round"`) + P(d, `fill="none" stroke="${I}" stroke-width=".5" opacity=".6" stroke-dasharray="2 4"`);
    s += tube(`M420 340Q412 230 470 200Q540 176 562 230Q576 270 568 320`, 34);
    s += tube(`M420 210L420 120M470 196L478 104M524 190L548 110`, 14);
    s += tube(`M368 350Q330 280 260 270Q220 266 196 300`, 28);
    s += tube(`M520 330Q560 300 610 310`, 20);
    const h = [[400, 330], [462, 298], [524, 326], [550, 402], [536, 502], [494, 584], [444, 652], [410, 694], [382, 640], [326, 580], [286, 498], [282, 416], [312, 348]];
    const hd = smooth(h, true);
    s += `<clipPath id="${p}hc"><path d="${hd}"/></clipPath>` + P(hd, `fill="${F}" stroke="${I}" stroke-width="2"`);
    let g = contours(h, 420, 470, 12, .1, `fill="none" stroke="${R}" stroke-width=".9" opacity=".7"`);
    g += `<rect x="280" y="290" width="120" height="420" fill="url(#${p}h1)" opacity=".35"/>`;
    const cor = []; branch(r, 430, 350, Math.PI / 2 - .2, 70, 6, 2.6, `stroke="${R}" fill="none"`, cor); branch(r, 470, 340, Math.PI / 2 + .5, 60, 5, 2.2, `stroke="${R}" fill="none"`, cor); g += cor.join('');
    s += `<g clip-path="url(#${p}hc)">${g}</g>`;
    s += P(`M410 340Q440 500 412 690`, `fill="none" stroke="${I}" stroke-width="1.2" opacity=".7"`);
    s += T(70, 930, 'COR — FIG. 11', `${MONO} font-size="11" letter-spacing="3" fill="${I}"`) + T(730, 930, '72 / MIN', `${MONO} font-size="11" letter-spacing="3" text-anchor="end" fill="${R}"`);
    return s;
  };

  ART.spine = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    if (pal.bg) s += `<rect width="800" height="1000" fill="url(#${p}spot)"/>`;
    const xs = t => 400 + 70 * Math.sin(t * Math.PI * 1.6 + .4);
    const nerves = [];
    for (let i = 0; i < 26; i++) { const t = i / 25, y = 90 + t * 820, x = xs(t); [-1, 1].forEach(sd => branch(r, x + sd * (30 + t * 30), y + 10, (sd < 0 ? Math.PI : 0) + (r() - .5) * .5 + .2 * sd, 50 + r() * 50, 4, 1.2, `stroke="${r() < .12 ? pal.red : I}" fill="none" opacity=".45"`, nerves)); }
    s += nerves.join('');
    for (let i = 0; i < 26; i++) {
      const t = i / 25, y = 90 + t * 820, x = xs(t), x2 = xs(t + .01), ang = Math.atan2(30 * 1, (x2 - x) * 100) * 0 + (x2 - x) * 14, w = 44 + t * 56, h = 22 + t * 8;
      let g = `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(h / 2.6)}" fill="${F}" stroke="${I}" stroke-width="1.3"/>`;
      g += E(0, 0, w * .3, h * .22, `fill="none" stroke="${I}" stroke-width=".6" opacity=".6"`);
      g += P(`M${n(-w / 2)} 0L${n(-w / 2 - 22 - t * 14)} ${n(-4)}L${n(-w / 2 - 22 - t * 14)} 4ZM${n(w / 2)} 0L${n(w / 2 + 22 + t * 14)} -4L${n(w / 2 + 22 + t * 14)} 4Z`, `fill="${F}" stroke="${I}" stroke-width="1"`);
      if (i === 13) g += E(0, 0, w * .3, h * .22, `fill="${pal.red}"`);
      s += `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(ang)})">${g}</g>`;
    }
    s += T(400, 970, 'COLUMNA VERTEBRALIS — 26 SEGMENTS, 1 MISSING', `${MONO} font-size="10" letter-spacing="2" text-anchor="middle" fill="${I}" opacity=".75"`);
    return s;
  };

  ART.hand = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    if (pal.bg) s += E(400, 540, 360, 460, `fill="url(#${p}spot)"`);
    const bone = (a, b, w) => boneLine([a, b], w, I, F) + C(a[0], a[1], w * .62, `fill="${F}" stroke="${I}" stroke-width="1.1"`) + C(b[0], b[1], w * .62, `fill="${F}" stroke="${I}" stroke-width="1.1"`);
    s += boneLine([[360, 1000], [372, 880]], 26, I, F) + boneLine([[440, 1000], [430, 880]], 22, I, F);
    const carp = [[352, 840], [384, 832], [416, 830], [448, 838], [346, 806], [376, 800], [408, 798], [440, 804]];
    carp.forEach(([x, y]) => s += P(smooth(blob(x, y, 14, 9, r, .25), true), `fill="${F}" stroke="${I}" stroke-width="1.2"`));
    const fingers = [[[330, 790], [268, 690], .82, 3], [[356, 780], [326, 560], .9, 4], [[392, 776], [394, 530], .92, 4], [[424, 778], [460, 548], .9, 4], [[452, 790], [518, 590], .85, 4], [[470, 800], [580, 680], .8, 4]];
    fingers.forEach(([a, b, k, segs], f) => {
      s += bone(a, b, 13);
      let dx = (b[0] - a[0]), dy = (b[1] - a[1]), len = Math.hypot(dx, dy) * .55, ang = Math.atan2(dy, dx), cur = b;
      for (let j = 0; j < segs - 1; j++) { ang += (f === 0 ? .12 : -.02 * (f - 2.5)); const nx = cur[0] + Math.cos(ang) * len, ny = cur[1] + Math.sin(ang) * len; s += bone(cur, [nx, ny], 11 - j * 2); cur = [nx, ny]; len *= k; }
      if (f === 5) s += C(cur[0], cur[1], 22, `fill="none" stroke="${pal.red}" stroke-width="1.2" stroke-dasharray="3 4"`) + T(cur[0] + 30, cur[1] - 10, 'DIGITUS VI', `${MONO} font-size="10" letter-spacing="1.5" fill="${pal.red}"`);
    });
    s += T(70, 80, 'MANUS — PLATE 6', `${MONO} font-size="11" letter-spacing="3" fill="${I}"`) + T(70, 98, '27 + 4 BONES', `${MONO} font-size="9" fill="${I}" opacity=".6"`);
    return s;
  };

  ART.eye = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill, cx = 420, cy = 480; let s = '';
    if (pal.bg) s += C(cx, cy, 420, `fill="url(#${p}spot)"`);
    s += P(`M640 450Q720 452 820 420M640 510Q720 512 820 560`, `fill="none" stroke="${I}" stroke-width="1.6"`);
    for (let k = 0; k < 12; k++) s += P(`M640 ${458 + k * 4.5}Q720 ${460 + k * 5} 820 ${426 + k * 11.5}`, `fill="none" stroke="${k % 4 ? I : pal.red}" stroke-width=".6" opacity=".6"`);
    s += C(cx, cy, 250, `fill="${F}" stroke="${I}" stroke-width="2"`) + C(cx, cy, 238, `fill="none" stroke="${I}" stroke-width="1"`) + C(cx, cy, 226, `fill="none" stroke="${pal.red}" stroke-width="1.2" opacity=".85"`);
    s += P(`M${cx - 238} ${cy - 120}Q${cx - 330} ${cy} ${cx - 238} ${cy + 120}`, `fill="${F}" stroke="${I}" stroke-width="1.6"`);
    s += E(cx - 190, cy, 34, 88, `fill="${F}" stroke="${I}" stroke-width="1.6"`) + contours([[cx - 190, cy - 88], [cx - 156, cy], [cx - 190, cy + 88], [cx - 224, cy]], cx - 190, cy, 6, .2, `fill="none" stroke="${I}" stroke-width=".5" opacity=".6"`);
    s += P(`M${cx - 222} ${cy - 120}L${cx - 200} ${cy - 86}M${cx - 222} ${cy + 120}L${cx - 200} ${cy + 86}`, `stroke="${I}" stroke-width="3"`);
    const v = []; for (let k = 0; k < 9; k++) { const a = -.9 + k * .22; branch(r, cx + Math.cos(a) * 222, cy + Math.sin(a) * 222, a + Math.PI + (r() - .5) * .3, 34, 5, 1.6, `stroke="${pal.red}" fill="none" opacity=".75"`, v); } s += v.join('');
    for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 180; s += C(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, .8, `fill="${I}" opacity=".28"`); }
    // inset: the brand iris
    s += C(140, 830, 92, `fill="${F}" stroke="${I}" stroke-width="1.4"`);
    for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; s += L(140 + Math.cos(a) * 26, 830 + Math.sin(a) * 26, 140 + Math.cos(a) * (66 + (k % 3) * 6), 830 + Math.sin(a) * (66 + (k % 3) * 6), `stroke="${I}" stroke-width=".6" opacity=".65"`); }
    s += C(140, 830, 74, `fill="none" stroke="${I}" stroke-width="1"`) + E(140, 830, 7, 30, `fill="${BLACK}"`) + pupil(140, 830, 2.4, 22, pal);
    s += L(232, 830, 300, 760, `stroke="${I}" stroke-width=".6" opacity=".6"`) + T(306, 756, 'IRIS / FRONTAL', `${MONO} font-size="10" letter-spacing="2" fill="${I}"`);
    [[cx - 190, cy - 88, 'LENS', 100, 160], [cx + 200, cy - 140, 'RETINA', 640, 160], [700, 500, 'N. OPTICUS', 700, 620]].forEach(([x, y, t, tx, ty]) => s += L(x, y, tx, ty + 6, `stroke="${I}" stroke-width=".6"`) + C(x, y, 2.4, `fill="${pal.red}"`) + T(tx, ty, t, `${MONO} font-size="10" letter-spacing="2" fill="${I}" text-anchor="middle"`));
    return s;
  };

  ART.skull = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill; let s = '';
    if (pal.bg) s += E(400, 440, 360, 440, `fill="url(#${p}spot)"`);
    const cr = mirror([[400, 130], [500, 150], [578, 222], [604, 324], [594, 420], [566, 476], [552, 556], [520, 604], [468, 632], [400, 640]]);
    const cd = smooth(cr, true);
    s += `<clipPath id="${p}sc"><path d="${cd}"/></clipPath>` + P(cd, `fill="${F}" stroke="${I}" stroke-width="2"`);
    s += `<g clip-path="url(#${p}sc)">${contours(cr, 400, 330, 12, .3, `fill="none" stroke="${I}" stroke-width=".55" opacity=".45"`, .2)}<rect x="196" y="120" width="90" height="540" fill="url(#${p}h2)" opacity=".5"/><rect x="514" y="120" width="90" height="540" fill="url(#${p}h2)" opacity=".5"/></g>`;
    const sut = [[300, 190]]; for (let x = 312; x <= 500; x += 12) sut.push([x, 172 + (x % 24 ? 8 : -6) + Math.abs(x - 400) * .12]); s += P(poly(sut, false), `fill="none" stroke="${I}" stroke-width="1"`);
    [-1, 1].forEach(sd => { const so = [[400 + sd * 22, 392], [400 + sd * 40, 360], [400 + sd * 100, 360], [400 + sd * 134, 400], [400 + sd * 122, 462], [400 + sd * 64, 478], [400 + sd * 28, 450]]; s += P(smooth(so, true), `fill="${BLACK}" stroke="${I}" stroke-width="1.6"`) + P(smooth(scaleAbout(so, 400 + sd * 78, 420, .7), true), `fill="none" stroke="${I}" stroke-width=".5" opacity=".4"`) + pupil(400 + sd * 78, 424, 1.6, 2.6, pal); });
    s += P(`M400 486Q384 520 380 548Q392 560 400 552Q408 560 420 548Q416 520 400 486Z`, `fill="${BLACK}" stroke="${I}" stroke-width="1.4"`);
    s += P(`M290 470Q320 520 360 530M510 470Q480 520 440 530`, `fill="none" stroke="${I}" stroke-width="1"`);
    for (let k = -5; k < 5; k++) s += `<rect x="${400 + k * 11}" y="586" width="10" height="${30 - Math.abs(k + .5) * 1.4}" rx="2" fill="${F}" stroke="${I}" stroke-width="1"/>`;
    const jaw = [[316, 576], [322, 652], [352, 712], [400, 728], [448, 712], [478, 652], [484, 576]];
    s += P(smooth(jaw), `fill="none" stroke="${I}" stroke-width="2"`) + P(smooth(scaleAbout(jaw, 400, 640, .9)), `fill="none" stroke="${I}" stroke-width=".6" opacity=".5"`);
    for (let k = -5; k < 5; k++) s += `<rect x="${400 + k * 11}" y="${622}" width="10" height="${24 - Math.abs(k + .5) * 1.2}" rx="2" fill="${F}" stroke="${I}" stroke-width="1"/>`;
    s += L(300, 618, 500, 618, `stroke="${pal.red}" stroke-width="1.2"`);
    s += T(400, 830, 'STUDY FOR A FACE THAT REMAINS', `${MONO} font-size="11" letter-spacing="3" text-anchor="middle" fill="${I}" opacity=".7"`);
    return s;
  };

  /* =======================================================================
     CHAPTER IV — EXPERIMENTAL TYPOGRAPHY
     ======================================================================= */
  const TYPE = (size, extra = '') => `${GROT} font-weight="900" font-size="${size}" style="font-stretch:62%" ${extra}`;

  ART.illegible = ({ p, pal, r }) => {
    const I = pal.ink; let s = '';
    const lines = [['ILLE', 300], ['GIB—', 610], ['LE.', 920]];
    let base = lines.map(([t, y]) => `<text x="400" y="${y}" ${TYPE(330, `text-anchor="middle" textLength="740" lengthAdjust="spacingAndGlyphs"`)}>${t}</text>`).join('');
    s += `<defs><g id="${p}tx">${base}</g></defs>`;
    const SL = 22;
    for (let i = 0; i < SL; i++) {
      const y = i * 1000 / SL, h = 1000 / SL; const dx = r() < .45 ? (r() - .5) * 90 : 0; const red = r() < .07;
      s += `<clipPath id="${p}c${i}"><rect x="0" y="${n(y)}" width="800" height="${n(h + .5)}"/></clipPath><use href="#${p}tx" clip-path="url(#${p}c${i})" transform="translate(${n(dx)} 0)" fill="${red ? pal.red : I}"/>`;
    }
    for (let i = 0; i < 6; i++) s += `<rect x="${n(r() * 700)}" y="${n(r() * 1000)}" width="${n(30 + r() * 140)}" height="${n(2 + r() * 8)}" fill="${pal.bg || pal.fill}"/>`;
    s += T(30, 30, 'SPECIMEN: TYPE — Nº 001', `${MONO} font-size="11" letter-spacing="2" fill="${I}" opacity=".75"`);
    s += T(770, 985, 'READ AT YOUR OWN RISK', `${MONO} font-size="11" letter-spacing="2" text-anchor="end" fill="${pal.red}"`);
    return s;
  };

  ART.signal = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.bg || pal.fill; let s = '';
    for (let i = 0; i < 9; i++) {
      const y = 120 + i * 105, red = i === 5, filled = i === 4;
      s += `<text x="400" y="${y}" ${TYPE(150, `text-anchor="middle" textLength="${740 - Math.abs(i - 4) * 50}" lengthAdjust="spacingAndGlyphs" fill="${filled ? I : 'none'}" stroke="${red ? pal.red : I}" stroke-width="${filled ? 0 : 1.2}" opacity="${n(filled ? 1 : 1 - Math.abs(i - 4) * .2)}"`)}>NO SIGNAL</text>`;
    }
    for (let y = 0; y < 1000; y += 4) s += L(0, y, 800, y, `stroke="${F}" stroke-width="1.2" opacity=".55"`);
    for (let i = 0; i < 14; i++) { const y = r() * 1000; s += `<rect x="${n(r() * 400)}" y="${n(y)}" width="${n(100 + r() * 400)}" height="${n(3 + r() * 16)}" fill="${r() < .2 ? pal.red : F}" opacity="${r() < .2 ? .7 : 1}"/>`; }
    s += T(30, 985, 'CH. IV — TRANSMISSION LOST AT 03:17', `${MONO} font-size="11" letter-spacing="2" fill="${I}" opacity=".7"`);
    return s;
  };

  ART.misreg = ({ p, pal, r }) => {
    const I = pal.ink; let s = '';
    s += `<rect width="800" height="1000" fill="url(#${p}grid)" opacity=".08"/>`;
    const letters = 'VELOURGHOST'.split('');
    letters.forEach((ch, i) => {
      const col = i % 3, row = Math.floor(i / 3), x = 140 + col * 260 + (r() - .5) * 50, y = 230 + row * 230 + (r() - .5) * 40, rot = (r() - .5) * 24, size = 220 + r() * 120;
      const outline = r() < .4;
      const t = (dx, dy, fill, extra) => `<text x="${n(x + dx)}" y="${n(y + dy)}" transform="rotate(${n(rot)} ${n(x)} ${n(y)})" ${TYPE(n(size), `text-anchor="middle" ${extra}`)} fill="${fill}">${ch}</text>`;
      s += t(7, 4, pal.red, 'opacity=".75"');
      s += outline ? t(0, 0, 'none', `stroke="${I}" stroke-width="1.6"`) : t(0, 0, I, '');
    });
    s += `<g transform="translate(560 860)">${C(0, 0, 40, `fill="none" stroke="${pal.green}" stroke-width="6"`)}${pupil(0, 0, 4, 24, pal)}</g>`;
    s += T(30, 975, 'MISREGISTERED — 2 PLATES, 0 ALIGNMENT', `${MONO} font-size="11" letter-spacing="2" fill="${I}" opacity=".75"`);
    return s;
  };

  ART.letterform = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill, cx = 400, cy = 540; let s = '';
    s += `<rect width="800" height="1000" fill="url(#${p}grid)" opacity=".07"/>`;
    [[300, 'ASCENDER'], [380, 'X-HEIGHT'], [700, 'BASELINE'], [780, 'DESCENDER']].forEach(([y, t], i) => s += L(40, y, 760, y, `stroke="${i === 2 ? pal.red : I}" stroke-width="${i === 2 ? 1.2 : .6}" ${i === 2 ? '' : 'stroke-dasharray="4 5"'} opacity=".75"`) + T(44, y - 6, t, `${MONO} font-size="9.5" letter-spacing="2" fill="${i === 2 ? pal.red : I}"`));
    s += C(cx, cy, 250, `fill="none" stroke="${I}" stroke-width=".5" opacity=".5"`) + L(cx, 240, cx, 840, `stroke="${I}" stroke-width=".5" opacity=".5"`) + L(100, cy, 700, cy, `stroke="${I}" stroke-width=".5" opacity=".5"`);
    const ring = `M${cx} ${cy - 160}C${cx + 126} ${cy - 160} ${cx + 156} ${cy - 76} ${cx + 156} ${cy}C${cx + 156} ${cy + 76} ${cx + 126} ${cy + 160} ${cx} ${cy + 160}C${cx - 126} ${cy + 160} ${cx - 156} ${cy + 76} ${cx - 156} ${cy}C${cx - 156} ${cy - 76} ${cx - 126} ${cy - 160} ${cx} ${cy - 160}Z`;
    const hole = `M${cx} ${cy - 112}C${cx + 78} ${cy - 112} ${cx + 96} ${cy - 56} ${cx + 96} ${cy}C${cx + 96} ${cy + 56} ${cx + 78} ${cy + 112} ${cx} ${cy + 112}C${cx - 78} ${cy + 112} ${cx - 96} ${cy + 56} ${cx - 96} ${cy}C${cx - 96} ${cy - 56} ${cx - 78} ${cy - 112} ${cx} ${cy - 112}Z`;
    s += `<g ${pal.glow ? `filter="url(#${p}glow)"` : ''}><path d="${ring}${hole}" fill="${pal.green}" fill-rule="evenodd" opacity="${pal.glow ? .92 : .85}"/></g>`;
    s += E(cx, cy, 14, 84, `fill="${BLACK}"`) + E(cx, cy, 3, 70, `fill="${pal.green}" class="vg-eye" opacity=".9"`);
    [[cx, cy - 160, cx + 126, cy - 160], [cx + 156, cy, cx + 156, cy - 76], [cx, cy + 112, cx - 78, cy + 112], [cx - 156, cy, cx - 156, cy + 76]].forEach(([a, b, c, d]) => s += L(a, b, c, d, `stroke="${I}" stroke-width=".8"`) + `<rect x="${a - 4}" y="${b - 4}" width="8" height="8" fill="${F}" stroke="${I}"/>` + C(c, d, 4, `fill="${F}" stroke="${I}"`));
    s += L(cx - 156, 880, cx + 156, 880, `stroke="${I}" stroke-width=".7"`) + T(cx, 900, '312 UNITS', `${MONO} font-size="9.5" letter-spacing="2" text-anchor="middle" fill="${I}"`);
    s += T(40, 70, 'LETTERFORM 004', `${GROT} font-weight="900" font-size="44" style="font-stretch:62%" fill="${I}"`) + T(40, 96, 'THE EYE — LOWERCASE o, VELOUR GHOST REGULAR', `${MONO} font-size="10" letter-spacing="2" fill="${I}" opacity=".7"`);
    return s;
  };

  /* =======================================================================
     DROP 001 — THINGS THAT SHOULD NOT EXIST
     Mockup artwork following the approved directions in the brand bible.
     Final print art must be redrawn by a human artist.
     ======================================================================= */
  const TECH = `font-family="'Instrument Sans',Arial,sans-serif"`;
  const SERIF = `font-family="'Bodoni Moda',Didot,'Times New Roman',serif"`;

  // Placeholder marks standing in for Ghost Language glyphs (real set lives in the glyph system doc).
  function glyphs(r, x, y, count, size, attr) {
    let s = '';
    for (let i = 0; i < count; i++) {
      const gx = x + i * size * 1.35, h = size, k = Math.floor(r() * 5);
      s += L(gx + h * .5, y - h, gx + h * .5, y, attr);
      if (k === 0) s += P(`M${n(gx)} ${n(y - h * .7)}Q${n(gx + h * .5)} ${n(y - h * 1.1)} ${n(gx + h)} ${n(y - h * .7)}`, `fill="none" ${attr}`);
      if (k === 1) s += C(gx + h * .5, y - h * .45, h * .22, `fill="none" ${attr}`);
      if (k === 2) s += L(gx, y - h * .3, gx + h, y - h * .65, attr);
      if (k === 3) s += P(`M${n(gx)} ${n(y)}L${n(gx + h * .5)} ${n(y - h * .5)}L${n(gx + h)} ${n(y)}`, `fill="none" ${attr}`);
      if (k === 4) s += C(gx + h * .5, y - h * 1.15, h * .1, attr.replace('stroke=', 'fill='));
    }
    return s;
  }

  ART.masquerade = ({ p, pal, r, o }) => {
    const I = pal.ink, F = pal.fill, R = pal.red; let s = '';
    const ex = 408, ey = 292, er = 150;
    // the eclipse: dark disc, stippled corona, one bright bead. Never a halo.
    const dots = o.dense ? 1500 : 1000;
    for (let i = 0; i < dots; i++) {
      const a = r() * Math.PI * 2, t = Math.pow(r(), 2.4), rad = er + 3 + t * 78;
      s += C(ex + Math.cos(a) * rad, ey + Math.sin(a) * rad, .5 + r() * .9 * (1 - t), `fill="${I}" opacity="${n((1 - t) * .8)}"`);
    }
    s += C(ex, ey, er + 2, `fill="none" stroke="${I}" stroke-width="2.2"`) + C(ex, ey, er, `fill="${F}"`);
    const ba = -2.35, bx = ex + Math.cos(ba) * (er + 2), by = ey + Math.sin(ba) * (er + 2);
    s += C(bx, by, 14, `fill="${I}" opacity=".16"`) + C(bx, by, 5.5, `fill="${I}"`);

    // cloth panels (behind the raffia): red and ivory strips flaring to the hem
    const cuts = [0]; while (cuts[cuts.length - 1] < 1) cuts.push(Math.min(1, cuts[cuts.length - 1] + .05 + r() * .1));
    for (let k = 0; k < cuts.length - 1; k++) {
      const t0 = cuts[k], t1 = cuts[k + 1], yb = 760 + r() * 250;
      const xa = 310 + t0 * 180, xb = 310 + t1 * 180, f = (yb - 470) / 540, xc = 310 + t1 * 180 + ((130 + t1 * 540) - (310 + t1 * 180)) * f, xd = 310 + t0 * 180 + ((130 + t0 * 540) - (310 + t0 * 180)) * f;
      const roll = r();
      const fill = roll < .45 ? `fill="${R}" opacity=".9"` : roll < .65 ? `fill="url(#${p}h1)" opacity=".5"` : `fill="${F}"`;
      s += P(poly([[xa, 470], [xb, 470], [xc, yb], [xd, yb]]), fill);
    }

    // raffia: three heavy tiers, longest at the back
    const tier = (y0, w0, w1, count, len) => {
      let g = '';
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1), x0 = 400 + (t - .5) * 2 * w0 + (r() - .5) * 5;
        const x1 = 400 + (t - .5) * 2 * w1 + (r() - .5) * 34, y1 = y0 + len + r() * 50;
        const mx = (x0 + x1) / 2 + (r() - .5) * 60, my = (y0 + y1) / 2 + (r() - .5) * 60;
        g += P(`M${n(x0)} ${n(y0 + r() * 6)}Q${n(mx)} ${n(my)} ${n(x1)} ${n(y1)}`, `fill="none" stroke="${I}" stroke-width="${n(.45 + r() * 1.25)}" opacity="${n(.25 + r() * .7)}"`);
      }
      const band = [];
      for (let x = 400 - w0; x <= 400 + w0; x += 8) band.push([x, y0 + Math.sin(x * .1) * 2]);
      g += P(poly(band, false), `fill="none" stroke="${I}" stroke-width="2"`);
      for (let x = 400 - w0 + 10; x < 400 + w0; x += 22) g += E(x, y0 + 7, 3.6, 5, `fill="${F}" stroke="${I}" stroke-width=".9"`);
      return g;
    };
    s += tier(760, 240, 380, o.dense ? 300 : 220, 280);
    s += tier(590, 190, 350, o.dense ? 320 : 240, 420);
    s += tier(455, 96, 290, o.dense ? 300 : 220, 430);

    // cowrie strands framing the hood
    const cowrie = (x, y, w, h, rot = 0) => {
      let g = E(0, 0, w, h, `fill="${F}" stroke="${I}" stroke-width="1.3"`) + E(-w * .2, -h * .1, w * .5, h * .7, `fill="url(#${p}h2)" opacity=".45"`) + L(0, -h * .7, 0, h * .7, `stroke="${I}" stroke-width="1.5"`);
      for (let k = -3; k <= 3; k++) g += L(-w * .28, k * h * .19, w * .28, k * h * .19, `stroke="${I}" stroke-width=".8"`);
      return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)})">${g}</g>`;
    };
    [-1, 1].forEach(sd => { for (let k = 0; k < 7; k++) { const t = k / 6; s += cowrie(400 + sd * (78 + t * 26), 258 + t * 170, 6.5, 9, sd * 8); } });

    // the hood: fully concealed, the face lost in shadow
    const hood = mirror([[400, 226], [452, 240], [488, 286], [500, 348], [494, 410], [466, 452], [400, 468]]);
    s += P(smooth(hood, true), `fill="${F}" stroke="${I}" stroke-width="2"`);
    s += contours(hood, 400, 350, 9, .62, `fill="none" stroke="${I}" stroke-width=".6" opacity=".45"`);
    const face = mirror([[400, 268], [432, 280], [450, 320], [450, 374], [434, 414], [400, 430]]);
    for (let k = 4; k >= 1; k--) s += P(smooth(scaleAbout(face, 400, 350, 1 + k * .07), true), `fill="#000" opacity="${n(.2 + (4 - k) * .12)}"`);
    s += P(smooth(face, true), `fill="#000"`);
    [-1, 1].forEach(sd => {
      const x = 400 + sd * 24;
      s += `<g ${pal.glow ? `filter="url(#${p}glow)"` : ''}>${P(`M${x - 15} 340Q${x} 331 ${x + 15} 340Q${x} 345 ${x - 15} 340Z`, `fill="${R}"`)}</g>`;
    });

    // cowrie column headpiece, rising through the eclipse
    for (let k = 0; k < 9; k++) s += cowrie(400, 220 - k * 21, 11 - k * .45, 12.5 - k * .3);
    s += L(400, 40, 400, 14, `stroke="${I}" stroke-width="1.4"`) + C(400, 12, 3, `fill="${I}"`);

    if (pal.bg) s += `<rect y="620" width="800" height="400" fill="url(#${p}fade)"/>`;
    return s;
  };

  function heartAt(cx, cy, sc, fill, I) {
    const h = [[400, 330], [462, 298], [524, 326], [550, 402], [536, 502], [494, 584], [444, 652], [410, 694], [382, 640], [326, 580], [286, 498], [282, 416], [312, 348]]
      .map(([x, y]) => [cx + (x - 415) * sc, cy + (y - 490) * sc]);
    let s = P(smooth(h, true), `fill="${fill}" stroke="${I}" stroke-width="${n(1.4)}"`);
    s += contours(h, cx, cy, 6, .25, `fill="none" stroke="#000" stroke-width=".7" opacity=".35"`);
    [[-30, -150, -36, -230], [10, -165, 14, -250], [48, -150, 66, -226]].forEach(([a1, b1, a2, b2]) => s += P(`M${n(cx + a1 * sc)} ${n(cy + b1 * sc)}L${n(cx + a2 * sc)} ${n(cy + b2 * sc)}`, `fill="none" stroke="${I}" stroke-width="${n(18 * sc)}" stroke-linecap="round"`) + P(`M${n(cx + a1 * sc)} ${n(cy + b1 * sc)}L${n(cx + a2 * sc)} ${n(cy + b2 * sc)}`, `fill="none" stroke="${fill}" stroke-width="${n(13 * sc)}" stroke-linecap="round"`));
    return s;
  }

  ART.venom = ({ p, pal, r }) => {
    const I = pal.ink, F = pal.fill, R = pal.red; let s = '';
    // the cobra-hood silhouette the rib cage is built to
    const W = y => y < 360 ? 34 + 256 * Math.sin(Math.min(1, Math.max(0, (y - 150) / 210)) * Math.PI / 2) : 290 - 215 * Math.pow(Math.min(1, (y - 360) / 430), .9);
    for (let i = 0; i < 900; i++) {
      const y = 160 + r() * 620, w = W(y), t = Math.pow(r(), .5), x = 400 + (r() < .5 ? -1 : 1) * w * (1 - t * .16);
      s += C(x, y, .5 + r() * .7, `fill="${I}" opacity="${n(.08 + (1 - t) * .3)}"`);
    }
    // hidden hood marking, faint
    s += `<g opacity=".2" fill="none" stroke="${I}" stroke-width="1.2">${E(366, 292, 30, 22)}${E(434, 292, 30, 22)}${P('M336 300Q400 350 464 300')}${E(366, 292, 14, 10)}${E(434, 292, 14, 10)}</g>`;
    // spine
    for (let y = 150; y < 830; y += 19) s += `<rect x="${400 - 11}" y="${y}" width="22" height="14" rx="4" fill="${F}" stroke="${I}" stroke-width="1"/>` + L(386, y + 7, 414, y + 7, `stroke="${I}" stroke-width=".6" opacity=".6"`);
    // clavicles
    [-1, 1].forEach(sd => s += P(`M${400 + sd * 14} 190Q${400 + sd * 90} 168 ${400 + sd * 170} 186`, `fill="none" stroke="${I}" stroke-width="7" stroke-linecap="round"`) + P(`M${400 + sd * 14} 190Q${400 + sd * 90} 168 ${400 + sd * 170} 186`, `fill="none" stroke="${F}" stroke-width="4.6" stroke-linecap="round"`));
    // ribs flaring to the hood line
    for (let i = 0; i < 11; i++) {
      const y0 = 214 + i * 36, yOut = y0 + 24, yEnd = y0 + 70 + i * 3;
      [-1, 1].forEach(sd => {
        const pts = [[400 + sd * 18, y0], [400 + sd * W(yOut) * .6, y0 - 8], [400 + sd * W(yOut) * .99, yOut], [400 + sd * W(yEnd) * .9, yEnd]];
        const d = smooth(pts);
        s += P(d, `fill="none" stroke="${I}" stroke-width="10" stroke-linecap="round"`) + P(d, `fill="none" stroke="${F}" stroke-width="7.2" stroke-linecap="round"`) + P(d, `fill="none" stroke="${I}" stroke-width=".5" opacity=".55" stroke-dasharray="2 3"`);
      });
    }
    // scale-segmented sternum
    for (let k = 0; k < 17; k++) {
      const y = 204 + k * 16, w = 16 - Math.abs(k - 7) * .35;
      s += P(`M${n(400 - w)} ${y}Q400 ${y + 9} ${n(400 + w)} ${y}L${n(400 + w - 2)} ${y + 15}Q400 ${y + 23} ${n(400 - w + 2)} ${y + 15}Z`, `fill="${F}" stroke="${I}" stroke-width="1.1"`) + P(`M${n(400 - w + 5)} ${y + 8}Q400 ${y + 14} ${n(400 + w - 5)} ${y + 8}`, `fill="none" stroke="${I}" stroke-width=".5" opacity=".6"`);
    }
    // the heart, placed over the wearer's own heart (viewed from the back: left)
    s += heartAt(360, 360, .34, R, I);
    // a second, smaller heart starting to form
    s += `<g opacity=".55">${P(smooth([[446, 476], [458, 470], [468, 478], [466, 494], [452, 508], [446, 514], [440, 506], [428, 494], [428, 480], [436, 472]], true), `fill="none" stroke="${R}" stroke-width="1.2" stroke-dasharray="2.5 2.5"`)}</g>`;
    // caption
    s += `<text x="400" y="902" text-anchor="middle" ${SERIF} font-weight="700" font-size="38" letter-spacing="4" fill="${I}" transform="translate(0 -300) scale(1 1.33)">VESSEL OF VENOM</text>`;
    s += glyphs(r, 330, 944, 9, 9, `stroke="${I}" stroke-width="1.1"`);
    s += T(400, 975, 'VG-001-B', `${TECH} font-size="11" letter-spacing="4" text-anchor="middle" fill="${I}" opacity=".7"`);
    return s;
  };

  ART.specimen = ({ p, pal, r, o }) => {
    const I = pal.ink, F = pal.fill, R = pal.red; let s = '';
    // plate frame
    s += `<rect x="60" y="60" width="680" height="880" fill="none" stroke="${I}" stroke-width="1.3"/><rect x="72" y="72" width="656" height="856" fill="none" stroke="${I}" stroke-width=".5" opacity=".6"/>`;
    [[60, 60], [740, 60], [60, 940], [740, 940]].forEach(([x, y]) => s += L(x - 12, y, x + 12, y, `stroke="${I}" stroke-width=".8"`) + L(x, y - 12, x, y + 12, `stroke="${I}" stroke-width=".8"`));
    s += T(92, 108, o.jar ? o.jar : 'VG-001-C', `${TECH} font-size="13" letter-spacing="3" fill="${I}"`) + T(708, 108, 'PLATE 01', `${TECH} font-size="13" letter-spacing="3" text-anchor="end" fill="${I}"`);
    s += L(92, 124, 708, 124, `stroke="${I}" stroke-width=".6" opacity=".6"`);
    s += `<text x="400" y="132" text-anchor="middle" ${SERIF} font-weight="700" font-size="46" letter-spacing="3" fill="${I}" transform="scale(1 1.35)">SPECIMEN 001</text>`;

    const cx = 400 + (o.variant || 0) * 4;
    // eight root-like tendrils
    for (let k = 0; k < 8; k++) {
      let a = Math.PI / 2 + (k / 7 - .5) * 1.9, x = cx + Math.cos(a) * 40, y = 600 + Math.sin(a) * 10;
      const pts = [[x, y]];
      for (let j = 0; j < 22; j++) { a += (r() - .5) * .35 + (Math.PI / 2 - a) * .05; x += Math.cos(a) * 9; y += Math.sin(a) * 9; pts.push([x, y]); }
      for (let q = 0; q < 4; q++) { const part = pts.slice(0, Math.round(pts.length * (1 - q * .23))); s += P(smooth(part), `fill="none" stroke="${I}" stroke-width="${n(7 - q * 1.6 + 1.2)}" stroke-linecap="round"`) + P(smooth(part), `fill="none" stroke="${F}" stroke-width="${n(7 - q * 1.6)}" stroke-linecap="round"`); }
      const rl = []; const b = pts[10 + (k % 5)]; branch(r, b[0], b[1], a + (r() - .5) * 1.4, 22, 3, 1.1, `stroke="${I}" fill="none" opacity=".7"`, rl); s += rl.join('');
    }
    // crown of fine filaments (the deep-sea half)
    for (let k = 0; k < 34; k++) { const a = -Math.PI / 2 + (k / 33 - .5) * 1.6, l = 40 + r() * 46, x1 = cx + Math.cos(a) * 18, y1 = 300 + Math.sin(a) * 6, x2 = cx + Math.cos(a) * l * 1.2, y2 = 300 + Math.sin(a) * l; s += P(`M${n(x1)} ${n(y1)}Q${n((x1 + x2) / 2 + (r() - .5) * 14)} ${n((y1 + y2) / 2)} ${n(x2)} ${n(y2)}`, `fill="none" stroke="${I}" stroke-width=".7" opacity=".75"`) + C(x2, y2, 1.6, `fill="${I}"`); }
    // the seed pod body
    const pod = mirror([[cx, 296], [cx + 40, 316], [cx + 70, 376], [cx + 80, 452], [cx + 70, 528], [cx + 44, 584], [cx, 612]], cx);
    s += P(smooth(pod, true), `fill="${F}" stroke="${I}" stroke-width="1.8"`);
    for (let m = -3; m <= 3; m++) { if (!m) continue; const pts = []; for (let y = 300; y <= 608; y += 12) { const t = (y - 296) / 316, w = Math.sin(t * Math.PI) * 78; pts.push([cx + w * m / 3.6, y]); } s += P(smooth(pts), `fill="none" stroke="${I}" stroke-width=".7" opacity=".55"`); }
    for (let i = 0; i < 520; i++) { const t = r(), y = 300 + t * 308, w = Math.sin(t * Math.PI) * 76, u = Math.pow(r(), .6); s += C(cx - w * u, y, .55, `fill="${I}" opacity="${n(.15 + u * .55)}"`); }
    // one vertical phosphor-green slit eye
    s += P(`M${cx} 410Q${cx + 26} 455 ${cx} 500Q${cx - 26} 455 ${cx} 410Z`, `fill="#000" stroke="${I}" stroke-width="1.3"`) + pupil(cx, 455, 3.4, 33, pal);
    // leader lines
    const lead = (x1, y1, x2, y2, txt, end) => L(x1, y1, x2, y2, `stroke="${I}" stroke-width=".6"`) + C(x1, y1, 2.2, `fill="${I}"`) + T(x2 + (end ? -6 : 6), y2 + 4, txt, `${TECH} font-size="10.5" letter-spacing="1.6" fill="${I}" ${end ? 'text-anchor="end"' : ''}`);
    s += lead(cx + 70, 400, 600, 370, 'SEED CASING') + lead(cx + 14, 455, 600, 455, 'SLIT EYE') + lead(cx + 30, 290, 600, 250, 'FILAMENTS (34)') + lead(cx - 60, 700, 200, 720, 'TENDRILS (8)', true);
    // scale bar
    s += L(92, 812, 212, 812, `stroke="${I}" stroke-width="1.2"`); for (let k = 0; k <= 5; k++) s += L(92 + k * 24, 806, 92 + k * 24, 818, `stroke="${I}" stroke-width=".8"`);
    s += T(92, 834, '0', `${TECH} font-size="9.5" fill="${I}"`) + T(212, 834, '5 CM', `${TECH} font-size="9.5" text-anchor="end" fill="${I}"`);
    // plate data
    const row = (y, k, v) => T(300, y, k, `${TECH} font-size="12" letter-spacing="2.4" fill="${I}" opacity=".7"`) + (v ? T(410, y, v, `${TECH} font-size="12" letter-spacing="2.4" fill="${I}"`) : '');
    s += L(300, 790, 708, 790, `stroke="${I}" stroke-width=".6" opacity=".6"`);
    s += row(818, 'SPECIES', 'UNKNOWN') + row(848, 'ORIGIN', '') + glyphs(r, 411, 849, 8, 10, `stroke="${I}" stroke-width="1.1"`) + row(878, 'STATUS', '');
    s += T(410, 878, 'DECEASED', `${TECH} font-size="12" letter-spacing="2.4" fill="${I}" opacity=".55"`) + L(406, 874, 512, 874, `stroke="${R}" stroke-width="2.4"`) + T(526, 878, 'ALIVE', `${TECH} font-size="12" letter-spacing="2.4" fill="${I}"`);
    s += T(708, 918, '9°07′N 7°14′E', `${TECH} font-size="7" letter-spacing="1" text-anchor="end" fill="${I}" opacity=".55"`);
    return s;
  };

  /* =======================================================================
     RENDERING
     ======================================================================= */
  function render(key, o = {}) {
    const fn = ART[key] || ART.masquerade;
    const pal = typeof o.pal === 'object' ? o.pal : PALETTES[o.pal || 'dark'];
    const p = 'vg' + (++UID) + '_';
    const r = rng(seedOf(key) + (o.seed || 0) * 7919);
    let body = fn({ p, pal, r, o });
    body = body.replace(/__P__/g, p);
    const misreg = o.mis === true && !!pal.bg;
    let out = `<defs>${defs(p, pal)}<g id="${p}m">${body}</g></defs>`;
    if (pal.bg) out += `<rect x="-20" y="-20" width="840" height="1040" fill="${pal.bg}"/>`;
    if (misreg) out += `<use href="#${p}m" transform="translate(3.2 1.4)" filter="url(#${p}red)"/>`;
    out += `<use href="#${p}m" ${o.rough ? `filter="url(#${p}rough)"` : ''}/>`;
    if (pal.bg && o.vig !== false) out += `<rect width="800" height="1000" fill="url(#${p}vig)"/>`;
    if (o.inner) return out;
    const vb = o.viewBox || '0 0 800 1000';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="${o.par || 'xMidYMid slice'}" class="vg-art ${o.cls || ''}" role="img" aria-label="${esc(o.label || key)}" ${o.attrs || ''}>${out}</svg>`;
  }

  /* ---------- garments (Drop 001: washed black only) ---------- */
  const FABRIC = {
    black: { fabric: '#1a1918', seam: '#2e2c2a', print: { bg: null, fill: '#1a1918', ink: BONE, red: RED, green: GREEN, glow: true }, name: 'Washed black' }
  };
  const SHAPES = {
    tee: { front: 'M212 64Q300 118 388 64L470 84L584 176L530 258L470 222L470 682Q300 694 130 682L130 222L70 258L16 176L130 84Z', back: 'M212 64Q300 84 388 64L470 84L584 176L530 258L470 222L470 682Q300 694 130 682L130 222L70 258L16 176L130 84Z', art: [136, 104, 328, 410], neck: 'M212 64Q300 118 388 64M220 66Q300 128 380 66', nape: 92, hem: [130, 470, 640] },
    longsleeve: { front: 'M214 64Q300 116 386 64L466 84Q520 104 540 170L586 600L536 610L486 260L470 250L470 682Q300 694 130 682L130 250L114 260L64 610L14 600L60 170Q80 104 134 84Z', back: 'M214 64Q300 82 386 64L466 84Q520 104 540 170L586 600L536 610L486 260L470 250L470 682Q300 694 130 682L130 250L114 260L64 610L14 600L60 170Q80 104 134 84Z', art: [165, 106, 270, 338], neck: 'M214 64Q300 116 386 64M222 66Q300 126 378 66', cuffs: true, nape: 90, hem: [130, 470, 640], sleeve: [[88, 200], [52, 560]] },
    hoodie: { front: 'M196 74Q300 128 404 74L484 102Q544 132 556 222L584 586L522 596L490 300L486 662Q300 678 114 662L110 300L78 596L16 586L44 222Q56 132 116 102Z', back: 'M196 74Q300 96 404 74L484 102Q544 132 556 222L584 586L522 596L490 300L486 662Q300 678 114 662L110 300L78 596L16 586L44 222Q56 132 116 102Z', art: [140, 196, 320, 400], hood: 'M196 74Q186 8 300 2Q414 8 404 74Q300 132 196 74Z', pocket: 'M186 470H414L444 604H156Z', nape: 226, hem: [114, 486, 620] }
  };

  function eyeEmbroidery(x, y, s) {
    let g = '';
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; g += L(x + Math.cos(a) * s * .34, y + Math.sin(a) * s * .5, x + Math.cos(a) * s * .5, y + Math.sin(a) * s * .62, `stroke="${BONE}" stroke-width=".9" opacity=".8"`); }
    return g + `<svg x="${n(x - s * .55)}" y="${n(y - s * .55)}" width="${n(s * 1.1)}" height="${n(s * 1.1)}" viewBox="0 0 100 100">${markInner('emb')}</svg>`;
  }

  function garment(prod, side = 'back', color = 'black') {
    const fab = FABRIC.black; const sh = SHAPES[prod.garment] || SHAPES.tee;
    const p = 'gm' + (++UID) + '_'; const path = sh[side];
    let s = `<defs><clipPath id="${p}c"><path d="${path}"/></clipPath>
<pattern id="${p}w" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0H3M0 0V3" stroke="#fff" stroke-width=".35" opacity=".5"/></pattern>
<linearGradient id="${p}sh" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
<radialGradient id="${p}hl" cx=".45" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="${p}ds" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter></defs>`;
    s += `<ellipse cx="300" cy="700" rx="230" ry="16" fill="#000" opacity=".7" filter="url(#${p}ds)"/>`;
    if (sh.hood && side === 'front') s += `<path d="${sh.hood}" fill="${fab.seam}"/><path d="M212 76Q300 120 388 76Q380 30 300 26Q220 30 212 76Z" fill="#000" opacity=".55"/>`;
    s += `<path d="${path}" fill="${fab.fabric}"/>`;
    let g = '';
    if (side === 'back') {
      const [ax, ay, aw, ah] = sh.art;
      g += `<svg x="${ax}" y="${ay}" width="${aw}" height="${ah}" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid meet">${render(prod.art, { pal: fab.print, inner: true, mis: false, vig: false })}</svg>`;
      if (prod.redSeam) g += L(300, sh.hood ? 214 : 70, 300, 676, `stroke="${RED}" stroke-width="2.6"`) + L(300, sh.hood ? 214 : 70, 300, 676, `stroke="#000" stroke-width=".6" stroke-dasharray="3 3" opacity=".5"`);
    } else {
      if (prod.front && prod.front.type === 'eye') g += eyeEmbroidery(396, 212, 40);
      if (prod.front && prod.front.type === 'code') g += `<text x="388" y="214" text-anchor="middle" ${SERIF} font-weight="700" font-size="19" letter-spacing="2" fill="${BONE}" transform="translate(0 -70) scale(1 1.33)">${esc(prod.front.text)}</text>`;
      if (prod.sleeve && sh.sleeve) {
        const [[x1, y1], [x2, y2]] = sh.sleeve, ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
        const txt = `<text x="0" y="0" ${SERIF} font-weight="700" font-size="15" letter-spacing="1.5" fill="${BONE}" textLength="${n(Math.hypot(x2 - x1, y2 - y1))}" lengthAdjust="spacingAndGlyphs" transform="scale(1 1.3)">${esc(prod.sleeve)}</text>`;
        g += `<g transform="translate(${x1} ${y1}) rotate(${n(ang)})"><clipPath id="${p}s1"><rect x="0" y="-30" width="400" height="22"/></clipPath><clipPath id="${p}s2"><rect x="0" y="-8" width="400" height="20"/></clipPath><g clip-path="url(#${p}s1)">${txt}</g><g clip-path="url(#${p}s2)" transform="translate(3 0)">${txt}</g></g>`;
      }
    }
    g += `<path d="${path}" fill="url(#${p}w)" opacity=".16"/><rect y="-10" width="600" height="730" fill="url(#${p}sh)"/><rect y="-10" width="600" height="730" fill="url(#${p}hl)"/>`;
    g += `<path d="M150 300Q170 420 160 640M450 290Q430 430 444 650M300 240Q290 400 306 660" fill="none" stroke="#000" stroke-width="18" opacity=".08"/>`;
    s += `<g clip-path="url(#${p}c)">${g}</g>`;
    if (sh.hood && side === 'back') s += `<path d="M190 80Q170 0 300 -4Q430 0 410 80Q420 190 300 214Q180 190 190 80Z" fill="${fab.fabric}" stroke="${fab.seam}" stroke-width="2"/><path d="M300 -2V212" stroke="${fab.seam}" stroke-width="1.4"/>`;
    s += `<path d="${path}" fill="none" stroke="${fab.seam}" stroke-width="1.6"/>`;
    s += `<path d="M${sh.hem[0] + 4} 668Q300 680 ${sh.hem[1] - 4} 668" fill="none" stroke="${fab.seam}" stroke-width="1" stroke-dasharray="3 3"/>`;
    if (sh.cuffs) s += `<path d="M14 600L64 610M536 610L586 600M18 580L66 590M534 590L582 580" stroke="${fab.seam}" stroke-width="1.4"/>`;
    if (sh.neck && side === 'front') s += `<path d="${sh.neck}" fill="none" stroke="${fab.seam}" stroke-width="3"/>`;
    if (sh.pocket && side === 'front') s += `<path d="${sh.pocket}" fill="none" stroke="${fab.seam}" stroke-width="2"/><path d="M262 104L258 250M338 104L342 250" stroke="${fab.seam}" stroke-width="3" fill="none"/>`;
    // black-sun nape mark (back) and the blood-red loop tab at the wearer's left hem
    if (side === 'back') s += C(300, sh.nape, 6.5, `fill="#000" stroke="${BONE}" stroke-width="1.1"`) + C(304, sh.nape - 4, 1.4, `fill="${BONE}"`);
    const tabX = side === 'front' ? sh.hem[1] : sh.hem[0], dir = side === 'front' ? 1 : -1;
    s += P(`M${tabX} ${sh.hem[2]}h${dir * 12}a7 7 0 0 ${dir > 0 ? 1 : 0} 0 14h${-dir * 12}`, `fill="${RED}" stroke="#000" stroke-width=".6"`);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -10 600 730" class="vg-garment" role="img" aria-label="${esc(prod.name)}, ${side} view, mockup">${s}</svg>`;
  }

  // Close-up of the printed artwork on fabric, with the woven label and red tab.
  function detail(prod) {
    const fab = FABRIC.black; const p = 'dt' + (++UID) + '_';
    const vb = (prod.detail || [240, 220, 320, 320]).join(' ');
    let s = `<defs><pattern id="${p}w" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H4M1 0V4" stroke="#fff" stroke-width=".6" opacity=".5"/></pattern>
<filter id="${p}crack" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="3" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.1" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs>`;
    s += `<rect width="800" height="800" fill="${fab.fabric}"/>`;
    s += `<g filter="url(#${p}crack)"><svg width="800" height="800" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${render(prod.art, { pal: fab.print, inner: true, mis: false, vig: false })}</svg></g>`;
    s += `<rect width="800" height="800" fill="url(#${p}w)" opacity=".22"/>`;
    s += `<path d="M0 712H800" stroke="${fab.seam}" stroke-width="22"/><path d="M0 704H800M0 720H800" stroke="${BONE}" stroke-width="1.4" stroke-dasharray="7 5" opacity=".45"/>`;
    s += `<path d="M78 700v44a10 10 0 0 0 20 0v-44" fill="${RED}" stroke="#000" stroke-width="1"/>`;
    s += `<g transform="translate(560 650) rotate(-2)"><rect width="200" height="48" fill="#0b0b0b" stroke="#2a2a2a"/><text x="100" y="24" text-anchor="middle" ${SERIF} font-size="17" fill="${BONE}">velour ghost</text><text x="100" y="39" text-anchor="middle" ${TECH} font-size="8" letter-spacing="2" fill="${BONE}" opacity=".7">${esc(prod.code)}</text></g>`;
    s += `<radialGradient id="${p}v" cx=".5" cy=".5" r=".7"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient><rect width="800" height="800" fill="url(#${p}v)"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" class="vg-detail" role="img" aria-label="${esc(prod.name)}, close-up of print and fabric, mockup">${s}</svg>`;
  }

  /* ---------- the Eye: green almond, ivory outline ---------- */
  function markInner(id) {
    const g = 'mk' + id + (++UID);
    return `<defs><filter id="${g}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<path d="M50 6C78 6 92 26 92 50C92 74 78 94 50 94C22 94 8 74 8 50C8 26 22 6 50 6ZM50 15C32 15 24 31 24 50C24 69 32 85 50 85C68 85 76 69 76 50C76 31 68 15 50 15Z" fill="${BONE}" fill-rule="evenodd"/>
<g filter="url(#${g})"><path d="M50 20Q71 50 50 80Q29 50 50 20Z" fill="${GREEN}"/></g>
<ellipse class="vg-mark__slit" cx="50" cy="50" rx="2.6" ry="17" fill="#06140b"/>`;
  }
  function mark(o = {}) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="vg-mark ${o.cls || ''}" aria-hidden="true">${markInner('m')}</svg>`;
  }

  window.VGArt = { render, garment, detail, mark, FABRIC, keys: Object.keys(ART) };
})();
