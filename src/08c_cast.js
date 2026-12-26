/* ============================================================
   JIZURA — cast (人物素材): cut-out pictures staged behind or in
   front of the lyrics, in the preview AND in every export.

   project.cast = { on, reserve, items: [{ id, name, demo? }], mix, size, tone, ghost, halo, push, alpha }
   project.overrides[line].cast = { off?, who?, two?, side?, size?, flip?, front?, dx?, dy?, k? }   (per line)

   J.castPlan() turns that into one "shot" per lyric line (deterministic from the seed); the planner lays the
   lyric out in shot.zone so words and faces do not collide; J.drawCast() paints the shots.
   The pictures live in this browser only (IndexedDB) and in project files the user saves.
   ============================================================ */
(() => {
'use strict';
const SIZES = ['full', 'bust', 'close'], SIDES = ['L', 'C', 'R'], TONES = ['none', 'night', 'mono'];
const ID = /^[a-z0-9]{1,24}$/;
J.CAST_SIZES = SIZES; J.CAST_SIDES = SIDES; J.CAST_TONES = TONES; J.CAST_MAX = 12;

J.castDefault = () => ({ on: false, reserve: true, items: [], mix: 'turn', size: 'auto', tone: 'none', ghost: 0.5, halo: 0.5, push: 0.5, alpha: 1 });
/* project files are untrusted: keep only known keys with plain values */
J.castClean = c => {
  const d = J.castDefault(); if (!c || typeof c !== 'object') return d;
  const num = (v, x) => (v != null && Number.isFinite(+v) ? J.clamp(+v) : x);
  d.on = c.on === true; d.reserve = c.reserve !== false;
  d.mix = ['turn', 'duo'].includes(c.mix) ? c.mix : d.mix;
  d.size = SIZES.includes(c.size) ? c.size : 'auto'; d.tone = TONES.includes(c.tone) ? c.tone : 'none';
  for (const k of ['ghost', 'halo', 'push', 'alpha']) d[k] = num(c[k], d[k]);
  const seen = new Set();
  d.items = (Array.isArray(c.items) ? c.items : []).filter(i => i && typeof i.id === 'string' && ID.test(i.id) && !seen.has(i.id) && seen.add(i.id)).slice(0, J.CAST_MAX)
    .map(i => Object.assign({ id: i.id, name: String(i.name || i.id).slice(0, 60) }, i.demo ? { demo: i.demo === 2 ? 2 : 1 } : null));
  return d;
};
J.castLineClean = o => {
  if (!o || typeof o !== 'object') return null; const r = {}, n = (k, a, b) => { if (o[k] != null && Number.isFinite(+o[k])) r[k] = J.clamp(+o[k], a, b); };
  if (o.off === true) r.off = true; if (typeof o.front === 'boolean') r.front = o.front; if (typeof o.flip === 'boolean') r.flip = o.flip;
  if (typeof o.who === 'string' && ID.test(o.who)) r.who = o.who; if (typeof o.two === 'string' && (o.two === '-' || ID.test(o.two))) r.two = o.two;
  if (SIDES.includes(o.side)) r.side = o.side; if (SIZES.includes(o.size)) r.size = o.size;
  n('r', -180, 180); n('dx', -1, 1); n('dy', -1, 1); n('k', 0.3, 3);
  return Object.keys(r).length ? r : null;
};

/* ---------------- pictures ---------------- */
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ART = new Map();                     // id → { cv, w, h, tones: Map }
J.castArt = id => ART.get(id) || null;
J.castDrop = id => ART.delete(id);
/* register a picture: trimmed to its visible part, at most 2000 px on the long side */
J.castPut = (id, src) => {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height; if (!(w0 > 0 && h0 > 0)) return null;
  const k = Math.min(1, 2000 / Math.max(w0, h0)), c = mk(w0 * k, h0 * k), x = c.getContext('2d'); x.drawImage(src, 0, 0, c.width, c.height);
  const q = Math.min(1, 256 / Math.max(c.width, c.height)), s = mk(c.width * q, c.height * q), y = s.getContext('2d', { willReadFrequently: true }); y.drawImage(c, 0, 0, s.width, s.height);
  let a = s.width, b = s.height, e = -1, f = -1; const d = y.getImageData(0, 0, s.width, s.height).data;
  for (let j = 0; j < s.height; j++) for (let i = 0; i < s.width; i++) if (d[(j * s.width + i) * 4 + 3] > 12) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
  if (e < 0) return null;
  const X = Math.max(0, Math.floor((a - 1) / q)), Y = Math.max(0, Math.floor((b - 1) / q)), R = Math.min(c.width, Math.ceil((e + 2) / q)), B = Math.min(c.height, Math.ceil((f + 2) / q));
  const o = mk(R - X, B - Y); o.getContext('2d').drawImage(c, -X, -Y);
  const art = { cv: o, w: o.width, h: o.height, opaque: a <= 1 && b <= 1 && e >= s.width - 2 && f >= s.height - 2 && d[3] > 250 && d[d.length - 1] > 250, tones: new Map() };
  ART.set(id, art); return art;
};
/* a neutral stand-in figure, so the staging can be tried before any picture is loaded */
J.castDemo = kind => {
  const c = mk(900, 1300), x = c.getContext('2d'), v = kind === 2;
  const g = x.createLinearGradient(0, 0, 900, 900); g.addColorStop(0, v ? '#7a63d8' : '#4d6be0'); g.addColorStop(0.55, v ? '#33266e' : '#1f2c78'); g.addColorStop(1, '#0d1030');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(70, 1300); x.bezierCurveTo(80, 960, 210, 860, 370, 820); x.lineTo(370, 700); x.lineTo(540, 700); x.lineTo(540, 820); x.bezierCurveTo(700, 860, 820, 960, 835, 1300); x.closePath(); x.fill();
  x.beginPath(); x.ellipse(452, 460, 205, 268, 0, 0, J.TAU); x.fill();
  x.beginPath();
  if (v) { x.moveTo(214, 700); x.bezierCurveTo(120, 240, 330, 120, 470, 128); x.bezierCurveTo(680, 130, 770, 330, 690, 720); x.lineTo(620, 650); x.bezierCurveTo(660, 470, 600, 330, 440, 330); x.bezierCurveTo(300, 380, 270, 520, 290, 690); }
  else { x.moveTo(236, 520); x.lineTo(190, 330); x.lineTo(262, 350); x.lineTo(268, 190); x.lineTo(372, 236); x.lineTo(450, 110); x.lineTo(530, 214); x.lineTo(660, 180); x.lineTo(648, 312); x.lineTo(736, 380); x.lineTo(668, 540); x.lineTo(620, 380); x.lineTo(500, 330); x.lineTo(330, 390); }
  x.closePath(); x.fill();
  x.globalCompositeOperation = 'source-atop'; const r = x.createLinearGradient(540, 0, 860, 0); r.addColorStop(0, 'rgba(210,215,255,0)'); r.addColorStop(1, 'rgba(225,228,255,0.85)'); x.fillStyle = r; x.fillRect(0, 0, 900, 1300);
  return c;
};
/* tinted copies (flat ghost, night, mono), made once */
function toned(art, tone, col) {
  if (tone === 'none') return art.cv;
  const key = tone + (col || ''); let c = art.tones.get(key); if (c) return c;
  c = mk(art.w, art.h); const x = c.getContext('2d'); x.drawImage(art.cv, 0, 0);
  if (tone === 'flat') { x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); }
  else {
    if (tone === 'mono') { x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, c.width, c.height); }
    if (tone === 'night') { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#b9b6ff'; x.fillRect(0, 0, c.width, c.height); const g = x.createLinearGradient(0, c.height * 0.45, 0, c.height); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(46,44,96,1)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
    x.globalCompositeOperation = 'destination-in'; x.drawImage(art.cv, 0, 0);
  }
  if (art.tones.size > 8) art.tones.delete(art.tones.keys().next().value);
  art.tones.set(key, c); return c;
}

/* ---------------- staging ---------------- */
J.castActive = p => !!(p && p.cast && p.cast.on && p.cast.items && p.cast.items.length && !p.centerFree);
/* the text area that goes with a figure at `side` */
J.castZone = (W, H, side, size, alt) => {
  if (H > W * 1.1) return size === 'full' ? { x: 0, y: 0, w: W, h: Math.round(H * 0.3), side: 'top' } : { x: 0, y: Math.round(H * 0.68), w: W, h: H - Math.round(H * 0.68), side: 'bottom' };
  if (side === 'C') return size === 'full' ? (alt ? { x: 0, y: 0, w: Math.round(W * 0.36), h: H, side: 'left' } : { x: W - Math.round(W * 0.36), y: 0, w: Math.round(W * 0.36), h: H, side: 'right' }) : { x: 0, y: Math.round(H * 0.62), w: W, h: H - Math.round(H * 0.62), side: 'bottom' };
  const w = Math.round(W * (size === 'full' ? 0.6 : 0.5));
  return side === 'L' ? { x: W - w, y: 0, w, h: H, side: 'right' } : { x: 0, y: 0, w, h: H, side: 'left' };
};
/* one shot per lyric line. Uses its own random stream, so it never shifts the rest of the arrangement */
J.castPlan = (project, lines, W, H) => {
  if (!J.castActive(project)) return null;
  const C = project.cast, ids = C.items.map(i => i.id), rng = J.rng(J.h(project.seed | 0, 4177)), tall = H > W * 1.1, out = {};
  let side = rng.chance(0.5) ? 'L' : 'R', prev = '', who = rng.int(0, ids.length - 1), n = 0;
  lines.forEach((ln, li) => {
    // draw first, override after: changing one line leaves the others alone
    const r1 = rng(), r2 = rng(), r3 = rng(), r4 = rng(), newPart = li === 0 || ln.gapBefore;
    if (ln.interlude) return;
    if (newPart && li) who = (who + 1) % ids.length; else if (C.mix === 'turn' && n % 2 === 0 && n) who = (who + 1) % ids.length;
    side = side === 'L' ? 'R' : 'L'; if (n % 5 === 3 && r1 < 0.7) side = 'C';
    let size = C.size !== 'auto' ? C.size : ln.impact ? 'close' : r2 < 0.24 ? 'full' : r2 < 0.8 ? 'bust' : 'close';
    if (C.size === 'auto' && side + size === prev) size = size === 'bust' ? 'full' : 'bust';
    prev = side + size; n++;
    const o = J.castLineClean(project.overrides && project.overrides[li] && project.overrides[li].cast) || {};
    if (side === 'C') side = r4 < 0.5 ? 'L' : 'R', prev = 'C' + size;   // the next line goes on from a side
    if (o.off) return;
    const S = { line: li, side: o.side || prev[0], size: o.size || size, who: ids.includes(o.who) ? o.who : ids[who], two: null, front: !!o.front, flip: !!o.flip, dx: o.dx || 0, dy: o.dy || 0, k: o.k || 1, r: o.r || 0, alt: r3 < 0.5, seed: J.h(li, 91, project.seed | 0) };
    if (ids.length > 1 && (o.two ? o.two !== '-' : C.mix === 'duo' && r3 < 0.45)) { S.two = ids.includes(o.two) ? o.two : ids[(ids.indexOf(S.who) + 1) % ids.length]; if (S.two === S.who) S.two = null; }
    if (S.two) { S.side = 'C'; if (S.size === 'full') S.size = 'bust'; }
    S.zone = C.reserve ? J.castZone(W, H, S.side, S.size, S.alt) : null;
    if (tall && S.side !== 'C' && !o.side) S.side = 'C';
    out[li] = S;
  });
  return out;
};
/* where a picture of w × h stands: centre x, top y, scale */
J.castPose = (S, art, W, H, second) => {
  const tall = H > W * 1.1, ar = art.w / art.h;
  let hh = (S.size === 'full' ? 0.95 : S.size === 'bust' ? 1.3 : 1.95) * H, maxW = W * (tall ? (S.size === 'close' ? 1.5 : 1.02) : S.size === 'full' ? 0.42 : S.size === 'bust' ? 0.62 : 0.86);
  if (tall) hh *= S.size === 'full' ? 0.72 : 0.62;
  if (hh * ar > maxW) hh = maxW / ar;
  if (hh < H * 0.62 && !tall) hh = Math.min(H * 0.62, W * 0.9 / ar);
  hh *= S.k;
  const cx = W * (S.two ? (second ? 0.68 : 0.32) : S.side === 'L' ? 0.25 : S.side === 'R' ? 0.75 : 0.5);
  // tall pictures keep the head in frame; short ones (busts) stand on the lower edge
  let top = hh > H * 0.95 ? H * (S.size === 'close' ? 0.0 : 0.045) : H - hh;
  if (tall) top = S.zone && S.zone.side === 'bottom' ? Math.max(H * 0.02, H * 0.72 - hh) : Math.max(H * 0.3, H - hh);
  return { x: cx + S.dx * W, y: top + S.dy * H, w: hh * ar, h: hh };
};
J.castShotAt = (plan, t) => { const L = plan.cast && plan.cast.shots; if (!L) return null; for (let i = L.length - 1; i >= 0; i--) if (t >= L[i].start) return t < L[i].end ? L[i] : null; return null; };
const same = (a, b) => a && b && a.who === b.who && a.two === b.two && a.side === b.side && a.size === b.size && Math.abs(a.end - b.start) < 0.06;

J.drawCast = (ctx, plan, t, o) => {
  const C = plan.cast; if (!C || !C.shots.length) return;
  const S = J.castShotAt(plan, t); if (!S || (o.depth === 'front') !== S.front) return;
  const W = plan.W, H = plan.H, sc = o.sc, lt = t - S.start, dur = Math.max(0.2, S.end - S.start), dark = J.lum(sc.bg) < 0.5, P = C.look;
  const prev = C.shots[S.i - 1], next = C.shots[S.i + 1], joined = next && Math.abs(next.start - S.end) < 0.06;
  // one settled move: a short slide that decelerates, then an even push for the rest of the line
  const inn = same(prev, S) ? 1 : 1 - Math.exp(-15 * lt), a = (same(prev, S) ? 1 : J.clamp(lt / 0.12)) * (joined ? 1 : J.clamp((S.end - t) / 0.22)) * P.alpha;
  const z = 1 + 0.07 * P.push * J.clamp(lt / dur);
  const one = (id, second) => {
    const art = ART.get(id); if (!art) return;
    const p = J.castPose(S, art, W, H, second), from = (second || (!S.two && S.side === 'R')) ? 1 : S.side === 'C' && !S.two ? 0 : -1, dx = from * W * 0.05 * (1 - inn), flip = S.flip !== (second === true);
    const put = (img, ox, al, k = 1) => {
      ctx.save(); ctx.globalAlpha = al; ctx.translate(p.x + dx + ox, p.y + p.h * 0.36); if (S.r) { ctx.translate(0, p.h * 0.14); ctx.rotate(S.r * J.DEG); ctx.translate(0, -p.h * 0.14); } ctx.scale(z * k * (flip ? -1 : 1), z * k); ctx.drawImage(img, -p.w / 2, -p.h * 0.36, p.w, p.h); ctx.restore();
    };
    if (P.halo > 0.02 && !art.opaque) {
      const R = Math.min(p.w, H) * 0.95, gx = p.x + dx, gy = p.y + p.h * 0.3, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, R);
      g.addColorStop(0, J.rgba(second ? sc.accent2 : sc.accent, (dark ? 0.42 : 0.26) * P.halo)); g.addColorStop(1, J.rgba(sc.accent, 0));
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    if (P.ghost > 0.02 && !art.opaque && !S.two) put(toned(art, 'flat', S.seed & 1 ? sc.accent : sc.accent2), (S.side === 'L' ? 1 : -1) * p.w * (0.16 + 0.03 * lt / dur) , a * P.ghost * (dark ? 0.42 : 0.3));
    put(toned(art, P.tone), 0, a);
  };
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.imageSmoothingQuality = 'high';
  if (S.two) one(S.two, true);
  one(S.who, false);
  // text on the lower band sits on the figure: ease the picture down behind it
  if (S.zone && S.zone.side === 'bottom' && !S.front && !o.transparent) { const v = H > W * 1.1, y = S.zone.y - H * 0.12, g = ctx.createLinearGradient(0, y, 0, v ? H * 0.72 : S.zone.y + S.zone.h * 0.45); g.addColorStop(0, J.rgba(sc.bg, 0)); g.addColorStop(1, J.rgba(sc.bg, (v ? 1 : 0.9) * a)); ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y); }
  ctx.restore();
};

/* ---------------- 整句一起動: which motions keep a phrase in one piece and never overshoot ----------------
   Found by running each recipe on a dummy item: per-glyph / per-piece functions, slices and any crossing of the rest pose rule it out. */
const WHOLE = new Map(), MASKS = new Set(['wipe', 'shutter', 'iris', 'diagWipe', 'clockWipe', 'irisClose', 'diagWipeOut', 'brushReveal']);   // masks that open or close as one shape
J.wholeOk = (g, k) => {
  if (g === 'cam') return !((J.CAMERA[k] || {}).strong);
  if (g !== 'enter' && g !== 'exit' && g !== 'hold') return true;
  const id = g + k; if (WHOLE.has(id)) return WHOLE.get(id);
  const D = (J.registry(g) || {})[k]; let ok = !!D && !D.pieces;
  if (k === 'cut' || k === 'still') ok = true;
  else if (ok) {
    const tr = [];
    try {
      for (let i = 1; i < 20 && ok; i++) {
        const it = { text: '言葉の形', font: 'gothic_black', size: 100, x: 500, y: 500, sx: 1, sy: 1, rot: 0, skew: 0, alpha: 1, seed: 7, delay: 0, mi: 0, charFns: [], pieceFns: [], track: 0, align: 'center', _m: { w: 400, h: 100, lay: { glyphs: [] } } };
        const sc = { bg: '#000000', fg: '#ffffff', sub: '#999999', accent: '#ff0000', accent2: '#0000ff', ink: '#ffffff', dim: '#222222', ghostA: '#ff0000', ghostB: '#0000ff' };
        const nop = () => {}, env = { ctx: {}, W: 1000, H: 1000, sc, st: { fonts: { display: ['gothic_black'], serif: ['mincho'], body: ['gothic_med'], mono: ['mono'] } }, fx: { motion: 1, glitch: 0.5 }, fps: 60, lt: g === 'hold' ? i * 0.17 : i / 20 * 0.4, ltb: i / 20 * 0.4, step: i, pass: 'main', scale: 1, pIn: i / 20, pOut: g === 'exit' ? i / 20 : 0, allowFilter: true, beat: null, energy: null,
          cut: { text: it.text, lineText: it.text, seed: 5, dur: 2, inDur: 0.4, outDur: 0.4, start: 0, end: 2, words: [it.text], index: 1, line: 1 }, draw: nop, rect: nop, line: nop, circle: nop, arc: nop, rrect: nop, poly: nop, blob: nop, polyPartial: nop };
        D.apply(env, it, g === 'hold' ? 1 : i / 20, { dur: 2, inDur: 0.4, outDur: 0.4 });
        if (it.charFns.length || it.pieceFns.length || it.bands || it.vbands || it.echo || it.text !== '言葉の形') ok = false;
        if ((it.clipFn || it.pre || it.post) && !MASKS.has(k) && !/^st[A-Z]/.test(k)) ok = false;
        tr.push([it.x - 500, it.y - 500, (it.sx || 1) * it.size / 100 - 1, (it.sy || 1) * it.size / 100 - 1, it.rot || 0, it.skew || 0]);
      }
    } catch (e) { ok = false; }
    if (ok) for (let c = 0; c < 6 && ok; c++) {
      const v = tr.map(a => a[c]), eps = c < 2 ? 2 : c > 3 ? 0.6 : 0.01, max = Math.max(...v.map(Math.abs));
      if (v.some(x => x > eps) && v.some(x => x < -eps)) ok = false;                    // swings past its place
      if (c > 3 && max > 12) ok = false;                                                 // spins
      if (g === 'hold' && max > (c < 2 ? 14 : c > 3 ? 1.5 : 0.05)) ok = false;           // too lively for a rest
      let turn = 0; for (let i = 2; i < v.length; i++) if ((v[i] - v[i - 1]) * (v[i - 1] - v[i - 2]) < -1e-6 && Math.abs(v[i] - v[i - 1]) > eps * 0.4) turn++;
      if (g !== 'hold' && turn) ok = false;                                              // goes back and forth
    }
  }
  if (/hop|bounce|shake|jitter|glitch|flick|blink|strobe|wobble|jelly|elastic|pop|type|scramble/i.test(k)) ok = false;
  WHOLE.set(id, ok); return ok;
};
})();
