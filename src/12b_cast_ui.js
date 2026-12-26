/* ============================================================
   JIZURA — editor UI for the cast (人物素材), 整句一起動 and the 星夜 set
   Runs before the editor boots: it adds its controls to the page, the editor then binds and syncs them.
   All copy is here, in every edition's language: [ja, en, zh-Hant, zh-Hans, ko, id, vi]
   ============================================================ */
(() => {
'use strict';
if (!document.getElementById('app')) return;
const $ = id => document.getElementById(id), S = J.ui, api = J.uiApi;
const LI = (l => /^ja/i.test(l) ? 0 : /^zh-hant/i.test(l) ? 2 : /^zh/i.test(l) ? 3 : /^ko/i.test(l) ? 4 : /^id/i.test(l) ? 5 : /^vi/i.test(l) ? 6 : 1)(document.documentElement.lang || 'ja');
const T = {
  tab: ['素材', 'Cast', '素材', '素材', '소재', 'Tokoh', 'Nhân vật'],
  use: ['人物素材を使う', 'Use pictures', '使用人物素材', '使用人物素材', '인물 소재 사용', 'Gunakan gambar tokoh', 'Dùng ảnh nhân vật'],
  useS: ['歌詞と一緒に配置し、書き出しにも入ります', 'Staged with the lyrics and included in exports', '和歌詞一起排版，輸出也會包含', '和歌词一起排版，导出也会包含', '가사와 함께 배치되고 내보내기에도 들어갑니다', 'Ditata bersama lirik dan ikut diekspor', 'Bố trí cùng lời hát và có trong video xuất ra'],
  add: ['画像を追加', 'Add pictures', '加入圖片', '加入图片', '이미지 추가', 'Tambah gambar', 'Thêm ảnh'],
  demo: ['仮の人物で試す', 'Try a stand-in', '先用替身試排', '先用替身试排', '임시 인물로 시험', 'Coba tokoh contoh', 'Thử nhân vật mẫu'],
  note: ['背景が透明な PNG / WebP がおすすめです。画像はこのブラウザの中だけに保存され、送信されません。', 'Transparent PNG / WebP works best. Pictures stay in this browser and are never uploaded.', '建議用去背的 PNG／WebP。圖片只存在這個瀏覽器，不會上傳。', '建议用去背的 PNG／WebP。图片只存在这个浏览器，不会上传。', '배경이 투명한 PNG / WebP를 권장합니다. 이미지는 이 브라우저에만 저장되며 전송되지 않습니다.', 'PNG / WebP transparan paling cocok. Gambar hanya disimpan di browser ini dan tidak pernah diunggah.', 'Nên dùng PNG / WebP nền trong suốt. Ảnh chỉ lưu trong trình duyệt này và không bao giờ được tải lên.'],
  reserve: ['歌詞を人物からよける', 'Keep lyrics clear of the figure', '歌詞自動讓開人物', '歌词自动让开人物', '가사가 인물을 피하게', 'Jauhkan lirik dari tokoh', 'Tránh chữ đè lên nhân vật'],
  size: ['大きさ', 'Framing', '遠近', '远近', '크기', 'Ukuran', 'Khung hình'], auto: ['自動', 'Auto', '自動', '自动', '자동', 'Otomatis', 'Tự động'],
  full: ['全身', 'Full', '全身', '全身', '전신', 'Penuh', 'Toàn thân'], bust: ['半身', 'Half', '半身', '半身', '상반신', 'Setengah', 'Nửa người'], close: ['アップ', 'Close', '特寫', '特写', '클로즈업', 'Dekat', 'Cận cảnh'],
  mix: ['出し方', 'Order', '出場', '出场', '등장', 'Urutan', 'Thứ tự'], turn: ['交代で', 'In turn', '輪流', '轮流', '번갈아', 'Bergantian', 'Lần lượt'], duo: ['ときどき二人', 'Sometimes together', '偶爾雙人', '偶尔双人', '가끔 둘이', 'Kadang berdua', 'Đôi khi cả hai'],
  tone: ['色', 'Tone', '色調', '色调', '색조', 'Nada warna', 'Tông màu'], none: ['そのまま', 'Original', '原色', '原色', '원본', 'Asli', 'Gốc'], night: ['夜', 'Night', '夜色', '夜色', '밤', 'Malam', 'Đêm'], mono: ['モノクロ', 'Mono', '黑白', '黑白', '흑백', 'Mono', 'Đơn sắc'],
  ghost: ['影の分身', 'Shadow double', '背後分身', '背后分身', '그림자 분신', 'Bayangan ganda', 'Bóng đôi'], halo: ['背後の光', 'Back light', '背光', '背光', '후광', 'Cahaya latar', 'Ánh sáng nền'], push: ['寄り', 'Push-in', '推近', '推近', '다가가기', 'Dorong masuk', 'Tiến gần'], alpha: ['濃さ', 'Opacity', '不透明度', '不透明度', '불투명도', 'Opasitas', 'Độ đậm'],
  line: ['この行の配置', 'This line', '這一句的排法', '这一句的排法', '이 줄의 배치', 'Baris ini', 'Dòng này'], noLine: ['歌詞の行に再生位置を合わせてください', 'Move the playhead onto a lyric line', '把播放位置移到有歌詞的地方', '把播放位置移到有歌词的地方', '재생 위치를 가사 줄에 맞추세요', 'Pindahkan posisi putar ke baris lirik', 'Đưa vị trí phát vào một dòng lời'],
  who: ['人物', 'Figure', '人物', '人物', '인물', 'Tokoh', 'Nhân vật'], two: ['二人目', 'Second', '第二人', '第二人', '두 번째', 'Kedua', 'Người thứ hai'], no: ['なし', 'None', '無', '无', '없음', 'Tidak ada', 'Không'],
  side: ['位置', 'Side', '位置', '位置', '위치', 'Sisi', 'Vị trí'], L: ['左', 'Left', '左', '左', '왼쪽', 'Kiri', 'Trái'], C: ['中央', 'Centre', '中', '中', '가운데', 'Tengah', 'Giữa'], R: ['右', 'Right', '右', '右', '오른쪽', 'Kanan', 'Phải'],
  flip: ['左右反転', 'Mirror', '左右翻轉', '左右翻转', '좌우 반전', 'Cermin', 'Lật ngang'], front: ['文字の手前', 'In front of text', '放在字前面', '放在字前面', '글자 앞에', 'Di depan teks', 'Trước chữ'], off: ['この行は出さない', 'Hide on this line', '這句不出現', '这句不出现', '이 줄에서 숨김', 'Sembunyikan di baris ini', 'Ẩn ở dòng này'],
  reset: ['この行を自動に戻す', 'Back to automatic', '這句恢復自動', '这句恢复自动', '이 줄을 자동으로', 'Kembali otomatis', 'Về tự động'], drag: ['プレビュー上でドラッグすると動かせます。ホイールで大きさ、ダブルクリックで元に戻ります。', 'Drag the figure in the preview to move it; wheel to scale, double-click to reset.', '在預覽畫面直接拖曳人物；滾輪調大小，連點兩下還原。', '在预览画面直接拖动人物；滚轮调大小，双击还原。', '미리보기에서 드래그해 옮기고, 휠로 크기 조절, 더블클릭으로 되돌립니다.', 'Seret tokoh di pratinjau; roda untuk ukuran, klik ganda untuk mengembalikan.', 'Kéo nhân vật trong khung xem trước; lăn chuột để đổi cỡ, nhấp đúp để đặt lại.'],
  del: ['削除', 'Remove', '移除', '移除', '삭제', 'Hapus', 'Xóa'], missing: ['画像がありません', 'Picture missing', '找不到圖片', '找不到图片', '이미지 없음', 'Gambar hilang', 'Thiếu ảnh'],
  bad: ['この画像は読み込めませんでした', 'This picture could not be read', '無法讀取這張圖片', '无法读取这张图片', '이 이미지를 읽을 수 없습니다', 'Gambar ini tidak dapat dibaca', 'Không đọc được ảnh này'], max: ['素材は 12 枚までです', 'Up to 12 pictures', '最多 12 張素材', '最多 12 张素材', '최대 12장까지', 'Maksimal 12 gambar', 'Tối đa 12 ảnh'],
  whole: ['フレーズをまとめて動かす', 'Move phrases as one', '整句一起動', '整句一起动', '구절을 한 덩어리로', 'Gerakkan frasa utuh', 'Chuyển động cả cụm'], wholeS: ['一文字ずつの登場、跳ね返り、強い揺れを選びません', 'No letter-by-letter entrances, bounces or hard shakes', '不會抽到逐字出現、回彈和劇烈晃動', '不会抽到逐字出现、回弹和剧烈晃动', '한 글자씩 등장, 튕김, 강한 흔들림을 고르지 않습니다', 'Tanpa huruf satu per satu, pantulan, atau guncangan keras', 'Không hiện từng chữ, không nảy, không rung mạnh'],
  star: ['星夜の部品を使う', 'Use Starry parts', '使用星夜零件', '使用星夜零件', '별밤 부품 사용', 'Gunakan bagian Starry', 'Dùng bộ Starry'], starS: ['長い星、太い明朝、まとまって動く文字（「★」印・約30）', 'Long stars, heavy serif, whole-phrase motion (marked ★, about 30)', '長星芒、粗明體、整句移動（「★」標記，約 30 種）', '长星芒、粗宋体、整句移动（「★」标记，约 30 种）', '긴 별, 굵은 명조, 구절 단위 움직임(★ 표시, 약 30개)', 'Bintang panjang, serif tebal, gerak frasa (bertanda ★, sekitar 30)', 'Sao dài, chữ có chân đậm, chuyển động cả cụm (dấu ★, khoảng 30)'],
  more: ['ほかの部品セット', 'More part sets', '其他零件組', '其他零件组', '다른 부품 세트', 'Set bagian lain', 'Các bộ khác'],
  center: ['「中央を空ける」がオンの間、人物素材は表示されません', 'Pictures are hidden while “Keep the centre free” is on', '開啟「中央留空」時不會顯示人物素材', '开启“中央留空”时不会显示人物素材', '“가운데 비우기”가 켜져 있으면 표시되지 않습니다', 'Gambar disembunyikan saat “bagian tengah kosong” aktif', 'Ảnh bị ẩn khi bật “chừa trống ở giữa”'],
};
const t = k => T[k][LI], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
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
const place = () => { const to = $('app').classList.contains('is-easy') ? easy : pane; if (P.parentNode !== to) to.append(P); };
place(); new MutationObserver(place).observe($('app'), { attributes: true, attributeFilter: ['class'] });

/* ---------------- state ---------------- */
const cast = () => S.project.cast || (S.project.cast = J.castDefault());
const active = () => J.castActive(S.project);
const line = () => { const L = S.plan && S.plan.lines; if (!L) return -1; const l = L.find(l => S.t >= l.start - 1e-3 && S.t < l.end); return l && !l.interlude ? l.index : -1; };
const shotOf = li => (S.plan && S.plan.cast ? S.plan.cast.shots.find(s => s.line === li) : null) || null;
const apply = () => { api.replan(); api.commit(); };
function setLine(li, patch, quick) {
  if (li < 0) return; const ov = S.project.overrides, o = Object.assign({}, ov[li]), c = J.castLineClean(Object.assign({}, o.cast, patch));
  if (c) o.cast = c; else delete o.cast; if (Object.keys(o).length) ov[li] = o; else delete ov[li];
  if (quick) { const s = shotOf(li); if (s) Object.assign(s, { dx: (c && c.dx) || 0, dy: (c && c.dy) || 0, k: (c && c.k) || 1 }); S.need = true; } else apply();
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
J.castAddFiles = addFiles;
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

/* ---------------- the figure on the preview: drag, wheel, double-click ---------------- */
const view = $('view');
const at = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * S.plan.W, (e.clientY - r.top) / r.height * S.plan.H]; };
function hit(e) {
  if (!S.plan || !active() || S.exporting || S.tap) return null; const s = J.castShotAt(S.plan, S.t); if (!s) return null; const [x, y] = at(e);
  for (const [id, b] of [[s.who, false], [s.two, true]]) { const a = id && J.castArt(id); if (!a) continue; const p = J.castPose(s, a, S.plan.W, S.plan.H, b); if (x > p.x - p.w / 2 && x < p.x + p.w / 2 && y > p.y && y < p.y + p.h) return s; }
  return null;
}
let drag = null, wheelT = 0;
view.addEventListener('pointerdown', e => { const s = e.button === 0 && hit(e); if (!s) return; e.preventDefault(); api.remember(); drag = { s, p: at(e), dx: s.dx, dy: s.dy, moved: false }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (!drag) { if (e.pointerType === 'mouse') view.style.cursor = hit(e) ? 'grab' : ''; return; } const [x, y] = at(e), dx = (x - drag.p[0]) / S.plan.W, dy = (y - drag.p[1]) / S.plan.H; if (!drag.moved && Math.hypot(dx, dy) < 0.004) return; drag.moved = true; view.style.cursor = 'grabbing'; setLine(drag.s.line, { dx: +(drag.dx + dx).toFixed(4), dy: +(drag.dy + dy).toFixed(4) }, true); });
const drop = () => { if (!drag) return; const m = drag.moved; drag = null; view.style.cursor = ''; if (m) apply(); }; view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
view.addEventListener('wheel', e => { const s = hit(e); if (!s || S.playing) return; e.preventDefault(); if (!wheelT) api.remember(); setLine(s.line, { k: +J.clamp(s.k * Math.exp(-e.deltaY * 0.0012), 0.3, 3).toFixed(3) }, true); clearTimeout(wheelT); wheelT = setTimeout(() => { wheelT = 0; apply(); }, 350); }, { passive: false });
view.addEventListener('dblclick', e => { const s = hit(e); if (!s) return; api.remember(); setLine(s.line, { dx: undefined, dy: undefined, k: undefined }); });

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
