/* ============================================================
   JIZURA — After Effects CEP panel bridge
   Runs only inside the AE panel (window.__adobe_cep__). Adds "build the comp in AE",
   "use the song / markers of the selected AE layer", native save dialogs and external links.
   Talks to ../jsx/host.jsx (JZCEP.*) with evalScript; every host call returns JSON.
   ============================================================ */
(() => {
'use strict';
const CEP = window.__adobe_cep__;
if (!CEP) return;
const J = window.J, S = J.ui, UI = J.uiApi || {};
const $ = id => document.getElementById(id);
document.documentElement.classList.add('cep');

// Node.js (enabled in the manifest): cep_node in CEP 8+, or a plain require in mixed context
const nodeReq = (window.cep_node && window.cep_node.require) || (typeof window.require === 'function' ? window.require : null);
const fs = nodeReq ? nodeReq('fs') : null, os = nodeReq ? nodeReq('os') : null, pathM = nodeReq ? nodeReq('path') : null;
const NodeBuffer = (window.cep_node && window.cep_node.Buffer) || (typeof window.Buffer === 'function' ? window.Buffer : null);

const ev = code => new Promise(res => { try { CEP.evalScript(code, r => res(r)); } catch (e) { res('EvalScript error.'); } });
const parse = r => { try { const o = JSON.parse(r); return o && typeof o === 'object' ? o : { ok: false, error: String(r) }; } catch (e) { return { ok: false, error: String(r || 'no answer') }; } };
const toast = m => { try { UI.toast ? UI.toast(m) : console.log(m); } catch (e) {} };
function extRoot() {
  let p = '';
  try { p = decodeURI(CEP.getSystemPath('extension')); } catch (e) {}
  p = p.replace(/^file:\/\//, '');
  if (/^\/[A-Za-z]:/.test(p)) p = p.slice(1);      // Windows: /C:/… -> C:/…
  return p;
}

// ---------------- connection to AE ----------------
let ready = false, connecting = null, aeAudio = null;
function status(m, bad) { document.querySelectorAll('.ae-status').forEach(el => { el.textContent = m; el.classList.toggle('bad', !!bad); }); }
function connect() {
  if (ready) return Promise.resolve(true);
  if (connecting) return connecting;
  connecting = (async () => {
    status('正在連線 After Effects…（第一次需要幾秒）');
    const root = extRoot();
    if ((await ev('typeof JZCEP')) !== 'object' && root) await ev('$.evalFile(File(' + JSON.stringify(root + '/jsx/host.jsx') + '))');
    const r = parse(await ev('JZCEP.init(' + JSON.stringify(root) + ')'));
    ready = !!r.ok;
    status(ready ? `After Effects ${String(r.app || '').split('x')[0]} 已連線` : '無法連線 After Effects：' + r.error, !ready);
    connecting = null;
    return ready;
  })();
  return connecting;
}

// ---------------- build the comp ----------------
// The host builds in short steps (JZCEP.step): After Effects gets control back between them, so long songs
// no longer freeze it into "not responding", the panel shows progress, and the build can be stopped.
let building = false, cancelReq = false;
const STEP_MS = 1200;
async function buildInAE() {
  if (building) return;
  if (!(await connect())) { toast('無法連線 After Effects'); return; }
  building = true; cancelReq = false; setBusy(true);
  try {
    UI.pause && UI.pause();
    const range = UI.exportRange ? UI.exportRange() : null, R = range && UI.exportRangeLines ? UI.exportRangeLines() : null;
    const plan = J.planForAE(S.plan, S.project, range), txt = JSON.stringify(plan);
    if (!plan.cuts.length) { status('所選範圍沒有片段', true); return; }
    const useAudio = aeAudio && (!$('aeAudioIn') || $('aeAudioIn').checked);
    const aid = useAudio ? (aeAudio.id | 0) : 0;
    const light = [...document.querySelectorAll('.ae-light')].some(el => el.checked);
    const replace = [...document.querySelectorAll('.ae-replace')].some(el => el.checked);
    const what = R ? `第 ${R.from + 1}${R.to > R.from ? '–' + (R.to + 1) : ''} 行・` : '';
    status(`正在建立合成…（${what}${plan.cuts.length} 片段）`);
    await new Promise(r => setTimeout(r, 30));              // let the status paint before AE starts
    let r;
    if (fs && os && pathM) {
      const p = pathM.join(os.tmpdir(), 'jizura_plan_' + Date.now() + '.json');
      fs.writeFileSync(p, txt, 'utf8');
      r = parse(await ev('JZCEP.startFromFile(' + JSON.stringify(p) + ',' + aid + ',' + light + ',' + replace + ')'));
    } else {
      r = parse(await ev('JZCEP.startFromString(' + JSON.stringify(encodeURIComponent(txt)) + ',' + aid + ',' + light + ',' + replace + ')'));
    }
    if (r.ok && !r.done && typeof r.total === 'number') {
      // step until done; a short pause between steps lets After Effects redraw and answer the OS
      const t0 = performance.now();
      for (;;) {
        if (cancelReq) { await ev('JZCEP.cancel()'); cancelReq = false; }
        r = parse(await ev('JZCEP.step(' + STEP_MS + ')'));
        if (!r.ok || r.done) break;
        const k = r.phase === 'cuts' ? r.cuts / Math.max(1, r.total) * 0.9 : 0.9 + 0.1 * (r.eventsDone || 0) / Math.max(1, r.events || 1);
        const el = (performance.now() - t0) / 1000, left = k > 0.03 ? el / k - el : null;
        status(`正在建立合成… ${Math.round(k * 100)}%（${r.phase === 'cuts' ? `${r.cuts} / ${r.total} 片段` : '正在加入效果'}${left != null ? `・約剩 ${Math.max(1, Math.round(left))} 秒` : ''}）`);
        progress(k);
        await new Promise(res => setTimeout(res, 40));
      }
    }
    if (r.ok) {
      let m = r.cancelled ? `已中止：「${r.name}」完成到 ${r.cuts} / ${r.total} 片段` : `已建立「${r.name}」（${what}${r.cuts} 片段・${(+r.secs).toFixed(1)} 秒${r.audio ? '・含歌曲' : ''}）`;
      if (r.fallbacks > 0) m += ` / 以相近手法替換 ${r.fallbacks} 處`;
      if (r.notesTotal > 0) m += ` / 注意 ${r.notesTotal} 件`;
      if (r.missingFonts && r.missingFonts.length) m += ` / 這台電腦沒有的字型（${r.missingFonts.join('・')}）已改用相近字型。從 Google Fonts 安裝並重新啟動 AE 後就會相同`;
      if (r.fontCheck === false) m += ' / 這個 AE（2024 以前）無法確認字型是否存在，已使用指令碼面板「字型」分頁的字型（未設定時為游黑體與游明體）';
      status(m); toast(r.cancelled ? '已中止製作' : '已在 After Effects 建立合成');
      if (r.notes && r.notes.length) console.warn('JIZURA AE notes', r.notes);
    } else { status('無法建立：' + r.error, true); toast('無法建立'); }
  } catch (e) { status('無法建立：' + (e && e.message ? e.message : e), true); }
  finally { building = false; setBusy(false); progress(null); }
}
function cancelBuild() { if (building) { cancelReq = true; status('正在中止…（以已完成的片段收尾）'); } }
async function patchCutInAE() {
  if (building) return;
  if (!(await connect())) { toast('無法連線 After Effects'); return; }
  building = true; setBusy(true);
  try {
    UI.pause && UI.pause();
    const range = UI.exportRange ? UI.exportRange() : null;
    const plan = J.planForAE(S.plan, S.project, range), cuts = plan.cuts || [];
    if (!cuts.length) { status('所選範圍沒有片段', true); return; }
    if (plan.range && ((S.t || 0) < plan.range.t0 - 1e-3 || (S.t || 0) > plan.range.t1 + 1e-3)) {
      status('播放位置在輸出範圍之外', true); toast('播放位置在輸出範圍之外'); return;
    }
    const relT = (S.t || 0) - (+plan.audioOffset || 0);
    let ci = cuts.findIndex(c => relT >= c.start - 1e-4 && relT < c.end);
    if (ci < 0) { for (let i = cuts.length - 1; i >= 0; i--) if (cuts[i].start <= relT) { ci = i; break; } }
    if (ci < 0) ci = 0;
    if (!(ci >= 0 && ci < cuts.length)) { status('這個位置沒有可以更新的片段', true); return; }
    const light = [...document.querySelectorAll('.ae-light')].some(el => el.checked);
    const txt = JSON.stringify(plan);
    status(`正在更新片段 #${ci + 1}…`);
    await new Promise(r => setTimeout(r, 20));
    let r;
    if (fs && os && pathM) {
      const p = pathM.join(os.tmpdir(), 'jizura_patch_' + Date.now() + '.json');
      fs.writeFileSync(p, txt, 'utf8');
      r = parse(await ev('JZCEP.patchCutFromFile(' + JSON.stringify(p) + ',' + ci + ',' + light + ')'));
    } else {
      r = parse(await ev('JZCEP.patchCutFromString(' + JSON.stringify(encodeURIComponent(txt)) + ',' + ci + ',' + light + ')'));
    }
    if (r.ok) {
      let m = `已更新「${r.name}」的片段 #${r.cut}（${r.layer}），花費 ${(+r.secs).toFixed(1)} 秒`;
      if (r.fallbacks > 0) m += ` / 以相近手法替換 ${r.fallbacks} 處`;
      if (r.notesTotal > 0) m += ` / 注意 ${r.notesTotal} 件`;
      if (r.missingFonts && r.missingFonts.length) m += ` / 這台電腦沒有的字型（${r.missingFonts.join('・')}）已改用相近字型。從 Google Fonts 安裝並重新啟動 AE 後就會相同`;
      if (r.fontCheck === false) m += ' / 這個 AE（2024 以前）無法確認字型是否存在，已使用指令碼面板「字型」分頁的字型（未設定時為游黑體與游明體）';
      status(m); toast('已更新目前片段');
      if (r.notes && r.notes.length) console.warn('JIZURA AE notes', r.notes);
    } else {
      status('無法更新：' + r.error, true); toast(r.error || '無法更新');
    }
  } catch (e) { status('無法更新：' + (e && e.message ? e.message : e), true); }
  finally { building = false; setBusy(false); }
}
function progress(k) {
  document.querySelectorAll('.ae-prog').forEach(el => { el.hidden = k == null; const b = el.querySelector('i'); if (b) b.style.width = Math.round((k || 0) * 100) + '%'; });
}
function setBusy(b) {
  document.querySelectorAll('.ae-build,.ae-patch').forEach(el => { el.disabled = b; });
  document.querySelectorAll('.ae-cancel').forEach(el => { el.hidden = !b; });
}
async function diagnose() {
  if (!(await connect())) return;
  status('診斷中…（可能需要幾十秒）');
  await new Promise(r => setTimeout(r, 30));
  const r = parse(await ev('JZCEP.diagnose()'));
  if (!r.ok) { status(r.error, true); toast(r.error); return; }
  status(`診斷：表達式共 ${r.expressions} 個，其中錯誤 ${r.errors} 個${r.partial ? '（只檢查一部分）' : ''}` + (r.path ? ` / 報告：${r.path}` : ' / 無法儲存報告（請在 AE 偏好設定勾選「允許指令碼寫入檔案…」）'));
}

// ---------------- song / markers from the AE timeline ----------------
async function useAEAudio() {
  if (!(await connect())) return;
  const r = parse(await ev('JZCEP.selectedAudio()'));
  if (!r.ok) { toast(r.error); status(r.error, true); return; }
  if (!fs) { toast('這個面板無法直接讀取歌曲檔，請從「匯入歌曲」選擇'); return; }
  try {
    const buf = fs.readFileSync(r.path), u8 = new Uint8Array(buf.length); u8.set(buf);
    const ok = UI.loadAudioFile ? await UI.loadAudioFile(new File([u8], r.name)) : false;
    if (ok) {
      aeAudio = { id: r.id, name: r.name, start: r.start };
      document.querySelectorAll('.ae-audio-row').forEach(el => { el.hidden = false; });
      document.querySelectorAll('.ae-audio-name').forEach(el => { el.textContent = r.name; });
      toast(`已依 AE 的「${r.name}」對齊節拍`);
    } else toast('無法讀取這個歌曲檔（請使用 wav、mp3 或 m4a 等格式）');
  } catch (e) { toast('無法讀取歌曲檔：' + e.message); }
}
async function useAEMarkers() {
  if (!(await connect())) return;
  const r = parse(await ev('JZCEP.markers(' + (aeAudio ? (aeAudio.id | 0) : 0) + ')'));
  if (!r.ok) { toast(r.error); status(r.error, true); return; }
  const n = S.plan.lines.length, lt = {};
  r.times.slice(0, n).forEach((t, i) => { lt[i] = +(+t).toFixed(3); });
  S.project.timing.lineTimes = lt;
  UI.replan && UI.replan(); UI.syncUI && UI.syncUI(); UI.flushSave && UI.flushSave();
  toast(`${r.source === 'layer' ? '圖層' : '合成'}的標記 ${Object.keys(lt).length} 個已設為每行的開始時間` + (r.times.length < n ? `（其餘 ${n - r.times.length} 行自動）` : ''));
}

// ---------------- UI ----------------
function btn(id, text, cls, fn) { const b = document.createElement('button'); b.id = id; b.textContent = text; if (cls) b.className = cls; b.addEventListener('click', fn); return b; }
function inject() {
  // header: "AE用に書き出し" (JSON) -> build right here (+ single-cut live patch)
  const hb = $('btnAE');
  if (hb) {
    const nb = hb.cloneNode(true); hb.replaceWith(nb);
    nb.textContent = '在 AE 建立合成'; nb.title = '以目前的編排在 After Effects 建立合成'; nb.classList.add('ae-build');
    nb.addEventListener('click', buildInAE);
    const pb = btn('btnAEPatch', '更新目前片段', 'ghost ae-patch', patchCutInAE);
    pb.title = '只替換 After Effects 裡目前播放位置的這個片段（片段數相同時，不到 1 秒）';
    nb.after(pb);
  }
  // song & timing: take them from the AE timeline
  const tim = $('audioFile') && $('audioFile').closest('.row');
  if (tim) {
    const row = document.createElement('div'); row.className = 'row wrap ae-row';
    row.append(btn('aeAudio', 'AE 裡所選的歌曲', 'small', useAEAudio), btn('aeMarkers', '用 AE 標記對齊每行', 'small', useAEMarkers));
    row.querySelector('#aeAudio').title = '讀取 AE 裡所選的歌曲圖層並對齊節拍（建立合成時也會放入這首歌）';
    row.querySelector('#aeMarkers').title = '把所選圖層（沒有則用合成）的標記當作每行的開始時間';
    tim.after(row);
  }
  $('audioFile') && $('audioFile').addEventListener('change', () => { aeAudio = null; document.querySelectorAll('.ae-audio-row').forEach(el => { el.hidden = true; }); });
  const replaceRow = '<label class="row ae-replace-row" title="先刪除這個面板上次建立的合成與 cuts 資料夾再重做（專案面板不會累積舊合成）"><input type="checkbox" class="ae-replace"><span>覆寫上次的合成</span></label>';
  // easy mode export: AE first
  const eMP4 = $('eMP4');
  if (eMP4) {
    eMP4.classList.remove('primary');
    const box = document.createElement('div'); box.className = 'ae-box';
    box.innerHTML = '<div class="outbtns"></div><label class="row ae-audio-row" hidden><input type="checkbox" class="ae-audio-in" checked><span>把歌曲（<span class="ae-audio-name"></span>）放進合成</span></label>' + replaceRow + '<label class="row ae-light-row" title="省略色彩偏移的複本、紙張質感、光暈、顆粒與部分畫面效果，讓 After Effects 播放更順（建議長歌使用）"><input type="checkbox" class="ae-light"><span>輕量（讓 AE 播放更順）</span></label><div class="ae-prog" hidden><i></i></div><p class="note ae-status">—</p>';
    const ep = btn('eAEPatch', '只更新目前片段', 'small ae-patch', patchCutInAE);
    ep.title = '只替換 After Effects 裡目前播放位置的這個片段（片段數相同時，不到 1 秒）';
    box.querySelector('.outbtns').append(btn('eAEBuild', '在 After Effects 建立合成', 'primary ae-build', buildInAE), ep, btn('eAECancel', '中止', 'small ae-cancel', cancelBuild));
    eMP4.closest('.outbtns').before(box);
  }
  // pro mode: an After Effects block at the top of the output tab
  const pane = document.querySelector('[data-pane="out"]');
  if (pane) {
    const box = document.createElement('div'); box.className = 'ae-box';
    box.innerHTML = '<h3>After Effects</h3><div class="outbtns"></div><label class="row ae-audio-row" hidden><input id="aeAudioIn" type="checkbox" class="ae-audio-in" checked><span>把歌曲（<span class="ae-audio-name"></span>）放進合成</span></label>' + replaceRow + '<label class="row ae-light-row" title="省略色彩偏移的複本、紙張質感、光暈、顆粒與部分畫面效果，讓 After Effects 播放更順（建議長歌使用）"><input type="checkbox" class="ae-light"><span>輕量（讓 AE 播放更順）</span></label><div class="ae-prog" hidden><i></i></div><p class="note ae-status">—</p><h3>影片與圖片</h3>';
    const pp = btn('aePatch', '只更新目前片段', 'small ae-patch', patchCutInAE);
    pp.title = '只替換 After Effects 裡目前播放位置的這個片段（片段數相同時，不到 1 秒）';
    box.querySelector('.outbtns').append(btn('aeBuild', '在 AE 建立合成', 'primary ae-build', buildInAE), pp, btn('aeCancel', '中止', 'small ae-cancel', cancelBuild), btn('aeDiag', '儲存診斷報告', 'small', diagnose));
    box.querySelector('#aeDiag').title = '檢查最後建立的合成並儲存 JIZURA_report.txt（製作不順時可以附上）';
    pane.prepend(box);
    const m = $('btnMP4'); m && m.classList.remove('primary');
  }
  // keep the two "include the song" checkboxes in step
  document.querySelectorAll('.ae-cancel').forEach(el => { el.hidden = true; el.title = '停止製作（以目前完成的片段收尾）'; });
  // keep the two 軽量 and 上書き checkboxes in step (remembered in this browser)
  let lightOn = false, replaceOn = false;
  try { lightOn = localStorage.getItem('jizura.aeLight') === '1'; replaceOn = localStorage.getItem('jizura.aeReplace') === '1'; } catch (e) {}
  document.querySelectorAll('.ae-light').forEach(cb => { cb.checked = lightOn; cb.addEventListener('change', () => { document.querySelectorAll('.ae-light').forEach(o => { o.checked = cb.checked; }); try { localStorage.setItem('jizura.aeLight', cb.checked ? '1' : '0'); } catch (e) {} }); });
  document.querySelectorAll('.ae-replace').forEach(cb => { cb.checked = replaceOn; cb.addEventListener('change', () => { document.querySelectorAll('.ae-replace').forEach(o => { o.checked = cb.checked; }); try { localStorage.setItem('jizura.aeReplace', cb.checked ? '1' : '0'); } catch (e) {} }); });
  document.querySelectorAll('.ae-audio-in').forEach(cb => cb.addEventListener('change', () => { document.querySelectorAll('.ae-audio-in').forEach(o => { o.checked = cb.checked; }); }));
  const style = document.createElement('style');
  style.textContent = '.ae-row{margin-top:8px;gap:6px}.ae-box{margin-bottom:12px}.ae-box h3{margin:0 0 8px}.ae-status{margin-top:8px}.ae-status.bad{color:#ff8a80;border-left-color:#ff8a80}.ae-prog{height:4px;background:rgba(255,255,255,.12);border-radius:2px;margin-top:8px;overflow:hidden}.ae-prog i{display:block;height:100%;width:0;background:var(--accent,#7cf);transition:width .3s}';
  document.head.appendChild(style);
}

// ---------------- native save dialog + external links ----------------
const origSave = J.saveFile;
J.saveFile = async (filename, data) => {
  const cfs = window.cep && window.cep.fs;
  if (!cfs || typeof cfs.showSaveDialogEx !== 'function' || !fs) return origSave(filename, data);
  let res;
  try { res = cfs.showSaveDialogEx('儲存', '', [filename.split('.').pop()], filename); } catch (e) { return origSave(filename, data); }
  const p = res && res.data;
  if (!p) return 'declined';
  const blob = data instanceof Blob ? data : new Blob([data]);
  const u8 = new Uint8Array(await blob.arrayBuffer());
  fs.writeFileSync(p, NodeBuffer ? NodeBuffer.from(u8) : u8);
  toast('已儲存：' + p);
  return 'saved';
};
document.addEventListener('click', e => {
  const a = e.target && e.target.closest ? e.target.closest('a[href^="http"]') : null;
  if (!a) return;
  e.preventDefault();
  try { window.cep.util.openURLInDefaultBrowser(a.href); } catch (err) {}
}, true);

// the app binds its own buttons on DOMContentLoaded — add ours after that
const start = () => { inject(); connect(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0)); else setTimeout(start, 0);
J.cep = { connect, buildInAE, patchCutInAE, cancelBuild, useAEAudio, useAEMarkers, diagnose, ev };
})();
