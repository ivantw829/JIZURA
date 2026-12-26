/* ============================================================
   JIZURA — 圖層

   project.layers = {
     order: ['bg', 'cast', 'decoB', 'text', 'decoF', 'hud', 'fx', …自己加的圖層 id],   由下到上
     st:    { bg: { hide, lock, a, x, y, k, r, blend }, … },                          內建圖層的狀態
     items: [ { id, type: 'media' | 'part' | 'text', name, t0, t1, …位置與樣式 } ]
   }
   project.overrides[行].el = { text: {…}, 'd:片段:裝飾代號': {…} }                    單一物件的調整

   位置：x、y 是畫面寬高的比例，k 是倍率，r 是角度，a 是不透明度。一律以畫面中心為基準。
   沒有動過圖層時 plan.layers 是 null，畫面走原本的路徑，結果和以前完全相同。
   ============================================================ */
(() => {
'use strict';
const BASE = ['bg', 'cast', 'decoB', 'text', 'decoF', 'hud', 'fx'], DEF = Object.fromEntries(BASE.map((k, i) => [k, i]));
const NAMES = { bg: '背景', cast: '人物', decoB: '後方裝飾', text: '歌詞', decoF: '前方裝飾', hud: '畫面資訊', fx: '全畫面特效' };
const BLEND = { normal: 'source-over', screen: 'screen', multiply: 'multiply', add: 'lighter', overlay: 'overlay' };
const ID = /^L[a-z0-9]{1,16}$/, HEX = /^#[0-9a-f]{6}$/i;
J.LAYER_BASE = BASE; J.LAYER_NAMES = NAMES; J.LAYER_BLENDS = BLEND;
J.layersDefault = () => ({ order: BASE.slice(), st: {}, items: [] });
J.frameBox = env => ({ x0: env.W * 0.24, x1: env.W * 0.76, y0: env.H * 0.38, y1: env.H * 0.62, cx: env.W / 2, cy: env.H / 2, boxes: [] });

/* ---------------- 讀檔時的清理：專案檔不可信，只留認得的欄位 ---------------- */
const num = (v, a, b, d) => (v != null && v !== '' && Number.isFinite(+v) ? J.clamp(+v, a, b) : d);
function cleanTf(o, extra) {
  const r = {}, put = (k, a, b, d) => { const v = num(o[k], a, b, d); if (v !== d) r[k] = v; };
  put('x', -3, 3, 0); put('y', -3, 3, 0); put('k', 0.02, 20, 1); put('r', -360, 360, 0); put('a', 0, 1, 1);
  if (o.hide === true) r.hide = true; if (o.lock === true) r.lock = true; if (BLEND[o.blend] && o.blend !== 'normal') r.blend = o.blend;
  if (extra) { if (HEX.test(o.c || '')) r.c = o.c; if (typeof o.f === 'string' && J.FONTS[o.f]) r.f = o.f; if (o.z === 'front' || o.z === 'back') r.z = o.z; }
  return r;
}
J.elClean = el => { const r = {}; if (el && typeof el === 'object') for (const [k, v] of Object.entries(el)) if (/^(text|d:\d+:\w+)$/.test(k) && v && typeof v === 'object') { const q = cleanTf(v, true); if (Object.keys(q).length) r[k] = q; } return Object.keys(r).length ? r : null; };
J.layersClean = L => {
  if (!L || typeof L !== 'object') return null;
  const o = J.layersDefault(), seen = new Set();
  for (const [k, v] of Object.entries(L.st || {})) if (k in DEF && v && typeof v === 'object') { const q = cleanTf(v); if (Object.keys(q).length) o.st[k] = q; }
  for (const i of Array.isArray(L.items) ? L.items.slice(0, 60) : []) {
    if (!i || !ID.test(i.id || '') || seen.has(i.id)) continue;
    const q = Object.assign({ id: i.id, type: i.type, name: String(i.name || '').slice(0, 80), t0: num(i.t0, 0, 36000, 0), t1: num(i.t1, 0, 36000, 5) }, cleanTf(i, true));
    if (i.type === 'media') { if (!/^[a-z0-9]{1,24}$/.test(i.media || '')) continue; q.media = i.media; q.kind = i.kind === 'video' ? 'video' : 'image'; q.off = num(i.off, 0, 36000, 0); q.loop = i.loop !== false; if (i.fade != null) q.fade = num(i.fade, 0, 5, 0); }
    else if (i.type === 'part') { if (!['decor', 'bg', 'fx'].includes(i.g) || !J.registry(i.g)[i.p]) continue; q.g = i.g; q.p = i.p; q.seed = num(i.seed, 0, 1e9, 1) | 0; q.amp = num(i.amp, 0, 3, 1); q.rep = num(i.rep, 0, 60, 0); if (HEX.test(i.c2 || '')) q.c2 = i.c2; }
    else if (i.type === 'text') { q.text = String(i.text || '').slice(0, 300); q.fade = num(i.fade, 0, 5, 0.25); q.st = i.st === true; }
    else continue;
    seen.add(q.id); o.items.push(q);
  }
  const ids = new Set([...BASE, ...seen]), ord = (Array.isArray(L.order) ? L.order : []).filter(k => ids.has(k) && ids.delete(k));
  for (const k of BASE) if (ids.delete(k)) { const at = ord.findIndex(x => x in DEF && DEF[x] > DEF[k]); if (at < 0) ord.push(k); else ord.splice(at, 0, k); }
  o.order = [...ord, ...ids];
  return o;
};
const plain = q => !q || !(q.x || q.y || q.r || (q.k != null && q.k !== 1) || (q.a != null && q.a < 1) || (q.blend && q.blend !== 'normal'));
J.tfPlain = plain;
/* null = 沒有動過，走原本的路徑 */
J.layersPlan = project => {
  const L = project.layers; if (!L) return null;
  const moved = L.order.join() !== BASE.join() || L.items.length || Object.values(L.st).some(q => q.hide || !plain(q));
  return moved ? { order: L.order.slice(), st: L.st, items: Object.fromEntries(L.items.map(i => [i.id, i])) } : null;
};

J.layersEnd = (L, d) => Object.values(L.items).reduce((m, i) => (i.type === 'media' && i.kind === 'video' && !i.hide ? Math.max(m, i.t1) : m), d);

/* ---------------- 變形 ---------------- */
J.tfMatrix = (q, W, H) => { const m = new DOMMatrix(); if (!q) return m; m.translateSelf(W / 2 + (q.x || 0) * W, H / 2 + (q.y || 0) * H); if (q.r) m.rotateSelf(q.r); const k = q.k ?? 1; m.scaleSelf(k, k); m.translateSelf(-W / 2, -H / 2); return m; };
/* 把 E（畫面座標）套在目前的座標系之外 */
const outer = (ctx, E, s) => { const B = new DOMMatrix([s, 0, 0, s, 0, 0]); ctx.setTransform(B.multiply(E).multiply(B.inverse()).multiply(ctx.getTransform())); };
const R = J.Renderer.prototype;
const reset = (c, clear) => { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; if (clear) x.clearRect(0, 0, c.width, c.height); return x; };
const tmp = (r, k, w, h) => r.ensure(r[k] || (r[k] = document.createElement('canvas')), w, h);

/* 畫一個物件（歌詞或一個裝飾），套用它自己的位置、顏色、字型 */
R.elem = function (env, key, fn) {
  if (env.elOnly && env.elOnly !== key) return null;
  let q = env.cut && env.cut.el && env.cut.el[key]; const all = key === 'text' && env.plan.textColor;
  if (all && !(q && q.c)) q = Object.assign({}, q, { c: all });      // 全曲文字顏色：連反白色塊一起換，每種版面都看得出來
  if (!q) { try { return fn(env); } catch (e) { console.warn(key, e); return null; } }
  if (q.hide) return null;
  let v = env, cv = null; const ctx = env.ctx;
  if (q.a != null && q.a < 1 && !env.noTf) {           // 零件自己會設定透明度，所以先畫到另一張再合成
    cv = tmp(this, 'elCv', ctx.canvas.width, ctx.canvas.height); const x = reset(cv, true); x.setTransform(ctx.getTransform());
    v = this.makeEnv(x, env.plan, env.cut, env.sc, env._o);
  }
  const sc0 = v.sc, st0 = v.st;
  if (q.c) v.sc = Object.assign({}, v.sc, { fg: q.c, ink: q.c, sub: q.c, accent: q.c, accent2: q.c });
  if (q.f && J.FONTS[q.f]) v.st = Object.assign({}, v.st, { fonts: Object.assign({}, v.st.fonts, { display: [q.f], serif: [q.f], body: [q.f] }) });
  if (q.c || q.f) v.txt = { c: q.c, f: q.f, bg: sc0.bg };
  v.ctx.save(); let r = null;
  if (!env.noTf) outer(v.ctx, J.tfMatrix(q, env.plan.W, env.plan.H), env.scale);
  try { r = fn(v); } catch (e) { console.warn(key, e); }
  v.ctx.restore(); v.sc = sc0; v.st = st0; v.txt = null;
  if (cv) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = q.a; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(cv, 0, 0); ctx.restore(); }
  return r;
};

/* ---------------- 自己加的圖層 ---------------- */
const fadeOf = (i, t) => { const f = i.fade || 0; return f > 0 ? J.clamp(Math.min((t - i.t0) / f, (i.t1 - t) / f)) : 1; };
R.clockOf = function (plan, t) {
  const sd = J.stepDur(plan.fx, plan.fps), clock = J.komaOf(plan.fx) > 0 ? sd : 1 / 24, tq = Math.floor(t / sd + 1e-6) * sd, cut = J.cutAt(plan, tq), S = plan.style.schemes;
  return { tq, step: Math.floor(tq / clock + 1e-6), cut, sc: S[cut ? cut.scheme % S.length : 0] || S[0] };
};
/* 內容畫到 x（已清空、單位矩陣）；noTf 時忽略位置，用來量範圍 */
R.drawLayerItem = function (x, plan, t, i, opt) {
  const s = opt.scale || 1, W = plan.W, H = plan.H, E = opt.noTf ? new DOMMatrix() : J.tfMatrix(i, W, H), C = this.clockOf(plan, t);
  x.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]).multiply(E));
  if (i.type === 'media') {
    const M = J.mediaGet(i.media), img = M && M.draw(J.mediaTime(i, t, M)); if (!img) return;
    const f = Math.min(W / M.w, H / M.h), w = M.w * f, h = M.h * f; x.imageSmoothingQuality = 'high'; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); return;
  }
  const dur = Math.max(0.05, i.t1 - i.t0), lt = C.tq - i.t0, sc = Object.assign({}, C.sc, i.c ? { fg: i.c, ink: i.c, sub: i.c, accent: i.c, accent2: i.c2 || i.c } : null);
  const text = i.type === 'text' ? i.text : (C.cut && C.cut.text) || plan.title || '字面';
  const cut = Object.assign({}, C.cut || {}, { text, lineText: text, words: [text], note: null, start: i.t0, end: i.t1, dur, inDur: Math.min(0.4, dur / 3), outDur: Math.min(0.3, dur / 4), seed: i.seed | 0, line: C.cut ? C.cut.line : 0, index: C.cut ? C.cut.index : 0, decor: [], weightGrow: false, el: null, zone: null });
  const env = this.makeEnv(x, plan, cut, sc, { pass: 'main', t: C.tq, lt: Math.max(0, lt), ltb: Math.max(0, lt), step: C.step, scale: s, allowFilter: this.filterOK && !opt.fast, energy: null, beat: null });
  if (i.type === 'text') {
    const rows = i.text.split('\n').slice(0, 8), size = H * 0.12;
    rows.forEach((r, n) => J.drawItem(env, { text: r, font: i.f || plan.style.fonts.display[0], size, x: W / 2, y: H / 2 + (n - (rows.length - 1) / 2) * size * 1.25, color: i.c || sc.fg, align: 'center', track: 0, stroke: i.st ? size * 0.09 : 0, strokeColor: i.st ? (J.lum(i.c || sc.fg) > 0.5 ? '#0a0a14' : '#ffffff') : undefined, ghost: false, noWeight: true }));
    return;
  }
  const D = J.registry(i.g)[i.p]; if (!D) return;
  if (i.g === 'decor') D.draw(env, J.frameBox(env), J.decorParams(i.seed, i.p));
  if (i.g === 'bg') { let P = {}; try { P = D.plan ? D.plan(J.rng(i.seed), plan.style) || {} : {}; } catch (e) { P = {}; } D.draw(env, P); }
};
/* 一個全畫面特效：作用在它下面的所有圖層 */
R.fxItem = function (ctx, plan, t, i, opt) {
  const len = i.rep > 0 ? Math.min(i.rep, i.t1 - i.t0) : i.t1 - i.t0, n = Math.floor((t - i.t0) / Math.max(0.04, len)), D = J.FXE[i.p] || {}, C = this.clockOf(plan, t);
  const ev = Object.assign({}, D.plan ? {} : null, { type: i.p, t: i.t0 + n * len, dur: i.rep > 0 ? Math.min(len, 0.5) : len, amp: i.amp ?? 1, seed: i.seed | 0 });
  const p = Object.assign({}, plan, { events: [ev], keyBg: null, fx: Object.assign({}, plan.fx, { texture: 0 }), style: Object.assign({}, plan.style, { glow: 0, texture: {} }) });
  this.post(ctx, p, t, C.tq, C.step, C.sc, opt.scale || 1, Object.assign({}, opt, { noTex: true }), this.filterOK && !opt.fast);
};
const live = (i, t) => i && !i.hide && t >= i.t0 - 1e-6 && t < i.t1 - 1e-6;

/* ---------------- 合成 ---------------- */
R.compose = function (ctx, plan, t, opt) {
  const L = plan.layers, cw = ctx.canvas.width, ch = ctx.canvas.height, s = opt.scale || 1, key = plan.keyBg && J.KEY_BG[plan.keyBg] ? plan.keyBg : null, clear = !!opt.transparent || !!key;
  const at = L.order.indexOf('text');
  ctx.save(); reset(ctx.canvas, true);
  let drawn = false, run = [];
  const blit = (cv, q, a = 1) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (q && !plain(q)) outer(ctx, J.tfMatrix(q, plan.W, plan.H), s); ctx.globalAlpha = (q && q.a != null ? q.a : 1) * a; ctx.globalCompositeOperation = BLEND[q && q.blend] || 'source-over'; ctx.filter = 'none'; ctx.drawImage(cv, 0, 0); ctx.restore(); drawn = true; };
  const part = (ids, x) => { const only = new Set(ids); this.frame(x, plan, t, Object.assign({}, opt, { only, layer: null, transparent: !only.has('bg'), noPost: true, noHud: !only.has('hud') })); };
  const flush = () => { if (!run.length) return; const ids = run; run = []; if (ids[0] === 'bg' && !drawn) { part(ids, ctx); drawn = true; } else { const c = tmp(this, 'lyA', cw, ch); part(ids, c.getContext('2d')); blit(c); } };
  L.order.forEach((id, n) => {
    if (opt.layer === 'back' && n >= at) return; if (opt.layer === 'front' && n < at) return;
    if (id in DEF) {
      const q = L.st[id]; if ((q && q.hide) || (id === 'bg' && clear)) return;
      if (id === 'fx') { flush(); const C = this.clockOf(plan, t); if (!opt.noPost) this.post(ctx, plan, t, C.tq, C.step, C.sc, s, Object.assign({}, opt, { transparent: clear }), this.filterOK && !opt.fast); return; }
      if (plain(q) && (!run.length || DEF[id] > DEF[run[run.length - 1]])) { run.push(id); return; }
      flush(); if (plain(q)) { run.push(id); return; }
      const c = tmp(this, 'lyA', cw, ch); part([id], c.getContext('2d')); blit(c, q); return;
    }
    const i = L.items[id]; if (!live(i, t)) return;
    flush();
    if (i.type === 'part' && i.g === 'fx') { if (!opt.noPost) try { this.fxItem(ctx, plan, t, i, Object.assign({}, opt, { transparent: clear })); } catch (e) { console.warn('fx', i.p, e); } return; }
    const c = tmp(this, 'lyB', cw, ch), x = reset(c, true), bg = i.type === 'part' && i.g === 'bg'; x.save();
    try { this.drawLayerItem(x, plan, t, i, bg ? Object.assign({}, opt, { noTf: true }) : opt); } catch (e) { console.warn('layer', i.name, e); } x.restore();
    blit(c, bg ? i : { a: i.a, blend: i.blend }, fadeOf(i, t));
  });
  flush();
  if (key && !opt.transparent) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-over'; ctx.globalAlpha = 1; ctx.fillStyle = J.KEY_BG[key]; ctx.fillRect(0, 0, cw, ch); }
  ctx.restore();
  if (!opt.noPost && plan.fadeOut && plan.fadeOut.video > 0) this.fadeFinish(ctx, plan, t, key, opt);
};

/* ---------------- 點選：把一個物件單獨畫小張，看哪些像素有東西 ----------------
   sel: { item } 自己加的圖層 ｜ { line, el } 歌詞或裝飾 ｜ { base } 內建圖層。範圍以「還沒套用位置」的狀態回傳 */
const MW = 320;
R.mask = function (plan, t, sel) {
  const s = MW / plan.W, w = MW, h = Math.max(1, Math.round(plan.H * s)), c = this.mk || (this.mk = document.createElement('canvas'));
  if (c.width !== w || c.height !== h || !this.mkx) { c.width = w; c.height = h; this.mkx = c.getContext('2d', { willReadFrequently: true }); }
  const x = this.mkx; reset(c, true); x.save();
  const o = { scale: s, noTf: true, noPost: true, noGhost: true, noTrans: true, fast: true, transparent: true, noHud: sel.base !== 'hud' };
  try {
    if (sel.item) { const i = plan.layers && plan.layers.items[sel.item]; if (live(i, t) && !(i.type === 'part' && i.g === 'fx')) this.drawLayerItem(x, plan, t, i, o); }
    else if (sel.el) this.frame(x, plan, t, Object.assign(o, { only: new Set(['decoB', 'text', 'decoF']), elOnly: sel.el }));
    else this.frame(x, plan, t, Object.assign(o, { only: new Set([sel.base]) }));
  } catch (e) { console.warn('mask', e); }
  x.restore();
  const d = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); let a = w, b = h, e = -1, f = -1;
  for (let j = 0, p = 3; j < h; j++) for (let i = 0; i < w; i++, p += 4) if (d[p] > 24) { m[j * w + i] = 1; if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
  return e < 0 ? null : { m, w, h, box: { x0: a / s, y0: b / s, x1: (e + 1) / s, y1: (f + 1) / s }, s };
};
})();
