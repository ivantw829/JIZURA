/* ============================================================
   JIZURA — 編輯器：版面配置、點選外框、圖層、屬性、加入素材
   在 12_ui.js 啟動之前執行：先把控制項搬到新的位置，再由編輯器接上功能
   ============================================================ */
(() => {
'use strict';
if (!document.getElementById('app')) return;
const $ = id => document.getElementById(id), S = J.ui, api = J.uiApi;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const svg = d => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  eye: svg('<path d="M1.5 8S4 3.5 8 3.5 14.500 8 14.500 8 12 12.500 8 12.500 1.500 8 1.500 8z"/><circle cx="8" cy="8" r="2"/>'), eyeOff: svg('<path d="M2 2l12 12M6 4a6 6 0 0 1 2-.5C12 3.500 14.500 8 14.500 8a12 12 0 0 1-2 2.500M4 5.300A12 12 0 0 0 1.500 8S4 12.500 8 12.500a6 6 0 0 0 2-.4"/>'),
  lock: svg('<rect x="3.500" y="7" width="9" height="6.500" rx="1.200"/><path d="M5.500 7V5a2.500 2.500 0 0 1 5 0v2"/>'), open: svg('<rect x="3.500" y="7" width="9" height="6.500" rx="1.200"/><path d="M5.500 7V5a2.500 2.500 0 0 1 4.800-1"/>'),
  up: svg('<path d="M8 13V3M4 7l4-4 4 4"/>'), down: svg('<path d="M8 3v10M4 9l4 4 4-4"/>'), del: svg('<path d="M3 4.500h10M6.500 4.500V3h3v1.500M4.500 4.500l.6 8.500h5.800l.6-8.500"/>'), dup: svg('<rect x="5.500" y="5.500" width="8" height="8" rx="1"/><path d="M10.500 5.500v-3h-8v8h3"/>'),
  grip: svg('<path d="M6 4v.01M10 4v.01M6 8v.01M10 8v.01M6 12v.01M10 12v.01" stroke-width="2"/>'),
  bg: svg('<rect x="2" y="3" width="12" height="10" rx="1"/><path d="M2 11l4-4 3 3 2-2 3 3"/>'), cast: svg('<circle cx="8" cy="5.500" r="2.500"/><path d="M3 14c0-3 2-5 5-5s5 2 5 5"/>'), text: svg('<path d="M3 4V3h10v1M8 3v10M6 13h4"/>'), deco: svg('<path d="M8 2l1.300 4.700L14 8l-4.700 1.300L8 14l-1.300-4.700L2 8l4.700-1.300z"/>'), hud: svg('<path d="M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3"/>'), fx: svg('<path d="M9 1.500L3 9h4l-1 5.500L13 7H8.500z"/>'), media: svg('<rect x="2" y="3" width="12" height="10" rx="1"/><path d="M6.500 6v4l3.500-2z"/>'), undo: svg('<path d="M6 3L2.500 6.500 6 10M3 6.500h6.500a3.500 3.500 0 0 1 0 7H7"/>'), redo: svg('<path d="M10 3l3.500 3.500L10 10M13 6.500H6.500a3.500 3.500 0 0 0 0 7H9"/>'),
};
const ICON = { bg: I.bg, cast: I.cast, decoB: I.deco, text: I.text, decoF: I.deco, hud: I.hud, fx: I.fx };

/* ================= 版面：左邊「歌詞／加入／風格」，中間畫面，右邊「圖層／屬性」 ================= */
const app = $('app'), left = document.querySelector('.col-left'), right = document.querySelector('.col-right'), stage = document.querySelector('.col-stage'), legacy = el('div', 'legacy'); legacy.hidden = true; app.append(legacy);
app.classList.add('ed');
const fold = (title, ...kids) => { const d = el('details', 'fold'); d.append(el('summary', '', title), ...kids); d.addEventListener('toggle', () => { if (d.open) api.kickPreviewLoop(); }); return d; };
const pane = k => document.querySelector(`.tabpane[data-pane="${k}"]`);
const tabs = el('nav', 'ltabs'); tabs.setAttribute('role', 'tablist');
const L = {}; for (const [k, n] of [['lyrics', '歌詞'], ['add', '加入'], ['style', '風格']]) { const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.k = k; b.addEventListener('click', () => tab(k)); tabs.append(b); L[k] = el('div', 'lpane'); L[k].dataset.k = k; }
for (const s of [...left.querySelectorAll(':scope > .sec')]) L.lyrics.append(s);
left.append(tabs, L.lyrics, L.add, L.style);
{ const f = L.lyrics.querySelector('.fields.pro-only'), n = f.nextElementSibling, d = fold("節拍與時間細項", f, n); d.className = 'fold inner'; L.lyrics.children[1].append(d); const b = el('details', 'fold inner', '<summary>一次改很多句</summary>'); $('batchBar').before(b); b.append($('batchBar')); }
function tab(k) { for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.k === k)); for (const p of Object.values(L)) p.hidden = p.dataset.k !== k; if (k === 'add') fillParts(); if (k === 'style') window.dispatchEvent(new Event('resize')); left.scrollTop = 0; api.kickPreviewLoop(); if (k === 'style') S.styleShown = true, thumbs(); }
const thumbs = () => { try { const b = document.querySelector('.tabs button[data-tab="style"]'); if (b) b.click(); for (const p of document.querySelectorAll('.tabpane')) p.hidden = false; } catch (e) { /* 縮圖晚點再畫 */ } };

/* 風格 */
{ const hero = document.querySelector('.easy-hero'), grid = document.querySelector('.easy-grid'), sp = pane('style');
  hero.querySelector('.hist-row').before(grid); $('btnShuffle').classList.add('ghost');
  const quick = el('div', 'sec', `<div class="sec-h"><h2>全曲字型與顏色</h2></div>
    <label class="prow"><span>字型</span><select id="allFont"></select></label>
    <label class="prow"><span>文字顏色</span><span class="cset"><input type="color" id="allFg"><input type="text" id="allFgHex" maxlength="7" spellcheck="false" aria-label="文字色碼"><button type="button" class="ghost small" id="allFgOff">依風格</button></span></label>
    <label class="prow"><span>背景顏色</span><span class="cset"><input type="color" id="allBg"><input type="text" id="allBgHex" maxlength="7" spellcheck="false" aria-label="背景色碼"><button type="button" class="ghost small" id="allBgOff">依風格</button></span></label>
    <p class="hint">整首歌一次全部套用。只想改某一句，就直接點畫面上的那一句。</p>`);
  const h = el('div', 'sec'); h.append(hero); const sg = el('div', 'sec', '<div class="sec-h"><h2>風格</h2></div>'); sg.append($('styleGrid'));
  L.style.append(h, quick, sg, fold('更多字型與配色設定', sp), fold('動態與質感強度', pane('fx')), fold('隨機生成時可以用哪些零件', pane('tech')));
  for (const p of [sp, pane('fx'), pane('tech')]) p.hidden = false; }

/* 加入 */
{ const a = el('div', 'sec'); a.id = 'addTop';
  a.innerHTML = `<label class="bigfile">${I.media}<b>圖片或影片</b><small>PNG、WebP、JPG、MP4、WebM、MOV（支援透明）</small><input type="file" id="addMedia" accept="image/*,video/*,.mov,.webm,.mp4,.m4v" multiple></label>
    <button type="button" id="addText" class="bigbtn">${I.text}<b>文字</b><small>標題、對白、署名，和歌詞分開</small></button>`;
  const p = el('div', 'sec', `<div class="sec-h"><h2>特效</h2><span id="partCount" class="muted mono"></span></div>
    <div class="seg" id="partSeg"><button type="button" data-g="decor">裝飾</button><button type="button" data-g="bg">背景</button><button type="button" data-g="fx">全畫面</button></div>
    <input type="text" id="partFind" placeholder="用名稱找，例如：星、線、故障" aria-label="用名稱找特效"><div id="partGrid" class="tech-grid"></div>
    <p class="hint">點一下就加到目前的時間，變成獨立的圖層。</p>`);
  const c = el('div', 'sec', '<div class="sec-h"><h2>人物自動排版</h2></div><p class="hint">放進去背的人物圖，程式會逐句安排左右位置和遠近，歌詞會自動讓開。只想自己擺一張圖，請用上面的「圖片或影片」。</p>'); c.append(J.castPanel);
  L.add.append(a, p, c); }

/* 輸出 */
const out = el('dialog', 'terms outdlg'); out.id = 'outDlg'; out.innerHTML = '<div class="out-h"><h2>輸出</h2><button type="button" class="ghost small" id="outClose">關閉</button></div>'; document.body.append(out); out.append(pane('out')); pane('out').hidden = false;
{ const o = pane('out'), ob = o.querySelector('.outbtns'), adv = fold('更多設定'), more = fold('其他格式');
  const f = o.querySelector('.fields'); f.after(o.querySelector('.rng-row')); const au = $('outAudio').closest('label'); f.after(au);
  adv.append(o.querySelector('.key-note'), o.querySelector('.center-free'), o.querySelector('.center-dir'), $('outTail').closest('.fields'), $('outTailFixed').closest('label')); f.append($('outKey').closest('label')); adv.prepend(o.querySelector('.key-note'));
  for (const id of ['btnMP4File', 'btnPNG', 'btnPNGA', 'btnPNGL', 'btnLRC', 'btnMOVT']) more.append($(id));
  ob.prepend($('btnMP4')); ob.after(more); ob.before(adv); }
const outBtn = el('button', 'primary', '輸出'); outBtn.type = 'button'; outBtn.id = 'btnOut'; outBtn.addEventListener('click', () => { api.pause(); out.showModal(); api.codecNote(); });
$('outClose').addEventListener('click', () => out.close());

/* 上方列 */
{ const acts = document.querySelector('.acts'), u = $('btnUndoEdit'), rd = el('button', 'ghost icon'); rd.id = 'btnRedoEdit'; rd.type = 'button'; rd.innerHTML = I.redo; rd.title = '重做（Ctrl／⌘＋Shift＋Z）'; rd.setAttribute('aria-label', '重做'); rd.disabled = true;
  u.className = 'ghost icon'; u.innerHTML = I.undo; u.title = '復原（Ctrl／⌘＋Z）'; u.setAttribute('aria-label', '復原');
  const box = el('div', 'undo'); box.append(u, rd); acts.before(box);
  const more = el('details', 'moremenu', '<summary class="btnlike" aria-label="更多">更多</summary>'), m = el('div', 'menu'); more.append(m); acts.append(more, outBtn);
  for (const id of ['btnAE', 'btnTour', 'btnTerms', 'btnReset']) { const b = $(id); b.className = 'ghost' + (id === 'btnTerms' ? ' terms-open' : ''); m.append(b); } $('btnTour').textContent = '使用導覽'; $('btnTerms').textContent = '權利與授權'; $('btnAE').textContent = '輸出 After Effects 資料';
  m.addEventListener('click', () => { more.open = false; }); document.addEventListener('pointerdown', e => { if (more.open && !more.contains(e.target)) more.open = false; });
  const site = document.querySelector('.site-link'); if (site) site.remove(); document.querySelector('.brand .tag').remove(); }

/* 收起舊的入口（控制項還在，只是不顯示） */
legacy.append($('easyPanel'), document.querySelector('.tabs'), document.querySelector('.modes'), $('btnOmakaseTop'), $('btnMenu'), $('btnOmakase'), document.querySelector('.transport .hist-btns'), document.querySelector('.transport .themeSel'));
document.querySelectorAll('.ref-box').forEach(b => legacy.append(b));
document.querySelector('.easy-grid').append($('btnShuffle')); for (const [k, n] of [['eStyle', '只換風格'], ['ePalette', '只換配色'], ['eMood', '只換氛圍']]) $(k).textContent = n; $('btnShuffle').textContent = '只重抽編排'; $('btnShuffle').title = '風格不變，只重新抽選每一句的編排（鎖定的句子不變）'; legacy.append($('eCut'));

/* 右邊 */
right.innerHTML = '';
const lb = el('div', 'sec', '<div class="sec-h"><h2>圖層</h2><span class="hint">上面的在前面</span></div><ol id="layerList"></ol>'); lb.id = 'layerBox';
const pb = el('div', 'sec'); pb.id = 'propBox';
const cb = el('details', 'fold', '<summary>這個片段的動態與效果</summary>'); cb.id = 'cutBox'; const ci = el('div', 'sec'); ci.append($('cutInfo'), $('cutPick')); cb.append(ci);
right.append(pb, lb, cb);
const lanes = el('div', 'lanes'); lanes.id = 'lanes'; $('timeline').after(lanes);

/* ================= 選取 ================= */
/* {t:'item',id} 自己加的圖層 ｜ {t:'el',line,k,key} 歌詞或裝飾 ｜ {t:'cast',line} 人物 ｜ {t:'base',id} 內建圖層；all = 套用到全部句子 */
let sel = null, frame = null, cache = { key: '' };
const P = () => S.project, W = () => S.plan.W, H = () => S.plan.H, R = S.renderer;
const own = () => { if (!P().layers) P().layers = J.layersDefault(); return P().layers; };
const Lay = () => P().layers || { order: J.LAYER_BASE, st: {}, items: [] };
const item = id => Lay().items.find(i => i.id === id) || null;
const ovKey = li => (li < 0 ? 'title' : li);
const elOf = s => { const o = P().overrides[ovKey(s.line)]; return (o && o.el && o.el[s.key]) || null; };
const cutNow = () => J.cutAt(S.plan, S.t);
const decoSide = (c, d) => { const q = c.el && c.el['d:' + (c.k || 0) + ':' + d.id]; return (q && q.z) || (J.DECOR[d.id] || {}).layer; };
const decoOf = key => key.split(':').slice(2).join(':');
const same = (a, b) => !!(a && b && a.t === b.t && a.id === b.id && a.line === b.line && a.key === b.key);
const baseOf = s => (s.key === 'text' ? 'text' : (() => { const c = cutNow(), id = decoOf(s.key), d = c && (c.decor || []).find(d => d.id === id); return d && decoSide(c, d) === 'back' ? 'decoB' : 'decoF'; })());
/* 目前要改的那一份設定：讀 */
const conf = s => (!s ? {} : s.t === 'item' ? item(s.id) || {} : s.t === 'base' ? Lay().st[s.id] || {} : s.t === 'el' ? (s.all ? Lay().st[baseOf(s)] : elOf(s)) || {} : {});
/* 寫 */
function patch(s, p, quick) {
  const put = (o, d) => { for (const [k, v] of Object.entries(p)) if (v === undefined || v === d[k]) delete o[k]; else o[k] = v; return o; };
  const D = { x: 0, y: 0, k: 1, r: 0, a: 1, hide: false, lock: false, blend: 'normal' };
  if (s.t === 'item') put(item(s.id), s.t0 ? {} : D);
  else if (s.t === 'base' || (s.t === 'el' && s.all)) { const st = own().st, id = s.t === 'base' ? s.id : baseOf(s), o = put(Object.assign({}, st[id]), D); if (Object.keys(o).length) st[id] = o; else delete st[id]; }
  else if (s.t === 'el') { const k = ovKey(s.line), O = Object.assign({}, P().overrides[k]), E = Object.assign({}, O.el), o = put(Object.assign({}, E[s.key]), D); if (Object.keys(o).length) E[s.key] = o; else delete E[s.key]; if (Object.keys(E).length) O.el = E; else delete O.el; if (Object.keys(O).length) P().overrides[k] = O; else delete P().overrides[k]; }
  if (quick) light(); else done();
}
/* 拖曳中：只更新畫面，不重排 */
function light() { for (const c of S.plan.cuts) { const o = P().overrides[ovKey(c.line)]; if (o && o.el) c.el = o.el; else delete c.el; } S.plan.layers = J.layersPlan(P()); S.need = true; }
function done() { light(); const p = S.plan, d = p.baseDuration; if (p.fitVideo && d && Math.abs((p.layers ? J.layersEnd(p.layers, d) : d) - p.duration) > 1e-3) api.replan(); api.autosave(); render(); }
const redo = () => { api.replan(); render(); };

/* ================= 外框 ================= */
const ov = el('div', 'selbox', '<svg><polygon/></svg><i class="gx"></i><i class="gy"></i>' + ['nw', 'ne', 'se', 'sw'].map(k => `<b class="h ${k}" data-h="${k}"></b>`).join('') + '<b class="h rot" data-h="rot"></b><span class="tag"></span>'); ov.hidden = true; $('viewport').append(ov);
const hov = el('div', 'selbox hov', '<svg><polygon/></svg><span class="tag"></span>'); hov.hidden = true; $('viewport').append(hov);
const mask = s => { const key = [S.t.toFixed(3), S.plan.duration, P().seed, P().style].join(); if (cache.plan !== S.plan || cache.key !== key) cache = { key, plan: S.plan, m: new Map() }; const id = JSON.stringify([s.t, s.id, s.line, s.key, s.t === 'item' ? [item(s.id) && item(s.id).text, item(s.id) && item(s.id).f] : 0, s.t === 'el' ? [(elOf(s) || {}).f] : 0]); if (!cache.m.has(id)) cache.m.set(id, R.mask(S.plan, S.t, s.t === 'item' ? { item: s.id } : s.t === 'el' ? { line: s.line, el: s.key } : { base: s.id })); return cache.m.get(id); };
/* 外 × 自己 × 內：點 = O · Q · I · p */
function mats(s) {
  const w = W(), h = H(), id = new DOMMatrix();
  if (s.t === 'item') return { O: id, I: id, q: item(s.id) }; if (s.t === 'base') return { O: id, I: id, q: Lay().st[s.id] };
  const b = Lay().st[baseOf(s)], e = elOf(s); return s.all ? { O: id, I: J.tfMatrix(e, w, h), q: b } : { O: J.tfMatrix(b, w, h), I: id, q: e };
}
function boxOf(s) {
  if (!s || !S.plan) return null;
  if (s.t === 'cast') { const sh = J.castShotAt(S.plan, S.t), a = sh && sh.line === s.line && J.castArt(s.two ? sh.two : sh.who); if (!a) return null; const p = J.castPose(sh, a, W(), H(), !!s.two), c = { x: p.x, y: p.y + p.h / 2 }, m = new DOMMatrix().translateSelf(c.x, c.y).rotateSelf(sh.r || 0).translateSelf(-c.x, -c.y); return { b: { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y, y1: p.y + p.h }, M: J.tfMatrix(Lay().st.cast, W(), H()).multiply(m), r: sh.r || 0 }; }
  if (s.t === 'base' && (s.id === 'bg' || s.id === 'fx')) return s.id === 'bg' ? { b: { x0: 0, y0: 0, x1: W(), y1: H() }, M: J.tfMatrix(Lay().st.bg, W(), H()), r: conf(s).r || 0 } : null;
  if (s.t === 'item') { const i = item(s.id); if (!i || (i.type === 'part' && i.g === 'fx')) return null; if (i.type === 'media') { const m = J.mediaGet(i.media); if (!m) return null; const f = Math.min(W() / m.w, H() / m.h), w = m.w * f, h = m.h * f; return { b: { x0: (W() - w) / 2, x1: (W() + w) / 2, y0: (H() - h) / 2, y1: (H() + h) / 2 }, M: J.tfMatrix(i, W(), H()), r: i.r || 0 }; } }
  const m = mask(s); if (!m) return null; const { O, I: In, q } = mats(s); return { b: m.box, M: O.multiply(J.tfMatrix(q, W(), H())).multiply(In), r: (q && q.r) || 0 };
}
const pt = (M, x, y) => { const p = M.transformPoint({ x, y }); return [p.x, p.y]; };
const corners = f => [[f.b.x0, f.b.y0], [f.b.x1, f.b.y0], [f.b.x1, f.b.y1], [f.b.x0, f.b.y1]].map(([x, y]) => pt(f.M, x, y));
const viewBox = () => { const v = $('view'), a = v.getBoundingClientRect(), b = $('viewport').getBoundingClientRect(); return { l: a.left - b.left - $('viewport').clientLeft, t: a.top - b.top - $('viewport').clientTop, s: a.width / W(), r: a }; };
const at = e => { const v = viewBox(); return [(e.clientX - v.r.left) / v.s, (e.clientY - v.r.top) / v.s]; };
function place(box, f, name) {
  if (!f) { box.hidden = true; return; } const v = viewBox(), c = corners(f).map(([x, y]) => [v.l + x * v.s, v.t + y * v.s]); box.hidden = false;
  box.querySelector('polygon').setAttribute('points', c.map(p => p.map(n => n.toFixed(1)).join()).join(' ')); const tg = box.querySelector('.tag');
  tg.textContent = name; const x = Math.min(...c.map(p => p[0])), y = Math.min(...c.map(p => p[1])); tg.style.left = Math.max(2, x) + 'px'; tg.style.top = Math.max(2, y - 22) + 'px';
  if (box === ov) { const cl = (p, n) => { const e = ov.querySelector('.' + n), vp = $('viewport'); e.style.left = J.clamp(p[0], 7, vp.clientWidth - 7) + 'px'; e.style.top = J.clamp(p[1], 7, vp.clientHeight - 7) + 'px'; }; ['nw', 'ne', 'se', 'sw'].forEach((n, i) => cl(c[i], n)); const m = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], d = [c[0][0] - c[3][0], c[0][1] - c[3][1]], n = Math.hypot(...d) || 1; let rp = [m[0] + d[0] / n * 26, m[1] + d[1] / n * 26]; if (rp[1] < 8) rp = [m[0] - d[0] / n * 26, m[1] - d[1] / n * 26]; cl(rp, 'rot'); }
}
function nameOf(s) {
  if (!s) return ''; if (s.t === 'item') return (item(s.id) || {}).name || '圖層'; if (s.t === 'base') return J.LAYER_NAMES[s.id]; if (s.t === 'cast') return '人物';
  if (s.key === 'text') { const l = S.plan.lines[s.line]; return s.all ? '全部歌詞' : s.line < 0 ? '標題' : '第 ' + (s.line + 1) + ' 句' + (l ? '：' + l.text.slice(0, 12) : ''); } const D = J.DECOR[decoOf(s.key)]; return D ? D.name : '裝飾';
}
function drawBox() { if (!sel || S.playing || S.exporting || S.tap || S.t !== frameT) { frameT = S.t; frame = sel && !S.playing && !S.exporting && !S.tap ? boxOf(sel) : null; } if (!frame && sel && !S.playing && !S.exporting && !S.tap) frame = boxOf(sel); place(ov, frame, nameOf(sel)); }
let frameT = -1; const reframe = () => { frame = null; frameT = -1; drawBox(); };

/* 由上到下，找出這一點碰到的東西 */
function hits(x, y) {
  const out = [], L = Lay(), c = cutNow(), test = s => { const m = mask(s); if (!m) return false; const { O, I: In, q } = mats(s), inv = O.multiply(J.tfMatrix(q, W(), H())).multiply(In).inverse(), p = inv.transformPoint({ x, y }), i = Math.round(p.x * m.s), j = Math.round(p.y * m.s); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (i + a >= 0 && j + b >= 0 && i + a < m.w && j + b < m.h && m.m[(j + b) * m.w + i + a]) return true; return false; };
  for (const id of [...L.order].reverse()) {
    const st = L.st[id]; if (st && (st.hide || st.lock)) continue;
    if (id === 'cast') { const sh = J.castShotAt(S.plan, S.t); if (sh) for (const two of [false, true]) { const f = (two ? sh.two : sh.who) && boxOf({ t: 'cast', line: sh.line, two }); if (f) { const p = f.M.inverse().transformPoint({ x, y }), mx = (f.b.x1 - f.b.x0) * 0.08; if (p.x > f.b.x0 + mx && p.x < f.b.x1 - mx && p.y > f.b.y0 && p.y < f.b.y1) out.push(two ? { t: 'cast', line: sh.line, two } : { t: 'cast', line: sh.line }); } } }
    else if (id === 'text' || id === 'decoB' || id === 'decoF') {
      if (!c) continue; const lk = q => q && (q.hide || q.lock);
      if (id === 'text') { const s = { t: 'el', line: c.line, k: c.k || 0, key: 'text' }; if (c.layout !== 'interlude' && !lk(elOf(s)) && test(s)) out.push(s); }
      else for (const d of [...(c.decor || [])].reverse()) { if (decoSide(c, d) !== (id === 'decoB' ? 'back' : 'front')) continue; const s = { t: 'el', line: c.line, k: c.k || 0, key: 'd:' + (c.k || 0) + ':' + d.id }; if (!lk(elOf(s)) && test(s)) out.push(s); }
    } else if (id === 'bg') out.push({ t: 'base', id: 'bg' }); else if (id === 'hud') { if (S.plan.hud && test({ t: 'base', id })) out.push({ t: 'base', id }); }
    else { const i = item(id); if (i && !i.hide && !i.lock && S.t >= i.t0 && S.t < i.t1 && !(i.type === 'part' && i.g === 'fx') && test({ t: 'item', id })) out.push({ t: 'item', id }); }
  }
  return out;
}
function select(s, opt = {}) { sel = s; if (s && s.t === 'el') { const c = cutNow(); if (!c || c.line !== s.line) { const n = S.plan.cuts.find(c => c.line === s.line && (s.k == null || c.k === s.k)); if (n && !opt.stay) api.seek(n.start + Math.min(n.dur * 0.6, n.inDur + 0.25)); } } hov.hidden = true; reframe(); render(); if (s && right.scrollTop > 0) right.scrollTop = 0; }

/* 滑鼠 */
const view = $('viewport'); let drag = null, hoverT = 0;
const DEGR = 180 / Math.PI;
function start(e, mode) {
  const f = boxOf(sel); if (!f) return; const p = at(e), c = pt(f.M, (f.b.x0 + f.b.x1) / 2, (f.b.y0 + f.b.y1) / 2); api.unMark();
  const q = sel.t === 'cast' ? J.castShotAt(S.plan, S.t) : conf(sel); drag = { mode, p, c, f, q0: { x: q.x || 0, y: q.y || 0, k: q.k ?? 1, r: q.r || 0, dx: q.dx || 0, dy: q.dy || 0 }, moved: false, s: sel }; ov.classList.add('busy');
}
/* 換了倍率、角度之後，讓方塊的中心留在 want */
function keep(s, q, want) { const { O, I: In } = mats(s), b = drag.f.b, p = In.transformPoint({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }), g = O.inverse().transformPoint({ x: want[0], y: want[1] }), a = q.r / DEGR, dx = (p.x - W() / 2) * q.k, dy = (p.y - H() / 2) * q.k; q.x = (g.x - W() / 2 - (dx * Math.cos(a) - dy * Math.sin(a))) / W(); q.y = (g.y - H() / 2 - (dx * Math.sin(a) + dy * Math.cos(a))) / H(); return q; }
const rd = (v, n = 4) => +v.toFixed(n);
function move(e) {
  const d = drag, p = at(e), dx = p[0] - d.p[0], dy = p[1] - d.p[1]; if (!d.moved && Math.hypot(dx, dy) < W() * 0.003) return; d.moved = true;
  let want = d.c.slice(), k = d.q0.k, r = d.q0.r, gx = false, gy = false;
  if (d.mode === 'move') { want = [d.c[0] + dx, d.c[1] + dy]; if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) want[1] = d.c[1]; else want[0] = d.c[0]; } if (!e.altKey) { if (Math.abs(want[0] - W() / 2) < W() * 0.008) { want[0] = W() / 2; gx = true; } if (Math.abs(want[1] - H() / 2) < H() * 0.012) { want[1] = H() / 2; gy = true; } } }
  else if (d.mode === 'rot') { r = d.q0.r + (Math.atan2(p[1] - d.c[1], p[0] - d.c[0]) - Math.atan2(d.p[1] - d.c[1], d.p[0] - d.c[0])) * DEGR; r = ((r + 540) % 360) - 180; const st = e.shiftKey ? 15 : 45, z = Math.round(r / st) * st; if (e.shiftKey || Math.abs(r - z) < 2.5) r = z; }
  else k = J.clamp(d.q0.k * Math.hypot(p[0] - d.c[0], p[1] - d.c[1]) / Math.max(8, Math.hypot(d.p[0] - d.c[0], d.p[1] - d.c[1])), d.s.t === 'cast' ? 0.3 : 0.05, d.s.t === 'cast' ? 3 : 15);
  ov.classList.toggle('sx', gx); ov.classList.toggle('sy', gy);
  if (d.s.t === 'cast') {
    const base = { dx: d.q0.dx, dy: d.q0.dy, k: rd(k), r: rd(r, 1) || undefined }; J.castSetLine(d.s.line, base, true); const f = boxOf(d.s), c = f ? pt(f.M, (f.b.x0 + f.b.x1) / 2, (f.b.y0 + f.b.y1) / 2) : want;
    J.castSetLine(d.s.line, Object.assign(base, { dx: rd(d.q0.dx + (want[0] - c[0]) / W()), dy: rd(d.q0.dy + (want[1] - c[1]) / H()) }), true);
  } else { const q = keep(d.s, { k: rd(k), r: rd(r, 1) }, want); patch(d.s, { x: rd(q.x), y: rd(q.y), k: q.k, r: q.r }, true); }
  reframe(); numbers();
}
view.addEventListener('pointerdown', e => {
  if (e.button !== 0 || S.exporting || S.tap || e.target.closest('.toast')) return; e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const h = e.target.dataset && e.target.dataset.h; if (S.playing) api.pause();
  if (h && sel) { start(e, h === 'rot' ? 'rot' : 'scale'); view.setPointerCapture(e.pointerId); return; }
  const [x, y] = at(e); if (x < 0 || y < 0 || x > W() || y > H()) { if (!inside(sel, x, y)) { select(null); return; } }
  const list = hits(x, y); let s = list[0] || null; const was = sel;
  if (sel && (e.detail || 1) < 2 && (inside(sel, x, y) && !(sel.t === 'base' && sel.id === 'bg')) && (list.some(q => same(q, sel)) || sel.t === 'item')) s = sel;      // 已選取的優先，方便拖曳
  if (!same(s, sel)) select(s);
  if (s && !(s.t === 'base')) { start(e, 'move'); if (drag) { drag.list = list; drag.again = same(was, s); view.setPointerCapture(e.pointerId); } }
});
const inside = (s, x, y) => { const f = s && boxOf(s); if (!f) return false; const p = f.M.inverse().transformPoint({ x, y }); return p.x >= f.b.x0 && p.x <= f.b.x1 && p.y >= f.b.y0 && p.y <= f.b.y1; };
view.addEventListener('pointermove', e => {
  if (drag) { move(e); return; } if (S.playing || S.exporting || S.tap || e.pointerType === 'touch' || e.target.closest('.h')) { hov.hidden = true; return; }
  const n = performance.now(); if (n - hoverT < 40) return; hoverT = n; const [x, y] = at(e), s = x >= 0 && y >= 0 && x <= W() && y <= H() ? hits(x, y)[0] : null; view.style.cursor = !s ? '' : s.t === 'base' ? 'pointer' : 'move'; place(hov, s && !same(s, sel) && s.t !== 'base' ? boxOf(s) : null, nameOf(s));
});
view.addEventListener('pointerleave', () => { hov.hidden = true; });
const drop = () => { if (!drag) return; const d = drag; drag = null; ov.classList.remove('busy', 'sx', 'sy'); if (d.moved) { if (d.s.t === 'cast') J.castApply(); else done(); reframe(); } else if (d.mode === 'move' && d.list && d.list.length > 1 && d.again) { const i = d.list.findIndex(q => same(q, d.s)); select(d.list[(i + 1) % d.list.length]); } };
view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
view.addEventListener('dblclick', e => { if (e.target.closest('.h')) return; const t = $('pText'); if (sel && t) { t.focus(); t.select(); } });
view.addEventListener('wheel', e => { if (!sel || sel.t === 'base' || S.playing || !inside(sel, ...at(e))) return; e.preventDefault(); if (!drag) start(e, 'scale'); if (!drag) return; const d = drag; drag.k = (drag.k || drag.q0.k) * Math.exp(-e.deltaY * 0.0012); const k = J.clamp(drag.k, 0.05, 15); d.moved = true; if (d.s.t === 'cast') J.castSetLine(d.s.line, { k: rd(J.clamp(k, 0.3, 3)) }, true); else { const q = keep(d.s, { k: rd(k), r: d.q0.r }, d.c); patch(d.s, { x: rd(q.x), y: rd(q.y), k: q.k }, true); } reframe(); clearTimeout(view.wt); view.wt = setTimeout(drop, 300); }, { passive: false });

/* 鍵盤：比播放控制先處理 */
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') && e.target.type !== 'range' && e.target.type !== 'checkbox'; if (out.open) { e.stopPropagation(); return; } if (typing || S.tap || S.exporting || !$('tour').hidden || document.querySelector('dialog[open]')) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD' && sel && sel.t === 'item') { stop(); duplicate(sel.id); return; }
  if (e.ctrlKey || e.metaKey || !sel) return;
  if (e.code === 'Escape') { stop(); select(null); } else if (e.code === 'Delete' || e.code === 'Backspace') { stop(); removeSel(); }
  else if (/^Arrow/.test(e.code) && sel.t !== 'base' && !S.playing && e.target.type !== 'range') { stop(); const n = (e.shiftKey ? 10 : 2) / 1920, dx = e.code === 'ArrowLeft' ? -n : e.code === 'ArrowRight' ? n : 0, dy = (e.code === 'ArrowUp' ? -n : e.code === 'ArrowDown' ? n : 0) * W() / H(); if (sel.t === 'cast') { const s = J.castShotAt(S.plan, S.t); J.castSetLine(sel.line, { dx: rd(s.dx + dx), dy: rd(s.dy + dy) }, true); api.autosave(); } else { const q = conf(sel); patch(sel, { x: rd((q.x || 0) + dx), y: rd((q.y || 0) + dy) }, true); api.autosave(); } reframe(); numbers(); }
}, true);

/* ================= 圖層的增刪與順序 ================= */
const newId = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return 'L' + Array.from(a, b => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4); };
function addItem(i, where) { const o = own(), id = newId(); i = Object.assign({}, i, { id }); o.items.push(i); const c = sel && sel.t === 'item' ? o.order.indexOf(sel.id) + 1 : where === 'bg' ? o.order.indexOf('bg') + 1 : o.order.indexOf('hud'); o.order.splice(Math.max(0, c), 0, id); done(); if (i.type !== 'media' && S.t < i.t0 + 0.5) api.seek(Math.min(i.t0 + 0.6, (i.t0 + i.t1) / 2)); select({ t: 'item', id }); return i; }
function removeItem(id) { const o = own(); o.items = o.items.filter(i => i.id !== id); o.order = o.order.filter(x => x !== id); if (sel && sel.id === id) sel = null; done(); reframe(); }
function duplicate(id) { const s = item(id); if (!s) return; api.unMark(); sel = { t: 'item', id }; addItem(Object.assign({}, s, { x: rd((s.x || 0) + 0.03), y: rd((s.y || 0) + 0.03) })); }
function removeSel() { if (!sel) return; api.unMark(); if (sel.t === 'item') { removeItem(sel.id); api.toast('已刪除圖層（可以復原）'); } else if (sel.t === 'el') { patch(Object.assign({}, sel, { all: false }), { hide: true }); api.toast('已隱藏「' + nameOf(sel) + '」（可以復原，或在圖層打開眼睛）'); select(null); } else if (sel.t === 'cast') { const l = sel.line; sel = null; J.castSetLine(l, { off: true }); render(); reframe(); api.toast('這一句不出現人物（可以復原）'); } else patch(sel, { hide: true }); }
function reorder(id, to) { const o = own(), a = o.order.indexOf(id); if (a < 0) return; api.unMark(); o.order.splice(a, 1); o.order.splice(J.clamp(to, 0, o.order.length), 0, id); done(); }
const span = () => { const t = Math.max(0, +S.t.toFixed(2)); return t; };
async function addMedia(files) {
  for (const f of files) {
    if (!J.isMediaFile(f)) { api.toast('不支援「' + f.name + '」這種檔案'); continue; } const id = 'm' + newId().slice(1).toLowerCase(); api.toast('讀取中：' + f.name); await new Promise(r => setTimeout(r, 30));
    try { api.unMark(); const m = await J.mediaLoad(id, f), D = S.plan.duration, long = m.kind === 'video' && m.dur >= D * 0.5, t0 = m.kind === 'video' && !long ? span() : 0; const kept = await J.saveMediaFile(id, f);
      addItem({ type: 'media', media: id, kind: m.kind, name: f.name.replace(/\.[^.]+$/, ''), t0, t1: m.kind === 'video' ? +(S.plan.fitVideo ? t0 + m.dur : Math.min(Math.max(D, t0 + 1), t0 + m.dur)).toFixed(2) : +D.toFixed(2), off: 0, loop: true });
      api.toast(kept ? '已加入「' + f.name + '」' : '已加入「' + f.name + '」，但檔案太大，重新整理後要再選一次'); } catch (e) { alertBox(f.name, e.message); }
  }
}
function alertBox(name, msg) { const d = el('dialog', 'terms', `<h2>無法加入「${esc(name)}」</h2><p>${esc(msg)}</p><div class="terms-foot"><span></span><button type="button" class="primary">知道了</button></div>`); document.body.append(d); d.querySelector('button').addEventListener('click', () => { d.close(); d.remove(); }); d.showModal(); }
async function restore(p) { let n = 0; for (const i of (p.layers && p.layers.items) || []) if (i.type === 'media' && !J.mediaGet(i.media)) { const f = await J.loadMediaFile(i.media); if (f) try { await J.mediaLoad(i.media, f); n++; } catch (e) { /* 圖層上會顯示找不到檔案 */ } } if (n) { S.need = true; cache = { key: '' }; render(); reframe(); } }
/* 專案檔：圖片會一起存進去，影片太大只存名稱 */
async function embed(p) { const D = {}; let big = 0; for (const i of (p.layers && p.layers.items) || []) if (i.type === 'media') { const m = J.mediaGet(i.media); if (!m || !m.file) continue; if (m.file.size > 12e6 || m.kind === 'video') { big++; continue; } D[i.media] = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(m.file); }); } if (big) api.toast('影片不會存進專案檔，換電腦開啟時要重新選擇'); return Object.keys(D).length ? Object.assign({}, p, { mediaData: D }) : p; }
async function adopt(raw, p) { sel = null; const D = raw && raw.mediaData && typeof raw.mediaData === 'object' ? raw.mediaData : {}; for (const i of (p.layers && p.layers.items) || []) { const u = D[i.media]; if (i.type !== 'media' || typeof u !== 'string' || !/^data:image\/(png|webp|jpeg|avif|gif);base64,[A-Za-z0-9+/=]+$/.test(u)) continue; const b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) a[k] = b.charCodeAt(k); const f = new File([a], i.name, { type: u.slice(5, u.indexOf(';')) }); try { await J.mediaLoad(i.media, f); await J.saveMediaFile(i.media, f); } catch (e) { /* 略過 */ } } await restore(p); }
J.mediaReady = () => { if (!S.playing) S.need = true; };

/* 特效清單 */
let partG = 'decor';
function fillParts() {
  const g = $('partGrid'), q = $('partFind').value.trim().toLowerCase(), all = J.order(partG).filter(k => { const D = J.registry(partG)[k]; return D && !D.special && k !== 'none' && !(partG === 'fx' && (k === 'chroma' || k === 'shake')); }), list = q ? all.filter(k => (J.registry(partG)[k].name + ' ' + k).toLowerCase().includes(q)) : all;
  $('partSeg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === partG))); $('partCount').textContent = q ? list.length + '/' + all.length : all.length + ' 種'; g.innerHTML = '';
  const [w, h] = J.designSize(P().aspect), tw = Math.round(80 * w / h); for (const k of list) { const b = el('button', 'tcard', `<canvas width="${tw}" height="80" data-g="${partG}" data-k="${k}"></canvas><span class="tcard-name"><span>${esc(J.registry(partG)[k].name)}</span></span>`); b.type = 'button'; b.addEventListener('click', () => addPart(partG, k)); g.append(b); } api.queueThumbs(g); api.kickPreviewLoop();
}
function addPart(g, k, more) { api.unMark(); const c = cutNow(), D = J.registry(g)[k], t0 = g === 'fx' ? span() : c ? +c.start.toFixed(2) : span(), ln = c && c.line >= 0 ? S.plan.lines[c.line] : null, t1 = g === 'fx' ? t0 + Math.max(0.25, Math.min(1.5, (D.dur || 6) / 24 * 1.5)) : ln ? ln.visEnd : c ? c.end : t0 + 3; addItem(Object.assign({ type: 'part', g, p: k, name: D.name, seed: 1 + (Math.random() * 1e6 | 0), t0, t1: +Math.max(t0 + 0.2, t1).toFixed(2) }, g === 'fx' ? { amp: 1 } : null, more), g === 'bg' ? 'bg' : null); api.toast('已加入「' + D.name + '」'); }
$('partSeg').addEventListener('click', e => { const g = e.target.dataset.g; if (g) { partG = g; fillParts(); } }); $('partFind').addEventListener('input', fillParts);
$('addMedia').addEventListener('change', async e => { const f = [...e.target.files]; e.target.value = ''; await addMedia(f); });
$('addText').addEventListener('click', () => { api.unMark(); const t0 = span(); addItem({ type: 'text', name: '文字', text: '輸入文字', t0, t1: +Math.min(Math.max(S.plan.duration, t0 + 1), t0 + 4).toFixed(2), fade: 0.25 }); const t = $('pText'); if (t) { t.focus(); t.select(); } });

/* ================= 圖層清單 ================= */
function rowsOf() {
  const L = Lay(), c = cutNow(), rows = [];
  for (const id of [...L.order].reverse()) {
    if (J.LAYER_BASE.includes(id)) { if (id === 'hud' && !S.plan.hud) continue; if (id === 'cast' && !S.plan.cast) continue; const st = L.st[id] || {}; rows.push({ id, s: { t: 'base', id }, name: J.LAYER_NAMES[id], ic: ICON[id], hide: st.hide, lock: st.lock }); if (c && id === 'text' && c.layout !== 'interlude') { const s = { t: 'el', line: c.line, k: c.k || 0, key: 'text' }; if ((elOf(s) || {}).hide) rows.push({ sub: true, s, name: '這一句（已隱藏）', ic: '', hide: true }); } if (c && (id === 'decoB' || id === 'decoF')) for (const d of c.decor || []) if (decoSide(c, d) === (id === 'decoB' ? 'back' : 'front')) { const s = { t: 'el', line: c.line, k: c.k || 0, key: 'd:' + (c.k || 0) + ':' + d.id }, q = elOf(s) || {}; rows.push({ sub: true, s, name: (J.DECOR[d.id] || {}).name || d.id, ic: '', hide: q.hide, lock: q.lock }); } }
    else { const i = item(id); if (i) rows.push({ id, s: { t: 'item', id }, name: i.name, ic: i.type === 'text' ? I.text : i.type === 'media' ? I.media : i.g === 'fx' ? I.fx : i.g === 'bg' ? I.bg : I.deco, hide: i.hide, lock: i.lock, off: S.t < i.t0 || S.t >= i.t1, bad: i.type === 'media' && !J.mediaGet(i.media) }); }
  }
  return rows;
}
let listKey = '';
function renderList(force) {
  const rows = rowsOf(), key = JSON.stringify([rows.map(r => [r.s, r.name, r.hide, r.lock, r.off, r.bad]), sel]); if (!force && key === listKey) return; if (dnd) return; listKey = key; const ol = $('layerList'); ol.innerHTML = '';
  const on = r => same(r.s, sel) || (sel && sel.t === 'el' && sel.key === 'text' && r.id === 'text') || (sel && sel.t === 'cast' && r.id === 'cast');
  rows.forEach(r => {
    const li = el('li', 'lrow' + (r.sub ? ' sub' : '') + (on(r) ? ' on' : '') + (r.hide ? ' off' : '') + (r.off ? ' dim' : ''), `${r.sub ? '' : `<span class="grip" title="拖曳調整順序">${I.grip}</span>`}<button type="button" class="nm">${r.ic || ''}<span>${esc(r.name)}</span>${r.bad ? '<em>找不到檔案</em>' : ''}</button>${r.sub ? '' : `<button type="button" class="ic mv" data-a="up" title="往前一層" aria-label="把${esc(r.name)}往前一層">${I.up}</button><button type="button" class="ic mv" data-a="down" title="往後一層" aria-label="把${esc(r.name)}往後一層">${I.down}</button>`}<button type="button" class="ic" data-a="lock" aria-pressed="${!!r.lock}" title="${r.lock ? '解除鎖定' : '鎖定，畫面上點不到'}" aria-label="鎖定${esc(r.name)}">${r.lock ? I.lock : I.open}</button><button type="button" class="ic" data-a="eye" aria-pressed="${!r.hide}" title="${r.hide ? '顯示' : '隱藏'}" aria-label="顯示${esc(r.name)}">${r.hide ? I.eyeOff : I.eye}</button>`);
    if (r.id) li.dataset.id = r.id;
    li.querySelector('.nm').addEventListener('click', () => { const c = cutNow(); if (r.s.t === 'item') { const i = item(r.id); if (S.t < i.t0 || S.t >= i.t1) api.seek(i.t0 + Math.min(0.5, (i.t1 - i.t0) / 2)); } if (r.id === 'text' && c && c.layout !== 'interlude') select({ t: 'el', line: c.line, k: c.k || 0, key: 'text' }); else if (r.id === 'cast') { const sh = J.castShotAt(S.plan, S.t); select(sh ? { t: 'cast', line: sh.line } : r.s); } else select(r.s); });
    li.querySelectorAll('.ic').forEach(b => b.addEventListener('click', () => { api.unMark(); const a = b.dataset.a, o = Lay().order.indexOf(r.id); if (a === 'eye') patch(r.s, { hide: !r.hide || undefined }); else if (a === 'lock') patch(r.s, { lock: !r.lock || undefined }); else { const vis = rows.filter(x => x.id).map(x => x.id), n = vis.indexOf(r.id) + (a === 'up' ? -1 : 1); if (vis[n]) reorder(r.id, Lay().order.indexOf(vis[n])); } renderList(true); reframe(); }));
    const g = li.querySelector('.grip'); if (g) g.addEventListener('pointerdown', e => dragRow(e, li, r)); ol.append(li);
  });
}
let dnd = null;
function dragRow(e, li, r) {
  e.preventDefault(); const ol = $('layerList'); dnd = r.id; li.classList.add('drag'); let tgt = null;
  const mv = ev => { const rows = [...ol.querySelectorAll('.lrow[data-id]')].filter(x => x !== li); tgt = rows.find(x => ev.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2) || null; if (tgt) ol.insertBefore(li, tgt); else ol.append(li); };
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); dnd = null; const ids = [...ol.querySelectorAll('.lrow[data-id]')].map(x => x.dataset.id), o = own(), vis = new Set(ids), order = ids.reverse(); api.unMark(); let k = 0; o.order = o.order.map(x => (vis.has(x) ? order[k++] : x)); done(); renderList(true); reframe(); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}

/* ================= 屬性 ================= */
const HEX = /^#?[0-9a-f]{6}$/i, hex = v => (HEX.test(v) ? '#' + v.replace('#', '').toUpperCase() : null);
const num = (k, label, v, min, max, step, unit) => `<label class="nf"><span>${label}</span><input type="number" data-n="${k}" value="${v}" min="${min}" max="${max}" step="${step}"><i>${unit}</i></label>`;
const row = (label, html) => `<div class="prow"><span>${label}</span>${/^<button/.test(html) ? `<span class="row">${html}</span>` : html}</div>`;
const color = (k, v, off, now) => `<span class="cset"><input type="color" data-c="${k}" value="${J.toHex(...J.hex(v || now || '#ffffff')).toLowerCase()}" aria-label="顏色"><input type="text" data-cx="${k}" value="${v || ''}" placeholder="依風格" maxlength="7" spellcheck="false" aria-label="色碼"><button type="button" class="ghost small" data-coff="${k}" ${v ? '' : 'disabled'}>${off || '依風格'}</button></span>`;
const pose = () => { if (!sel) return null; if (sel.t === 'cast') { const s = J.castShotAt(S.plan, S.t); return s && s.line === sel.line ? { x: s.dx, y: s.dy, k: s.k, r: s.r || 0 } : null; } const q = conf(sel); return { x: q.x || 0, y: q.y || 0, k: q.k ?? 1, r: q.r || 0 }; };
function numbers() { const q = pose(); if (!q) return; for (const [k, v] of [['x', q.x * 100], ['y', q.y * 100], ['k', q.k * 100], ['r', q.r]]) { const e = pb.querySelector(`[data-n="${k}"]`); if (e && document.activeElement !== e) e.value = +v.toFixed(1); } }
let propKey = '';
function render() {
  if (!S.project || !S.plan) return; renderList(); quick(); drawLanes();
  const s = sel, i = s && s.t === 'item' ? item(s.id) : null; if (s && s.t === 'item' && !i) { sel = null; return render(); }
  const key = JSON.stringify([s, s && conf(s), i, s && s.t === 'el' && s.key === 'text' && S.plan.lines[s.line] && S.plan.lines[s.line].text, P().colors, P().fonts, i && i.type === 'media' && !!J.mediaGet(i.media), s && s.t === 'cast' && pose()]);
  if (key === propKey || (pb.contains(document.activeElement) && /text|number|color|textarea/i.test(document.activeElement.type || '') && propKey.slice(0, 20) === key.slice(0, 20))) { propKey = key; numbers(); return; } propKey = key;
  if (!s) { pb.innerHTML = `<div class="sec-h"><h2>屬性</h2></div><p class="empty">點一下畫面上的歌詞、裝飾、人物或圖片，就可以在這裡修改。</p><p class="hint">拖曳移動，拉角落縮放，轉上面的圓點旋轉。</p>`; return; }
  const cu = cutNow(), sc = S.plan.style.schemes[cu ? cu.scheme % S.plan.style.schemes.length : 0], q = conf(s), canMove = !(s.t === 'base' && s.id === 'fx') && !(i && i.type === 'part' && i.g === 'fx'); let h = `<div class="sec-h"><h2 class="pname">${esc(nameOf(s))}</h2><button type="button" class="ghost small" data-do="close">取消選取</button></div>`;
  if (s.t === 'el') h += `<div class="seg" data-scope><button type="button" data-v="one" aria-pressed="${!s.all}">${s.key === 'text' ? '只改這一句' : '只改這一個'}</button><button type="button" data-v="all" aria-pressed="${!!s.all}">${s.key === 'text' ? '全部歌詞' : '全部' + J.LAYER_NAMES[baseOf(s)]}</button></div>`;
  if (s.t === 'el' && s.key === 'text' && !s.all && s.line >= 0) h += row('歌詞', `<input type="text" id="pText" value="${esc(S.plan.lines[s.line] ? S.plan.lines[s.line].text : '')}">`);
  if (s.t === 'el' && s.key === 'text') { const f = s.all ? P().fonts.all : q.f, cc = s.all ? P().colors.allFg : q.c; h += row('字型', `<select data-f>${api.fontSelectOptions(f)}</select>`) + row('文字顏色', color('c', cc, '', sc.fg)); }
  if (s.t === 'el' && s.key !== 'text' && !s.all) h += row('顏色', color('c', q.c)) + row('位置', `<div class="seg"><button type="button" data-z="back" aria-pressed="${baseOf(s) === 'decoB'}">歌詞後面</button><button type="button" data-z="front" aria-pressed="${baseOf(s) === 'decoF'}">歌詞前面</button></div>`);
  if (i && i.type === 'text') h += `<label class="pcol"><span>文字</span><textarea id="pText" rows="2">${esc(i.text)}</textarea></label>` + row('字型', `<select data-f>${api.fontSelectOptions(i.f)}</select>`) + row('文字顏色', color('c', i.c)) + `<label class="check"><input type="checkbox" data-b="st" ${i.st ? 'checked' : ''}><span>加上描邊</span></label>`;
  if (i && i.type === 'part' && i.g !== 'fx') h += row('顏色', color('c', i.c)) + row('變化', '<button type="button" class="ghost small" data-do="seed">換一種排法</button>');
  if (i && i.type === 'part' && i.g === 'fx') h += row('強度', `<input type="range" data-r="amp" min="0" max="300" value="${Math.round((i.amp ?? 1) * 100)}">`) + `<div class="nums">${num('rep', '重複間隔', i.rep || 0, 0, 60, 0.1, '秒')}</div><p class="hint">作用在它下面的所有圖層。間隔 0 表示只播一次。</p>`;
  if (s.t === 'base' && s.id === 'bg') h += row('背景顏色', color('bg', P().colors.allBg, '', sc.bg)) + row('背景花紋', `<button type="button" class="ghost small" data-do="bgpick">換這一段的花紋</button><button type="button" class="ghost small" data-do="bgnone">全部拿掉</button>`);
  if (s.t === 'base' && s.id === 'fx') h += `<p class="hint">閃光、故障、顆粒和暗角。關掉眼睛就會全部拿掉，往下移就只影響它下面的圖層。</p>` + row('故障', `<input type="range" data-fx="glitch" min="0" max="100" value="${Math.round((P().fx.glitch ?? 0.5) * 100)}">`) + row('顆粒質感', `<input type="range" data-fx="texture" min="0" max="100" value="${Math.round((P().fx.texture ?? 0.6) * 100)}">`) + `<label class="check"><input type="checkbox" data-flash ${P().fx.flash !== false ? 'checked' : ''}><span>閃光</span></label>`;
  if (s.t === 'base' && s.id === 'cast') h += '<div class="row"><button type="button" class="ghost small" data-do="castpane">人物的出場與排版設定</button>' + (cu && cu.line >= 0 && !J.castShotAt(S.plan, S.t) ? '<button type="button" class="ghost small" data-do="caston">讓這一句出現人物</button>' : '') + '</div>';
  if (i && i.type === 'media') { const m = J.mediaGet(i.media); h += m ? row('大小', '<button type="button" class="ghost small" data-do="fit">完整顯示</button><button type="button" class="ghost small" data-do="fill">填滿畫面</button>') : `<p class="warn">找不到這個檔案。</p>`; h += `<label class="file small">${m ? '更換檔案' : '重新選擇檔案'}<input type="file" data-re accept="image/*,video/*,.mov"></label>`; }
  if (canMove) { const z = pose() || { x: 0, y: 0, k: 1, r: 0 }; h += `<div class="nums">${num('x', '左右', +(z.x * 100).toFixed(1), -300, 300, 0.5, '%')}${num('y', '上下', +(z.y * 100).toFixed(1), -300, 300, 0.5, '%')}${num('k', '大小', +(z.k * 100).toFixed(1), 5, 1500, 1, '%')}${num('r', '旋轉', +z.r.toFixed(1), -180, 180, 1, '°')}</div>`; }
  if (s.t !== 'cast' && !(s.t === 'base' && s.id === 'fx') && !(i && i.g === 'fx')) h += row('不透明度', `<input type="range" data-r="a" min="0" max="100" value="${Math.round((q.a ?? 1) * 100)}">`);
  if (i && !(i.type === 'part' && i.g === 'fx')) h += row('混合', `<select data-blend>${[['normal', '一般'], ['screen', '濾色（去掉黑底）'], ['multiply', '色彩增值（去掉白底）'], ['add', '相加（發光）'], ['overlay', '覆蓋']].map(([v, n]) => `<option value="${v}" ${(i.blend || 'normal') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`);
  if (i) h += `<div class="nums">${num('t0', '開始', +i.t0.toFixed(2), 0, 36000, 0.05, '秒')}${num('t1', '結束', +i.t1.toFixed(2), 0, 36000, 0.05, '秒')}${i.type !== 'part' ? num('fade', '淡入淡出', i.fade || 0, 0, 5, 0.05, '秒') : ''}${i.kind === 'video' ? num('off', '從影片第', i.off || 0, 0, 36000, 0.1, '秒') : ''}</div><div class="row"><button type="button" class="ghost small" data-do="whole">整首歌都顯示</button>${i.kind === 'video' ? `<label class="row"><input type="checkbox" data-b="loop" ${i.loop !== false ? 'checked' : ''}> 循環播放</label>` : ''}</div>`;
  h += '<div class="row pact">' + (canMove ? '<button type="button" class="ghost small" data-do="center">置中</button><button type="button" class="ghost small" data-do="reset">還原位置與大小</button>' : '') + (s.t === 'el' && s.key !== 'text' && !s.all ? '<button type="button" class="ghost small" data-do="detach">變成獨立圖層</button>' : '') + (i ? `<button type="button" class="ghost small" data-do="dup">複製</button>` : '') + (s.t === 'base' ? '' : `<button type="button" class="ghost small danger-t" data-do="del">${i ? '刪除' : '隱藏'}</button>`) + '</div>';
  pb.innerHTML = h;
}
const setColor = (k, v) => { if (k === 'bg') setAll('allBg', v); else if (sel.t === 'el' && sel.all) setAll('allFg', v); else patch(sel, { c: v || undefined }); };
const setAll = (k, v) => { const c = P().colors; if (v) c[k] = v; else delete c[k]; clearTimeout(setAll.t); setAll.t = setTimeout(() => { api.replan(); reframe(); }, 50); };
const setFont = v => { if (sel.t === 'el' && sel.all) allFont(v); else { patch(sel, { f: v || undefined }); loadFace(v); } };
const allFont = v => { const f = P().fonts; if (v) f.all = v; else delete f.all; api.resetFont(); api.replan(); reframe(); };
async function loadFace(k) { if (!k) return; try { await J.ensureFonts(P().lyrics + (P().title || '') + (P().artist || '') + Lay().items.map(i => i.text || '').join(''), [k]); } catch (e) { /* 離線時用替代字型 */ } S.need = true; cache = { key: '' }; reframe(); }
pb.addEventListener('focusin', () => api.unMark());
pb.addEventListener('input', e => {
  const t = e.target, d = t.dataset, s = sel; if (!s) return;
  if (d.n) { const v = parseFloat(t.value); if (!Number.isFinite(v)) return; const n = d.n; if (n === 't0' || n === 't1' || n === 'off' || n === 'fade' || n === 'rep') { const i = item(s.id), p = { [n]: Math.max(0, v) }; if (n === 't0' && v >= i.t1 || n === 't1' && v <= i.t0) return; Object.assign(i, p); done(); reframe(); return; } const V = n === 'r' ? v : v / 100; if (n === 'k' && !(V >= 0.02)) return; if (s.t === 'cast') { J.castSetLine(s.line, { [n === 'x' ? 'dx' : n === 'y' ? 'dy' : n]: V }, true); api.autosave(); } else if (n === 'k' || n === 'r') { const f = boxOf(s), z = pose(); if (f) { drag = { f }; const w = pt(f.M, (f.b.x0 + f.b.x1) / 2, (f.b.y0 + f.b.y1) / 2), q = keep(s, { k: n === 'k' ? V : z.k, r: n === 'r' ? V : z.r }, w); drag = null; patch(s, { x: rd(q.x), y: rd(q.y), k: q.k, r: q.r }); } else patch(s, { [n]: V }); } else patch(s, { [n]: V }); reframe(); }
  else if (d.r) { patch(s, { [d.r]: t.value / 100 }); if (d.r === 'amp') item(s.id).amp = t.value / 100, done(); } else if (d.c) { const v = t.value.toUpperCase(); setColor(d.c, v); const x = pb.querySelector(`[data-cx="${d.c}"]`); if (x) x.value = v; } else if (d.cx) { const v = hex(t.value); if (v) { setColor(d.cx, v); const x = pb.querySelector(`[data-c="${d.cx}"]`); if (x) x.value = v.toLowerCase(); } }
  else if (d.fx) { P().fx[d.fx] = t.value / 100; clearTimeout(pb.ft); pb.ft = setTimeout(api.replan, 120); } else if (t.id === 'pText') typeText(t.value);
});
function typeText(v) {
  if (sel.t === 'item') { const i = item(sel.id); i.text = v; i.name = v.split('\n')[0].slice(0, 20) || '文字'; done(); loadFace(i.f || S.plan.style.fonts.display[0]); }
  else { const l = S.plan.lines[sel.line], rows = P().lyrics.split('\n'), m = (rows[l.src] || '').match(/^\s*(?:\[\d+:\d+(?:[.:]\d+)?\]\s*)*/); if (!v.trim()) return; rows[l.src] = (m ? m[0] : '') + v; P().lyrics = rows.join('\n'); $('lyrics').value = P().lyrics; clearTimeout(pb.tt); pb.tt = setTimeout(() => { api.replan(); reframe(); }, 200); }
}
pb.addEventListener('change', e => { const t = e.target, d = t.dataset; if (!sel) return; if ('f' in d) setFont(t.value); else if ('blend' in d) patch(sel, { blend: t.value }); else if (d.b) { item(sel.id)[d.b] = t.checked; done(); } else if ('flash' in d) { P().fx.flash = t.checked; api.replan(); } else if ('re' in d && t.files[0]) { const f = t.files[0], i = item(sel.id), id = 'm' + newId().slice(1).toLowerCase(); (async () => { try { const m = await J.mediaLoad(id, f); await J.saveMediaFile(id, f); i.media = id; i.kind = m.kind; i.name = f.name.replace(/\.[^.]+$/, ''); done(); reframe(); render(); } catch (x) { alertBox(f.name, x.message); } })(); } });
pb.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !sel) return; const d = b.dataset, s = sel; if (d.do !== 'close') api.unMark();
  if (d.v && b.parentNode.hasAttribute('data-scope')) { sel = Object.assign({}, s, { all: d.v === 'all' }); propKey = ''; reframe(); render(); } else if (d.z) { patch(s, { z: d.z }); reframe(); } else if ('coff' in d) setColor(d.coff, null), propKey = '', render();
  else switch (d.do) {
    case 'close': select(null); break; case 'del': removeSel(); break; case 'dup': duplicate(s.id); break;
    case 'seed': item(s.id).seed = 1 + (Math.random() * 1e6 | 0); done(); cache = { key: '' }; reframe(); break;
    case 'whole': Object.assign(item(s.id), { t0: 0, t1: +S.plan.duration.toFixed(2) }); done(); propKey = ''; render(); break;
    case 'reset': if (s.t === 'cast') J.castSetLine(s.line, { dx: undefined, dy: undefined, k: undefined, r: undefined }); else patch(s, { x: undefined, y: undefined, k: undefined, r: undefined }); reframe(); break;
    case 'center': { const f = boxOf(s); if (!f) break; const m = pt(f.M, (f.b.x0 + f.b.x1) / 2, (f.b.y0 + f.b.y1) / 2), z = pose(); if (s.t === 'cast') J.castSetLine(s.line, { dx: rd(z.x + 0.5 - m[0] / W()), dy: rd(z.y + 0.5 - m[1] / H()) }); else { drag = { f }; const q = keep(s, { k: z.k, r: z.r }, [W() / 2, H() / 2]); drag = null; patch(s, { x: rd(q.x), y: rd(q.y) }); } reframe(); break; }
    case 'fit': patch(s, { x: undefined, y: undefined, k: undefined }); reframe(); break; case 'fill': { const m = J.mediaGet(item(s.id).media), a = W() / m.w, c = H() / m.h; patch(s, { x: undefined, y: undefined, k: rd(Math.max(a, c) / Math.min(a, c)) }); reframe(); break; }
    case 'castpane': tab('add'); J.castPanel.scrollIntoView({ block: 'start' }); break; case 'caston': J.castSetLine(cutNow().line, { off: undefined }); sel = null; render(); break;
    case 'detach': detach(s); break;
    case 'bgpick': { const c = cutNow(), k = c ? api.lyricCutK(c) : -1; if (k < 0) { api.toast('請把播放位置移到有歌詞的地方'); break; } cb.open = true; api.toggleCutPick('bg', c, k); $('cutPick').scrollIntoView({ block: 'nearest' }); break; }
    case 'bgnone': for (const k of J.order('bg')) if (k !== 'none') P().enabled.bg[k] = false; for (const o of Object.values(P().overrides)) if (o.cutTech) for (const c of Object.values(o.cutTech)) delete c.bg; redo(); api.toast('已拿掉所有背景花紋（可以復原）'); break;
  }
});
/* 把自動產生的裝飾變成自己的圖層：樣子不變，之後重抽也不會消失 */
function detach(s) { const c = cutNow(), id = decoOf(s.key), q = Object.assign({}, elOf(s)); if (!c) return; patch(s, { hide: true }); sel = null; const D = J.DECOR[id]; addPart('decor', id, Object.assign({ x: q.x, y: q.y, k: q.k, r: q.r, a: q.a, c: q.c, t0: +c.start.toFixed(2), t1: +c.end.toFixed(2), name: D.name }, {})); const i = item(sel.id); for (const k of Object.keys(i)) if (i[k] === undefined) delete i[k]; done(); api.toast('「' + D.name + '」已變成獨立圖層'); }

/* 全曲字型與顏色 */
function quick() {
  const f = $('allFont'), c = P().colors, sc = S.plan.style.schemes[0], o = api.fontSelectOptions(P().fonts.all); if (f.dataset.k !== o) { f.innerHTML = o; f.dataset.k = o; } f.value = P().fonts.all || '';
  for (const [k, a, d] of [['allFg', c.allFg, sc.fg], ['allBg', c.allBg, sc.bg]]) { const e = $(k), x = $(k + 'Hex'); if (document.activeElement !== e) e.value = (a || J.toHex(...J.hex(d))).toLowerCase().slice(0, 7); if (document.activeElement !== x) { x.value = a || ''; x.placeholder = '依風格'; } $(k + 'Off').disabled = !a; }
}
$('allFont').addEventListener('change', e => { api.unMark(); allFont(e.target.value); });
for (const k of ['allFg', 'allBg']) { $(k).addEventListener('input', e => { setAll(k, e.target.value.toUpperCase()); $(k + 'Hex').value = e.target.value.toUpperCase(); }); $(k + 'Hex').addEventListener('input', e => { const v = hex(e.target.value); if (v) setAll(k, v); }); $(k + 'Off').addEventListener('click', () => { api.unMark(); setAll(k, null); }); }

/* ================= 時間軸上的圖層 ================= */
let TLV = { off: 0, vd: 1 }, laneKey = '';
function drawLanes(force) {
  const items = Lay().items.length ? [...Lay().order].reverse().map(item).filter(Boolean) : []; lanes.hidden = !items.length; const k = JSON.stringify([items.map(i => [i.id, i.name, i.t0, i.t1, i.hide]), sel && sel.id, TLV]); if (!force && k === laneKey) return; laneKey = k; if (ld) { posLanes(); return; }
  lanes.innerHTML = ''; for (const i of items) { const r = el('div', 'lane'), b = el('div', 'bar-i ' + (i.type === 'part' ? i.g : i.type) + (sel && sel.id === i.id ? ' on' : '') + (i.hide ? ' off' : ''), `<i data-e="a"></i><span>${esc(i.name)}</span><i data-e="b"></i>`); b.dataset.id = i.id; b.title = i.name; r.append(b); lanes.append(r); } posLanes();
}
function posLanes() { const w = lanes.clientWidth || 1; lanes.querySelectorAll('.bar-i').forEach(b => { const i = item(b.dataset.id); if (!i) return; const a = (i.t0 - TLV.off) / TLV.vd * w, z = (i.t1 - TLV.off) / TLV.vd * w; b.style.left = a + 'px'; b.style.width = Math.max(8, z - a) + 'px'; }); }
J.lanesSync = (off, vd) => { if (off !== TLV.off || vd !== TLV.vd) { TLV = { off, vd }; drawLanes(true); } lanes.style.setProperty('--ph', ((S.t - off) / vd * (lanes.clientWidth || 1)) + 'px'); };
let ld = null;
lanes.addEventListener('pointerdown', e => { const b = e.target.closest('.bar-i'); if (!b || S.exporting || S.tap) return; e.preventDefault(); api.unMark(); const i = item(b.dataset.id); if (!sel || sel.id !== i.id) select({ t: 'item', id: i.id }); ld = { i, e: e.target.dataset.e || 'm', x: e.clientX, t0: i.t0, t1: i.t1 }; lanes.setPointerCapture(e.pointerId); });
lanes.addEventListener('pointermove', e => { if (!ld) return; const d = (e.clientX - ld.x) / (lanes.clientWidth || 1) * TLV.vd, i = ld.i, snap = t => { if (e.shiftKey) return t; let best = t, bd = 6 / (lanes.clientWidth || 1) * TLV.vd; for (const q of [S.t, 0, S.plan.duration, ...S.plan.lines.map(l => l.start), ...(S.plan.beats || [])]) { const x = Math.abs(q - t); if (x < bd) { bd = x; best = q; } } return best; }; const r2 = v => +v.toFixed(3);
  if (ld.e === 'a') i.t0 = r2(J.clamp(snap(ld.t0 + d), 0, i.t1 - 0.05)); else if (ld.e === 'b') i.t1 = r2(Math.max(i.t0 + 0.05, snap(ld.t1 + d))); else { const len = ld.t1 - ld.t0, a = Math.max(0, snap(ld.t0 + d)); i.t0 = r2(a); i.t1 = r2(a + len); } light(); posLanes(); });
const lu = () => { if (!ld) return; ld = null; done(); laneKey = ''; drawLanes(true); propKey = ''; render(); }; lanes.addEventListener('pointerup', lu); lanes.addEventListener('pointercancel', lu);

/* ================= 跟著畫面更新 ================= */
const cs0 = J.castSync; J.castSync = () => { cs0(); if (S.plan) { reframe(); render(); } };
let last = { t: -1, cut: null, p: false, plan: null };
(function loop() { requestAnimationFrame(loop); if (!S.plan || !S.project || S.exporting) return; const c = cutNow(), ch = c !== last.cut, mv = S.t !== last.t || S.playing !== last.p || S.plan !== last.plan; if (!mv && !ch) return; if (S.plan !== last.plan) { frame = null; frameT = -1; }
  if (ch && sel && sel.t === 'el' && !sel.all && !(c && c.line === sel.line && (sel.key === 'text' || c.k === sel.k))) { sel = null; propKey = ''; } if (ch && sel && sel.t === 'el' && sel.key === 'text' && c) sel.k = c.k; if (sel && sel.t === 'cast' && !S.playing) { const sh = J.castShotAt(S.plan, S.t); if (!sh || sh.line !== sel.line) sel = null; }
  last = { t: S.t, cut: c, p: S.playing, plan: S.plan }; drawBox(); if (S.playing) hov.hidden = true; if (ch || !S.playing) renderList(); if (ch) render(); })();
new ResizeObserver(() => { reframe(); laneKey = ''; if (S.plan) drawLanes(true); }).observe($('viewport'));
J.editor = { tab, addMedia, embed, adopt, restore, select, get sel() { return sel; }, partsOpen: () => !L.add.hidden && !!$('partGrid').offsetParent, addPart, boxOf, hits, render };
tab('lyrics');
const wait = () => { if (S.project && S.plan) { restore(S.project); render(); } else setTimeout(wait, 30); }; setTimeout(wait, 0);
})();
