/* ============================================================
   JIZURA — editor UI for the cast (人物素材), 整句一起動 and the 星夜 set
   Runs before the editor boots: it adds its controls to the page, the editor then binds and syncs them.
   All copy is here (Traditional Chinese)
   ============================================================ */
(() => {
'use strict';
if (!document.getElementById('app')) return;
const $ = id => document.getElementById(id), S = J.ui, api = J.uiApi;
const T = {
  tab: '素材',
  use: '使用人物素材',
  useS: '和歌詞一起排版，輸出也會包含',
  add: '加入圖片',
  demo: '先用替身試排',
  note: '建議用去背的 PNG／WebP。圖片只存在這個瀏覽器，不會上傳。',
  reserve: '歌詞自動讓開人物',
  size: '遠近', auto: '自動',
  full: '全身', bust: '半身', close: '特寫',
  mix: '出場', turn: '輪流', duo: '偶爾雙人',
  tone: '色調', none: '原色', night: '夜色', mono: '黑白',
  ghost: '背後分身', halo: '背光', push: '推近', alpha: '不透明度',
  line: '這一句的排法', noLine: '把播放位置移到有歌詞的地方',
  who: '人物', two: '第二人', no: '無',
  side: '位置', L: '左', C: '中', R: '右',
  flip: '左右翻轉', front: '放在字前面', off: '這句不出現',
  reset: '這句恢復自動', drag: '在預覽畫面點一下人物，就能拖曳、縮放和旋轉。',
  del: '移除', missing: '找不到圖片',
  bad: '無法讀取這張圖片', max: '最多 12 張素材',
  whole: '整句一起動', wholeS: '不會抽到逐字出現、回彈和劇烈晃動',
  star: '使用星夜零件', starS: '長星芒、粗明體、整句移動（「★」標記，約 30 種）',
  more: '其他零件組',
  center: '開啟「中央留空」時不會顯示人物素材',
};
const t = k => T[k], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
J.castText = t;

/* ---------------- page ---------------- */
document.querySelectorAll('.themeSel').forEach(s => { const o = document.createElement('option'); o.value = 'star'; o.textContent = J.STAR_THEME; s.insertBefore(o, s.options[1] || null); });
document.querySelectorAll('.pick-sets').forEach(b => { for (const k of ['whole', 'star']) { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = `<input class="${k}-toggle" type="checkbox"><span>${t(k)}<small>${t(k + 'S')}</small></span>`; b.prepend(l); } });
/* simple mode: the switches of the other sets fold away */
{ const b = document.querySelector('.easy-hero .pick-sets'); if (b) { const d = document.createElement('details'); d.className = 'more-sets'; d.innerHTML = `<summary>${t('more')}</summary>`; for (const l of [...b.querySelectorAll('label.check')]) if (!l.querySelector('.whole-toggle, .star-toggle, .unify-toggle, .typeset-toggle')) d.append(l); b.append(d); } }
const tabs = document.querySelector('.tabs'), tab = document.createElement('button'); tab.setAttribute('role', 'tab'); tab.dataset.tab = 'cast'; tab.setAttribute('aria-selected', 'false'); tab.textContent = t('tab'); tabs.insertBefore(tab, tabs.children[1]);
const pane = document.createElement('div'); pane.className = 'tabpane'; pane.dataset.pane = 'cast'; pane.hidden = true; document.querySelector('.tabpane').after(pane);
const easy = document.createElement('div'); easy.className = 'easy-sec cast-easy'; easy.innerHTML = `<h3>${t('tab')}</h3>`; document.querySelector('.easy-hero').after(easy);
const seg = (id, keys) => `<div class="seg" data-seg="${id}" role="group" aria-label="${t(id === 'lside' ? 'side' : id === 'lsize' ? 'size' : id)}">${keys.map(k => `<button type="button" data-v="${k}" aria-pressed="false">${t(k)}</button>`).join('')}</div>`;
const P = document.createElement('div'); P.className = 'cast-panel';
P.innerHTML = `<label class="check"><input id="castOn" type="checkbox"><span>${t('use')}<small>${t('useS')}</small></span></label>
<div id="castGrid" class="cast-grid"></div>
<div class="row"><label class="file small">${t('add')}<input id="castFile" type="file" accept="image/png,image/webp,image/jpeg,image/avif" multiple></label><button type="button" id="castDemo" class="ghost small">${t('demo')}</button></div>
<p class="hint">${t('note')}</p><p class="hint cast-warn" id="castWarn" hidden>${t('center')}</p>
<div id="castMore"><label class="check"><input id="castReserve" type="checkbox"><span>${t('reserve')}</span></label>
<div class="cast-row"><span>${t('size')}</span>${seg('size', ['auto', 'full', 'bust', 'close'])}</div><div class="cast-row"><span>${t('mix')}</span>${seg('mix', ['turn', 'duo'])}</div><div class="cast-row"><span>${t('tone')}</span>${seg('tone', ['none', 'night', 'mono'])}</div>
${['ghost', 'halo', 'push', 'alpha'].map(k => `<label class="cast-row"><span>${t(k)}</span><input type="range" min="0" max="100" data-cast="${k}"></label>`).join('')}
<h3>${t('line')} <span id="castLine" class="muted mono"></span></h3><p id="castNoLine" class="hint" hidden>${t('noLine')}</p>
<div id="castLineBox"><div class="cast-row"><span>${t('who')}</span><select id="castWho"></select></div><div class="cast-row"><span>${t('two')}</span><select id="castTwo"></select></div>
<div class="cast-row"><span>${t('side')}</span>${seg('lside', ['L', 'C', 'R'])}</div><div class="cast-row"><span>${t('size')}</span>${seg('lsize', ['full', 'bust', 'close'])}</div>
<div class="cast-flags">${['flip', 'front', 'off'].map(k => `<label><input type="checkbox" data-line="${k}"> ${t(k)}</label>`).join('')}</div>
<button type="button" id="castReset" class="ghost small">${t('reset')}</button><p class="hint">${t('drag')}</p></div></div>`;
pane.append(P);

/* ---------------- state ---------------- */
const cast = () => S.project.cast || (S.project.cast = J.castDefault());
const active = () => J.castActive(S.project);
const line = () => { const L = S.plan && S.plan.lines; if (!L) return -1; const l = L.find(l => S.t >= l.start - 1e-3 && S.t < l.end); return l && !l.interlude ? l.index : -1; };
const shotOf = li => (S.plan && S.plan.cast ? S.plan.cast.shots.find(s => s.line === li) : null) || null;
const apply = () => { api.replan(); api.commit(); };
function setLine(li, patch, quick) {
  if (li < 0) return; const ov = S.project.overrides, o = Object.assign({}, ov[li]), c = J.castLineClean(Object.assign({}, o.cast, patch));
  if (c) o.cast = c; else delete o.cast; if (Object.keys(o).length) ov[li] = o; else delete ov[li];
  if (quick) { const s = shotOf(li); if (s) Object.assign(s, { dx: (c && c.dx) || 0, dy: (c && c.dy) || 0, k: (c && c.k) || 1, r: (c && c.r) || 0 }); S.need = true; } else apply();
}
const newId = () => { const a = new Uint8Array(5); crypto.getRandomValues(a); return 'c' + Array.from(a, b => b.toString(36).padStart(2, '0')).join('').slice(0, 9); };
const decode = async blob => { const u = URL.createObjectURL(blob); try { const im = new Image(); im.src = u; await im.decode(); return im; } finally { setTimeout(() => URL.revokeObjectURL(u), 2000); } };
async function load(list) {
  for (const i of list || []) { if (J.castArt(i.id)) continue; if (i.demo) { J.castPut(i.id, J.castDemo(i.demo)); continue; } const b = await J.loadCastFile(i.id); if (b) try { J.castPut(i.id, await decode(b)); } catch (e) {} }
  S.need = true; drawGrid();
}
async function addFiles(files) {
  const C = cast(); let n = 0;
  for (const f of files) {
    if (C.items.length >= J.CAST_MAX) { api.toast(t('max')); break; }
    try { const id = newId(), art = J.castPut(id, await decode(f)); if (!art) throw 0; // the trimmed copy is what is kept
      const b = await new Promise(r => art.cv.toBlob(r, 'image/webp', 0.92)); await J.saveCastFile(id, b || f); C.items = C.items.filter(i => !i.demo || (J.castDrop(i.id), false)); C.items.push({ id, name: f.name.replace(/\.[^.]+$/, '').slice(0, 60) }); n++; } catch (e) { api.toast(t('bad')); }
  }
  if (n) { C.on = true; apply(); }
}
J.castAddFiles = addFiles; J.castSetLine = setLine; J.castApply = apply; J.castPanel = P;
/* a saved project carries its pictures, so it opens the same on another computer */
J.castEmbed = async p => {
  const it = p.cast && p.cast.items ? p.cast.items.filter(i => !i.demo) : []; if (!it.length) return p; const data = {};
  for (const i of it) { const b = await J.loadCastFile(i.id); if (b) data[i.id] = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }
  return Object.assign({}, p, { castData: data });
};
J.castAdopt = async (raw, p) => {
  const D = raw && raw.castData && typeof raw.castData === 'object' ? raw.castData : {};
  for (const i of (p.cast && p.cast.items) || []) { const u = D[i.id]; if (typeof u !== 'string' || !/^data:image\/(png|webp|jpeg|avif);base64,[A-Za-z0-9+/=]+$/.test(u) || u.length > 4e7) continue; const [h, b] = u.split(','), bin = atob(b), a = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); J.castDrop(i.id); await J.saveCastFile(i.id, new Blob([a], { type: h.slice(5, -7) })); }
  await load(p.cast && p.cast.items);
};
J.castForget = async p => { for (const i of (p && p.cast && p.cast.items) || []) { J.castDrop(i.id); if (!i.demo) await J.dropCastFile(i.id); } };
/* first visit: show what the editor does, with stand-in figures and the 星夜 theme */
J.castStarter = p => {
  let s = 20261226; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  p.star = true; p.whole = true; Object.assign(p, J.omakase(p, rnd, 'star'), { themeId: 'star', style: 'starblue', star: true, whole: true });
  p.cast = Object.assign(J.castDefault(), { on: true, items: [{ id: 'demo1', name: 'A', demo: 1 }, { id: 'demo2', name: 'B', demo: 2 }] }); return p;
};

/* ---------------- controls ---------------- */
let gridKey = '';
function drawGrid() {
  const C = S.project && S.project.cast, items = (C && C.items) || [], key = items.map(i => i.id + i.name + !!J.castArt(i.id)).join('|'); if (key === gridKey) return; gridKey = key;
  const g = $('castGrid'); g.innerHTML = '';
  for (const i of items) {
    const a = J.castArt(i.id), d = document.createElement('figure'), c = document.createElement('canvas'); c.width = 120; c.height = 120;
    if (a) { const k = Math.max(120 / a.w, 120 / a.h) * (a.h > a.w ? 1 : 0.95), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a.cv, (120 - a.w * k) / 2, a.h > a.w ? 2 : (120 - a.h * k) / 2, a.w * k, a.h * k); }
    d.append(c); d.insertAdjacentHTML('beforeend', `<figcaption title="${esc(i.name)}">${a ? esc(i.name) : t('missing')}</figcaption><button type="button" class="ghost small" aria-label="${t('del')} ${esc(i.name)}" title="${t('del')}">✕</button>`);
    d.querySelector('button').addEventListener('click', async () => { api.remember(); C.items = C.items.filter(q => q.id !== i.id); apply(); }); g.append(d);
  }
}
const press = (id, v) => P.querySelectorAll(`[data-seg="${id}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
J.castSync = () => {
  if (!S.project) return; const C = S.project.cast || J.castDefault(), li = line(), s = shotOf(li), o = (S.project.overrides[li] || {}).cast || {};
  $('castOn').checked = !!C.on; $('castMore').hidden = !(C.on && C.items.length); $('castReserve').checked = C.reserve !== false; $('castWarn').hidden = !(S.project.centerFree && C.on);
  press('size', C.size); press('mix', C.mix); press('tone', C.tone); P.querySelectorAll('[data-cast]').forEach(e => { if (document.activeElement !== e) e.value = Math.round((C[e.dataset.cast] ?? 0.5) * 100); });
  const ln = li >= 0 ? S.plan.lines[li] : null; $('castLine').textContent = ln ? String(li + 1).padStart(2, '0') + ' ' + ln.text.slice(0, 14) : ''; $('castNoLine').hidden = !!ln; $('castLineBox').hidden = !ln;
  const opt = (v, n) => `<option value="${esc(v)}">${esc(n)}</option>`, ids = C.items.map(i => opt(i.id, i.name)).join('');
  $('castWho').innerHTML = opt('', t('auto')) + ids; $('castWho').value = o.who || ''; $('castTwo').innerHTML = opt('', t('auto')) + opt('-', t('no')) + ids; $('castTwo').value = o.two || '';
  press('lside', s ? s.side : o.side); press('lsize', s ? s.size : o.size); P.querySelectorAll('[data-line]').forEach(e => { e.checked = !!o[e.dataset.line]; }); $('castReset').disabled = !Object.keys(o).length;
  drawGrid(); if (C.items.some(i => !J.castArt(i.id)) && !load.busy) { load.busy = true; load(C.items).finally(() => { setTimeout(() => { load.busy = false; }, 1500); }); }
};
$('castOn').addEventListener('change', e => { api.remember(); const C = cast(); C.on = e.target.checked; if (C.on && !C.items.length) demo(); else apply(); });
$('castReserve').addEventListener('change', e => { api.remember(); cast().reserve = e.target.checked; apply(); });
$('castFile').addEventListener('change', async e => { api.remember(); await addFiles([...e.target.files]); e.target.value = ''; });
const demo = () => { const C = cast(); for (const n of [1, 2]) if (!C.items.some(i => i.id === 'demo' + n) && C.items.length < J.CAST_MAX) { C.items.push({ id: 'demo' + n, name: n === 1 ? 'A' : 'B', demo: n }); J.castPut('demo' + n, J.castDemo(n)); } C.on = true; apply(); };
$('castDemo').addEventListener('click', () => { api.remember(); demo(); });
P.querySelectorAll('[data-seg] button').forEach(b => b.addEventListener('click', () => { api.remember(); const id = b.closest('[data-seg]').dataset.seg, v = b.dataset.v; if (id === 'lside' || id === 'lsize') setLine(line(), { [id.slice(1)]: v }); else { cast()[id] = v; apply(); } }));
P.querySelectorAll('[data-cast]').forEach(e => { e.addEventListener('pointerdown', () => api.remember()); e.addEventListener('input', () => { const C = cast(), k = e.dataset.cast; C[k] = e.value / 100; if (S.plan.cast) S.plan.cast.look[k] = C[k]; S.need = true; }); e.addEventListener('change', apply); });
P.querySelectorAll('[data-line]').forEach(e => e.addEventListener('change', () => { api.remember(); setLine(line(), { [e.dataset.line]: e.checked || undefined }); }));
$('castWho').addEventListener('change', e => { api.remember(); setLine(line(), { who: e.target.value || undefined }); }); $('castTwo').addEventListener('change', e => { api.remember(); setLine(line(), { two: e.target.value || undefined }); });
$('castReset').addEventListener('click', () => { api.remember(); const o = S.project.overrides[line()]; if (o) { delete o.cast; if (!Object.keys(o).length) delete S.project.overrides[line()]; } apply(); });

/* ---------------- timeline lane: one block per shot ---------------- */
J.castLane = (x, { X, w, y, h, dpr }) => {
  const C = S.plan.cast; if (!C) return; const col = ['#8c99ff', '#b07cff', '#6fd0ff', '#ff9ad5', '#9be0b0', '#ffd28a'], ids = S.project.cast.items.map(i => i.id), cur = J.castShotAt(S.plan, S.t);
  x.save(); x.font = `${9.5 * dpr}px sans-serif`;
  for (const s of C.shots) { const a = X(s.start), b = X(s.end); if (b < 0 || a > w) continue; const c = col[Math.max(0, ids.indexOf(s.who)) % col.length], W = Math.max(1, b - a - dpr);
    x.globalAlpha = s === cur ? 0.95 : 0.5; x.fillStyle = c; x.fillRect(a, y, W, h); if (s.two) { x.fillStyle = col[Math.max(0, ids.indexOf(s.two)) % col.length]; x.fillRect(a, y + h / 2, W, h / 2); }
    if (W > 40 * dpr) { x.globalAlpha = 1; x.fillStyle = '#07070f'; x.save(); x.beginPath(); x.rect(a, y, W - 2 * dpr, h); x.clip(); x.fillText((s.side === 'L' ? '◧ ' : s.side === 'R' ? '◨ ' : '▣ ') + ((S.project.cast.items.find(i => i.id === s.who) || {}).name || ''), a + 4 * dpr, y + h * 0.74); x.restore(); } }
  x.restore();
};
})();
