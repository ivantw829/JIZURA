/* ============================================================
   JIZURA — 圖片與影片圖層的素材

   Chrome 放不出來的透明 MOV（ProRes 422 / 4444、PNG、Animation）在這裡自己解碼：
   拆 MOV 容器 → 逐格解碼 → 帶透明度的畫面。解碼在 Worker 進行，不會卡住操作。
   其他影片（MP4、WebM…）交給瀏覽器的 <video>。
   素材只存在這個瀏覽器（IndexedDB），不會上傳。
   ============================================================ */
(() => {
'use strict';
const REG = new Map();                       // id → 素材
J.mediaGet = id => REG.get(id) || null;
J.mediaAll = () => REG;

/* ---------------- 解碼器（整段會放進 Worker，不能用到外面的東西） ---------------- */
const CODEC = function () {
  const SCAN = [0, 1, 8, 9, 2, 3, 10, 11, 16, 17, 24, 25, 18, 19, 26, 27, 4, 5, 12, 20, 13, 6, 7, 14, 21, 28, 29, 22, 15, 23, 30, 31, 32, 33, 40, 48, 41, 34, 35, 42, 49, 56, 57, 50, 43, 36, 37, 44, 51, 58, 59, 52, 45, 38, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
  const DC = [0x04, 0x28, 0x28, 0x4D, 0x4D, 0x70, 0x70], RUN = [6, 6, 5, 5, 4, 0x29, 0x29, 0x29, 0x29, 0x28, 0x28, 0x28, 0x28, 0x28, 0x28, 0x4C], LEV = [4, 10, 5, 6, 4, 0x28, 0x28, 0x28, 0x28, 0x4C];
  class Bits {
    constructor(u, a, b) { this.u = u; this.p = a * 8; this.end = b * 8; }
    show() { const u = this.u, i = this.p >> 3, s = this.p & 7, hi = ((u[i] << 24) | (u[i + 1] << 16) | (u[i + 2] << 8) | u[i + 3]) >>> 0; return s ? ((hi << s) | (u[i + 4] >> (8 - s))) >>> 0 : hi; }   // 接下來 32 位元
    get(n) { if (!n) return 0; const v = this.show() >>> (32 - n); this.p += n; return v; }
    code(cb) {
      const rice = cb >> 5, exp = (cb >> 2) & 7, sw = cb & 3, b = this.show(), q = Math.clz32(b);
      if (q > sw) { const n = exp - sw + (q << 1); if (n > 32 || n < 1) throw new Error('bits'); const v = b >>> (32 - n); this.p += n; return v - (1 << exp) + ((sw + 1) << rice); }
      if (rice) { this.p += q + 1; return (q << rice) + this.get(rice); }
      this.p += q + 1; return q;
    }
  }
  const C = []; for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) C.push((u ? 1 : Math.SQRT1_2) * Math.cos((2 * x + 1) * u * Math.PI / 16) / 2);
  const T = new Float32Array(64);
  const [c1, c2, c3, c4, c5, c6, c7] = [1, 2, 3, 4, 5, 6, 7].map(k => Math.cos(k * Math.PI / 16) / 2);
  function idct1(s, o, st, d, p, dt) {
    const a0 = s[o], a1 = s[o + st], a2 = s[o + 2 * st], a3 = s[o + 3 * st], a4 = s[o + 4 * st], a5 = s[o + 5 * st], a6 = s[o + 6 * st], a7 = s[o + 7 * st];
    const e0 = (a0 + a4) * c4, e1 = (a0 - a4) * c4, e2 = a2 * c2 + a6 * c6, e3 = a2 * c6 - a6 * c2, A = e0 + e2, D = e0 - e2, B = e1 + e3, Q = e1 - e3;
    const o0 = a1 * c1 + a3 * c3 + a5 * c5 + a7 * c7, o1 = a1 * c3 - a3 * c7 - a5 * c1 - a7 * c5, o2 = a1 * c5 - a3 * c1 + a5 * c7 + a7 * c3, o3 = a1 * c7 - a3 * c5 + a5 * c3 - a7 * c1;
    d[p] = A + o0; d[p + 7 * dt] = A - o0; d[p + dt] = B + o1; d[p + 6 * dt] = B - o1; d[p + 2 * dt] = Q + o2; d[p + 5 * dt] = Q - o2; d[p + 3 * dt] = D + o3; d[p + 4 * dt] = D - o3;
  }
  /* half：只取低頻，直接得到一半大小的畫面（預覽用，快很多） */
  const H4 = []; for (let u = 0; u < 4; u++) for (let x = 0; x < 4; x++) H4.push((u ? 1 : Math.SQRT1_2) * Math.cos((2 * x + 1) * u * Math.PI / 8) * Math.SQRT1_2);
  function put(co, o, q, out, p, w, half) {
    const F = T, S = put.s || (put.s = new Float32Array(64));
    if (half) {
      let ac = false; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) { const c = co[o + v * 8 + u]; S[v * 4 + u] = c * q[v * 8 + u]; if (c && (u || v)) ac = true; }
      if (!ac) { const d = S[0] / 8; for (let y = 0; y < 4; y++) { const r = p + y * w; out[r] = out[r + 1] = out[r + 2] = out[r + 3] = d; } return; }
      for (let v = 0; v < 4; v++) for (let x = 0; x < 4; x++) F[v * 4 + x] = S[v * 4] * H4[x] + S[v * 4 + 1] * H4[4 + x] + S[v * 4 + 2] * H4[8 + x] + S[v * 4 + 3] * H4[12 + x];
      for (let y = 0; y < 4; y++) { const r = p + y * w; for (let x = 0; x < 4; x++) out[r + x] = (F[x] * H4[y] + F[4 + x] * H4[4 + y] + F[8 + x] * H4[8 + y] + F[12 + x] * H4[12 + y]) / 2; }
      return;
    }
    let ac = false; for (let i = 0; i < 64; i++) { const c = co[o + i]; S[i] = c * q[i]; if (c && i) ac = true; }
    if (!ac) { const d = S[0] / 8; for (let y = 0; y < 8; y++) out.fill(d, p + y * w, p + y * w + 8); return; }
    for (let v = 0; v < 8; v++) idct1(S, v * 8, 1, F, v * 8, 1);
    for (let x = 0; x < 8; x++) idct1(F, x, 8, out, p + x, w);
  }
  function coeffs(u, a, b, n, out) {
    const g = new Bits(u, a, b), lg = 31 - Math.clz32(n); out.fill(0, 0, n * 64);
    let c = g.code(0xB8), dc = (c >> 1) ^ -(c & 1), code = 5, sign = 0; out[0] = dc;
    for (let i = 1; i < n; i++) { code = g.code(DC[code < 6 ? code : 6]); if (code) sign ^= -(code & 1); else sign = 0; dc += (((code + 1) >> 1) ^ sign) - sign; out[i * 64] = dc; }
    let run = 4, lev = 2; const max = 64 << lg, mask = n - 1;
    for (let pos = mask; ;) {
      const left = g.end - g.p; if (left <= 0 || (left < 32 && !(g.show() >>> (32 - left)))) break;
      run = g.code(RUN[run < 15 ? run : 15]); pos += run + 1; if (pos >= max) break;
      lev = g.code(LEV[lev < 9 ? lev : 9]) + 1; const s = g.get(1);
      out[((pos & mask) << 6) + SCAN[pos >> lg]] = s ? -lev : lev;
    }
  }
  function alphaPlane(u, a, b, bits, w, n, out, p, W, half, rows) {
    const g = new Bits(u, a, b), mask = (1 << bits) - 1, sh = bits - 8, total = w * 16; let v = mask, i = 0;
    const set = k => { const y = (i / w) | 0, x = i - y * w; if (half) { if (!(x & 1) && !(y & 1) && (y >> 1) < rows) out[p + (y >> 1) * W + (x >> 1)] = k; } else if (y < rows) out[p + y * W + x] = k; i++; };
    while (i < total) {
      do {
        let d; if (g.get(1)) d = g.get(bits); else { d = g.get(bits === 16 ? 7 : 4); const s = d & 1; d = (d + 2) >> 1; if (s) d = -d; }
        v = (v + d) & mask; set(v >> sh); if (i >= total) return;
      } while (g.p < g.end && g.get(1));
      let r = g.get(4); if (!r) r = g.get(11); const k = v >> sh; if (g.p > g.end + 64) r = total - i; while (r-- > 0 && i < total) set(k);
    }
  }
  function prores(u, half) {
    const dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let o = 4; if (dv.getUint32(o) !== 0x69637066) throw new Error('icpf'); o += 4;
    const hs = dv.getUint16(o), w = dv.getUint16(o + 8), h = dv.getUint16(o + 10), fl = u[o + 12], c444 = (fl >> 6) === 3, il = (fl >> 2) & 3, mtx = u[o + 16], at = u[o + 17] & 15, qf = u[o + 19];
    if (il) throw new Error('interlaced');
    const qy = new Float32Array(64).fill(4), qc = new Float32Array(64).fill(4); let qo = o + 20; if (qf & 2) { for (let i = 0; i < 64; i++) qy[i] = u[qo + i]; qo += 64; } if (qf & 1) for (let i = 0; i < 64; i++) qc[i] = u[qo + i]; else if (qf & 2) qc.set(qy);
    o += hs;
    const B = half ? 4 : 8, mw = (w + 15) >> 4, mh = (h + 15) >> 4, W = mw * 2 * B, Hh = mh * 2 * B, CW = c444 ? W : W / 2;
    const Y = new Float32Array(W * Hh), U = new Float32Array(CW * Hh), V = new Float32Array(CW * Hh), A = at ? new Uint8Array(W * Hh).fill(255) : null;
    const ph = u[o] >> 3, ns = dv.getUint16(o + 5), lw = u[o + 7] >> 4; let ix = o + ph, d = ix + ns * 2, mx = 0, my = 0, cnt = 1 << lw;
    const co = new Int32Array(64 * 4 * 16), q1 = new Float32Array(64), q2 = new Float32Array(64);
    for (let s = 0; s < ns && my < mh; s++) {
      const size = dv.getUint16(ix); ix += 2; while (mw - mx < cnt) cnt >>= 1;
      const e = Math.min(d + size, u.length), sh = u[d] >> 3; let q = u[d + 1]; q = q > 128 ? (q - 96) << 2 : q;
      const ys = dv.getUint16(d + 2), us = dv.getUint16(d + 4), vs = sh > 7 ? dv.getUint16(d + 6) : size - ys - us - sh, p0 = d + sh;
      for (let i = 0; i < 64; i++) { q1[i] = qy[i] * q / 8; q2[i] = qc[i] * q / 8; }
      try {
        coeffs(u, p0, p0 + ys, cnt * 4, co);
        for (let m = 0; m < cnt; m++) for (let b = 0; b < 4; b++) put(co, (m * 4 + b) * 64, q1, Y, (my * 2 + (b >> 1)) * B * W + ((mx + m) * 2 + (b & 1)) * B, W, half);
        const nc = c444 ? 4 : 2;
        for (const [P, a, n] of [[U, p0 + ys, us], [V, p0 + ys + us, vs]]) {
          coeffs(u, a, a + n, cnt * nc, co);
          for (let m = 0; m < cnt; m++) for (let b = 0; b < nc; b++) put(co, (m * nc + b) * 64, q2, P, (my * 2 + (b & 1)) * B * CW + ((mx + m) * (nc / 2) + (b >> 1)) * B, CW, half);
        }
        if (A) { const a = p0 + ys + us + vs; if (a < e) alphaPlane(u, a, e, at === 1 ? 8 : 16, cnt * 16, 0, A, my * 2 * B * W + mx * 2 * B, W, half, 2 * B); }
      } catch (err) { /* 壞掉的一小塊，略過 */ }
      d = e; mx += cnt; if (mx >= mw) { mx = 0; my++; cnt = 1 << lw; }
    }
    // IDCT 的輸出範圍是 -256…256 → 8 位元影像電平
    const ow = half ? w >> 1 : w, oh = half ? h >> 1 : h, out = new Uint8ClampedArray(ow * oh * 4), k601 = mtx === 6 || mtx === 5, k2020 = mtx === 9;
    const kr = k601 ? 0.299 : k2020 ? 0.2627 : 0.2126, kb = k601 ? 0.114 : k2020 ? 0.0593 : 0.0722, kg = 1 - kr - kb, ys = 255 / 219, cs = 255 / 224, rv = 2 * (1 - kr) * cs, bu = 2 * (1 - kb) * cs, gu = -bu * kb / kg, gv = -rv * kr / kg;
    for (let y = 0, p = 0; y < oh; y++) for (let x = 0, r = y * W, c = y * CW; x < ow; x++, p += 4) {
      const L = (Y[r + x] / 2 + 128 - 16) * ys, ci = c + (c444 ? x : x >> 1), cu = U[ci] / 2, cv = V[ci] / 2;
      out[p] = L + rv * cv; out[p + 1] = L + gu * cu + gv * cv; out[p + 2] = L + bu * cu; out[p + 3] = A ? A[r + x] : 255;
    }
    return { w: ow, h: oh, data: out };
  }
  /* QuickTime Animation（RLE）：從上一格接著畫 */
  function rle(u, st, w, h, depth) {
    const bpp = depth === 32 ? 4 : 3; if (!st.px || st.px.length !== w * h * 4) st.px = new Uint8ClampedArray(w * h * 4);
    const o = st.px; if (u.length < 8) return; const dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let p = 4, y = 0, n = h; const hd = dv.getUint16(p); p += 2;
    if (hd & 8) { y = dv.getUint16(p); n = dv.getUint16(p + 4); p += 8; }
    const px = (q, s) => { if (bpp === 4) { o[q + 3] = u[s]; o[q] = u[s + 1]; o[q + 1] = u[s + 2]; o[q + 2] = u[s + 3]; } else { o[q] = u[s]; o[q + 1] = u[s + 1]; o[q + 2] = u[s + 2]; o[q + 3] = 255; } };
    for (; n > 0 && y < h && p < u.length; n--, y++) {
      let q = (y * w + u[p++] - 1) * 4;
      for (;;) {
        if (p >= u.length) return; const c = (u[p++] << 24) >> 24; if (c === -1) break;
        if (c === 0) { q += (u[p++] - 1) * 4; continue; }
        if (c < 0) { for (let i = -c; i > 0; i--, q += 4) px(q, p); p += bpp; } else for (let i = c; i > 0; i--, q += 4, p += bpp) px(q, p);
      }
    }
  }
  return { prores, rle };
};

/* ---------------- MOV 容器 ---------------- */
const four = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
async function movTrack(file) {
  let p = 0, moov = null;
  for (let g = 0; g < 200 && p + 8 <= file.size; g++) {
    const d = new DataView(await file.slice(p, p + 16).arrayBuffer()); let n = d.getUint32(0); const ty = four(d, 4);
    if (n === 1) n = d.getUint32(8) * 4294967296 + d.getUint32(12); else if (n === 0) n = file.size - p;
    if (!/^[\w ©-]{4}$/.test(ty) || n < 8) return null;
    if (ty === 'moov') { moov = await file.slice(p, p + n).arrayBuffer(); break; }
    p += n;
  }
  if (!moov) return null;
  const D = new DataView(moov);
  const kids = (a, b) => { const r = []; while (a + 8 <= b) { const n = D.getUint32(a); if (n < 8 || a + n > b) break; r.push({ t: four(D, a + 4), a: a + 8, b: a + n }); a += n; } return r; };
  const find = (box, ...path) => { let b = box; for (const t of path) { b = b && kids(b.a, b.b).find(x => x.t === t); } return b; };
  let audio = false, out = null;
  for (const tr of kids(8, moov.byteLength).filter(b => b.t === 'trak')) {
    const h = find(tr, 'mdia', 'hdlr'), ty = h && four(D, h.a + 8); if (ty === 'soun') audio = true; if (ty !== 'vide' || out) continue;
    const md = find(tr, 'mdia', 'mdhd'), v = D.getUint8(md.a), ts = D.getUint32(md.a + (v ? 20 : 12)), st = find(tr, 'mdia', 'minf', 'stbl'), sd = find(st, 'stsd').a + 8;
    const codec = four(D, sd + 4), w = D.getUint16(sd + 32), hh = D.getUint16(sd + 34), depth = D.getUint16(sd + 82) & 0x1f || 32;
    const tb = k => { const b = find(st, k); return b ? b.a + 4 : 0; };
    const dts = [], tt = tb('stts'); let t = 0; for (let i = 0, n = D.getUint32(tt); i < n; i++) { const c = D.getUint32(tt + 4 + i * 8), dl = D.getUint32(tt + 8 + i * 8); for (let k = 0; k < c; k++) { dts.push(t / ts); t += dl; } }
    const sz = tb('stsz'), one = D.getUint32(sz), N = D.getUint32(sz + 4), size = i => one || D.getUint32(sz + 8 + i * 4), c64 = find(st, 'co64'), co = c64 ? c64.a + 4 : tb('stco'), nc = D.getUint32(co), off = i => (c64 ? D.getUint32(co + 4 + i * 8) * 4294967296 + D.getUint32(co + 8 + i * 8) : D.getUint32(co + 4 + i * 4));
    const sc = tb('stsc'), ns = D.getUint32(sc), S = []; let i = 0;
    for (let k = 0; k < ns; k++) { const a = D.getUint32(sc + 4 + k * 12), per = D.getUint32(sc + 8 + k * 12), z = k + 1 < ns ? D.getUint32(sc + 16 + k * 12) : nc + 1; for (let c = a; c < z && i < N; c++) { let o = off(c - 1); for (let q = 0; q < per && i < N; q++, i++) { S.push([o, size(i)]); o += size(i); } } }
    const ss = tb('stss'), key = ss ? new Set(Array.from({ length: D.getUint32(ss) }, (_, k) => D.getUint32(ss + 4 + k * 4) - 1)) : null;
    out = { codec, w, h: hh, depth, dur: t / ts, dts, S, key };
  }
  return out ? Object.assign(out, { audio }) : null;
}
const OWN = c => (/^ap(4h|4x|cn|ch|cs|co)$/.test(c) ? 'prores' : c === 'png ' ? 'png' : c === 'rle ' ? 'rle' : null);
J.movTrack = movTrack;

/* ---------------- Worker ---------------- */
let POOL = null;
function pool() {
  if (POOL) return POOL;
  const src = `'use strict';const K=(${CODEC})();onmessage=e=>{const{n,buf,half}=e.data;try{const r=K.prores(new Uint8Array(buf),half);postMessage({n,w:r.w,h:r.h,data:r.data.buffer},[r.data.buffer])}catch(x){postMessage({n,err:String(x&&x.message||x)})}};`;
  const W = []; let n = 0; const wait = new Map();
  try { const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); for (let i = 0; i < Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); i++) { const w = new Worker(u); w.busy = 0; w.onmessage = e => { w.busy--; const f = wait.get(e.data.n); wait.delete(e.data.n); if (f) (e.data.err ? f[1](new Error(e.data.err)) : f[0](e.data)); }; W.push(w); } } catch (e) { /* 沒有 Worker 就在這裡解 */ }
  const local = W.length ? null : CODEC();
  return (POOL = { run(buf, half) { if (local) { const r = local.prores(new Uint8Array(buf), half); return Promise.resolve({ w: r.w, h: r.h, data: r.data.buffer }); } return new Promise((a, b) => { const w = W.reduce((x, y) => (y.busy < x.busy ? y : x)); w.busy++; n++; wait.set(n, [a, b]); w.postMessage({ n, buf, half }, [buf]); }); } });
}
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const toCanvas = r => { const c = canvasOf(r.w, r.h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data), r.w, r.h), 0, 0); return c; };

/* 自己解碼的影片。draw() 立刻回傳手上最接近的一格，並在背景準備；prepare() 會等到那一格真的好了（輸出用） */
class OwnVideo {
  constructor(file, T) { Object.assign(this, { file, T, w: T.w, h: T.h, dur: T.dur, kind: 'video', way: OWN(T.codec), cache: new Map(), job: new Map(), last: null, full: false, seq: Promise.resolve(), rl: { at: -1 } }); this.cap = Math.max(12, Math.min(150, Math.round(260e6 / (this.w * this.h)))); }
  idx(t) { const d = this.T.dts; let a = 0, b = d.length - 1, r = 0; while (a <= b) { const m = (a + b) >> 1; if (d[m] <= t + 1e-4) { r = m; a = m + 1; } else b = m - 1; } return r; }
  async bytes(i) { const [o, n] = this.T.S[i]; return this.file.slice(o, o + n).arrayBuffer(); }
  async decode(i, half) {
    if (this.way === 'prores') return toCanvas(await pool().run(await this.bytes(i), half));
    if (this.way === 'png') { const b = await createImageBitmap(new Blob([await this.bytes(i)], { type: 'image/png' })), c = canvasOf(b.width, b.height); c.getContext('2d').drawImage(b, 0, 0); b.close(); return c; }
    return (this.seq = this.seq.catch(() => {}).then(async () => {       // RLE 要照順序
      const R = this.rl, K = this.T.key; let a = i; if (K) while (a > 0 && !K.has(a)) a--; if (R.at >= a && R.at < i) a = R.at + 1; else if (R.at === i) a = i + 1; else R.px = null;
      this.dec = this.dec || CODEC(); for (let q = a; q <= i; q++) this.dec.rle(new Uint8Array(await this.bytes(q)), R, this.w, this.h, this.T.depth); R.at = i;
      return toCanvas({ w: this.w, h: this.h, data: R.px.slice().buffer });
    }));
  }
  want(i, half) {
    const k = i + (half ? 'h' : ''); if (this.cache.has(k)) return Promise.resolve(this.cache.get(k)); if (this.job.has(k)) return this.job.get(k);
    const p = this.decode(i, half).then(c => { this.cache.set(k, c); if (this.cache.size > this.cap) this.cache.delete(this.cache.keys().next().value); this.job.delete(k); if (J.mediaReady) J.mediaReady(); return c; }, e => { this.job.delete(k); this.err = e; throw e; });
    this.job.set(k, p); p.catch(() => {}); return p;
  }
  draw(t) {
    const i = this.idx(t), n = this.T.S.length, small = !this.full && this.way === 'prores' && this.h > 600, c = this.cache.get(String(i)) || (small && this.cache.get(i + 'h')); if (c) this.last = c;
    if (!this.full) { if (this.job.size < 4) { if (!c) this.want(i, small); for (let q = 1; q < 4 && this.job.size < 4; q++) this.want((i + q) % n, small); } }
    return c || this.last;
  }
  async prepare(t) { this.full = true; this.last = await this.want(this.idx(t), false); }
  done() { this.full = false; }
  free() { this.cache.clear(); }
}
/* 瀏覽器放得出來的影片 */
class TagVideo {
  constructor(v, url) { Object.assign(this, { v, url, w: v.videoWidth, h: v.videoHeight, dur: v.duration || 0, kind: 'video' }); v.addEventListener('seeked', () => { if (J.mediaReady) J.mediaReady(); }); }
  draw(t) {
    const v = this.v, S = J.ui; if (!this.full) { const go = S && S.playing && !S.exporting; if (go) { if (Math.abs(v.currentTime - t) > 0.25) v.currentTime = t; if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } } else { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - t) > 0.02 && !v.seeking) v.currentTime = Math.min(t, Math.max(0, this.dur - 0.01)); } }
    return v.readyState >= 2 ? v : null;
  }
  async prepare(t) {
    this.full = true; const v = this.v; if (!v.paused) v.pause(); t = Math.min(t + 0.0005, Math.max(0, this.dur - 0.01)); if (Math.abs(v.currentTime - t) < 0.0004 && v.readyState >= 2) return;
    await new Promise(r => { const f = () => { clearTimeout(z); v.removeEventListener('seeked', f); r(); }, z = setTimeout(f, 4000); v.addEventListener('seeked', f); v.currentTime = t; });
  }
  done() { this.full = false; }
  free() { try { this.v.pause(); this.v.removeAttribute('src'); this.v.load(); } catch (e) {} URL.revokeObjectURL(this.url); }
}
const still = img => ({ kind: 'image', w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, dur: 0, draw: () => img, prepare: async () => {}, done() {}, free() {} });

const isVideo = f => /^video\//i.test(f.type || '') || /\.(mp4|webm|mov|m4v|qt|mkv)$/i.test(f.name || '');
J.isMediaFile = f => isVideo(f) || /^image\//i.test(f.type || '') || /\.(png|webp|jpe?g|avif|gif|svg)$/i.test(f.name || '');
const loadTag = file => new Promise((res, rej) => {
  const v = document.createElement('video'), url = URL.createObjectURL(file); let ok = false; v.muted = true; v.playsInline = true; v.preload = 'auto';
  const bad = () => { if (!ok) { ok = true; URL.revokeObjectURL(url); rej(new Error('no-video')); } };
  v.addEventListener('loadeddata', () => { if (ok) return; if (!(v.videoWidth > 0)) return bad(); ok = true; res(new TagVideo(v, url)); }); v.addEventListener('error', bad); setTimeout(bad, 12000); v.src = url; v.load();
});
/* 讀一個檔案。讀不到畫面時，錯誤訊息會說清楚原因與改法 */
J.mediaLoad = async (id, file) => {
  let m;
  if (isVideo(file)) {
    let T = null; try { T = await movTrack(file); } catch (e) { T = null; }
    if (T && OWN(T.codec) && T.S.length) { m = new OwnVideo(file, T); try { await m.want(0, m.way === 'prores' && m.h > 600); } catch (e) { throw new Error(/interlaced/.test(e.message) ? '這個 MOV 是交錯掃描，請改用逐行（Progressive）重新匯出' : '這個 MOV 的內容讀不出來，檔案可能不完整'); } }
    else try { m = await loadTag(file); } catch (e) { throw new Error(T ? (/^(hvc1|hev1|dvh1)$/.test(T.codec) ? '這個瀏覽器不能播放 HEVC（H.265）影片。請用 ProRes 4444 或 WebM 重新匯出，就能保留透明' : `這個瀏覽器不能播放「${T.codec.trim()}」編碼的影片。請改用 ProRes 4444、PNG 編碼的 MOV，或 WebM、MP4`) : '讀不到這個影片的畫面。請改用 MOV（ProRes 4444）、WebM 或 MP4'); }
    m.audio = T ? T.audio : null; m.codec = T ? T.codec : '';
  } else {
    const url = URL.createObjectURL(file), img = new Image();
    await new Promise((a, b) => { img.onload = a; img.onerror = () => b(new Error('無法讀取這張圖片')); img.src = url; });
    if (!img.naturalWidth) { img.width = 1000; img.height = 1000; } m = still(img);
  }
  m.id = id; m.name = file.name || ''; m.file = file; const old = REG.get(id); if (old) old.free(); REG.set(id, m); return m;
};
J.mediaTime = (i, t, M) => { let u = Math.max(0, t - i.t0) + (i.off || 0); if (M.dur > 0) u = i.loop !== false ? u % M.dur : Math.min(u, M.dur - 1e-3); return u; };
/* 輸出：等這一格用到的素材都準備好 */
J.mediaPrepare = async (plan, t) => { const L = plan.layers; if (!L) return; await Promise.all(Object.values(L.items).filter(i => i.type === 'media' && !i.hide && t >= i.t0 - 1e-6 && t < i.t1).map(i => { const M = REG.get(i.media); return M && M.prepare(J.mediaTime(i, t, M)); })); };
J.mediaDone = () => { for (const m of REG.values()) m.done(); };
J.mediaMissing = plan => (plan.layers ? Object.values(plan.layers.items).filter(i => i.type === 'media' && !i.hide && !REG.has(i.media)) : []);

/* ---------------- 透明 MOV（PNG 編碼）寫檔 ---------------- */
J.MovWriter = class {
  constructor(w, h, fps) { Object.assign(this, { w, h, fps, parts: [], size: [], total: 0 }); }
  add(blob) { this.parts.push(blob); this.size.push(blob.size); this.total += blob.size; }
  finish(audio) {
    const u32 = v => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0); return b; }, u16 = v => new Uint8Array([v >> 8 & 255, v & 255]), str = s => Uint8Array.from(s, c => c.charCodeAt(0)), z = n => new Uint8Array(n);
    const cat = a => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; }, box = (t, ...a) => { const b = cat(a); return cat([u32(b.length + 8), str(t), b]); };
    const N = this.size.length, sc = 600 * this.fps, D = 600, dur = N * D, HEAD = 20 + 16, mtx = cat([1 << 16, 0, 0, 0, 1 << 16, 0, 0, 0, 1 << 30].map(u32)), pstr = (s, n) => { const b = z(n); b[0] = s.length; b.set(str(s), 1); return b; };
    const off64 = v => cat([u32(Math.floor(v / 4294967296)), u32(v % 4294967296)]); let p = HEAD; const offs = this.size.map(s => { const o = p; p += s; return off64(o); });
    const ftyp = box('ftyp', str('qt  '), u32(0x200), str('qt  ')), dref = box('dinf', box('dref', u32(0), u32(1), box('alis', u32(1))));
    const trak = (id, vol, w, h, len, mdia) => box('trak', box('tkhd', u32(7), u32(0), u32(0), u32(id), u32(0), u32(len), z(8), u16(0), u16(id - 1), u16(vol), u16(0), mtx, u32(w * 65536), u32(h * 65536)), mdia);
    const hdlr = (a, b, n) => box('hdlr', u32(0), str(a), str(b), z(12), pstr(n, n.length + 1));
    const V = trak(1, 0, this.w, this.h, dur, box('mdia', box('mdhd', u32(0), u32(0), u32(0), u32(sc), u32(dur), u16(0x7fff), u16(0)), hdlr('mhlr', 'vide', 'Video'), box('minf', box('vmhd', u32(1), u16(0x100), z(6)), hdlr('dhlr', 'alis', 'Data'), dref, box('stbl',
      box('stsd', u32(0), u32(1), box('png ', z(6), u16(1), u16(0), u16(0), str('JZRA'), u32(0), u32(1023), u16(this.w), u16(this.h), u32(72 << 16), u32(72 << 16), u32(0), u16(1), pstr('PNG', 32), u16(32), u16(0xffff))),
      box('stts', u32(0), u32(1), u32(N), u32(D)), box('stsc', u32(0), u32(1), u32(1), u32(1), u32(1)), box('stsz', u32(0), u32(0), u32(N), ...this.size.map(u32)), box('co64', u32(0), u32(N), ...offs)))));
    const tr = [V]; let pcm = null;
    if (audio) {
      const n = audio.length, ch = audio.numberOfChannels, sr = audio.sampleRate; pcm = new Int16Array(n * ch); for (let c = 0; c < ch; c++) { const d = audio.getChannelData(c); for (let i = 0; i < n; i++) pcm[i * ch + c] = Math.max(-1, Math.min(1, d[i])) * 32767; }
      tr.push(trak(2, 0x100, 0, 0, Math.round(n / sr * sc), box('mdia', box('mdhd', u32(0), u32(0), u32(0), u32(sr), u32(n), u16(0x7fff), u16(0)), hdlr('mhlr', 'soun', 'Sound'), box('minf', box('smhd', u32(0), u32(0)), hdlr('dhlr', 'alis', 'Data'), dref, box('stbl',
        box('stsd', u32(0), u32(1), box('sowt', z(6), u16(1), z(8), u16(ch), u16(16), u16(0), u16(0), u32(sr * 65536))), box('stts', u32(0), u32(1), u32(n), u32(1)), box('stsc', u32(0), u32(1), u32(1), u32(n), u32(1)), box('stsz', u32(0), u32(ch * 2), u32(n)), box('co64', u32(0), u32(1), off64(HEAD + this.total)))))));
    }
    const moov = box('moov', box('mvhd', u32(0), u32(0), u32(0), u32(sc), u32(dur), u32(65536), u16(0x100), z(10), mtx, z(24), u32(tr.length + 1)), ...tr), all = this.total + (pcm ? pcm.byteLength : 0);
    return new Blob([ftyp, u32(1), str('mdat'), off64(all + 16), ...this.parts, ...(pcm ? [pcm.buffer] : []), moov], { type: 'video/quicktime' });
  }
};
})();
