/* qtj.me, the home page: its figures, then the bar, the menu and the switch between light and dark.
   No library and no build step. Every figure is an SVG drawn at its real width, so it stays sharp and its text keeps
   one size; all are drawn again when the window changes. Every simulation is a pure function of a seed.

   In this file: the opening outbreak, the same outbreak as three models read it, three hosts, networks to share, a
   tree of species, an invaded plot, what a study can settle, the career, early detection, methods and projects, Footprint, the bar, light and dark,
   the interactive explorations. */
(() => {
// a figure whose element is no longer in index.html draws into nothing, so any section can be removed
const none = {}, $ = id => document.getElementById(id) || (none[id] ||= document.createElement('div'));
const f1 = n => Math.round(n * 10) / 10;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// a small seeded random number generator (mulberry32)
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- The opening: an outbreak, one animal at a time ----------
   Breeding farms -> finishing farms -> slaughterhouse, in daily steps.
   A run is a pure function of its seed. Day 0 to 180 is what the page counts;
   ten days either side let the ribbons run off the edges. */
const P = { first: -10, last: 190, end: 180, burn: 200, breeding: 3, finishing: 5,
  beta: 0.34, recover: 1 / 17, birth: [1.3, 1.0, 0.8], start: 40, keep: 26,
  batch: [22, 30], shipEvery: [15, 22], stay: 74, pickup: 9, delivery: [24, 32] };

function simulate(seed) {
  const R = rng(seed), int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
  const poisson = m => { let k = 0, p = Math.exp(-m), c = p; const s = R(); while (s > c) { k++; p *= m / k; c += p; } return k; };
  const nf = P.breeding + P.finishing, SL = nf, span = P.last - P.first + 1;
  const herd = Array.from({ length: nf }, () => []);
  const N = herd.map(() => new Float32Array(span)), I = herd.map(() => new Float32Array(span));
  const past = Array.from({ length: P.breeding }, () => []), next = past.map(() => -P.burn + int(3, 14));
  const animals = [], moves = [], deliveries = [], intros = [];
  const add = (farm, day) => { const a = { id: animals.length, inf: null, rec: null, by: null, at: null, src: null, stops: [{ farm, from: day, to: null }] }; animals.push(a); herd[farm].push(a); return a; };
  const infect = (a, day, farm, by, src) => { a.inf = day; a.at = farm; a.by = by; a.src = src; };
  const ill = a => a.inf !== null && a.rec === null;
  const send = (go, to, day) => go.forEach(a => { a.stops[a.stops.length - 1].to = day; a.stops.push({ farm: to, from: day, to: to === SL ? day : null }); });

  const importDay = int(14, 24), wildDay = int(44, 62), wildFarm = P.breeding + int(1, P.finishing - 1);
  for (let f = 0; f < P.breeding; f++) for (let i = 0; i < P.start; i++) add(f, -P.burn);

  for (let day = -P.burn; day <= P.last; day++) {
    for (let f = 0; f < P.breeding; f++) for (let k = poisson(P.birth[f]); k > 0; k--) add(f, day);

    if (day === importDay) { [add(0, day), add(0, day)].forEach(a => infect(a, day, 0, null, 0)); intros.push({ src: 0, farm: 0, day }); }
    if (day === wildDay) {
      const pool = herd[wildFarm].filter(a => a.inf === null);
      if (pool.length) { infect(pool[int(0, pool.length - 1)], day, wildFarm, null, 1); intros.push({ src: 1, farm: wildFarm, day }); }
    }

    // trade: a farm ships its oldest animals to its last partner, a past one or a new one
    for (let f = 0; f < P.breeding; f++) if (day >= next[f] && herd[f].length > P.keep + P.batch[0]) {
      const h = past[f], last = h[h.length - 1], u = R(), known = [...new Set(h)].filter(g => g !== last), fresh = [];
      for (let g = P.breeding; g < nf; g++) if (!h.includes(g)) fresh.push(g);
      const to = last !== undefined && u < 0.3 ? last : known.length && (u < 0.82 || !fresh.length) ? known[int(0, known.length - 1)] : fresh.length ? fresh[int(0, fresh.length - 1)] : last;
      h.push(to);
      const go = herd[f].splice(0, Math.min(int(...P.batch), herd[f].length - P.keep));
      send(go, to, day); herd[to].push(...go);
      if (day >= P.first) moves.push({ id: moves.length, day, from: f, to, n: go.length, inf: go.filter(ill).length, who: go.map(a => a.id) });
      next[f] = day + int(...P.shipEvery);
    }

    // slaughter: one delivery every nine days, from the farm with most animals ready
    if (((day % P.pickup) + P.pickup) % P.pickup === 3) {
      let best = -1, ready = 0;
      for (let g = P.breeding; g < nf; g++) { const r = herd[g].filter(a => day - a.stops[a.stops.length - 1].from >= P.stay).length; if (r > ready) { ready = r; best = g; } }
      if (ready >= 14) {
        const go = herd[best].splice(0, Math.min(int(...P.delivery), ready)); send(go, SL, day);
        // one fixed random order per delivery, so testing more animals only ever adds
        const order = go.slice(); for (let i = order.length - 1; i > 0; i--) { const j = int(0, i); [order[i], order[j]] = [order[j], order[i]]; }
        if (day >= P.first) {
          const m = { id: moves.length, day, from: best, to: SL, n: go.length, inf: go.filter(ill).length, who: go.map(a => a.id) };
          moves.push(m); if (day >= 0 && day <= P.end) deliveries.push({ move: m, order: order.map(a => ({ id: a.id, pos: ill(a) })) });
        }
      }
    }

    // infection inside each herd, then recovery
    for (let f = 0; f < nf; f++) {
      const h = herd[f], src = h.filter(ill);
      if (src.length) {
        const p = 1 - Math.exp(-P.beta * src.length / h.length);
        for (const a of h) if (a.inf === null && R() < p) { const b = src[int(0, src.length - 1)]; infect(a, day, f, b.id, b.src); }
        for (const a of src) if (a.inf < day && R() < P.recover) a.rec = day;
      }
      if (day >= P.first) { N[f][day - P.first] = h.length; I[f][day - P.first] = h.filter(ill).length; }
    }
  }
  // what the record between day 0 and 180 shows about each partnership
  const met = {}, lastTo = {};
  moves.forEach(m => { if (m.to === SL || m.day < 0) return; const key = m.from + '>' + m.to; m.kind = !met[key] ? 'begin' : lastTo[m.from] === m.to ? 'persist' : 'return'; met[key] = 1; lastTo[m.from] = m.to; });
  const hit = new Set(), counted = animals.filter(a => a.inf !== null && a.inf <= P.end);
  counted.forEach(a => hit.add(a.at));
  moves.forEach(m => { if (m.to !== SL && m.inf && m.day <= P.end) hit.add(m.to); });
  return { seed, nf, SL, N, I, animals, moves, deliveries, intros, hit, total: counted.length };
}

/* What testing k animals per delivery recovers. From each positive animal, walk back through
   whoever infected whom, and through the herds and shipments they were in, to the introduction. */
function recover(S, k) {
  const spans = Array.from({ length: S.nf }, () => []), used = new Set(), roots = new Set(), farms = new Set(), positive = new Set(), seen = new Set();
  S.deliveries.forEach((d, i) => d.order.slice(0, k).forEach(o => {
    if (!o.pos) return;
    positive.add(i);
    let a = S.animals[o.id], t = d.move.day;
    while (a) {
      const key = a.id + ':' + t; if (seen.has(key)) break; seen.add(key);
      for (let s = a.stops.length - 1; s >= 0; s--) {
        const st = a.stops[s], end = Math.min(st.to ?? t, t), start = Math.max(st.from, a.inf);
        if (st.farm !== S.SL && end >= start) { spans[st.farm].push([start, end]); farms.add(st.farm); }
        if (st.from > a.inf && st.from <= t) { const m = S.moves.find(m => m.day === st.from && m.to === st.farm && m.who.includes(a.id)); if (m) used.add(m.id); }
        if (st.from <= a.inf) break;
      }
      if (a.by === null) { roots.add(a.src); break; }
      t = a.inf; a = S.animals[a.by];
    }
  }));
  return { k, used, roots, farms, positive, spans: spans.map(L => {
    const out = []; L.sort((p, q) => p[0] - q[0]);
    for (const [s, e] of L) { const z = out[out.length - 1]; if (z && s <= z[1] + 1) z[1] = Math.max(z[1], e); else out.push([s, e]); }
    return out; }) };
}

/* Ribbons and bands share one scale, so animals are conserved: a shipment leaves one
   herd and joins the next at the thickness of its batch. */
function geometry(S, w, h, o) {
  const d0 = P.first + 2, d1 = P.last - 2, x = d => (d - d0) * w / (d1 - d0);
  const smooth = A => A.map((_, i) => { let s = 0, c = 0; for (let j = -3; j <= 3; j++) if (A[i + j] !== undefined) { const q = 4 - Math.abs(j); s += q * A[i + j]; c += q; } return s / c; });
  const N = S.N.map(smooth), I = S.I.map(smooth), max = N.map(a => Math.max(...a));
  const k = (h - o.top - o.foot - o.gap * (S.nf - 2) - o.tier * 2) / max.reduce((a, b) => a + b);
  const y = []; let c = o.top;
  for (let f = 0; f < S.nf; f++) { if (f) c += f === P.breeding ? o.tier : o.gap; y[f] = c + k * max[f] / 2; c += k * max[f]; }
  const yS = c + o.tier, at = (f, d) => N[f][Math.max(0, Math.min(N[f].length - 1, Math.round(d) - P.first))];
  const shape = (A, f, i0, i1, thin) => { let u = '', l = ''; for (let i = i0; i <= i1; i++) { const X = f1(x(i + P.first)), t = Math.max(k * A[f][i] / 2, thin); u += (u ? 'L' : 'M') + X + ' ' + f1(y[f] - t); l = 'L' + X + ' ' + f1(y[f] + t) + l; } return u + l + 'Z'; };
  const herd = f => shape(N, f, 0, N[f].length - 1, 0);
  const sick = f => { const A = I[f], n = A.length; let out = '', i = 0; while (i < n) { while (i < n && A[i] < 0.05) i++; let j = i; while (j < n && A[j] >= 0.05) j++; if (j > i) out += shape(I, f, i, j - 1, o.thin); i = j; } return out; };
  const band = m => {
    const wd = k * m.n, X = x(m.day), s = x(d0 + o.slant), a = y[m.from] + k * at(m.from, m.day - 2) / 2 - wd / 2;
    if (m.to === S.SL) { const r = Math.min(26, (yS - a) * 0.7); return { m, wd, d: `M${f1(X - s)} ${f1(a)}C${f1(X - 1)} ${f1(a)} ${f1(X)} ${f1(a + 3)} ${f1(X)} ${f1(a + r)}V${f1(yS)}` }; }
    const b = y[m.to] - k * at(m.to, m.day + 2) / 2 + wd / 2;
    return { m, wd, d: `M${f1(X - s)} ${f1(a)}C${f1(X + s * .5)} ${f1(a)} ${f1(X - s * .5)} ${f1(b)} ${f1(X + s)} ${f1(b)}` };
  };
  return { x, y, yS, k, N, at, max, herd, sick, bands: S.moves.filter(m => m.day > d0 - 5 && m.day < d1 + 5).map(band) };
}
const line = (d, wd, col, more = '') => `<path d="${d}" fill="none" stroke="var(--${col})" stroke-width="${f1(wd)}" ${more}/>`;
const halo = (b, col, gap = 3) => line(b.d, b.wd + gap, 'field') + line(b.d, b.wd, col);
const tag = (X, Y, t, more = '') => `<text x="${f1(X)}" y="${f1(Y)}" stroke="var(--field)" stroke-width="4" stroke-linejoin="round" paint-order="stroke" ${more}>${t}</text>`;

// herds and trade, with the infection painted in one colour
function world(S, G, col, path, labels = '') {
  const calm = G.bands.filter(b => !b.m.inf), hot = G.bands.filter(b => b.m.inf); let s = '';
  calm.forEach(b => s += halo(b, 'band'));
  for (let f = 0; f < S.nf; f++) s += `<path d="${G.herd(f)}" fill="var(--herd)" stroke="var(--field)" stroke-width="1.6"/>`;
  s += labels; // under the infection, so no label ever cuts a traced path
  hot.forEach(b => s += halo(b, 'band'));
  for (let f = 0; f < S.nf; f++) s += `<path d="${G.sick(f)}" fill="var(--${col})"/>`;
  hot.forEach(b => s += line(b.d, Math.max(path * .7, G.k * b.m.inf), col));
  return s;
}

const hero = { seed: 792, k: 8, S: null };
function paintHero() {
  const el = $('outbreak'), w = el.clientWidth, phone = w < 700, S = hero.S; if (!w) return;
  // on a large screen the figure fills the first view: with all of its controls, or else with all but the small print
  const above = el.getBoundingClientRect().top + scrollY, ctl = el.nextElementSibling, small = ctl.querySelector('.note'), left = innerHeight - above - ctl.offsetHeight, short = left + ctl.offsetHeight - (small.offsetTop - ctl.offsetTop);
  const h = phone ? 344 : Math.round(Math.max(300, Math.min(500, left < 340 ? short : left))), room = w * P.pickup / 196, cols = room < 40 && phone ? 3 : 4, dot = Math.min(9, (room - 3) / cols), rows = Math.ceil(20 / cols), pad = Math.max(w * .05, 16);
  const narrow = w < 1000, o = { top: phone ? 40 : 42, gap: phone ? 7 : 9, tier: narrow ? 33 : 30, foot: rows * dot + 32, slant: phone ? 6 : 4.5, thin: .8 };
  const G = hero.G = geometry(S, w, h, o), path = hero.path = phone ? 3 : 4;
  hero.dot = { dot, cols };
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const L = Math.max(phone ? 5 : pad, (w - 1240) / 2), yF = G.y[P.breeding] - G.k * G.max[P.breeding] / 2 - 9, size = phone ? 'style="font-size:12px"' : '';
  el.innerHTML = `<defs><clipPath id="fwd"><rect x="0" y="0" width="${w}" height="${h}"/></clipPath><clipPath id="bwd"><rect x="0" y="0" width="${w}" height="${h}"/></clipPath></defs>
  <g clip-path="url(#fwd)">${world(S, G, 'miss', path, (narrow ? tag(L, yF - 13, 'Finishing', size) + tag(L, yF + 1, 'farms', size) : tag(L, yF, 'Finishing farms')) + tag(L, G.yS - 8, 'Slaughterhouse'))}</g><g id="g-back" clip-path="url(#bwd)"></g><g id="g-tests" aria-hidden="true"></g><g id="g-marks"></g>
  ${tag(L, G.y[0] - G.k * G.max[0] / 2 - 25, 'Breeding farms')}
  ${[0, 30, 60, 90, 120, 150, 180].map(d => `<text x="${f1(G.x(d))}" y="${h - 7}" text-anchor="${d ? 'middle' : 'start'}">${d ? d : 'day 0'}</text>`).join('')}`;
  paintTests();
}
function paintTests() {
  const { S, G, k, path } = hero, r = recover(S, k), { dot, cols } = hero.dot, w = $('outbreak').clientWidth; let s = '', t = '', m = '';
  s += `<defs>${r.spans.map((L, f) => `<clipPath id="s${f}">${L.map(([a, b]) => `<rect x="${f1(G.x(a))}" y="0" width="${f1(G.x(b) - G.x(a))}" height="999"/>`).join('')}</clipPath>`).join('')}</defs>`;
  r.spans.forEach((L, f) => { if (L.length) s += `<path d="${G.sick(f)}" fill="var(--blue)" clip-path="url(#s${f})"/>` + L.map(([a, b]) => line(`M${f1(G.x(a))} ${f1(G.y[f])}H${f1(G.x(b))}`, path, 'blue', 'stroke-linecap="round"')).join(''); });
  G.bands.forEach(b => { if (r.used.has(b.m.id)) s += line(b.d, Math.max(path, G.k * b.m.inf), 'blue'); });
  S.deliveries.forEach(d => { const X = G.x(d.move.day); d.order.slice(0, k).forEach((a, j) => t += `<circle cx="${f1(X + (j % cols - (cols - 1) / 2) * dot)}" cy="${f1(G.yS + dot + Math.floor(j / cols) * dot)}" r="${f1(dot * (a.pos ? .5 : .36))}" fill="var(--${a.pos ? 'blue' : 'herd'})"/>`); });
  S.intros.forEach(i => { const X = G.x(i.day), Y = G.y[i.farm] - G.k * G.at(i.farm, i.day) / 2; m += `<path d="M${f1(X)} ${f1(Y)}l-7-12h14z" fill="var(--${r.roots.has(i.src) ? 'blue' : 'miss'})"/>`;
    // name it on whichever side has no infected shipment passing
    const len = 50, hit = (a, b) => G.bands.filter(({ m }) => m.inf && G.y[m.from] < Y && (m.to === S.SL ? G.yS : G.y[m.to]) > Y - 12 && G.x(m.day) > a - 5 && G.x(m.day) < b + 5).length, left = X > len + 20 && hit(X - 11 - len, X - 11) < hit(X + 11, X + 11 + len);
    m += tag(left ? X - 11 : X + 11, Y - 2, i.src ? 'wildlife' : 'import', left ? 'text-anchor="end"' : ''); });
  $('g-back').innerHTML = s; $('g-tests').innerHTML = t; $('g-marks').innerHTML = m;
  // the sentence under the picture
  const D = S.deliveries.length, p = r.positive.size, all = S.hit.size, imp = r.roots.has(0), wild = r.roots.has(1), two = S.intros.length > 1;
  $('readout').innerHTML = !k ? `With no testing, an outbreak across ${all} farms goes <u class="not">undetected</u>.`
    : !p ? `None of the ${D} deliveries test positive, leaving the outbreak on ${all} farms <u class="not">undetected</u>.`
    : `${p} of ${D} deliveries test${p === 1 ? 's' : ''} positive. Tracing ${p === 1 ? 'it' : 'them'} back <u class="can">identifies</u> ${imp && wild ? 'both introductions' : imp ? 'the import' : 'the introduction from wildlife'} and ${r.farms.size === all ? `all ${all}` : `${r.farms.size} of the ${all}`} infected farms.`
      + (two && imp && !wild ? ' The introduction from wildlife stays <u class="not">unseen</u>.' : wild && !imp ? ' The import stays <u class="not">unseen</u>.' : '');
  $('ntests').textContent = k;
  slider.style.setProperty('--p', k * 5 + '%');
}
// forward in time what happened, then backward what the tests recover
let raf = 0;
function play(forward) {
  cancelAnimationFrame(raf);
  const w = $('outbreak').clientWidth, a = $('fwd').firstChild, b = $('bwd').firstChild;
  const set = (p, q) => { a.setAttribute('width', w * p); b.setAttribute('x', w * (1 - q)); b.setAttribute('width', w * q); $('g-tests').style.opacity = $('g-marks').style.opacity = p < 1 ? 0 : 1; };
  if (still) return set(1, 1);
  const t0 = performance.now(), T1 = forward ? 1300 : 0, T2 = 1500;
  set(forward ? 0 : 1, 0);
  const step = t => { const p = T1 ? Math.max(0, Math.min(1, (t - t0) / T1)) : 1, z = Math.max(0, Math.min(1, (t - t0 - T1 - 250) / T2)), q = 1 - (1 - z) ** 3; set(p, q); if (q < 1) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}

/* ---------- The same outbreak, as three models read it ---------- */
function paintLens(id, lens) {
  const el = $(id), w = el.clientWidth, S = hero.S; if (!w) return;
  const h = w < 420 ? 214 : 244, G = geometry(S, w, h, { top: 12, gap: 7, tier: 18, foot: 0, slant: w < 420 ? 6 : 7, thin: .8 }); let s = '';
  if (lens === 'spread') s = world(S, G, 'blue', 2.6);
  if (lens === 'stock') {
    G.bands.forEach(b => s += halo(b, 'band'));
    for (let f = 0; f < S.nf; f++) s += `<path d="${G.herd(f)}" fill="var(--blue)" stroke="var(--field)" stroke-width="1.6"/>`;
    for (let f = 0; f < S.nf; f++) [22, 92, 158].forEach(d => { const n = S.N[f][d - P.first]; if (G.k * G.at(f, d) > 15) s += `<text x="${f1(G.x(d))}" y="${f1(G.y[f] + 4.5)}" text-anchor="middle" style="fill:#fff;font-weight:600">${n}</text>`; });
  }
  if (lens === 'net') {
    G.bands.filter(b => b.m.to === S.SL).forEach(b => s += halo(b, 'band'));
    G.y.forEach(Y => s += line(`M0 ${f1(Y)}H${w}`, 5, 'band'));
    const col = { begin: 'blue', persist: 'ink', return: 'herd' };
    G.bands.filter(b => b.m.kind).forEach(b => { const { m } = b, X = G.x(m.day), sl = G.x(P.first + 2 + (w < 420 ? 6 : 7)), a = G.y[m.from], c = G.y[m.to]; s += halo({ wd: Math.max(3.5, b.wd * .55), d: `M${f1(X - sl)} ${f1(a)}C${f1(X + sl * .5)} ${f1(a)} ${f1(X - sl * .5)} ${f1(c)} ${f1(X + sl)} ${f1(c)}` }, col[m.kind], 4); });
  }
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
}
function lenses() { paintLens('lens-net', 'net'); paintLens('lens-stock', 'stock'); paintLens('lens-spread', 'spread'); }

const slider = $('howmany');
slider.addEventListener('input', () => { hero.k = +slider.value; cancelAnimationFrame(raf); paintTests(); const w = $('outbreak').clientWidth; $('fwd').firstChild.setAttribute('width', w); $('bwd').firstChild.setAttribute('x', 0); $('bwd').firstChild.setAttribute('width', w); $('g-tests').style.opacity = $('g-marks').style.opacity = 1; });
$('again').addEventListener('click', () => { do { hero.seed = 1 + Math.floor(Math.random() * 1e6); hero.S = simulate(hero.seed); } while (hero.S.hit.size < 3); paintHero(); lenses(); play(true); });

/* ---------- Three hosts, one model ----------
   Wild boar live in groups that meet their neighbours, pigs move from breeding to finishing farms, people live in
   households and meet further away. Each infection has one source, so a positive test can be traced back to the start.
   Coordinates lie on a disc of radius 1; the figure turns the discs and flattens them. */
const HOSTS = ['wild boar', 'pigs', 'people'];
const hosts = { seed: 41, turn: .5, test: [false, true, false], upTo: 99, back: 0, W: null };
function growHosts() {
  for (;; hosts.seed++) {
    const R = rng(hosts.seed * 977 + 5), nodes = [], ties = [], far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const add = (l, x, y, r) => { const n = { l, x, y, r, to: [], gen: -1, from: null, by: null, key: R() }; nodes.push(n); return n; };
    const tie = (a, b, p) => { if (a.to.some(t => t.a === b || t.b === b)) return; const t = { a, b, p, gen: -1 }; ties.push(t); a.to.push(t); b.to.push(t); };
    const near = (a, set) => set.filter(b => b !== a).sort((p, q) => far(p, a) - far(q, a));
    const spots = (n, gap, rim) => { const out = []; while (out.length < n) { const r = Math.sqrt(R()) * rim, t = R() * 6.2832, s = { x: r * Math.cos(t), y: r * Math.sin(t) }; if (out.every(o => far(o, s) > gap)) out.push(s); else gap *= .997; } return out; };
    const group = (l, s, n, spread, size) => { const t0 = R() * 6.28; return Array.from({ length: n }, (_, k) => { const t = t0 + k * 6.2832 / n, r = spread * (.8 + R() * .5); return add(l, s.x + r * Math.cos(t), s.y + r * Math.sin(t), size); }); };

    const herds = spots(7, .5, .76).map(s => group(0, s, 3 + Math.floor(R() * 3), .095, 4.2));
    herds.forEach(g => g.forEach((a, i) => g.slice(i + 1).forEach(b => tie(a, b, .6))));
    const heart = g => ({ x: g.reduce((s, a) => s + a.x, 0) / g.length, y: g.reduce((s, a) => s + a.y, 0) / g.length });
    herds.forEach(g => herds.filter(h => h !== g).sort((p, q) => far(heart(p), heart(g)) - far(heart(q), heart(g))).slice(0, 2).forEach(h => { const a = near(heart(h), g)[0]; tie(a, near(a, h)[0], .5); }));

    const farms = spots(28, .27, .88).map((s, k) => add(1, s.x, s.y, k < 6 ? 6.6 : 4.4)), sell = farms.slice(0, 6), buy = farms.slice(6);
    sell.forEach(a => { const c = near(a, buy); [0, 1, 2, 3 + Math.floor(R() * 3), 7 + Math.floor(R() * 9)].forEach(k => tie(a, c[k], .5)); });
    sell.forEach(a => tie(a, near(a, sell)[0], .35));
    buy.filter(f => !f.to.length).forEach(f => tie(near(f, sell)[0], f, .5)); // every finishing farm buys somewhere

    const homes = spots(12, .36, .82).map(s => group(2, s, 3 + Math.floor(R() * 2), .07, 3.6));
    homes.forEach(g => g.forEach((a, i) => g.slice(i + 1).forEach(b => tie(a, b, .55))));
    const folk = homes.flat();
    homes.forEach(g => { const a = g[0], b = g[1]; tie(a, near(a, folk.filter(f => !g.includes(f)))[0], .4); tie(b, folk.filter(f => !g.includes(f))[Math.floor(R() * (folk.length - g.length))], .25); });

    // where the hosts meet: ties between two discs join places that lie above each other
    const of = l => nodes.filter(n => n.l === l), used = [];
    const meet = (A, B, n, p, ok = () => true) => { const all = []; A.filter(ok).forEach(a => B.forEach(b => all.push([far(a, b), a, b]))); all.sort((p, q) => p[0] - q[0]); let k = 0; for (const [, a, b] of all) { if (k === n) break; if (used.includes(a) || used.includes(b) || used.some(u => (u.l === a.l) && far(u, a) < .3)) continue; tie(a, b, p); used.push(a, b); k++; } };
    meet(of(0), farms, 3, .8); meet(farms, folk, 4, .8); meet(of(0), folk, 1, .8, a => Math.hypot(a.x, a.y) > .62);

    const wild = of(0), start = wild[Math.floor(R() * wild.length)]; start.gen = 0;
    let front = [start], g = 0;
    while (front.length && g < 16) { g++; const next = []; front.forEach(a => a.to.forEach(t => { const b = t.a === a ? t.b : t.a; if (b.gen < 0 && R() < t.p) { b.gen = t.gen = g; b.from = a; b.by = t; next.push(b); } })); front = next; }
    const ill = nodes.filter(n => n.gen >= 0), jumps = ill.filter(n => n.from && n.from.l !== n.l), per = [0, 1, 2].map(l => ill.filter(n => n.l === l).length);
    if (per[0] < 7 || per[1] < 6 || per[2] < 8 || ill.length > 58 || jumps.length < 3) continue;
    // one in three of each host is tested, the same ones whenever that host is chosen
    [0, 1, 2].forEach(l => of(l).sort((a, b) => a.key - b.key).forEach((n, i, all) => n.probe = i < all.length / 3));
    return { nodes, ties, ill, jumps, last: Math.max(...ill.map(n => n.gen)) };
  }
}
function traceHosts() {
  const W = hosts.W, seen = new Set(), hits = W.ill.filter(n => hosts.test[n.l] && n.probe);
  hits.forEach(n => { for (let a = n; a && !seen.has(a); a = a.from) seen.add(a); });
  const jumps = W.jumps.filter(n => seen.has(n)).length, n = W.ill.length, who = list(HOSTS.filter((_, l) => hosts.test[l]));
  W.seen = seen;
  $('hostread').textContent = !who ? `With no testing, all ${n} infections go undetected.` : !hits.length ? `Testing ${who} finds none of the ${n} infections.`
    : `Testing ${who} detects ${hits.length === 1 ? 'one infection' : hits.length + ' infections'}. Tracing ${hits.length === 1 ? 'it' : 'them'} back accounts for ${seen.size} of ${n} infections and ${jumps === W.jumps.length ? 'all' : jumps ? jumps + ' of the' : 'none of the'} ${W.jumps.length} jumps between hosts.`;
}
function paintHosts() {
  const el = $('hosts'), w = el.clientWidth, W = hosts.W; if (!w) return;
  const small = w < 520, rx = Math.min(w / 2 - 8, 356), ry = rx * .32, gap = rx * .68, top = ry + 10, h = Math.round(top + gap * 2 + ry + 12), cx = w / 2;
  const c = Math.cos(hosts.turn), s = Math.sin(hosts.turn), z = small ? .74 : 1, wide = small ? 2.6 : 3.6;
  const X = n => cx + rx * (n.x * c - n.y * s), Y = n => top + n.l * gap + ry * (n.x * s + n.y * c);
  const seg = t => `M${f1(X(t.a))} ${f1(Y(t.a))}L${f1(X(t.b))} ${f1(Y(t.b))}`;
  const ring = (n, r) => `M${f1(X(n) - r)} ${f1(Y(n))}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
  const hot = t => t.gen > 0 && t.gen <= hosts.upTo, sick = n => n.gen >= 0 && n.gen <= hosts.upTo, seen = n => W.seen.has(n) && n.gen >= hosts.back;
  const child = t => t.a.by === t ? t.a : t.b;
  const strokes = (set, calm) => { const d = [[], [], []]; set.forEach(t => d[hot(t) ? (seen(child(t)) ? 2 : 1) : 0].push(seg(t)));
    return `<path d="${d[0].join('')}" fill="none" stroke="var(--herd)" stroke-width="${calm}"/><path d="${d[1].join('')}" fill="none" stroke="var(--miss)" stroke-width="${wide}" stroke-linecap="round"/><path d="${d[2].join('')}" fill="none" stroke="var(--blue)" stroke-width="${wide + .4}" stroke-linecap="round"/>`; };
  let out = '';
  const across = (p, q) => W.ties.filter(t => Math.min(t.a.l, t.b.l) === p && Math.max(t.a.l, t.b.l) === q);
  const long = across(0, 2), behind = t => (Y(t.a) - top - t.a.l * gap) + (Y(t.b) - top - t.b.l * gap) < 0;
  for (let l = 2; l >= 0; l--) {
    const Yc = top + l * gap, here = W.nodes.filter(n => n.l === l);
    if (l === 1) out += strokes(long.filter(behind), 2);
    out += `<ellipse cx="${f1(cx)}" cy="${f1(Yc)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="var(--disc)"/>`;
    out += strokes(W.ties.filter(t => t.a.l === l && t.b.l === l), 1.3);
    if (l < 2) out += strokes(across(l, l + 1), 2);
    if (l === 0) out += strokes(long.filter(t => !behind(t)), 2);
    // nodes sit on top of the ties that end in them
    const lower = l < 2 ? W.nodes.filter(n => n.l === l + 1 && n.to.some(t => t.a.l === l || t.b.l === l)) : [];
    [...lower, ...here].forEach(n => { const r = n.r * z + (sick(n) ? 1.2 : 0); out += `<path d="${ring(n, r)}" fill="var(--${sick(n) ? seen(n) ? 'blue' : 'miss' : 'herd'})"/>`; });
    const tested = here.filter(n => hosts.test[l] && n.probe && hosts.upTo >= W.last);
    out += `<path d="${tested.map(n => ring(n, n.r * z + 4.4 * z)).join('')}" fill="none" stroke="var(--ink)" stroke-width="${small ? 1.3 : 1.7}"/>`;
    out += `<text x="${f1(cx - rx)}" y="${f1(Yc - ry * .74)}" style="font-size:${small ? 14 : 17}px;font-weight:600">${HOSTS[l][0].toUpperCase() + HOSTS[l].slice(1)}</text>`;
  }
  hosts.box = { cx, rx, ry, top, gap };
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = out;
  el.setAttribute('aria-valuenow', String(Math.round(((hosts.turn * 57.3) % 360 + 360) % 360)));
  document.querySelectorAll('[data-host]').forEach(b => b.setAttribute('aria-pressed', String(hosts.test[b.dataset.host])));
}
// forward in time what happened, then backward what the tests reveal
let hostRaf = 0;
function playHosts(forward) {
  cancelAnimationFrame(hostRaf); const last = hosts.W.last, t0 = performance.now(), T1 = forward ? 1300 : 0, T2 = 900;
  if (still) { hosts.upTo = 99; hosts.back = 0; return paintHosts(); }
  const step = t => { const p = T1 ? Math.min(1, (t - t0) / T1) : 1, q = Math.max(0, Math.min(1, (t - t0 - T1 - 150) / T2)); hosts.upTo = p < 1 ? Math.floor(p * (last + 1)) : 99; hosts.back = q < 1 ? Math.ceil((1 - q) * (last + 1)) : 0; paintHosts(); if (q < 1) hostRaf = requestAnimationFrame(step); };
  hostRaf = requestAnimationFrame(step);
}
const pickHost = l => { hosts.test[l] = !hosts.test[l]; traceHosts(); playHosts(false); };
document.querySelectorAll('[data-host]').forEach(b => b.addEventListener('click', () => pickHost(+b.dataset.host)));
$('hostagain').addEventListener('click', () => { hosts.seed += 1 + Math.floor(Math.random() * 9999); hosts.W = growHosts(); traceHosts(); playHosts(true); });
{
  const el = $('hosts'); let from = null, moved = 0;
  el.addEventListener('pointerdown', e => { from = e.clientX; moved = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (from === null) return; const d = e.clientX - from; from = e.clientX; moved += Math.abs(d); hosts.turn -= d * .008; paintHosts(); });
  el.addEventListener('pointercancel', () => from = null);
  el.addEventListener('pointerup', e => { // a press without a drag chooses the host under it
    if (from !== null && moved < 6) { const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = hosts.box, l = [0, 1, 2].find(l => ((x - b.cx) / b.rx) ** 2 + ((y - b.top - l * b.gap) / b.ry) ** 2 < 1); if (l !== undefined) pickHost(l); }
    from = null; });
  el.addEventListener('keydown', e => { const d = { ArrowLeft: .12, ArrowDown: .12, ArrowRight: -.12, ArrowUp: -.12 }[e.key]; if (d) { e.preventDefault(); hosts.turn += d; paintHosts(); } });
  // turn once when the figure first comes into view, to show that it turns
  if (!still) { const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); const end = hosts.turn, t0 = performance.now(); const step = t => { if (from !== null) return; const p = Math.min(1, (t - t0) / 1500); hosts.turn = end + .7 * (1 - p) ** 3; paintHosts(); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }, { threshold: .5 }); io.observe(el); }
}

/* ---------- Networks to share ----------
   Six breeding farms sell to sixteen finishing farms, mostly nearby. The copy takes each partnership from the
   records, or draws it anew by the rules learnt from them. Utility: do the same farms run the same risk?
   Privacy lost: how many of the copy's partnerships are real ones? */
const share = { seed: 12, c: .35, B: 6, F: 16 };
function growShare() {
  const R = rng(share.seed * 131), { B, F } = share, pull = Array.from({ length: F }, () => .6 + R() * 1.2), deals = [];
  const weight = (b, f) => pull[f] * Math.exp(-Math.abs(b / (B - 1) - f / (F - 1)) * 2.2);
  const draw = (b, not) => { const w = pull.map((_, f) => not.has(f) ? 0 : weight(b, f)); let u = R() * w.reduce((a, c) => a + c); for (let f = 0; f < F; f++) if ((u -= w[f]) <= 0) return f; return F - 1; };
  for (let b = 0; b < B; b++) { const real = new Set(), anew = new Set(), n = 3 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) { const f = draw(b, real); real.add(f); const g = draw(b, anew); anew.add(g); deals.push({ b, f, g, v: 1 + Math.floor(R() * 5), u: R() }); } }
  // spread the thresholds evenly, so that every step of the slider changes something
  deals.slice().sort((p, q) => p.u - q.u).forEach((d, i) => d.u = (i + .5) / deals.length);
  share.deals = deals;
}
function readShare() {
  const { deals, F, c } = share, key = (b, f) => b * 100 + f, real = new Map(), made = new Map();
  const put = (m, b, f, v) => m.set(key(b, f), (m.get(key(b, f)) || 0) + v);
  deals.forEach(d => { put(real, d.b, d.f, d.v); put(made, d.b, d.u < c ? d.f : d.g, d.v); });
  const risk = m => Array.from({ length: F }, (_, f) => 1 - [...m].reduce((p, [k, v]) => k % 100 === f ? p * (1 - .5 * (1 - Math.exp(-.45 * v))) : p, 1));
  const a = risk(real), b = risk(made), gap = a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0), all = a.reduce((s, x, i) => s + x + b[i], 0);
  return { real, made, a, b, use: 1 - gap / all, leak: [...made.keys()].filter(k => real.has(k)).length };
}
function paintShare() {
  const el = $('copy'), w = el.clientWidth; if (!w) return;
  const { B, F, c } = share, r = readShare(), small = w < 520, H = small ? 196 : 222, h = H * 2 + 14, pad = small ? 26 : 44, X = (i, n) => pad + i / (n - 1) * (w - 2 * pad), rb = small ? 9 : 12;
  const net = (m, risk, y0, title, col) => {
    const yb = y0 + 54, yf = y0 + H - 34; let s = `<text x="${small ? 12 : 20}" y="${y0 + 25}" style="font-size:${small ? 15 : 16}px;font-weight:600">${title}</text>`;
    const deals = [...m].map(([k, v]) => ({ b: Math.floor(k / 100), f: k % 100, v, real: col === 'blue' && r.real.has(k) })).sort((p, q) => p.real - q.real);
    deals.forEach(d => { const x0 = X(d.b, B), x1 = X(d.f, F), ym = (yb + yf) / 2; s += halo({ wd: 1.6 + d.v * (small ? .75 : 1.05), d: `M${f1(x0)} ${yb}C${f1(x0)} ${ym} ${f1(x1)} ${ym} ${f1(x1)} ${yf}` }, d.real ? 'ink' : col, 2.6); });
    for (let b = 0; b < B; b++) s += `<circle cx="${f1(X(b, B))}" cy="${yb}" r="${rb}" fill="var(--herd)" stroke="var(--field)" stroke-width="2"/>`;
    risk.forEach((p, f) => { const q = f1(3 + p * (small ? 11 : 17)); s += `<circle cx="${f1(X(f, F))}" cy="${yf}" r="${q}" fill="var(--herd)" stroke="var(--field)" stroke-width="1.5"/>`; });
    return s;
  };
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  el.innerHTML = net(r.real, r.a, 0, 'Private original records', 'herd') + `<rect x="0" y="${H}" width="${w}" height="14" fill="var(--paper)"/>` + net(r.made, r.b, H + 14, 'Shareable synthetic copy', 'blue');
  const pc = v => Math.round(v * 100) + '%';
  $('closev').textContent = pc(c); $('close').style.setProperty('--p', pc(c));
  $('useful').textContent = pc(r.use); $('usefulbar').style.setProperty('--v', pc(r.use));
  $('leak').textContent = `${r.leak} of ${r.made.size}`; $('leakbar').style.setProperty('--v', pc(r.leak / r.made.size));
}
$('close').addEventListener('input', () => { share.c = $('close').value / 100; paintShare(); });

/* ---------- A tree of species: what lived, and what a phylogeny keeps ---------- */
const tree = { seed: 2411, ext: .5, T: 10, net: .22 };
function growTree() {
  for (;;) {
    const R = rng(tree.seed), birth = tree.net / (1 - tree.ext), death = birth * tree.ext, sp = [], open = [];
    const add = (parent, t) => { const s = { id: sp.length, parent, from: t, to: null, kids: [] }; sp.push(s); open.push(s); if (parent) parent.kids.push(s); };
    add(null, 0); add(sp[0], 0);
    let t = 0;
    while (open.length && sp.length < 160) {
      t -= Math.log(1 - R()) / (open.length * (birth + death)); if (t >= tree.T) break;
      const s = open[Math.floor(R() * open.length)];
      if (R() < birth / (birth + death)) add(s, t); else { s.to = t; open.splice(open.indexOf(s), 1); }
    }
    const alive = open.length, rootSplit = s => s.to === null || s.kids.some(rootSplit);
    if (alive >= 12 && alive <= 24 && sp.length < 90 && rootSplit(sp[1]) && (sp[0].to === null || sp[0].kids.slice(1).some(rootSplit))) return { sp, alive };
    tree.seed++;
  }
}
function paintTree() {
  const el = $('tree'), w = el.clientWidth; if (!w) return;
  const { sp, alive } = growTree(), order = [];
  const place = s => { order.push(s); s.kids.slice().sort((a, b) => b.from - a.from).forEach(place); }; place(sp[0]);
  const keep = s => { let k = s.to === null ? tree.T : -1; s.kids.forEach(c => { if (keep(c) >= 0) k = Math.max(k, c.from); }); return s.keep = k; }; keep(sp[0]);
  const h = w < 420 ? 330 : 420, top = 10, foot = 28, dx = Math.min(12, w * .022), x = t => 4 + 2.4 * dx + t / tree.T * (w - 8 - 2.4 * dx), gap = (h - top - foot) / (order.length - 1), y = s => f1(top + order.indexOf(s) * gap);
  const wd = Math.max(2.4, Math.min(7, gap * .6));
  const run = (s, end, col) => { if (!s.parent) return line(`M4 ${y(s)}H${f1(x(end))}`, wd, col); const X = x(s.from), a = y(s.parent), b = y(s), l = Math.max(X - dx, s.parent.parent ? s.parent.on : 4), r = s.on = Math.min(Math.max(X + dx, l + dx), x(tree.T) - 1), m = (r - l) * .75; return line(`M${f1(l)} ${a}C${f1(l + m)} ${a} ${f1(r - m)} ${b} ${f1(r)} ${b}H${f1(Math.max(r, x(end)))}`, wd, col); };
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  el.innerHTML = order.map(s => run(s, s.to ?? tree.T, 'miss')).join('') + order.filter(s => s.keep >= 0).map(s => run(s, s.keep, 'blue')).join('')
    + `<text x="${w - 4}" y="${h - 6}" text-anchor="end">today</text><text x="4" y="${h - 6}">first split</text>`;
  const gone = sp.length - alive;
  $('treeread').innerHTML = gone ? `Out of ${sp.length} species that have lived here, <u class="can">${alive} survive today</u> and appear in the phylogeny. The other <u class="not">${gone === 1 ? 'one' : gone} went extinct</u> and ${gone === 1 ? 'is' : 'are'} absent from the tree.` : `All ${alive} species that arose here <u class="can">survive today</u>, so the phylogeny preserves the complete tree.`;
  $('extv').textContent = Math.round(tree.ext * 100) + '%'; $('ext').style.setProperty('--p', tree.ext / .75 * 100 + '%');
}
$('ext').addEventListener('input', () => { tree.ext = $('ext').value / 100; paintTree(); });
$('grow').addEventListener('click', () => { tree.seed += 1 + Math.floor(Math.random() * 9999); paintTree(); });

/* ---------- A plot, four residents and an invader ----------
   Traits drift apart with the time since two species split. Where the neighbours are alike they leave the same gaps,
   and the invader takes the place more easily. The dice are fixed, so moving the slider changes kinship and nothing else. */
const plot = { seed: 5, d: .15, R: 5 };
const TINTS = ['var(--herd)', 'var(--kin2)', 'var(--kin3)', 'var(--kin4)'];
function growPlot() {
  const R = rng(plot.seed * 271), cells = [];
  for (let q = -plot.R; q <= plot.R; q++) for (let r = Math.max(-plot.R, -q - plot.R); r <= Math.min(plot.R, -q + plot.R); r++) cells.push({ q, r, sp: Math.floor(R() * 4), u: Array.from({ length: 11 }, () => R()) });
  const at = new Map(cells.map(c => [c.q + ',' + c.r, c]));
  cells.forEach(c => c.by = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(([a, b]) => at.get((c.q + a) + ',' + (c.r + b))).filter(Boolean));
  plot.cells = cells;
}
function invade(d) {
  const apart = (a, b) => a === b ? 0 : (a >> 1) === (b >> 1) ? .62 : 1; // the tree is ((1,2),(3,4))
  const cells = plot.cells, when = new Map(cells.filter(c => c.q === -plot.R && c.r >= 1 && c.r <= 4).map(c => [c, 0]));
  for (let step = 1; step <= 11; step++) { const fall = []; cells.forEach(c => { if (when.has(c)) return; const k = c.by.filter(n => when.has(n)).length; if (!k) return;
    const D = d * c.by.reduce((s, n) => s + apart(c.sp, n.sp), 0) / c.by.length, p = .46 * Math.exp(-3.1 * D); if (c.u[step - 1] < 1 - (1 - p) ** k) fall.push(c); }); fall.forEach(c => when.set(c, step)); }
  return when;
}
function paintPlot() {
  const el = $('plot'), w = el.clientWidth; if (!w) return;
  const { d, cells, R } = plot, when = invade(d), n = 2 * R + 1, small = w < 520, mix = Math.round(Math.min(1, d * 1.15) * 100), tint = i => `color-mix(in oklab, var(--herd), ${TINTS[i]} ${mix}%)`;
  const a = Math.min((w - 8) / (n * 1.732), small ? 40 : 25), treeH = small ? 100 : 92, cx = small ? w / 2 : w - n * 1.732 * a / 2 - 4, h = Math.round((1.5 * (n - 1) + 2) * a + 6 + (small ? treeH + 22 : 0)), cy = h - ((1.5 * (n - 1) + 2) * a) / 2 - 3;
  const hex = c => { const X = cx + a * 1.732 * (c.q + c.r / 2), Y = cy + a * 1.5 * c.r; return 'M' + [0, 1, 2, 3, 4, 5].map(k => { const t = Math.PI / 6 + k * Math.PI / 3; return f1(X + a * .93 * Math.cos(t)) + ' ' + f1(Y + a * .93 * Math.sin(t)); }).join('L') + 'Z'; };
  let s = [0, 1, 2, 3].map(i => `<path d="${cells.filter(c => c.sp === i && !when.has(c)).map(hex).join('')}" fill="${tint(i)}"/>`).join('') + `<path d="${[...when.keys()].map(hex).join('')}" fill="var(--ink)"/>`;
  // the residents' family tree: splits near the tips for close kin, near the root for distant kin
  const tw = small ? Math.min(w - 8, 250) : Math.max(120, w - n * 1.732 * a - 40), x0 = small ? (w - tw) / 2 : 2, y0 = small ? 4 : h * .5 - 92, yT = y0 + (small ? 72 : 122), span = yT - y0 - 8, tip = i => x0 + 13 + i * (tw - 26) / 3, y1 = yT - span * (.1 + .9 * d), y2 = yT - span * (.06 + .6 * d), m = (i, j) => (tip(i) + tip(j)) / 2, st = small ? 4 : 5;
  const arm = (x, ya, xb, yb) => `M${f1(x)} ${f1(ya)}H${f1(xb)}V${f1(yb)}`;
  s += `<path d="M${f1((m(0, 1) + m(2, 3)) / 2)} ${f1(y0)}V${f1(y1)}${arm((m(0, 1) + m(2, 3)) / 2, y1, m(0, 1), y2)}${arm((m(0, 1) + m(2, 3)) / 2, y1, m(2, 3), y2)}${[0, 1, 2, 3].map(i => arm(m(i & 2, (i & 2) + 1), y2, tip(i), yT)).join('')}" fill="none" stroke="var(--blue)" stroke-width="${st}" stroke-linejoin="round" stroke-linecap="round"/>`;
  s += [0, 1, 2, 3].map(i => `<circle cx="${f1(tip(i))}" cy="${f1(yT + (small ? 6 : 8))}" r="${small ? 10 : 13}" fill="${tint(i)}"/>`).join('');
  if (!small) s += `<text x="${x0}" y="${f1(yT + 44)}" style="font-size:15px">four residents</text><circle cx="${x0 + 9}" cy="${f1(yT + 75)}" r="9" fill="var(--ink)"/><text x="${x0 + 26}" y="${f1(yT + 80)}" style="font-size:15px">the invader</text>`;
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
  const word = d < .3 ? 'close kin' : d < .7 ? 'intermediate' : 'distant kin';
  $('kinv').textContent = word; $('kin').style.setProperty('--p', d * 100 + '%');
  $('plotread').innerHTML = `The <u class="inku">invader</u> occupies ${when.size} of ${cells.length} spaces. ` + (d < .3 ? 'Closely related residents use the plot similarly and leave overlapping gaps.' : d < .7 ? 'Some residents fill gaps left by others.' : 'More distantly related residents use the plot differently and leave fewer gaps.');
}
$('kin').addEventListener('input', () => { plot.d = $('kin').value / 100; paintPlot(); });
$('sow').addEventListener('click', () => { plot.seed += 1 + Math.floor(Math.random() * 9999); growPlot(); paintPlot(); });

/* ---------- What a study can settle ----------
   Forty-two possible courses of one outbreak, from three explanations; one of them happened. An observation keeps the
   courses that pass within its error. The strip shows, for every week, how many courses one more observation there would
   rule out on average: that is where to look next. */
const STORIES = [['One introduction', '#ffffff', 'one introduction'], ['Two introductions', '#ff9fae', 'two introductions'], ['A slow build-up', '#9aa6ff', 'a slow build-up']];
const study = { seed: 209, err: .07, obs: [], at: 50, all: [], truth: null };
const alive = () => study.all.filter(c => study.obs.every(o => Math.abs(c.y[o.t] - o.v) <= study.err));
const counts = A => STORIES.map((_, s) => A.filter(c => c.s === s).length);
function growStudy() {
  for (;; study.seed++) {
    const R = rng(study.seed * 6151), u = (a, b) => a + R() * (b - a), bell = (t, m, s) => Math.exp(-((t - m) ** 2) / (2 * s * s));
    study.all = Array.from({ length: 42 }, (_, k) => {
      const s = k % 3; let f;
      if (s === 0) { const m = u(34, 62), a = u(7, 12), b = u(10, 19), p = u(.45, .95); f = t => p * bell(t, m, t < m ? a : b); }
      else if (s === 1) { const m = u(24, 40), n = m + u(28, 44), a = u(7, 11), b = u(7, 12), p = u(.35, .85), q = u(.35, .85); f = t => p * bell(t, m, a) + q * bell(t, n, b); }
      else { const m = u(34, 60), a = u(6, 11), p = u(.4, .85); f = t => p / (1 + Math.exp((m - t) / a)); }
      return { s, y: Array.from({ length: 101 }, (_, t) => f(t)) };
    });
    study.truth = study.all[Math.floor(R() * 42)]; study.dice = Array.from({ length: 101 }, () => (R() - .5) * study.err);
    // begin with the one look that leaves most explanations open
    let first = null;
    for (let t = 34; t <= 52; t += 2) { study.obs = []; observe(t, false); const A = alive(), least = Math.min(...counts(A)); if (least > 2 && A.length < 25 && (!first || least > first.least)) first = { t, least }; }
    if (!first) continue;
    study.obs = []; return observe(first.t, false);
  }
}
function gains(A) { return Array.from({ length: 101 }, (_, t) => { if (t % 2) return 0; let left = 0; A.forEach(a => A.forEach(b => { if (Math.abs(a.y[t] - b.y[t]) <= study.err) left++; })); return A.length - left / A.length; }); }
function observe(t, draw = true) {
  t = Math.max(0, Math.min(100, Math.round(t / 2) * 2)); study.at = t;
  if (!study.obs.some(o => o.t === t)) study.obs.push({ t, v: study.truth.y[t] + study.dice[t] });
  if (draw) paintStudy();
}
function paintStudy() {
  const el = $('study'), w = el.clientWidth; if (!w) return;
  const small = w < 620, H = small ? 240 : 320, strip = small ? 52 : 66, top = 12, base = top + H, h = base + 34 + strip + 26, L = small ? 4 : 0, x = t => L + t / 100 * (w - 2 * L), y = v => base - v / 1.02 * (H - 8);
  const A = alive(), g = gains(A), most = Math.max(...g), best = g.indexOf(most), per = counts(A), told = per.filter(Boolean).length === 1, open = most > .05;
  study.best = best; study.open = open;
  const path = c => 'M' + c.y.filter((_, t) => t % 2 === 0).map((v, i) => f1(x(i * 2)) + ' ' + f1(y(v))).join('L');
  let s = `<path d="${study.all.filter(c => !A.includes(c)).map(path).join('')}" fill="none" stroke="#ffeff0" stroke-opacity=".13" stroke-width="1"/>`;
  STORIES.forEach(([, col], k) => s += `<path d="${A.filter(c => c.s === k).map(path).join('')}" fill="none" stroke="${col}" stroke-width="${A.length < 8 ? 3 : 2}" stroke-linejoin="round"/>`);
  s += `<path d="M${f1(x(0))} ${base + .5}H${f1(x(100))}" stroke="#8f86c4" stroke-width="1"/>` + [0, 25, 50, 75, 100].map(t => `<text x="${f1(x(t))}" y="${base + 19}" text-anchor="${t === 0 ? 'start' : t === 100 ? 'end' : 'middle'}">${t ? t : 'week 0'}</text>`).join('');
  // the worth of one more look
  const yS = h - 24, bw = (w - 2 * L) / 50 * .72; s += g.map((v, t) => t % 2 || !open ? '' : `<rect x="${f1(Math.max(L, Math.min(w - L - bw, x(t) - bw / 2)))}" y="${f1(yS - v / Math.max(most, 1) * strip)}" width="${f1(bw)}" height="${f1(v / Math.max(most, 1) * strip)}" fill="${t === best ? '#ffeff0' : '#4f60ff'}"/>`).join('');
  s += `<text x="${f1(x(0))}" y="${h - 6}">${open ? 'value of one more observation' : 'nothing left to rule out'}</text>`;
  // the best week, under its bar but clear of the words at the left and of the edge
  if (open) { const X = x(best), wide = 92, from = Math.min(Math.max(X - wide / 2, 204), w - L - wide); s += `<path d="M${f1(X)} ${top}V${f1(yS - strip - 5)}" stroke="#ffeff0" stroke-width="1.5" stroke-dasharray="2 5"/><text x="${f1(from)}" y="${h - 6}" style="font-weight:600">check week ${best}</text>`; }
  study.obs.forEach(o => { const X = x(o.t), a = y(o.v - study.err), b = y(o.v + study.err); s += `<path d="M${f1(X)} ${f1(a)}V${f1(b)}M${f1(X - 7)} ${f1(a)}h14M${f1(X - 7)} ${f1(b)}h14" stroke="#ffeff0" stroke-width="2.5"/><circle cx="${f1(X)}" cy="${f1(y(o.v))}" r="7.5" fill="#4353ff" stroke="#ffeff0" stroke-width="2.5"/>`; });
  s += `<g id="aim" style="opacity:0"><path d="" stroke="#ffeff0" stroke-width="1.5"/><text y="${top + 6}"></text></g>`;
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s; study.x = x; study.w = w; study.L = L; study.base = base; study.top = top;
  el.setAttribute('aria-valuenow', study.at); el.setAttribute('aria-valuetext', 'week ' + study.at);
  $('stories').innerHTML = STORIES.map(([n, col], k) => `<li class="${per[k] ? '' : 'out'}" style="color:${col}"><b>${per[k]}</b>${n}</li>`).join('');
  const k = study.obs.length;
  const after = `After ${k === 1 ? 'one observation' : k + ' observations'}, ${A.length} of 42 trajectories `, rest = per.filter(Boolean).length === 3 ? 'all three' : 'two';
  $('studyread').textContent = told ? `${after}still ${A.length === 1 ? 'fits' : 'fit'}, leaving one explanation: ${STORIES[per.findIndex(Boolean)][2]}. That is what actually happened.`
    : `${after}remain consistent` + (open ? `, leaving ${rest} explanations open.` : `. ${k === 1 ? 'This observation leaves' : 'These observations leave'} ${rest} explanations open, and sampling another week will not separate them.`);
  $('look').disabled = !open; $('look').style.opacity = open ? '' : .45;
}
function aim(t) { const g = $('aim'); if (!g) return; if (t === null) return g.style.opacity = 0; study.at = Math.round(t / 2) * 2; const X = study.x(study.at), l = g.lastChild; g.style.opacity = 1; g.firstChild.setAttribute('d', `M${f1(X)} ${study.top}V${study.base}`); l.textContent = 'week ' + study.at; l.setAttribute('x', f1(study.at > 85 ? X - 8 : X + 8)); l.setAttribute('text-anchor', study.at > 85 ? 'end' : 'start'); $('study').setAttribute('aria-valuenow', study.at); $('study').setAttribute('aria-valuetext', 'week ' + study.at); }
{
  const el = $('study'), week = e => Math.max(0, Math.min(100, (e.clientX - el.getBoundingClientRect().left - study.L) / (study.w - 2 * study.L) * 100));
  el.addEventListener('click', e => observe(week(e)));
  el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim(week(e)); });
  el.addEventListener('pointerleave', () => aim(null));
  el.addEventListener('blur', () => aim(null));
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); aim(Math.max(0, Math.min(100, study.at + d))); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); observe(study.at); aim(study.at); } });
  $('look').addEventListener('click', () => { if (study.open) observe(study.best); });
  $('restart').addEventListener('click', () => { study.seed += 1 + Math.floor(Math.random() * 9999); growStudy(); paintStudy(); });
}

/* ---------- Career as a dated lineage ----------
   One row per project: id of its section, name, start, end, the project it grew from, state, and articles as [year, 1 if a preprint]. */
const NOW = 2026.96, homes = [['Nanjing', 2012.5], ['Beijing', 2016.71], ['Groningen', 2019.5], ['Wageningen', 2025]];
const lanes = [
  ['alternanthera', 'Alternanthera', 2016.71, 2019.38, null, 'done', [[2018.5], [2020.5]]], ['evonn', 'EvoNN & EVE', 2019.88, 2025.71, null, 'done', [[2025.12], [2026.03, 1], [2026.17]]],
  ['mosaic', 'MOSAIC', 2026.46, NOW, 'netforge', 'on', []], ['herdspread', 'HerdSpread', 2026.79, NOW, 'netforge', 'on', []], ['stockflow', 'StockFlow', 2026.79, NOW, 'netforge', 'on', []], ['netforge', 'NetForge', 2025, NOW, null, 'on', [[2026.71, 1]]], ['herdlink', 'HerdLink', 2025.21, NOW, 'netforge', 'on', []],
  ['nextdai', 'NextdAI', 2026.04, NOW, null, 'wait', []], ['sssmod', 'SSS-mod', 2026.375, NOW, null, 'on', []], ['atlas', 'ATLAS', 2026.46, NOW, null, 'on', []]];
const reads = [[0, 0, 'Community ecology', 'experiments and surveys'], [1, 1, 'Macroevolution', 'phylogenies'], [2, 5, 'Network epidemiology', 'trade registers, farm censuses,', 'slaughter tests'], [6, 9, 'Early warning', 'outbreak reports, symptoms,', 'places']];
function paintLineage() {
  const el = $('lineage'), w = el.clientWidth; if (!w) return;
  const up = w < 820, tight = w < 820; // on a phone the present is at the top and the past below
  const lab = up ? 88 : tight ? 306 : 376, names = tight ? 108 : 134, seat = up ? 78 : 0, pitch = up ? (w - seat - 26) / lanes.length : tight ? 23.5 : 29;
  const across = i => up ? seat + 10 + pitch * i : i === 0 ? 18 : i === 1 ? (tight ? 49 : 58) : (tight ? 78 : 96) + (i - 2) * pitch + (i > 5 ? (tight ? 12 : 16) : 0);
  const base = up ? 50 : across(9) + (tight ? 38 : 58), h = up ? 660 : base + 44, long = up ? h - lab - 6 : w - lab, early = up ? .43 : tight ? .5 : .42;
  const along = t => t < 2024 ? (t - 2012.2) / 11.8 * early * long : (early + (t - 2024) / (NOW - 2024) * (1 - early)) * long;
  const at = (A, u) => up ? f1(u) + ' ' + f1(h - 6 - A) : f1(A) + ' ' + f1(u), P = (t, u) => at(along(t), u).split(' ').map(Number);
  const lane = id => id === null ? base : across(lanes.findIndex(l => l[0] === id));
  const lw = up ? 7 : tight ? 8.5 : 11, dt = up ? 7.5 : tight ? 9 : 12, thick = up ? 26 : tight ? 23 : 28, col = { done: 'herd', on: 'blue', wait: 'blue' }; let s = '';
  const branch = (a, u0, u1, end) => `M${at(a - dt, u0)}C${at(a + dt * .5, u0)} ${at(a - dt * .5, u1)} ${at(a + dt, u1)}L${at(Math.max(a + dt, along(end)), u1)}`;
  const put = (d, wd, c, more) => line(d, wd + 4, 'soft') + line(d, wd, c, more);
  // years: one tick a year, so the wider scale after 2024 shows
  for (let y = 2013; y <= 2026; y++) { const big = y % 4 === 0 || y > 2024, [X, Y] = P(y, base); if (big) s += line(`M${at(along(y), up ? seat : 6)}L${at(along(y), up ? w : base)}`, 1, 'line');
    s += up ? line(`M${base - thick / 2 - 7} ${Y}h7`, 1.5, 'mute') : line(`M${X} ${base + thick / 2}v6`, 1.5, 'mute');
    if (big) s += up ? `<text x="${base - thick / 2 - 11}" y="${f1(Y + 4.5)}" text-anchor="end" style="font-size:12px">${y}</text>` : `<text x="${X}" y="${h - 6}" text-anchor="middle">${y}</text>`; }
  // methods carried from one project into another
  s += line(branch(along(2025.75), across(1), across(2), 2026.47), up ? 2.2 : 2.6, 'blue', 'stroke-dasharray=".1 6" stroke-linecap="round"');
  // projects: a branch tucks under the line it leaves, and never starts before that line does
  const start = ([, , t0, , parent]) => Math.max(along(t0), dt + (parent === null ? along(homes.filter(q => q[1] <= t0).pop()[1]) + lw / 2 + 1 : start(lanes.find(l => l[0] === parent)) + dt));
  [...lanes].sort((a, b) => (a[4] === null) - (b[4] === null) || b[2] - a[2]).forEach(l => { const [id, , , t1, parent, state] = l; s += put(branch(start(l), lane(parent), lane(id), t1), lw, col[state], state === 'wait' ? `stroke-dasharray="${up ? '7 4' : '10 5'}"` : ''); });
  // where he was
  homes.forEach(([c, t0], i) => { const here = i === 3, p = along(t0), q = along(here ? NOW : homes[i + 1][1]) - (here ? 0 : 2), fill = `fill="var(--${here ? 'blue' : 'herd'})"`, st = `style="fill:${here ? '#fff' : 'var(--night)'};font-weight:600"`;
    s += up ? `<rect x="${base - thick / 2}" y="${f1(h - 6 - q)}" width="${thick}" height="${f1(q - p)}" ${fill}/><text transform="translate(${base + 4.5} ${f1(h - 6 - (p + q) / 2)}) rotate(-90)" text-anchor="middle" ${st}>${c}</text>`
      : `<rect x="${f1(p)}" y="${base - thick / 2}" width="${f1(q - p)}" height="${thick}" ${fill}/><text x="${f1(p + (tight ? 5 : 9))}" y="${base + 4.5}" ${st}>${c}</text>`; });
  // articles and preprints
  lanes.forEach(([id, , , , , , marks]) => marks.forEach(([y, open]) => { const [X, Y] = P(y, lane(id)), a = up ? 18 : 7, b = up ? 6 : 24; s += `<rect x="${f1(X - a / 2)}" y="${f1(Y - b / 2)}" width="${a}" height="${b}" fill="var(--${open ? 'soft' : 'ink'})" stroke="var(--${open ? 'ink' : 'soft'})" stroke-width="${open ? 2 : 1.5}"/>`; }));
  // names, each a link to its section
  lanes.forEach(([id, name]) => { const [X, Y] = P(NOW, lane(id)), nm = id === 'alternanthera' ? `<tspan font-style="italic">${name}</tspan>` : name.replace('&', '&amp;');
    s += `<a href="#${id}">${up ? `<text transform="translate(${f1(X + 4)} ${f1(Y - 9)}) rotate(-60)">${nm}</text>` : `<text x="${f1(X + 14)}" y="${f1(Y + 5)}" style="font-size:${tight ? 13 : 16}px">${nm}</text>`}</a>`; });
  if (!up) reads.forEach(([a, b, title, ...rec]) => { const X = w - lab + names, y0 = across(a), y1 = across(b), lh = tight ? 14 : 17, Y = (y0 + y1) / 2 - rec.length * lh / 2 + 4.5; s += line(`M${X} ${f1(y0 - 12)}V${f1(y1 + 12)}`, 3, 'herd') + `<text x="${X + 13}" y="${f1(Y)}"><tspan font-weight="700">${title}</tspan>${rec.map(r => `<tspan x="${X + 13}" dy="${lh}">${r}</tspan>`).join('')}</text>`; });
  el.style.setProperty('--h', h + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
}

/* ---------- One outbreak in eleven data streams ----------
   The first case is in the middle and every ring is a week. A stream shows the outbreak after its own delay, in units of
   its usual noise. The joined signal is the sum of the chosen streams divided by the root of their number; an alarm goes
   off once it has stayed high (a CUSUM with k = 0.75 and h = 4). The sooner that happens, the smaller the circle. */
const STREAMS = [ // name, short name, weeks behind infection, strength
  ['animal health', 'animals', -1, 3.2], ['wastewater', 'wastewater', 0, 6], ['online search', 'search', .5, 4], ['pharmacy sales', 'pharmacies', 1, 5],
  ['school absence', 'schools', 1.5, 4.5], ['mobility', 'mobility', 2, 2.5], ['GP visits', 'GP visits', 2.5, 7.5], ['lab tests', 'lab tests', 3.5, 9],
  ['genomics', 'genomics', 4.5, 6], ['hospital care', 'hospitals', 5, 10], ['weather', 'weather', 0, 0]];
const HOSPITAL = 9, SETS = { all: STREAMS.map((_, i) => i), bio: [7, 8, 9], hospital: [HOSPITAL] };
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const rings = { seed: 42, weeks: 16, on: new Set(SETS.all), upTo: 99, at: null, z: [], sum: [] }, SHAPE = [2, .9];
function growRings() {
  const R = rng(rings.seed * 7331 + 11), normal = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283185307 * R());
  rings.z = STREAMS.map(([, , delay, strength]) => Array.from({ length: rings.weeks }, (_, i) => strength / (1 + Math.exp(-(i + 1 - delay - 10) / 2.1)) + normal()));
  rings.sum = rings.z.map(z => { let c = 0; return z.map(v => Math.min(1, (c = Math.max(0, c + v - .75)) / 36) ** .75); });
}
function alarm(set) {
  let c = 0; const s = [...set]; if (!s.length) return null;
  for (let t = 0; t < rings.weeks; t++) { c = Math.max(0, c + s.reduce((a, i) => a + rings.z[i][t], 0) / Math.sqrt(s.length) - .75); if (c > 4) return t + 1; }
  return null;
}
function readRings() {
  const n = rings.on.size, a = alarm(rings.on), h = alarm(SETS.hospital), alone = n === 1 && rings.on.has(HOSPITAL), who = n === STREAMS.length ? 'all eleven streams joined' : n === 1 ? STREAMS[[...rings.on][0]][0] + ' alone' : WORDS[n] + ' streams joined';
  $('ringread').textContent = !n ? 'With no data streams selected, no alert is triggered.' : a === null ? `With ${who}, no alert is triggered within ${rings.weeks} weeks.`
    : alone ? `Hospital care alone triggers an alert in week ${a}. Add more streams to see how much earlier detection occurs.`
    : `In this simulated outbreak, an alert is triggered in week ${a} with ${who}` + (h === null ? '; hospital care alone triggers no alert.' : h > a ? `, compared with week ${h} using hospital care alone (${WORDS[h - a]} week${h - a > 1 ? 's' : ''} earlier).`
      : h === a ? `, matching hospital care alone in week ${h} (no time gained).` : `, slower than hospital care alone in week ${h}.`);
  document.querySelectorAll('[data-set]').forEach(b => { const s = SETS[b.dataset.set]; b.setAttribute('aria-pressed', String(s.length === n && s.every(i => rings.on.has(i)))); });
  return { a, h };
}
// how far stream i pushes ring t outward, from 0 to 1: its evidence so far, between two weeks a mix of both
const push = (i, t) => { const k = Math.min(rings.weeks, Math.floor(t)), a = k ? rings.sum[i][k - 1] : 0, b = rings.sum[i][Math.min(rings.weeks - 1, k)]; return a + (b - a) * (t - k); };
function paintRings() {
  const el = $('rings'), w = el.clientWidth; if (!w) return;
  const { a, h } = readRings(), T = rings.weeks, small = w < 480, rim = small ? 21 : 30, R = w / 2 - rim, c = w / 2, n = STREAMS.length, sec = 2 * Math.PI / n, mid = i => -Math.PI / 2 + (i + .5) * sec, base = t => R * (.05 + .5 * t / T);
  const P = (r, t) => f1(c + r * Math.cos(t)) + ' ' + f1(c + r * Math.sin(t)), arc = (r, t, q) => `M${P(r, t - q)}A${f1(r)} ${f1(r)} 0 0 1 ${P(r, t + q)}`, now = rings.at ?? a, all = SETS.all;
  // the part of ring t that belongs to stream i
  const edge = (i, t) => { const q = []; for (let u = -1; u <= 1.001; u += 1 / 14) q.push(P(base(t) + R * .43 * push(i, t) * (1 - Math.abs(u) ** SHAPE[0]) ** SHAPE[1], mid(i) + u * sec / 2)); return q.join('L'); };
  const up = Math.min(T, rings.upTo), weeks = []; for (let t = Math.floor(up); t >= 1; t--) weeks.push(t); if (up % 1) weeks.unshift(up);
  let s = `<circle cx="${c}" cy="${c}" r="${f1(R)}" fill="var(--disc)"/>`;
  weeks.forEach(t => { const seen = all.filter(i => rings.on.has(i) && now !== null && t > now), not = all.filter(i => !seen.includes(i)), d = seen.map(i => edge(i, t)), e = not.map(i => edge(i, t)), heart = `M${c} ${c}L`;
    if (e.length) s += `<path d="${e.map(q => heart + q + 'Z').join('')}" fill="var(--miss)" stroke="var(--miss)" stroke-width=".6"/><path d="M${e.join('M')}" fill="none" stroke="var(--herd)" stroke-width="1.4"/>`;
    if (d.length) s += `<path d="${d.map(q => heart + q + 'Z').join('')}" fill="var(--blue)" stroke="var(--blue)" stroke-width=".6"/><path d="M${d.join('M')}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>`; });
  const quiet = mid(n - 1), tag = (t, text) => { const r = base(t), x = c + r * Math.cos(quiet), y = c + r * Math.sin(quiet), sz = small ? 13 : 16, wd = text.length * sz * .56 + 14; return `<rect x="${f1(x - wd / 2)}" y="${f1(y - sz * .82)}" width="${f1(wd)}" height="${f1(sz * 1.64)}" rx="${f1(sz * .82)}" fill="var(--blue)"/><text x="${f1(x)}" y="${f1(y + sz * .35)}" text-anchor="middle" style="font-size:${sz}px;font-weight:600;fill:#fff">${text}</text>`; };
  if (h !== null && rings.upTo >= h && !(rings.on.size === 1 && rings.on.has(HOSPITAL))) s += all.map(i => `<path d="M${edge(i, h)}" fill="none" stroke="${rings.on.has(i) && now !== null && h > now ? '#fff' : 'var(--ink)'}" stroke-width="2.6" stroke-dasharray=".1 6.5" stroke-linecap="round"/>`).join('') + `<path d="M${P(base(h) + 5, quiet)}L${P(R * (small ? .7 : .72), quiet)}" stroke="var(--ink)" stroke-width="1.5"/><text x="${f1(c + R * .82 * Math.cos(quiet))}" y="${f1(c + R * .82 * Math.sin(quiet) - 3)}" text-anchor="middle" style="font-size:${small ? 13 : 15}px">${small ? 'hospitals' : 'hospitals alone'}<tspan x="${f1(c + R * .82 * Math.cos(quiet))}" dy="1.15em" font-weight="650">week ${h}</tspan></text>`;
  if (a !== null && rings.upTo >= a) s += `<path d="M${all.map(i => edge(i, now)).join('L')}Z" fill="none" stroke="var(--blue)" stroke-width="${small ? 3.5 : 5}" stroke-linejoin="round"/>` + tag(now, 'week ' + a);
  s += `<circle cx="${c}" cy="${c}" r="${f1(R * .03)}" fill="var(--night)"/>`;
  STREAMS.forEach(([name, short], i) => { const t = mid(i), low = Math.sin(t) > .1, r = R + (low ? (small ? 16 : 22) : (small ? 6 : 9)), on = rings.on.has(i);
    s += `<path id="rim${i}" d="${low ? `M${P(r, t + sec / 2)}A${f1(r)} ${f1(r)} 0 0 0 ${P(r, t - sec / 2)}` : arc(r, t, sec / 2)}" fill="none"/><text class="rim${on ? '' : ' off'}" style="font-size:${small ? 14 : 17}px"><textPath href="#rim${i}" startOffset="50%" text-anchor="middle">${small ? short : name}</textPath></text>`
      + `<path class="wedge" data-stream="${i}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${name}" d="M${P(R * .06, t - sec / 2)}L${P(w / 2 - 1, t - sec / 2)}A${f1(w / 2 - 1)} ${f1(w / 2 - 1)} 0 0 1 ${P(w / 2 - 1, t + sec / 2)}L${P(R * .06, t + sec / 2)}Z"/>`; });
  const held = document.activeElement?.dataset?.stream; el.style.setProperty('--h', w + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${w}`); el.innerHTML = s;
  if (held !== undefined) el.querySelector(`[data-stream="${held}"]`)?.focus({ preventScroll: true });
}
// the alarm ring moves to its new week; a new outbreak grows week by week
let ringRaf = 0;
function moveRings(change) {
  const from = alarm(rings.on); change(); const to = alarm(rings.on); cancelAnimationFrame(ringRaf); rings.upTo = 99;
  if (still || from === null || to === null || from === to) { rings.at = null; return paintRings(); }
  const t0 = performance.now(), step = t => { const p = Math.min(1, (t - t0) / 420), e = 1 - (1 - p) ** 3; rings.at = p < 1 ? from + (to - from) * e : null; paintRings(); if (p < 1) ringRaf = requestAnimationFrame(step); };
  ringRaf = requestAnimationFrame(step);
}
function sweepRings() {
  cancelAnimationFrame(ringRaf); rings.at = null; if (still) { rings.upTo = 99; return paintRings(); }
  const t0 = performance.now(), step = t => { const p = (t - t0) / 1700; rings.upTo = p < 1 ? p * (rings.weeks + .5) : 99; paintRings(); if (p < 1) ringRaf = requestAnimationFrame(step); };
  ringRaf = requestAnimationFrame(step);
}
const flip = e => { const i = e.target.dataset?.stream; if (i !== undefined) moveRings(() => rings.on.has(+i) ? rings.on.delete(+i) : rings.on.add(+i)); };
$('rings').addEventListener('click', flip);
$('rings').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(e); } });
document.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => moveRings(() => rings.on = new Set(SETS[b.dataset.set]))));
$('ringagain').addEventListener('click', () => { rings.seed += 1 + Math.floor(Math.random() * 9999); growRings(); sweepRings(); });

/* ---------- Methods and the projects that used them ----------
   The links come from data-use on each method in index.html. */
document.querySelectorAll('#mlist button').forEach((b, i) => b.id = 'm' + i);
const projects = [...document.querySelectorAll('#plist button')].map(b => [b.dataset.p, b.textContent]);
const methods = [...document.querySelectorAll('#mlist button')].map(b => ({ name: b.textContent, p: b.dataset.use.split(' ') }));
const link = id => `<a href="#${id}">${projects.find(p => p[0] === id)[1].replace('&', '&amp;')}</a>`;
let chosen = { p: 'mosaic' };
const pick = b => b.dataset.p ? { p: b.dataset.p } : { m: +b.id.slice(1) };
function paintFlow(sel = chosen) {
  const el = $('flow'), box = el.getBoundingClientRect(), w = box.width, h = box.height; if (!w) return;
  const t = w < 200 ? 4.4 : 6, mid = b => { const r = b.getBoundingClientRect(); return r.top + r.height / 2 - box.top; };
  const pc = Object.fromEntries(projects.map(([id]) => [id, methods.filter(m => m.p.includes(id)).length])), pi = {}; projects.forEach(([id]) => pi[id] = 0);
  const lines = [], ends = [];
  methods.forEach((m, i) => { const y = mid($('m' + i)); ends.push([0, y, m.p.length * t, sel.m === i || m.p.includes(sel.p)]); m.p.forEach((id, j) => { const Y = mid($('p-' + id)); lines.push([y + (j - (m.p.length - 1) / 2) * t, Y + (pi[id]++ - (pc[id] - 1) / 2) * t, sel.m === i || sel.p === id]); }); });
  projects.forEach(([id]) => ends.push([w - 5, mid($('p-' + id)), pc[id] * t, sel.p === id || (sel.m !== undefined && methods[sel.m].p.includes(id))]));
  const c = w * .48, draw = ([a, b, on]) => `<path d="M4 ${f1(a)}C${f1(c)} ${f1(a)} ${f1(w - c)} ${f1(b)} ${f1(w - 4)} ${f1(b)}" fill="none" stroke="${on ? '#ffc9ce' : '#f9a9b4'}" stroke-opacity="${on ? 1 : .26}" stroke-width="${on ? t - .6 : t - .8}"${on ? ' class="run" pathLength="1"' : ''}/>`;
  el.setAttribute('viewBox', `0 0 ${f1(w)} ${f1(h)}`);
  el.innerHTML = lines.filter(l => !l[2]).map(draw).join('') + lines.filter(l => l[2]).map(draw).join('') + ends.map(([X, y, H, on]) => `<rect x="${f1(X)}" y="${f1(y - H / 2)}" width="5" height="${f1(H)}" fill="${on ? '#fff' : '#e79aa9'}"/>`).join('');
  methods.forEach((m, i) => $('m' + i).classList.toggle('on', sel.m === i || m.p.includes(sel.p)));
  projects.forEach(([id]) => $('p-' + id).classList.toggle('on', sel.p === id || (sel.m !== undefined && methods[sel.m].p.includes(id))));
  document.querySelectorAll('#flowbox button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p ? sel.p === b.dataset.p : 'm' + sel.m === b.id)));
}
function say() {
  if (!projects.length) return;
  const n = chosen.p && methods.filter(m => m.p.includes(chosen.p)).length;
  $('trace').innerHTML = chosen.p ? `${link(chosen.p)} ${chosen.p === 'packages' ? 'use' : 'uses'} ${n} of these ${methods.length} methods. Select another project or method to compare.` : `${methods[chosen.m].name}: used in ${list(methods[chosen.m].p.map(link))}.`;
}
$('flowbox').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; chosen = pick(b); paintFlow(); say(); });
if (matchMedia('(hover:hover)').matches) {
  $('flowbox').addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b) paintFlow(pick(b)); });
  $('flowbox').addEventListener('mouseleave', () => paintFlow());
}

/* ---------- Footprint ----------
   The world as seen from Wageningen. A direction on the disc is a direction on the ground, and distance from the middle
   runs on a log scale, so Europe gets the room it needs. One row per country: name, last part of its album's address,
   latitude, longitude, photographs, first and last year. A country without an album stops after its longitude. */
const PLACES = [
  ['Andorra', '', 42.55, 1.6], ['Austria', 'austria', 47.52, 14.13, 15, 2023, 2024], ['Belgium', 'belgium', 50.79, 4.8, 1, 2024, 2024],
  ['China', '', 35, 104], ['Croatia', 'croatia', 45.81, 16.37, 18, 2025, 2025], ['Czech Republic', 'czech-republic', 49.88, 15.38, 4, 2023, 2023],
  ['Denmark', 'denmark', 55.97, 9.02, 2, 2024, 2024], ['Egypt', 'egypt', 26.19, 29.45, 13, 2024, 2024],
  ['Estonia', 'estonia', 58.72, 25.87, 7, 2024, 2024], ['Finland', 'finland', 63.25, 27.28, 4, 2024, 2024],
  ['France', 'france', 46.7, 2.55, 32, 2023, 2026], ['Germany', 'germany', 50.96, 9.68, 28, 2023, 2024],
  ['Greece', 'greece', 39.49, 21.73, 7, 2023, 2023], ['Hungary', 'hungary', 47.09, 19.45, 1, 2023, 2023], ['Iceland', '', 65, -19],
  ['Ireland', '', 53.2, -8], ['Italy', 'italy', 44.73, 11.08, 44, 2023, 2026], ['Japan', '', 36.5, 138], ['Kenya', '', 0.2, 37.9],
  ['Liechtenstein', '', 47.16, 9.55], ['Luxembourg', 'luxembourg', 49.73, 6.08, 5, 2023, 2025],
  ['Malaysia', 'malaysia', 2.53, 113.84, 8, 2025, 2025], ['Maldives', '', 3.2, 73.2], ['Monaco', 'monaco', 43.74, 7.4, 1, 2024, 2024],
  ['Morocco', 'morocco', 31.65, -7.19, 6, 2024, 2024], ['Netherlands', 'netherlands', 52.42, 5.61, 11, 2023, 2025],
  ['Norway', 'norway', 61.36, 9.68, 10, 2024, 2024], ['Poland', 'poland', 51.99, 19.49, 7, 2023, 2023],
  ['Portugal', 'portugal', 39.61, -8.27, 18, 2022, 2024], ['Russia', 'russia', 58.25, 44.69, 16, 2024, 2024],
  ['San Marino', 'san-marino', 43.93, 12.44, 4, 2024, 2024], ['Serbia', 'serbia', 44.19, 20.79, 3, 2024, 2024],
  ['Singapore', 'singapore', 1.37, 103.82, 7, 2025, 2025], ['Slovakia', 'slovakia', 48.73, 19.05, 6, 2023, 2023], ['South Korea', '', 36.4, 127.8],
  ['Spain', 'spain', 40.09, -3.46, 40, 2022, 2024], ['Sweden', 'sweden', 65.86, 19.02, 11, 2024, 2024],
  ['Switzerland', 'switzerland', 46.72, 7.46, 14, 2024, 2024], ['Tanzania', 'tanzania', -6.05, 34.96, 16, 2026, 2026],
  ['Thailand', 'thailand', 15.46, 101.07, 4, 2025, 2025], ['Turkey', 'turkey', 39.35, 34.51, 4, 2024, 2024],
  ['United Arab Emirates', 'united-arab-emirates', 23.47, 54.55, 8, 2024, 2024], ['United Kingdom', '', 54, -2],
  ['Uzbekistan', 'uzbekistan', 41.69, 64.01, 4, 2024, 2024], ['Vatican City', 'vatican-city', 41.9, 12.45, 4, 2026, 2026]];
const ALBUMS = '/photography/', HOME = [51.9692, 5.6645], EDGE = 12500;
const reach = km => 1000 * Math.log(1 + km / 600) / Math.log(1 + EDGE / 600);
function spot(lat, lng) {
  const q = Math.PI / 180, a = HOME[0] * q, b = lat * q, d = (lng - HOME[1]) * q, x = Math.cos(b) * Math.sin(d), y = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d);
  const r = reach(6371 * Math.acos(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(d))) / (Math.hypot(x, y) || 1);
  return [x * r, -y * r];
}
// coastlines from Natural Earth (public domain), drawn in the same way on a disc of radius 1000
const LAND = 'M280 -247l11 5-9 6-1 8 0-6-8-9zM69 -579l21 7-8 6 0-3-8 2 0-5-10-6zM366 361l28-13 1 3 8-7-3 6-21 13-18 5 0-5zM509 263l-6 10 1 4-16 19-3 1-2-5zM245 -225l-2 3 5 10-4 12-2 2 0-3-7-17 2-8 5-2zM160 -165l1 4-5 7 6 7-6 3 2 14-3 2-8-17-8-1-4-5-3-10-4-4 7-1 2-6 4 1 5 8-2-10 6-4 8 2zM122 -162l7 18-7 3-12-5-5-14zM-61 380l8 3-7 6-11-5-8-2 9-4 9-1zM185 -661l7 1-6-2 4-1 17 3-1 6-8 2zM174 -728l-8-1-7-8 10 1 2 2-5 1 3 1 4-3 19 8-2 3-10 0-7-1zM835 -483l11 6 9 12-5-2 1 2 12 15 3 13-8-9 1 7 12 25-7-10zM797 -482l-5-13 8 6 19 25 6 3-9-24 7 7 0 9 4 4-1 5 7 15-7-9 2 9-8-5-2-7zM896 -406l10 22 13 51 5 9 3-1-14-45 15 40 2-5 5 7 0-4 2 2 6 22-4-6-1 5-5-9 4 13 14 23 2 13-8-17-3-2 2 7-4-5-23-49-15-55-11-25zM965 -94l4-11-2-34 2-17 3 1-1-18 4 10-4 80-5 27zM917 -62l1-13 5 1 5-10 4 0 0-8 6-4 1-5 2 9-1-15 4 11 2-7 6 11 0-13 3 1 8 28 0 19-12 12-9-7-5 3-6-7-3 6-2-3-3 1-6 7-3-5zM893 -341l-3-8 2-1 3 6-3-19 18 44 4-2 3 6 2-8 2 14 12 22 20 62 1 61-7-13-2 5-5-8-8-24 1-15-11-40zM244 -593l5 19 23 27-7 4-9-4-6-10-11-9 2 0-9-18 4-5-6-10 7 1zM269 -544l4-1 19 17 27 11 1 3-5-1 3 3-15-1-10-7-5 3-9-5-2-6-13-13zM362 -764l19-4 11-8 11 9 14 2 0-5 3 1 15 8-2 1-39-3-7 3zM435 -771l-15-10 6 2-3-5 4 2 29 15 18 18 4 1-3-5 11 7-5 1-20-11-19-3zM477 -753l-2-2 11-2 46 17 18 13-3 0 16 16 22 13 0 4-7-4 12 12 19 18 6 10-46-45-24-13-5-4 6 2-12-9zM618 -659l-3-4 3 2 0-3 17 11 8 8-6-4 7 7-5-2-9-7-1 2 8 7-5-2zM769 -505l6 7-5 0-16-17-8-14zM829 -370l12 21 3 16-10-17zM861 95l4-4 9 7-2 23-2 9-4-3-2-34zM614 623l3 2 0 12-10 8-12 25-43 58-22 17-15 6-1-12 12-14 10-12 0-9 9-13 34-26 27-36zM-835 -192l-8 116-5-27-2-10 3 2 1-4 8-72-4-27 1 4 3-2zM55 -596l7 2-1-4 3 3 14 0 1 6-9 3-22-5-3-3 6 0-1-3zM42 -591l25 10-6 2-2 22-18-10 12-4-13 1-2-2 13-4-3-3-9 0 1 3-6 2-10-7 5 0-3-4-3 2-3-4 0-3 11-1-4 3 7 2 1-4 10 8-5-7 0-4zM97 355l4 7-4 5-4 21-12 0-2 6-8 1-5-4 4-11-3-2 2-8-7-6 1-5 9 0 16-10zM97 315l1 14-11 18-8-3 2-3-7-4 3-3-3-6 4-5 15-5 2-7zM223 376l-12 17 3 6-4 7-12 2-34-5-8-2 7-8 22-2zM-347 -520l-7 7-7-1 4-3 1-5 10-6 2 3zM-423 -743l-44 24 26-17 18-10 3-1-2 3 8-5zM-841 -45l5 53-2 0-7-26-3 1-3-43 5 22 2-24zM-749 411l11 14-3 5-4-5-12-17 0-8zM-167 -249l-20 17-2 3 2 1-7 7 14-4 23-2 3 7-24 30-15 7 8-1 2 4-14 9-7-2 12 4 9-3 7 4 6 11 0 32 10 7 9 16-3 4 4 17-8-5-8 1 7 1 10 15 1 8-8 12 4 4 8-7 11 0 14 10 1 14-5 17-10 7-1 8-11 3 4 2-1 5-11 4 11 6 13 2-1 8-9 6-2 5-15 4-25-3-13-9 1 4-4 2-10-1 0 5-19-9-8 2-6 14-9-8-9 1-9 8-7-7 13-11 14-22 19 3 15-20-17 12-8-8-8-3 3-3-5-4-9 3-5-11 21-15 4-8 0-15-10 3 9-13 16-6 5 3 2-6 2 5 3 0-5-9 9-26-6 2-4-14 5-11 9-7-9 0-9 7-4-3-5 4-4-4-3 6-2-11 13-18 1-13 5-2-3-4 2-4-9 10 7-12-6 5-15 26 9-25 15-23-10 8-6-6 8-5 7-12-2-6 5-3-1-4 4-6 7-1-1-5 3-5 5-1 3-9 29-4 3 0zM-267 -137l4-4 13-1 2 14-4 7 5-1 0 6-1 2-2-4-1 10-14 10-3 40-11 20 2 5-9 1-1-3-18 11-4-3 0 5-8 4-13 0 4-6-8 0 8-7-7 2-3-5 8-7-6-2 1-2 7 0 0-5 4-4 12-2-2-4-3 4-10 0 11-16 6-3-7-3-6-7 1-5 5-1-1-4 5-2 0-3-4 0 1-13 20 3 0-4 9-9-8-2 11-16 10-3-3 10 9-13 4 4zM33 -803l-27-8-2-5-6-2 3 4-5 1-26-5 20-2-4-3 5-2-5-1 6-1 35 6 3 3-3 2 21-8 28 4-24-4-1-4-6-5 4-1 14 3 58-4 6 4 25 2-3 3 22 3 23-2-8-4 7-2-1-3 11 2 6 0 1-4 65 8-14 14-13 2-81-8-10 4-10-1 14 4 7-3 26 3-8 4 23 7 31 3 3-1-5-4 30 12-9-2 13 9 10 2 40 23 85 32-7-8 7 1-10-5 10 2-23-12-3-8 49 7 78 37 21 15 5 9 34 22 29 23-1-5 5-4 18 8 25 27-14-8-5-1 1 3-6-8-5 0 9 15-16-11 2 7 29 32-22-17 3 8 38 41-1-9 6 1-14-16-7-15 41 44-1-8 10 3 1-6 9 18-4-7 2-6 15 20-8-17 7 5 38 46-1-4 4 3 33 50 14 30 0 3-3 0 6 6 16 42 8 9 1 5-4-2-4-7 1 13 21 50 4 7 5-2 1 3 6-9 6 1 12 13 8 16 20 77-8-15-1 14-3-6 1 8-5-5-2 18-4-8 0 3 15 48 5 8 0-7 9 12 1-11 7-7 2 1 8 18 6 3 0 12-7 14-13-18-5-3 0 3-5 0 1 5-15-40-23-30 0 4-4-1 8 33-2-3 0 10-2-6 2 10-7-19-9-10 2 5-3 1 0-6-2-1 0 7-3-4 1 4-2-2 1 2-2 1-8-10-3-1 1 9-5-6 8 21-3-3 3 12-2-4 2 21-4-5 9 44 4 80-3 32 13 61-2 18 2-2-6 34-6 3-2-8-25-30-13-32-7-28-2 7 2 14-4 19-12 2 4-26-7 19-3-2 1-7-6 13-4-6-2 4-4-5-24 60-26 35-4-11-5 3-9 26-8 8-10 2-8 6-14-16-3 7-5 1 1-3-10 30 3-3 7 14 12 0 0 10 7 7 1-17 4-4-1 22 7-4 15-24 13-52 2 18 5 4 12-11 7 2 2-2-6 39-4 9 1 14-20 52-21 33-9 22-28 45-48 58-9 7-3-17-3 0 2-17-10-3-8-10-12 3-4-3-1-17-6-7-10 2-4-3 0-6-20-17-7 5 6-24-12 32-11-2-8-11-2 5 3 7 10 6 4 12 13 16 6 1-4 4 2 9 13-1 4 7-1 23 13-2 6 16 4 3 2-4 3 2 11-6 13 3 7-3 2 4-10 14 7-7 11 0 8-6 44-49 18-25 4-3-3 16 3-3-28 64-27 47-71 87-19 20-25 34 0 3 7 0-7 11 2 8 10-2-11 30-24 21-64 44 1 11 4-2-10 14-35 19-14 17-68 38-41 15-63 15-20 2 1-3-6-2 7-2-1-3-37-15-5-8 1-7-36-15 1-10 14-12 19-8 3-6-12-8 7-4-16-9 13-3-14 1-6-6-35-9-9-5 7 1-13-4 10-2 2-4 11 0-12-2 5 0-3-3 7-5 3-7-6-4 2-2-12 1-13-5 1 3-39 2-10-3-2-3 3-1-6 0 4-1-30-7-99 3-21-7-72-8-28-12-57-34-15-12 6 1-4-2-11-13-29-21-1-3 6 2-7-5 6 1-13-4-14-12 5 2-5-3-2-7 21 9-16-6-19-20 13-2 4-17-10-18 3 0 0-7-12-14-3 1 1-10 7-3 7-9-2-1 14-3 4-14 13 1 8-10 24 6 14-2 11-6-4-21 7-6 0-6 12-5 28 0 8-8 6-14 12 3 2 5 13 10 25 7 8-1 3 5 20 5 66-9 80 0 12 4 28-7 10 2 7-3 16 3 15-2 26-10 4 0-1 3 9-2 4 7 15-8 1 3-16 14 2 4 9 2 2 6-24 18 4 6 14 0 5 4 22 2 21-5 37-2 5 8 6 2 38-6 19 2 21-14 3-5-3-9 5-7 28-22 24-6-1 4 3 0 25-9 5 3 11-7 45-16 29-30 10-6 3 0-5 4 5 0 2-4 11-6 17-20 18-61-2-15 3-26-7 12-7 3-12 20-10 11-19 1-7 5-3 12-10 9-6 2-3-5-20 14 11-13-14 10 4-6-5-5 2-7-12 2 2-8 3 4 7-7-3 2-2-3 3-6-2 0-2-5 4-7-11 8 1-11 8-13 30-20-3-1 2-4 11-10-9 3 1-7 24-16 22-38 16-15 4 4 7-5 4 5 3-5 16-6 18-24 7-23-6-15-14-1-12-8-5 2-4-3-2 2-9-3 1-8 3 1 3-6 0-15 4-7-8-6 5-6 2-19-23 39-4 18 0-9-2 8 3 10 5 6 9-11 0 9-8 7-12 28-5 0 0-13-11 1 8-25-10 9-7 0 1-5-4 0 7-4 2-5-5 3-5-12 3 13-3 3 0-3-7 11-4 21-6 8 1 22-5 7 0-6-2 1-3 38-5 7-8 26 7 6 2 8 11 0-2 6-18 13-18 30 8-16-9 6-3-3-11 4-20 17 1 6 5-1 2 2-9 2 3 5-8-1 4 4-5 2 0-4-7-1 1-4-5 5-1 10 10 11-3 3 0-3-3 1 1 4-8 7 21 0 0 9-1 2-6-3-8 7 2 4 4 0-6 5-6 0 4 16-6-2-5 8-5-7-4 7-2-1 0-9-8-5 13-14 16-2 5-6-11 1-22 12-5-7 6-6-5 3-8-2-6-11-8-3 8-32-7-1-8-7-29-2 13-1-14-7-18 4-14-11 6-5-9-5-1-12-6-4-5 0-11 17-5-15 6-6-3-3-9 2-23 16-2 6 7 5-8 9 2 12 25 9 7 19 10 6 12 3 20-6-6 11 37 3 8 5-3 9-5 0-3-5-17 3-10 17 11 3 0 7-12 8-2 8-11 11-7 3-1-4 14-18-8-17-15 0-2-8-9 4 2-3-8 1-6-7-14 3-9-2-21-13-11 0 1-3-15-7-6-22-30-7-10 3-15 13-20 6-18 13-12 3-54-13-20 7-5 8 7 13-4 0 3 7-28 10-25 1-7 4 5 3-7 1-19 17 4 9 10 7-16 5-5 8 2 3-19 0-9 8-47-12-15 0-8 3-8-5-9-12 4-1-14-11-17-3-21-9 2-6-3-19 4 2-10-5-1-4 7-5-6 4-6-4 1-10 7-11 1-18-6-18 0-8 3-2-3-10-4 0 2-4-6-7 1-5 15 1-1-3 9 0 12 10 22 7 27 15 18 4 36 15 10-2 3-24 3-2-2-3-2 2 1-23 14 18-7-14-10-10 4 1-5-18-15-10-7-11 0-7-4-6 4-2 6 3-17-8 1-4-7-4-1-4-30-17-7-9 6-2-5-6 6 1-9-5 0-6 28-1 11 14 5-3 10 6 2-4 11 5-4-7-8-36 13 4 3 12 23 9 13-3-7-4 1-8 26-7 8-10-1-22 5-9 18-4 28-14 25 2-20-4-4-5 8-3 13 9 4-1-8-7 5-1-7-11 2-6 16-21 10-34 10-2 16-15 17-7 23-1 12 8-4-4 0-9 5-5 21 0 5 7-1 4 4 1 1-7 6 10 0-22 16 1 16 15-14-14-9-4-3-15-7-1-1-5 7-2 0-3-9-11-5-24-13-7-4-35 12 4 4-7 3-2 4 3-1-9-3-2-6 10-6 2-5-3 6-11 17-1 9-12 12-4-3 4 4 11-3 7 3 13 13 4 2 5-5 5-5-2-1 13-7 1 4 3-8 9 3 8-3 9 6 2 2 7 8 6-2 8 6 0 15 8 6-3 1 9-3 4 3 3 11 3 7-8 6-1 7-12 10 3 10 11 5 0 7 14 13 6-2-7-12-3-4-9 12 8 28-15 4-10 20-11 11 5-5-2 10 13 7-1 4-10-1-9 5-2 2-5 1-17 0 21 8 1-22-60-1-22 9-5 21 21 5-8-12-31-3 3-5-3-14-22 5-3 1-4 11-2-1-3 27 4-4-9 4 2 3-8 11 1-8-6-12-4-5-7-16 8-2-5 1 4-5-1 1 5-2-1-9 8-10 1-3 4-1-5-5-5-3 4-3-8-16-6-10-24-19-26 2-6-4-3 8-2-2-7 6-8 0-14 6-2-9-12-9-6-13 2-8-3 1 5-5 3 3 3-3-1 4 4-1 6 8 6-2 12-17 13-1 8-5-2 4 8-6-1 6 6 3 12-4-1 1 4 11 20 11 4 23 21-9 10 8 0-1 7-13 11-12 0 13 5-4 1 10 28 4 25-2 18-18-2 1 5-4-1-3 5 5 13-2 5-15 1-9-3-2-12-14-20 6 1-4-6 3 0-1-5-11-11-31-44-4-1-6-18 4-1-11-4-8-15-3 19-6 1-6-5 2 4-25 22-24 2-3-3-6 1 1-5-20-7-4-5 1-7 11 3 5-3-5 1-5-4 2-5 8-6-24 9 2-10 18-6-9-1 11-12 4 0 0 5 8-9-15 4-19 17 2-11 8-1-9-4 0-4 9-5-10 1-1-9 30-2 5 4-1-3 10-2-5-2 2-3-4 6-10-3-4 3-21-1-2-6 6-1-6-3-1-5 29 0-23-1-2-5 12-5 10 0-7 0 4-4 18 1 0-2 8-1-21 0 12-8 17 6-8-7 6-3-4-3 4-3 7 1-1 3 8-3 5 4 11-1-1-3 8-3-4-2 3-2-16 9-7-6 10-11 11-6-3 0 1-4 7-3 5 1 4-4-9 1 3-11 3 0-3-3 13-3-10 1-2-7 8-2-4-2 3-3 13-1-10-2 3-4 8 3-6-6-4 1 1-4 5 0-4-2 6-2 6 5-5-7 12-1-10-2 10-9-2-5 7 2-4-2 3-4 4 0 3 5 1-8 3 9 4-2-5-6 12 1-9-6 9-2 10 6-3-4 2-11 10 2 2 11 2-12 6 7 2-1-3-9 7 2 0 4 7 6-3-9 19 6 0 4-11 0 12 6 12 0 0-4 10 3-5 1 4 3 8 0 3 6 0-4 15 1 51 19 15 14 2 10-5 6-34-5-26-9 36 19 7 11 18 17 25 9 0-6-20-11-4-7 27 7 1-4-16-14-1-19 18 6-33-35-13-7 16 0 13 8-4 3 3 6 17 8 2-5-10-16 2-15 5 2-5-4-1-8 2-1 8 13 6-3-4-6 6-3-3-10 13 7-7-11-12-6-3-5 13-3 27 4-9-10-14-1-26-17-8-10-20-15 3-4 6-1 61 38 11 3 27 27 2 4-4-2-3 4 8 2 5-5-21-25-19-13-1-5 20 10 4 0 0-4-3 3-19-12-6 1 1 5-2 2-23-16-16-5-11-11-12-7 28 13 8-5-19-2-1-3 3-2-8-5 13-2 0-4 19 12-5-5 13 7-26-14-15 0-19-9-4-16 13 6-6-1-6-6-16-3-23-24 1 3-4-2-2-5 4 0-8-6 7 0-11-2-2-5-9-1-15-8 3-3 7 5-1-6 9 3-10-10 8-1-5-2 12 1 57 28-31-20 4 0-4-4 16 2-14-4-10-10 5-1-5-8-14-3-10-10 1-3 9 1 0-2 5 4 3-3-3-1 8-1 0-4-20-3 2-3-11-6-2-5-12-4-8 1 3 3-12-3-17-11 10 3-11-5 12 2-23-7 7-1-9-9-33-11 4-4-5-3 2-3 5-1-15 2-30-7-6-6-9 0 3 3-4 2zM596 -86l-2 34-6 13 2 28 6 3 4 9-1-7 6 21 19 18 7 1-4 11 4 41 3 3 6-6 9 1 16-28-9-32-2-3-3 2 1-6-2-5-2 6-2-2-4-18 2 2 4-3 2-15-10-9-3 10 4 14-10-25-8 4-8-14-5 1 0-5 6-8-4-1-2-12 9-14-4-1-5-22-4-3-2 8-6 2zM-226 -415l10-3-8 5 3 2-5 5 5-1-4 4 7 1-6 9-17 12-46 19-14-3 2-5-3 1 0-4-13 1 3-5 5 0 8-5-5 1 8-6-5 1 1-5-10 0 0-2 18-2 3-3-5 0 7-6-5-2-9 3-2-3 4 0 2-4 5 1-2-2 7-6 3 6 5-10 3 0 1 8-6 5-2 9 18-15 1 7 11-8-1 9 5-8 3 4 18-10zM-217 -242l-18 19 4-6-2-2 3-6 4 1 10-10zM143 -134l9 4 0 6-4 1-11-6-1-7zM-341 -621l-1 5 16-8 4 0-4 4 12-8 3 0-3 3 6-4 7 2 0 4-30 13 8-1-10 7 14-3-3 6-15 5 7 0-3 3-12 4 9-1-6 1 3 0-5 4 6-2-5 7-9 0 4 4-16 6 13-2-6 7-8-1 3 3-4 2 6-2-5 5-4 3 0-2-5-2 0 7-4 4 0-5-7 5 1-5-6 12-6 3 4 0-8 4 4-1-6 6 6-2-7 8-3 2-1-2 0 6-7 3 5 2-6 8-1-3-5 5 1-4-12 9 3-6-15 10 12-15 9-3-6-1 10-11-5 2 2-4-8 8 4-7-5 3-32 39-7 4 8-8-17 14 15-24-5 4 4-8-26 32 17-36 27-30-5 2 1-4-3-1 2-6 16-7-10 13 7-6 2 7 10-9 17-3 29-23-5-3 8-1 24-21-10 5 4-9-7 4 21-29 10-5-4 7 11-10 25-6 9 1-1 6-16 1-25 13zM-131 -654l0 3-6 0 6 2-9 6-23-2 5 4-22 0 2-2-15 4 2-5-7 3 0-5-9 6 1-6-6 8-5-2-9 4-1-3-11 2 4-7-18 12-6-3 10-6-4 2 4-5-6 0 6-4-3 0 4-2-3-1 7-2-6 1 2-2 9 0 1 3 12-5-10 9 10 0-8 0 5-4 13-2-7 0 5-1-2-2 10-1-2 5 3 2 2-4 23-8-13 11 13-6 10 5 10-2-14-2-1-2 3 0-4-3 5-2 6 2-7-4 6-2 4 4-2-5 8 1-1-3 6-2 5 3-3 4 9-1-12 7 10-5 7 1-1 2 4-2-7 5 9-3-5 6 7-2-3 2zM-846 534l-4-26-16-50-16-99-27-72-11-41-15-144 2-19 6 4 2-3-3-18 2-11 3 3 4-12 4 11 4-8 2 5 4 0 6-22 5-38-1-21-4-5-2 12-2-7 3-86 15-55 6-58 17-59-2-14 21-66 16-39 20-37 9-6 51-73 81-87-17 12-29 29-39 40-13 19-1-3 26-34 13-10 28-35-7 10 6-4 21-22 40-31 33-33 35-22 6-1-6 6 11-11 12-8 39-13 24-1-6 5 8-6 22-7-15 13-5-2 2 3-6 1 2-3-3 4 5 0 43-19 7-8 15-8 2 1-5 4 8-6 3 2-7 4 7-1 0-6 9 0 13-6-11 6 10-3 1-5 10-3-1 3 7-4 3 5 3-1-3-2 7 1-6-3 14-2 3-5 2 3 21-7 5 0-4 2 3 0 26-6-11-1 14-3 5-3-11 3 3-3 31-8-3 3 4-1 32-14 33-6 3-4-6 1 1-3 20-10-2 3 6-1 1 4-16 5 9-1-3 3 20-12-4 0 8-7-8 1 18-13 21-11 30-8-11 6-13 2 2 2-20 9 4 3-3 4 15-4-1-2 14 0 13-4-3 3 9 4-2 2 11-6 15 2-15 2 23 3-9 7-23 5 5 3-3 2 28-5 22 4-24 7-16-1-4 2 10 2-15-1 46 4-16 5-8 8-11 2 1 2-14 6-5-2-23 3-97 24 8 1-3 4-5-1-11 13 4-10-4 0 1 3-5 2 1 3-5 3 0 4 4-1-22 4-1 2 5 2-10 0-4 7-38 20-9 4 1-4-4 0-16 17-29 13 20-6 3 6 2-7 7-1-4 6-15 8-14 11-6 9 4 0-9 6 13-7-1 3-7 6-23 8 19-5-1 3 5 1 5-4 8 0 17-12 15-4 8 2-33 17 3-2-8 0-7 9-19 7 14-2-7 6-28 13 21-1 18-9-6 10-9 8-9 4-2-3-22 13-8-2 11-10-13 10 9-14-7 6-9-1 16-19-19 22-14 1 4-7-6 2 0-2 15-16-22 19 1-6-9 3 5-4-21 3-28 14 5-1-3 5-23 13-2 11-37 47-6 18-23 18-24 27-6 14 10-8-5 7 11-7 29-31 5 7 10-2 18-15 15-19 12-5-2 3 38-28 3 1-8 16 4 1-19 24-4 10 2 0-13 10 0-5-10 15-6 3 1-2-2 0 1 6-4 7-9 3 8-1-6 7 10-2-4 6 26-17-15 21-2-1-5 10-4 1 2 3-6 2 2 2-3 6-6 3-5 12-4 4 1-8-11 26-9 8 4 1-6 7 6-2-5 19-8 0-7-5-4 6 12 3 1-4 1 6-8 10 5 1-3 8-8 13-2-2-3 10-10 1-4-8-12 4-6-44-9 4-2-5-10 1 3-13-3 12-4 4-9 1-5-7-5 1-1-5-2 5-3-3 4 5 5-3 5 3 4 7 16-1 7 12-3 14-4 5-5-2-1-11-1 19-7 3-7 17-4 40-8-13-2 2 0-6-10 3 8-17 8 3-2 6 2-2 2 4-2-12 5-1 1-4-3 3-5-4-1-10-4 6-2-9-3 2 3-5-5 3-2-6-13 9-5 17-1-9 2-5-3 3-1-11-5-4 4-5-11 14-7 2 7-14-11 18-9 4 12-19 6-4-2-4-9 14 7-14-15 25 3-12-4 16-8 16 6-13-4 7 1-10-3 13-3 1 1-10-5 13 0-9-6 3-1-7-7-1 0-6-2 3 1-4-10 8-26 54-9 10 11-39 12-19 9-26-2-9 7-17 6-41-12 20 18-65-4 3 2-13-3 4-1-6-36 35-29 51-7 23-3 33 3-3 1 4 10-9 0 33-4 8-7 2-7 10 3-7-2 0-10 16-3 0-3 73-18 31-4 21-3 24 8 31 0 43 2-7 5 7 4-9 8 19 8 7 1 11-4-5-2 13-3 3 0 14 2 3 1-3 2-18 6 15 2-10 2 39 12 40 7 12-2-8 12 27-6-10 9 37-3 2-2-4 13 33 4 16-2 7 2-1 2 5 5 22 2-2 28 51 25 72-6 1-4-2-5 4-5-6 13 14 6 15 9 9-2 5 3-2 7 5-1-5 2 0 7 8 26 37 4 8-2 4 3-2 8 8 36 37 34 43 20 17 13 27-3 6-18-2-4 4-9-6 9 34-3 0 2 9-8 3 2 5-7-4-1 2-27-20-33-15 10 25-6-2-4 6-7-1-1-3 6 3 2-3-8-9 3 6-4 0 1 9-7 2-34-31-12-21 6 16 28 35-2 5-4-2-33-28 11 20-22-21 23 31-55-64zM-274 -669l-7 7-11 0-11 7-9 1 3-4-6 1 1-2 28-14 4 1-7 6 11-5-2 2zM-431 -579l-27 30-3 0 12-16-11-1 9-6 0-5 30-10zM-303 -618l-3 7-11 7-1-8 11-7 7-2zM-238 -670l-22 3 3-5 7-2 2 3 3-7 5 1 8-1-11 5 11-3zM-164 -671l-37 15-10-2 6-2-13 1 8-3-8 1 17-8 5 3 2-6 12-3 4-1-1 4 4-3 7 0-5 2 14-1zM-235 -664l-9 2 2 4-8 5 0-4-15 9 3-1-7 7 6 2-1 4-7 7-15 4 2-7 5-2-6 0 3-9 6-2-4-1 4-5 30-9 2-5 10-4 4 1zM-191 -704l-8-1-2-3 9-1-7-3 8-5 5 0 3 8zM-225 -690l-9 3 5 0-4 2-11-2 6-4 1-8 7-3 0 6 4-5 5-1-3 0 3-3 8-4-2 5 5-4-2 5 5-3 2 1-4 2 6-1-28 12 15-2 3 2zM-281 -653l-10 8-15 0 4-5-10 3 0-3 26-7-1 2 6-2zM-257 -702l0 4-12 3 0 3 6-1-2 1-24 8 22-3-4 4-35 9-23 13-5 1 5-4-3 0 4-3-5 2-6 4-2-2 18-13-3-2 2-6 10-12 34-13-16 16 31-19-4 8 9-8 14 0-1 9zM-222 -714l-5 5-16 4-1-11-7-2 5-6 10-2 10-4 13 7 9-1zM-607 -274l-3-1-19 20 6-3 0 6-4 1 0 8-4 6 6-1 0 9-10 11 5 3-10 7 0 4 6-1-10 16-3 4 3-11-4 0 8-15-4 4-1-2-5 3-2-3 1-3 8-1-1-4-2 1-1-4 4-3-4-3-4-20 3-4 7-1-1-7 1 3 5-4-1 4 4-7 2 1 16-16 7-1zM-76 -632l4 4-16 0 16 2-2 2 4 3-25 2 10 2-2 3 12-2-19 11 19-6 4 3 12-3 6 4-26 10-14 1-5 8-13 4-13 10 6-2 3 3-6 0-1 3 6 2-5 5-19-1 0 5 6 2-3 5-7 7-13-1 5 1-5 6 9-4-2 5-12 5-5-2 4-4-5 3-3 4 7 2-5 5-12 2-3-7-5 1-1-3-1 4-9 3-4-3 1 3-6 0 20-1 5 7-12 11-5-6 5-8-15 3 12-1-9 7 3-1 6 11-8 5 5-1-11 13-6 1 5-6-11 6 4-12-2-6-6-1 5 2-4 5-9 2-8-2-3 5-9 3 14 1-12 7 16-4 15 6-45 18-34 6-1-8-6 7-36 22-6 2 0-5-3 6-18 5 13-11-2-3-11 11-10-2-6 7-5-2-6 13-6 2-2-3 1 5-6 7-13 9 0-5-7 9-3-3 0 5-10 12-22 20-3-4 0 7-6 6-1-4-1 4-2-4 5-5-4 3 0-6 8-6-5 2 1-6 9-9-9 3-4-2 5-9 4-10 8-6-3-2 5-9 10-7-5 1 10-15 5-6 6 1 1-2-5 0 6-5 5 0-3 5 4-4 6-10-6 7-11 3 16-16 10-2-8 0 0-4 8-7 17-5-17 3 15-6-1-5 6-5 9-1 0 7 4-4-3-4-7 0 12-7 2 6 5-4-5 1-1-4 8-4-1 5 4 0 24-16-4-4 6-12 4-1 1 3-1 9 10-10-2-4 11-3-5-2 13-10-16 10-3-1 2-4 24-12 20-16-2-1 9-2 17-15 7-13-6-2 0-4-4 3 1-4 5-4 6 0 5-5-3-1 6-2 5 3-1 4 5-2 2-2-3 0-1-4 15-9 17 5 19-4-3-3 6-3 18 2 14-4 2 1-7 6 9-6 11 1-11 6 12-4-4 4 2 1 9-4-4 9 14-8 7 3-6-4 4-1 12 1-1 4 8-4z';
const foot = { at: PLACES.reduce((m, p, i) => (p[4] || 0) > (PLACES[m][4] || 0) ? i : m, 0), dots: [] };
const pics = ([, , , , n]) => n ? (n === 1 ? 'one photograph' : n + ' photographs') : 'no album yet', when = p => !p[4] ? '' : p[5] === p[6] ? ` from ${p[5]}` : ` from ${p[5]} to ${p[6]}`;
function paintFoot() {
  const el = $('world'), w = el.clientWidth; if (!w) return;
  const phone = w < 520, D = Math.min(w, 660), R = D / 2 - 1, k = R / 1000, cx = w / 2, cy = D / 2, size = n => n ? (phone ? 2.6 + 1.15 * Math.sqrt(n) : 3.4 + 1.8 * Math.sqrt(n)) : phone ? 2.7 : 3.8;
  foot.dots = PLACES.map((p, i) => { const [x, y] = spot(p[2], p[3]); return { i, x: cx + x * k, y: cy + y * k, r: size(p[4]) }; });
  const held = el.contains(document.activeElement);
  let s = `<circle cx="${cx}" cy="${cy}" r="${f1(R)}" fill="var(--disc)"/>` + [1000, 3000, 10000].map(km => `<circle cx="${cx}" cy="${cy}" r="${f1(reach(km) * k)}" class="ring"/>`).join('');
  s += `<path transform="translate(${cx} ${cy}) scale(${k})" d="${LAND}" fill="var(--miss)"/>`;
  s += [[1000, 250], [3000, 240], [10000, 189]].map(([km, deg]) => { const r = reach(km) * k, t = deg * Math.PI / 180; return `<text x="${f1(cx + r * Math.sin(t) + (deg > 200 ? 5 : 0))}" y="${f1(cy - r * Math.cos(t) + (deg > 200 ? 4.5 : -6))}" text-anchor="${deg > 200 ? 'end' : 'middle'}" stroke="var(--disc)" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${km.toLocaleString('en')} km</text>`; }).join('');
  // large dots first, so a small one is never covered
  s += [...foot.dots].sort((a, b) => b.r - a.r).map(({ i, x, y, r }) => { const p = PLACES[i], n = p[4], say = `${p[0]}, ${pics(p)}${when(p)}`, c = `<circle class="hit" cx="${f1(x)}" cy="${f1(y)}" r="${f1(Math.max(r + 3, 12))}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="var(--${n ? 'blue' : 'miss'})" stroke="var(--${n ? 'miss' : 'blue'})" stroke-width="${n ? 1.5 : phone ? 1.8 : 2.4}"/>`;
    return n ? `<a class="place" data-i="${i}" href="${ALBUMS + p[1]}/" tabindex="${i === foot.at ? 0 : -1}" aria-label="${say}">${c}</a>` : `<g class="place" data-i="${i}" role="img" tabindex="${i === foot.at ? 0 : -1}" aria-label="${say}">${c}</g>`; }).join('');
  el.style.setProperty('--h', D + 'px'); el.setAttribute('viewBox', `0 0 ${w} ${D}`); el.innerHTML = s + '<g id="flag" aria-hidden="true"></g>';
  if (held) el.querySelector(`[data-i="${foot.at}"]`).focus({ preventScroll: true });
  nameFoot();
}
// the chosen country: a ring around its dot, its name on a label and a line of text
function nameFoot() {
  const { x, y, r } = foot.dots[foot.at], p = PLACES[foot.at], w = $('world').clientWidth, wide = p[0].length * 8.6 + 22, D = Math.min(w, 660);
  const places = [[x, y - r - 23], [x, y + r + 23], [x - r - 10 - wide / 2, y], [x + r + 10 + wide / 2, y]].map(([X, Y], i) => { X = Math.max(wide / 2 + 1, Math.min(w - wide / 2 - 1, X)); Y = Math.max(15, Math.min(D - 15, Y));
    return [X, Y, i * .1 + foot.dots.reduce((n, d) => n + (Math.abs(d.x - X) < wide / 2 + d.r && Math.abs(d.y - Y) < 14 + d.r ? (d.i === foot.at ? 9 : 1) : 0), 0)]; }), [X, Y] = places.sort((a, b) => a[2] - b[2])[0];
  $('flag').innerHTML = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r + 5.4)}" fill="none" stroke="var(--miss)" stroke-width="1.4"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r + 3.4)}" fill="none" stroke="var(--night)" stroke-width="2.6"/><rect x="${f1(X - wide / 2)}" y="${f1(Y - 14)}" width="${f1(wide)}" height="28" rx="14" fill="var(--night)" stroke="var(--miss)" stroke-width="1.4"/><text x="${f1(X)}" y="${f1(Y + 5.2)}" text-anchor="middle" style="fill:#fff;font-size:15px;font-weight:600">${p[0]}</text>`;
  $('footread').innerHTML = `${p[0]}, ${pics(p)}${when(p)}.` + (p[4] ? ` <a class="nb" href="${ALBUMS + p[1]}/">Open the album</a>` : '');
}
function goFoot(i, focus) {
  if (i === undefined || i === foot.at) return;
  const el = $('world'), dot = n => el.querySelector(`[data-i="${n}"]`);
  dot(foot.at).setAttribute('tabindex', -1); foot.at = i; dot(i).setAttribute('tabindex', 0); if (focus) dot(i).focus({ preventScroll: true }); nameFoot();
}
{
  const el = $('world'), under = e => { const g = e.target.closest?.('.place'); return g ? +g.dataset.i : undefined; }; let finger = false;
  el.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') goFoot(under(e)); });
  el.addEventListener('focusin', e => goFoot(under(e)));
  // a finger is wider than a dot: a press chooses the nearest country, and the line of text holds the link to its album
  el.addEventListener('pointerdown', e => finger = e.pointerType === 'touch');
  el.addEventListener('click', e => { if (!finger) return; e.preventDefault(); const b = el.getBoundingClientRect(), X = e.clientX - b.left, Y = e.clientY - b.top, near = [...foot.dots].sort((p, q) => Math.hypot(p.x - X, p.y - Y) - p.r - Math.hypot(q.x - X, q.y - Y) + q.r)[0]; if (near && Math.hypot(near.x - X, near.y - Y) < near.r + 26) goFoot(near.i); });
  // an arrow key goes to the closest country on that side
  el.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const a = foot.dots[foot.at];
    const best = foot.dots.filter(q => q !== a).map(q => { const x = q.x - a.x, y = q.y - a.y, on = x * d[0] + y * d[1]; return [on > 0 ? Math.hypot(x, y) / (on / Math.hypot(x, y)) ** 2 : Infinity, q.i]; }).sort((p, q) => p[0] - q[0])[0]; if (best[0] < Infinity) goFoot(best[1], true); });
}

/* ---------- The bar: which section this is, and the button once the large one is out of sight ---------- */
const bar = $('bar'), parts = [...document.querySelectorAll('[data-in]')], tabs = [...bar.querySelectorAll('li a')];
function watch() {
  bar.classList.toggle('top', $('cta').getBoundingClientRect().bottom > 60);
  bar.classList.toggle('on', $('top').getBoundingClientRect().bottom <= 60);
  const here = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .4).pop();
  tabs.forEach(a => here && a.hash === '#' + here.dataset.in ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', watch, { passive: true });

// on a phone the sections open under the bar, and close again after a choice, a press elsewhere or Escape
const menu = $('menu'), openMenu = on => { bar.classList.toggle('unfolded', on); menu.setAttribute('aria-expanded', String(on)); };
menu.addEventListener('click', () => openMenu(!bar.classList.contains('unfolded')));
bar.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
document.addEventListener('pointerdown', e => { if (!bar.contains(e.target)) openMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('unfolded')) { openMenu(false); menu.focus(); } });
bar.addEventListener('focusout', e => { if (e.relatedTarget && !bar.contains(e.relatedTarget)) openMenu(false); });

/* ---------- Light and dark ----------
   The page follows the device until the switch is pressed. The choice is kept as "theme", the name that the rest of
   qtj.me uses too, so it holds from page to page. */
const root = document.documentElement, night = matchMedia('(prefers-color-scheme:dark)'), lamp = $('theme'), TINT = { light: '#f9c4c8', dark: '#2c1236' };
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : night.matches;
function showTheme() {
  document.querySelectorAll('.theme').forEach(b => b.setAttribute('aria-pressed', String(isDark())));
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.content = TINT[root.dataset.theme || (m.media.includes('dark') ? 'dark' : 'light')]);
}
function setTheme(name, keep) {
  if (name === 'light' || name === 'dark') root.dataset.theme = name; else delete root.dataset.theme;
  if (keep) try { localStorage.setItem('theme', name); } catch { /* private window: the choice lasts until the page closes */ }
  showTheme();
}
function switchTheme(e) {
  const flip = () => setTheme(isDark() ? 'light' : 'dark', true);
  if (still || root.classList.contains('playing') || !document.startViewTransition) return flip();
  // the other colours open as a circle from the switch; percentages keep it in place on scaled displays
  const b = e.currentTarget.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, W = innerWidth, H = innerHeight, far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  const at = `at ${x / W * 100}% ${y / H * 100}%`, big = far / (Math.hypot(W, H) / Math.SQRT2) * 100;
  document.startViewTransition(flip).ready.then(() => root.animate({ clipPath: [`circle(0% ${at})`, `circle(${big}% ${at})`] }, { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }), () => {});
}
lamp.addEventListener('click', switchTheme);
night.addEventListener('change', showTheme);
addEventListener('storage', e => { if (e.key === 'theme') setTheme(e.newValue); });
showTheme();

/* ---------- Interactive explorations ----------
   A panel shows its tool at work. It holds the page of the tool in a frame named "peek", for which that page draws its figure
   alone. A press opens the same frame over the whole window, so the run on the screen goes on. The address gets the id of
   the tool, and the browser's way back closes it too. On a small screen, or to save data, the frame is fetched when the
   tool is opened; until then the panel holds a picture. Where frames of this site cannot be used, a panel stays a link. */
{
  const quad = document.querySelector('.quad') || document.createElement('div'), usable = /^https?:$/.test(location.protocol) && !('links' in quad.dataset);
  const shows = usable ? [...quad.querySelectorAll('.show')].map(el => ({ el, id: el.id, room: el.querySelector('.room'), link: el.querySelector('h3 a'), name: el.querySelector('h3').textContent, frame: null })) : [];
  const tool = s => { try { return s.frame.contentWindow.explore; } catch { return null; } };
  let now = null; // the tool that is open

  function fetchTool(s, name) {
    const f = s.frame = document.createElement('iframe');
    Object.assign(f, { name, title: s.name, src: s.link.getAttribute('href') });
    f.addEventListener('load', () => {
      if (!tool(s)) { if (now === s) location.href = s.link.href; else { f.remove(); shows.splice(shows.indexOf(s), 1); } return; }
      s.el.classList.add('live');
      if (now !== s) return;
      tool(s).open();
      if (document.activeElement === document.body) top.querySelector('.out').focus({ preventScroll: true });
    });
    f.addEventListener('leave', leave);
    s.room.append(f);
  }

  // the bar over an opened tool
  const top = document.createElement('div');
  top.className = 'leave';
  top.innerHTML = '<button class="out" type="button"><img src="home/portrait.webp" width="36" height="36" alt=""><b>Back<span> to the website</span></b></button><strong></strong><ul aria-label="Other tools"></ul>';
  const lamp2 = lamp.cloneNode(true), wait = document.createElement('p');
  lamp2.id = ''; lamp2.addEventListener('click', switchTheme); top.append(lamp2);
  wait.className = 'wait'; wait.textContent = 'Loading'; wait.setAttribute('role', 'status');

  // everything outside the opened tool is out of reach while it is open
  function place(s, large) {
    s.el.classList.toggle('large', large);
    root.classList.toggle('playing', large);
    for (let n = s.room; n !== document.body; n = n.parentNode) for (const other of n.parentNode.children) if (other !== n) other.inert = large;
    if (large) { s.room.prepend(top, wait); for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', s.name]]) s.room.setAttribute(k, v); }
    else { top.remove(); wait.remove(); ['role', 'aria-modal', 'aria-label'].forEach(k => s.room.removeAttribute(k)); }
    s.room.inert = !large;
    if (s.el.classList.contains('live')) tool(s)[large ? 'open' : 'peek']();
  }
  // An opened tool starts with its figure lying on the figure of the panel, and the rest unfolds around it. Closing runs back.
  let settle = () => {}; // ends a movement that is still under way
  function travel(s, back, end) {
    settle();
    if (still) return end();
    const p = s.el.getBoundingClientRect(), y0 = s.el.querySelector('.words').getBoundingClientRect().bottom, W = innerWidth, H = innerHeight, live = s.el.classList.contains('live');
    const v = live ? tool(s).figure() : { left: 0, top: 0, width: W }, x = v.left, y = live ? v.top + top.offsetHeight : 0, k = p.width / v.width, h = (p.bottom - y0) / k;
    const steps = [{ transform: `translate(${p.left - k * x}px,${y0 - k * y}px) scale(${k})`, clipPath: `inset(${y}px ${W - x - v.width}px ${Math.max(0, H - y - h)}px ${x}px)` }, { transform: 'translate(0,0) scale(1)', clipPath: 'inset(0 0 0 0)' }];
    const run = s.room.animate(back ? steps.reverse() : steps, { duration: back ? 340 : 460, easing: back ? 'cubic-bezier(.4,0,.2,1)' : 'cubic-bezier(.2,.7,.1,1)', fill: 'both' });
    settle = () => { settle = () => {}; end(); run.cancel(); };
    run.onfinish = () => settle();
  }
  // the panel of a tool that was reached through the bar can be out of sight
  const inView = s => { const r = s.el.getBoundingClientRect(); if (r.top + r.height / 2 < 63 || r.top + r.height / 2 > innerHeight) s.el.scrollIntoView({ block: 'center', behavior: 'instant' }); };
  function open(s) {
    const before = now; now = s;
    if (!s.frame) fetchTool(s, '');
    settle();
    if (before) place(before, false);
    place(s, true);
    top.querySelector('strong').textContent = innerWidth <= 640 && s.link.dataset.short || s.name;
    top.querySelector('ul').innerHTML = shows.filter(o => o !== s).map(o => `<li><button type="button" data-to="${o.id}">${o.link.dataset.short || o.name}</button></li>`).join('');
    top.querySelector('.out').focus({ preventScroll: true });
    if (!before) travel(s, false, () => {});
  }
  function close() {
    const s = now; now = null;
    inView(s);
    travel(s, true, () => { place(s, false); inView(s); s.link.focus({ preventScroll: true }); });
  }
  const leave = () => { if (history.state?.tool) history.back(); else { history.replaceState(null, '', '#explorations'); close(); } };
  const follow = () => { const s = shows.find(s => '#' + s.id === location.hash); if (s && s !== now) open(s); else if (!s && now) close(); };

  for (const s of shows) {
    s.room.inert = true;
    s.link.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); history.pushState({ tool: s.id }, '', '#' + s.id); open(s); });
  }
  top.addEventListener('click', e => { const to = e.target.closest('[data-to]'); if (e.target.closest('.out')) leave(); else if (to) { history.replaceState(history.state && { tool: to.dataset.to }, '', '#' + to.dataset.to); follow(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && now) leave(); });
  addEventListener('popstate', follow);

  // on a large screen the frames are fetched one after the other once the section comes near
  if (shows.length && matchMedia('(min-width:821px) and (hover:hover)').matches && !navigator.connection?.saveData) {
    const next = () => { const s = shows.find(s => !s.frame); if (!s) return; fetchTool(s, 'peek'); s.frame.addEventListener('load', () => soon(next), { once: true }); };
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); next(); } }, { rootMargin: '1200px 0px' });
    near.observe(quad);
  }
  if (shows.length) follow();
}

/* ---------- start ----------
   The opening is drawn at once. The other figures follow one at a time whenever the browser is free, so the page answers
   from the first moment. A press, a key, a link into the page or a changed window draws whatever is left first. */
const jobs = [lenses, () => { hosts.W = growHosts(); traceHosts(); paintHosts(); }, () => { growShare(); paintShare(); }, paintTree, () => { growPlot(); paintPlot(); }, () => { growStudy(); paintStudy(); }, paintLineage, () => { growRings(); paintRings(); }, () => { paintFlow(); say(); }, paintFoot, watch];
const rest = () => { while (jobs.length) jobs.shift()(); };
const soon = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 400 }) : f => setTimeout(f, 30), one = () => { if (jobs.length) { jobs.shift()(); soon(one); } };
function paint() { rest(); paintHero(); lenses(); paintHosts(); paintShare(); paintTree(); paintPlot(); paintStudy(); paintLineage(); paintRings(); paintFlow(); paintFoot(); watch(); }
hero.S = simulate(hero.seed); paintHero(); watch(); play(false);
if (location.hash || (performance.getEntriesByType?.('navigation')[0]?.type || 'navigate') !== 'navigate') rest(); else soon(one);
['pointerdown', 'keydown'].forEach(k => addEventListener(k, rest, { capture: true, once: true }));
let seenW = innerWidth, wait = 0;
new ResizeObserver(() => { if (innerWidth === seenW) return; seenW = innerWidth; clearTimeout(wait); wait = setTimeout(paint, 80); }).observe(document.documentElement);
if (document.fonts) document.fonts.ready.then(() => { if (!jobs.length) paintFlow(); watch(); });
})();
