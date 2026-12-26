/* JIZURA pack: star — 星夜: long four-pointed stars, heavy mincho, phrases that move in one piece and settle without overshoot */
(() => {
'use strict';
const E = J.E, P = 'star', clamp = J.clamp;
/* part names per edition (the shared label scripts only know the upstream parts) */
const LG = typeof document !== 'undefined' && document.documentElement ? document.documentElement.lang || 'ja' : 'ja';
const N = (ja, en, hant, hans) => { const n = /^zh-Hant/i.test(LG) ? hant : /^zh/i.test(LG) ? hans || hant : /^ja/i.test(LG) ? ja : en; return { name: n, en: n }; };
const reg = (g, k, nm, def) => J.register(g, k, Object.assign(N(...nm), { set: P }, def), P);
const ALL = ['graphic', 'emotional', 'calm', 'editorial', 'pop'];
const glide = u => 1 - Math.exp(-7 * u) * (1 - u);            // fast, then settles; exactly 1 at u = 1

/* ---------------- the star ---------------- */
/* arms: a (x), b (y); c = how full the waist is; k = lean of the vertical arm */
function starPath(ctx, x, y, a, b, c = 0.07, k = 0, ccw = false) {
  const m = Math.min(a, b) * c, V = [[k * b, -b], [a, 0], [-k * b, b], [-a, 0]], Q = [[m, -m], [m, m], [-m, m], [-m, -m]];
  ctx.moveTo(x + V[0][0], y + V[0][1]);
  if (!ccw) for (let i = 0; i < 4; i++) { const v = V[(i + 1) % 4]; ctx.quadraticCurveTo(x + Q[i][0], y + Q[i][1], x + v[0], y + v[1]); }
  else for (let i = 3; i >= 0; i--) { const v = V[i]; ctx.quadraticCurveTo(x + Q[i][0], y + Q[i][1], x + v[0], y + v[1]); }
  ctx.closePath();
}
function star(env, x, y, a, b, col, al = 1, c, k) { if (env.pass !== 'main' || al <= 0.003) return; const X = env.ctx; X.save(); X.globalAlpha *= al; X.fillStyle = col; X.beginPath(); starPath(X, x, y, a, b, c, k); X.fill(); X.restore(); }
J.starPath = starPath;
const show = (env, d = 0.25) => clamp(env.lt / d) * (1 - E.inCubic(env.pOut));

/* ---------------- backgrounds ---------------- */
const bgIn = env => clamp((env.lt + 0.0001) / 0.12);
reg('bg', 'stCorner', ['片星', 'Corner Star', '側邊長星', '侧边长星'], { tags: ALL, w: 1.4, subtle: true,
  plan: rng => ({ r: rng.chance(0.5), lo: rng.chance(0.3), c: rng.chance(0.5), k: rng.range(-0.12, 0.12) }),
  draw(env, q) { const { W, H, sc } = env, u = Math.min(W, H); star(env, W * (q.r ? 0.86 : 0.14), H * (q.lo ? 0.78 : 0.24), u * 1.0, u * 1.25, J.mix(sc.bg, q.c ? sc.accent : sc.accent2, 0.62), bgIn(env), 0.2, q.k); } });
reg('bg', 'stPair', ['二つ星', 'Twin Stars', '雙長星', '双长星'], { tags: ALL, w: 1.2, subtle: true,
  plan: rng => ({ f: rng.chance(0.5), k: rng.range(0.05, 0.16) }),
  draw(env, q) { const { W, H, sc } = env, u = Math.min(W, H), s = q.f ? -1 : 1, a = bgIn(env);
    star(env, W * (0.5 - s * 0.36), H * 0.22, u * 0.95, u * 1.15, J.mix(sc.bg, sc.accent2, 0.52), a, 0.17, -s * q.k); star(env, W * (0.5 + s * 0.36), H * 0.8, u * 0.95, u * 1.15, J.mix(sc.bg, sc.accent, 0.52), a, 0.17, -s * q.k); } });
reg('bg', 'stSheet', ['星図', 'Star Sheet', '星芒構圖', '星芒构图'], { tags: ['graphic', 'pop', 'emotional'], w: 0.9,
  plan: rng => ({ f: rng.chance(0.5), g: rng.chance(0.5), k: rng.range(0.08, 0.18) }),
  draw(env, q) { const { W, H, sc } = env, u = Math.min(W, H), s = q.f ? -1 : 1, t = q.g ? -1 : 1, a = bgIn(env), X = v => W * (0.5 + s * v), Y = v => H * (0.5 + t * v);
    star(env, X(-0.35), Y(-0.28), u * 0.98, u * 1.1, J.mix(sc.bg, sc.accent2, 0.42), a, 0.17, -s * t * q.k); star(env, X(0.35), Y(0.24), u * 0.98, u * 1.1, J.mix(sc.bg, sc.accent, 0.42), a, 0.17, -s * t * q.k);
    star(env, X(0), Y(0), u * 0.72, u * 0.86, J.mix(sc.bg, sc.accent, 0.3), a, 0.12); const d = J.mix(sc.bg, '#000000', 0.55); star(env, X(-0.22), Y(-0.16), u * 0.3, u * 0.42, d, a * 0.9, 0.05); star(env, X(0.23), Y(0.17), u * 0.3, u * 0.42, d, a * 0.9, 0.05); } });
reg('bg', 'stDust', ['星屑', 'Star Dust', '星塵', '星尘'], { tags: ['calm', 'emotional', 'editorial'], w: 1, subtle: true,
  plan: rng => ({ s: rng.int(1, 9999), x: rng.range(0.25, 0.75), y: rng.range(0.25, 0.7) }),
  draw(env, q) { const { W, H, sc, ctx } = env, R = Math.hypot(W, H) * 0.42, g = ctx.createRadialGradient(W * q.x, H * q.y, 0, W * q.x, H * q.y, R); g.addColorStop(0, J.rgba(sc.accent, 0.2)); g.addColorStop(1, J.rgba(sc.accent, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 34; i++) { const z = 0.3 + 0.7 * J.r(q.s, i, 1), x = ((J.r(q.s, i, 2) + env.t * 0.004 * z) % 1) * W, y = J.r(q.s, i, 3) * H, r = Math.min(W, H) * (0.002 + 0.0035 * z); if (i % 7 === 0) star(env, x, y, r * 5, r * 6.5, sc.fg, 0.5 * z, 0.1); else env.circle(x, y, r, sc.sub, null, 1, 0.4 * z, false); } } });
reg('bg', 'stHairline', ['計測線', 'Hairlines', '細線刻度', '细线刻度'], { tags: ['editorial', 'graphic', 'calm'], w: 0.8, subtle: true,
  plan: rng => ({ y: rng.range(0.3, 0.7), x: rng.chance(0.5) ? 0.08 : 0.92 }),
  draw(env, q) { const { W, H, sc } = env, u = Math.min(W, H), a = bgIn(env) * 0.5; env.line([[0, H * q.y], [W, H * q.y]], sc.sub, 1.2, a * 0.6, false); env.line([[W * q.x, 0], [W * q.x, H]], sc.sub, 1.2, a * 0.6, false);
    for (let i = 0; i < 25; i++) { const y = H * (0.14 + 0.03 * i), L = u * (i % 5 ? 0.008 : 0.018); env.line([[W * q.x, y], [W * q.x + (q.x < 0.5 ? L : -L), y]], sc.sub, 1.2, a, false); } star(env, W * q.x, H * q.y, u * 0.05, u * 0.07, sc.accent, a * 1.6, 0.08); } });

/* ---------------- layouts: one axis, one big / one small, room to breathe ---------------- */
const faces = st => ({ big: J.fontsOf(st, ['display'])[0], small: J.fontsOf(st, ['serif'])[0] });
const words = cut => (cut.words && cut.words.length ? cut.words : [cut.text]).map(w => String(w).trim()).filter(Boolean);
/* the phrase in two: [small lead, big key] with the heavier half big */
const halves = cut => { const w = words(cut), sep = /[A-Za-z]/.test(cut.text) ? ' ' : ''; if (w.length < 2) return null; const n = J.glyphCount(cut.text); let a = 0, k = 1; for (let i = 0; i < w.length - 1; i++) { a += J.glyphCount(w[i]); k = i + 1; if (a >= n * 0.4) break; } return [w.slice(0, k).join(sep), w.slice(k).join(sep)]; };
const fit = (t, f, w, h, o) => J.fitSize(t, f, w, h, o || {});

/* 星抜き: the word is solid; exactly where the long star crosses it, it turns into its own outline */
reg('layout', 'stCross', ['星抜き', 'Star Cross', '遇星變輪廓', '遇星变轮廓'], { tags: ALL, w: 1.1, emph: 2.2, treat: false, ae: 'huge', fits: n => n >= 1 && n <= 10,
  plan: rng => ({ x: rng.pick([0.3, 0.7, 0.62]), k: rng.range(-0.14, 0.14), c: rng.chance(0.5) }),
  render(env) { const { W, H, sc, st, cut } = env, u = Math.min(W, H), F = faces(st).big, q = cut.params, t = H > W && J.glyphCount(cut.text) > 4 ? J.splitLines(cut.text, 4) : cut.text;
    const s = fit(t, F, W * 0.84, H * 0.56, { lead: 1.08 }), Z = env.zone, sx = W * (Z ? 0.5 : q.x), sy = H * 0.5, a = Z ? W * 0.5 : u * 0.95, b = Z ? H * 0.5 : u * 1.05, al = show(env, 0.14);
    star(env, sx, sy, a, b, J.mix(sc.bg, q.c ? sc.accent : sc.accent2, 0.72), al, 0.16, q.k);
    const base = { text: t, font: F, size: s, x: W / 2, y: H / 2, color: sc.fg, align: 'center', lead: 1.08, mi: 0 };
    const bb = J.mainDraw(env, Object.assign({}, base, { clipFn: X => { X.rect(-W, -H, W * 3, H * 3); starPath(X, sx, sy, a, b, 0.16, q.k, true); } }));
    J.mainDraw(env, Object.assign({}, base, { fill: false, stroke: Math.max(3, s * 0.03), strokeColor: sc.fg, ghost: false, clipFn: X => starPath(X, sx, sy, a, b, 0.16, q.k) }));
    return bb; } });
/* 主従: a small line and a very large one hang on the same left (or right) edge */
reg('layout', 'stLead', ['主従', 'Lead & Key', '小字帶大字', '小字带大字'], { tags: ALL, w: 1.5, ae: 'mixed', fits: n => n >= 3 && n <= 18,
  plan: rng => ({ r: rng.chance(0.35), up: rng.chance(0.4) }),
  render(env) { const { W, H, sc, st, cut } = env, F = faces(st), h = halves(cut), q = cut.params, al = q.r ? 'right' : 'left', x = q.r ? W * 0.92 : W * 0.08;
    if (!h) { const s = fit(cut.text, F.big, W * 0.84, H * 0.4); return J.mainDraw(env, { text: cut.text, font: F.big, size: s, x, y: H * 0.5, color: sc.fg, align: al, mi: 0 }); }
    const [a, b] = q.up ? [h[1], h[0]] : h, sb = Math.min(fit(b, F.big, W * 0.84, H * 0.36), H * 0.34), sa = Math.min(sb * 0.42, fit(a, F.small, W * 0.8, H * 0.12)), yb = H * 0.56, ya = q.up ? yb + sb * 0.62 + sa * 0.75 : yb - sb * 0.62 - sa * 0.7;
    return J.unionBB(J.mainDraw(env, { text: b, font: F.big, size: sb, x, y: yb, color: sc.fg, align: al, mi: q.up ? 0 : 1 }), J.mainDraw(env, { text: a, font: F.small, size: sa, x, y: ya, color: sc.accent, align: al, mi: q.up ? 1 : 0, ghost: false })); } });
/* 二柱: two vertical columns, the second lower and larger */
reg('layout', 'stColumns', ['二柱', 'Two Columns', '雙直排', '双竖排'], { tags: ALL, w: 1.2, portrait: 1.3, ae: 'vcols', fits: n => n >= 3 && n <= 18,
  plan: rng => ({ f: rng.chance(0.5) }),
  render(env) { const { W, H, sc, st, cut } = env, F = faces(st), h = halves(cut);
    if (/[A-Za-z]/.test(cut.text) || !h) { const v = !/[A-Za-z]/.test(cut.text), s = v ? Math.min(fit(cut.text, F.big, W * 0.5, H * 0.84, { vertical: true }), H * 0.24) : fit(cut.text, F.big, W * 0.84, H * 0.4); return J.mainDraw(env, { text: cut.text, font: F.big, size: s, x: W / 2, y: H / 2, vertical: v, color: sc.fg, align: 'center', mi: 0 }); }
    const sb = Math.min(fit(h[1], F.big, W * 0.5, H * 0.72, { vertical: true }), H * 0.22, W * 0.3), sa = Math.min(fit(h[0], F.small, W * 0.3, H * 0.62, { vertical: true }), sb * 0.55), gap = sb * 0.5 + sa * 0.95, cx = W / 2;
    const mb = J.measure({ text: h[1], font: F.big, size: sb, vertical: true }).h, ma = J.measure({ text: h[0], font: F.small, size: sa, vertical: true }).h, top = Math.max(H * 0.08, (H - Math.max(mb + H * 0.08, ma)) / 2);
    return J.unionBB(J.mainDraw(env, { text: h[0], font: F.small, size: sa, x: cx + gap * 0.62, y: top + ma / 2, vertical: true, color: sc.accent, align: 'center', mi: 0, ghost: false }), J.mainDraw(env, { text: h[1], font: F.big, size: sb, x: cx - gap * 0.4, y: Math.min(H * 0.93, top + H * 0.08 + mb) - mb / 2, vertical: true, color: sc.fg, align: 'center', mi: 1 })); } });
/* 一行: a single quiet line on the lower third, with a hairline and a star */
reg('layout', 'stLine', ['一行', 'Quiet Line', '一行收斂', '一行收敛'], { tags: ['calm', 'editorial', 'emotional', 'graphic'], w: 1.1, ae: 'center', fits: n => n <= 22,
  plan: rng => ({ y: rng.pick([0.5, 0.62, 0.7]) }),
  render(env) { const { W, H, sc, st, cut } = env, F = faces(st).big, u = Math.min(W, H), s = Math.min(fit(cut.text, F, W * 0.86, H * 0.3), u * 0.15), y = H * (H < W * 0.45 ? 0.46 : cut.params.y), w = J.measure({ text: cut.text, font: F, size: s }).w, e = E.outExpo(clamp(env.lt / 0.45)) * (1 - E.inCubic(env.pOut));
    const bb = J.mainDraw(env, { text: cut.text, font: F, size: s, x: W / 2, y, color: sc.fg, align: 'center', mi: 0 }), ly = y + s * 0.82;
    env.line([[W / 2 - w / 2, ly], [W / 2 - w / 2 + w * e, ly]], sc.accent, Math.max(1.5, u * 0.0025), 0.8, false); star(env, W / 2 - w / 2 + w * e, ly, u * 0.028, u * 0.04, sc.fg, show(env), 0.08); return bb; } });
/* 斜走: big slanted line; its small half runs parallel above */
reg('layout', 'stSlant', ['斜走', 'Slant Run', '斜排疾走', '斜排疾走'], { tags: ['pop', 'graphic', 'emotional'], w: 0.9, ae: 'diag', emph: 1.3, fits: n => n >= 2 && n <= 14,
  plan: rng => ({ d: rng.pick([-9, -9, 8]) }),
  render(env) { const { W, H, sc, st, cut } = env, F = faces(st), h = halves(cut), X = env.ctx, b = h ? h[1] : cut.text, sb = Math.min(fit(b, F.big, W * 0.8, H * 0.4), H * 0.38); let bb;
    X.save(); X.translate(W / 2, H / 2); X.rotate(cut.params.d * J.DEG); X.translate(-W / 2, -H / 2);
    const w = J.measure({ text: b, font: F.big, size: sb }).w;
    bb = J.mainDraw(env, { text: b, font: F.big, size: sb, x: W / 2, y: H * (h ? 0.55 : 0.5), color: sc.fg, align: 'center', mi: h ? 1 : 0 });
    if (h) { const sa = Math.min(sb * 0.4, fit(h[0], F.small, W * 0.7, H * 0.14)); bb = J.unionBB(bb, J.mainDraw(env, { text: h[0], font: F.small, size: sa, x: W / 2 - w / 2, y: H * 0.55 - sb * 0.62 - sa * 0.6, color: sc.accent, align: 'left', mi: 0, ghost: false })); }
    X.restore(); return bb; } });
/* 直交: a vertical word crosses a horizontal one at a corner */
reg('layout', 'stCorner', ['直交', 'Right Angle', '橫直交錯', '横竖交错'], { tags: ['graphic', 'editorial', 'pop'], w: 1, ae: 'mixed', fits: n => n >= 4 && n <= 14,
  plan: rng => ({ f: rng.chance(0.5) }),
  render(env) { const { W, H, sc, st, cut } = env, F = faces(st), h = halves(cut); if (!h || /[A-Za-z]/.test(cut.text)) return J.LAYOUTS.stLead.render(env);
    const f = cut.params.f ? -1 : 1, sv = Math.min(fit(h[0], F.big, W * 0.24, H * 0.8, { vertical: true }), H * 0.2, W * 0.2), mv = J.measure({ text: h[0], font: F.big, size: sv, vertical: true }).h, sh = Math.min(fit(h[1], F.big, W * 0.86 - sv * 1.25, H * 0.26), H * 0.2), mh = J.measure({ text: h[1], font: F.big, size: sh }).w, tot = sv * 1.25 + mh, x0 = (W - tot) / 2, top = (H - mv) / 2;
    const xv = f > 0 ? x0 + sv / 2 : x0 + tot - sv / 2, xh = f > 0 ? x0 + sv * 1.25 : x0;
    return J.unionBB(J.mainDraw(env, { text: h[0], font: F.big, size: sv, x: xv, y: H / 2, vertical: true, color: sc.accent, align: 'center', mi: 0 }), J.mainDraw(env, { text: h[1], font: F.big, size: sh, x: xh, y: Math.min(H * 0.92, top + mv) - sh * 0.5, color: sc.fg, align: 'left', mi: 1 })); } });
/* 帯: the key word on a solid band, the rest small above it */
reg('layout', 'stBand', ['帯', 'Solid Band', '實心橫帶', '实心横带'], { tags: ['graphic', 'pop', 'editorial'], w: 0.8, treat: false, ae: 'labels', fits: n => n >= 2 && n <= 14,
  plan: rng => ({ r: rng.chance(0.4) }),
  render(env) { const { W, H, sc, st, cut } = env, F = faces(st), h = halves(cut), b = h ? h[1] : cut.text, s = Math.min(fit(b, F.big, W * 0.72, H * 0.24), H * 0.2), w = J.measure({ text: b, font: F.big, size: s }).w + s * 0.7, r = cut.params.r, e = E.outExpo(clamp(env.lt / 0.3)), o = E.inCubic(env.pOut), y = H * 0.55, x = r ? W * 0.94 - w : W * 0.06, X = env.ctx;
    env.rect(r ? x + w * (1 - e) : x + w * o, y - s * 0.66, w * Math.max(0, e - o), s * 1.32, sc.accent, 1, false);
    X.save(); X.beginPath(); X.rect(r ? x + w * (1 - e) : x + w * o, y - s * 0.66, w * Math.max(0, e - o), s * 1.32); X.clip(); env.draw({ text: b, font: F.big, size: s, x: x + w / 2, y, color: J.lum(sc.accent) > 0.35 ? '#0a0a14' : '#ffffff', align: 'center', ghost: false }); X.restore();
    let bb = { x0: x, y0: y - s * 0.66, x1: x + w, y1: y + s * 0.66, cx: x + w / 2, cy: y, boxes: [] };
    if (h) { const sa = Math.min(s * 0.5, fit(h[0], F.small, W * 0.8, H * 0.12)), q = J.mainDraw(env, { text: h[0], font: F.small, size: sa, x: r ? x + w : x, y: y - s * 0.66 - sa * 0.85, color: sc.fg, align: r ? 'right' : 'left', mi: 0, ghost: false }); if (q) bb = J.unionBB(bb, q); }
    return bb; } });

/* ---------------- motion: whole phrases ---------------- */
const mv = (g, k, nm, w, f, extra) => reg(g, k, nm, Object.assign({ tags: ALL, w, apply: f }, extra));
const inD = { inDur: d => clamp(d * 0.3, 0.16, 0.34) }, outD = { outDur: d => clamp(d * 0.16, 0.1, 0.18) };
const go = (x, y) => (env, it, p) => { const k = 1 - glide(p), s = Math.min(env.W, env.H); it.x += x * s * k; it.y += y * s * k; it.alpha = (it.alpha ?? 1) * clamp(p / 0.12 + 0.15); };
mv('enter', 'stFromLeft', ['左から滑る', 'Glide from Left', '左側滑入', '左侧滑入'], 1.4, go(-0.17, 0), Object.assign({ ae: 'stretch' }, inD));
mv('enter', 'stFromRight', ['右から滑る', 'Glide from Right', '右側滑入', '右侧滑入'], 1.4, go(0.17, 0), Object.assign({ ae: 'stretch' }, inD));
mv('enter', 'stFromAbove', ['上から滑る', 'Glide from Above', '上方滑入', '上方滑入'], 1, go(0, -0.13), Object.assign({ ae: 'drop' }, inD));
const box = it => J.itemBox(it);
mv('enter', 'stShutter', ['窓が開く', 'Shutter', '遮罩拉開', '遮罩拉开'], 1.4, (env, it, p) => { const b = box(it), e = glide(p), m = it.size * 0.3; if (it.vertical) it.clipY = [b.y0 - m, b.y0 - m + (b.h + m * 2) * e]; else it.clip = [b.x0 - m, b.x0 - m + (b.w + m * 2) * e]; }, Object.assign({ ae: 'wipe' }, inD));
mv('enter', 'stOpen', ['中央から開く', 'Open from Centre', '中央展開', '中央展开'], 1, (env, it, p) => { const b = box(it), e = glide(p), m = it.size * 0.3; if (it.vertical) { const h = (b.h / 2 + m) * e; it.clipY = [b.cy - h, b.cy + h]; } else { const w = (b.w / 2 + m) * e; it.clip = [b.cx - w, b.cx + w]; } }, Object.assign({ ae: 'wipe' }, inD));
mv('exit', 'stDim', ['さっと消える', 'Quick Dim', '俐落淡出', '利落淡出'], 1.2, (env, it, p) => { it.alpha = (it.alpha ?? 1) * (1 - p); }, Object.assign({ ae: 'blur' }, outD));
mv('exit', 'stShut', ['窓が閉じる', 'Shutter Close', '遮罩收合', '遮罩收合'], 1, (env, it, p) => { const b = box(it), e = E.inCubic(p), m = it.size * 0.3; if (it.vertical) it.clipY = [b.y0 - m + (b.h + m * 2) * e, b.y1 + m]; else it.clip = [b.x0 - m + (b.w + m * 2) * e, b.x1 + m]; if (p > 0.995) it.alpha = 0; }, Object.assign({ ae: 'wipe' }, outD));
mv('hold', 'stCarry', ['流れのまま', 'Carry On', '等速輕移', '匀速轻移'], 1.6, (env, it, amt) => { it.x += Math.min(env.W, env.H) * 0.006 * env.ltb * (env.fx.motion ?? 0.7) * amt * (J.r(it.seed | 0, 5) < 0.5 ? -1 : 1); }, { ae: 'drift' });
reg('cam', 'stDrift', ['等速の寄り', 'Even Push', '等速推近', '匀速推近'], { tags: ALL, w: 2, plan: rng => ({ x: rng.range(-1, 1) }), get: (env, q) => { const u = clamp(env.lt / Math.max(0.3, env.cut.dur)), m = env.fx.motion ?? 0.7; return { s: 1 + 0.035 * m * u, x: q.x * env.W * 0.006 * m * u }; } });

/* ---------------- text treatment, decoration ---------------- */
/* 刀入れ: one straight cut through the whole phrase */
reg('treat', 'stKnife', ['刀入れ', 'Knife Cut', '刀切', '刀切'], { tags: ALL, w: 1, ae: 'cutShift', plan: rng => ({ d: rng.range(0.012, 0.02), a: rng.range(-0.2, 0.2), y: rng.range(-0.12, 0.16) }),
  apply(env, it, q) { if (it.fill === false || it.pieces || it.bands || it.clipFn || !(it.size > 60)) return; const b = J.itemBox(it), s = it.size, cy = b.cy + (it.vertical ? 0 : q.y * s), g = s * q.d, x0 = b.x0 - s * 2, x1 = b.x1 + s * 2, y = x => cy + (x - b.cx) * q.a * (it.vertical ? 1.6 : 0.5), top = b.y0 - s * 3, bot = b.y1 + s * 3;
    it.clipFn = X => { X.moveTo(x0, top); X.lineTo(x1, top); X.lineTo(x1, y(x1) - g); X.lineTo(x0, y(x0) - g); X.closePath(); X.moveTo(x0, y(x0) + g); X.lineTo(x1, y(x1) + g); X.lineTo(x1, bot); X.lineTo(x0, bot); X.closePath(); }; } });
reg('decor', 'stSpark', ['添え星', 'Small Stars', '點綴小星', '点缀小星'], { tags: ALL, w: 1, layer: 'front', subtle: true, ae: 'sparks',
  draw(env, bb, d) { bb = J.centerBB(env, bb); const u = Math.min(env.W, env.H), a = show(env, 0.18), n = Math.min(3, d.n); for (let i = 0; i < n; i++) { const r = u * (0.022 + 0.03 * J.r(d.seed, i, 1)), rt = (i + (d.right ? 1 : 0)) % 2, x = clamp(rt ? bb.x1 + r * (1.4 + J.r(d.seed, i, 2) * 2) : bb.x0 - r * (1.4 + J.r(d.seed, i, 2) * 2), r, env.W - r), y = clamp(J.lerp(bb.y0 - r * 2, bb.y1 + r * 2, i % 2 ? 0.95 : 0.05), r, env.H - r); star(env, x, y, r, r * 1.35, i ? env.sc.accent : env.sc.fg, a, 0.08); } } });
reg('decor', 'stRule', ['星の罫', 'Star Rule', '星線', '星线'], { tags: ['editorial', 'calm', 'graphic', 'emotional'], w: 0.8, layer: 'front', subtle: true, ae: 'leaders',
  draw(env, bb, d) { bb = J.centerBB(env, bb); const u = Math.min(env.W, env.H), e = E.outExpo(clamp(env.lt / 0.4)) * (1 - E.inCubic(env.pOut)), y = clamp(d.low ? bb.y1 + u * 0.05 : bb.y0 - u * 0.05, u * 0.04, env.H - u * 0.04), x0 = d.right ? bb.x1 : bb.x0, x1 = d.right ? bb.x0 : bb.x1, x = J.lerp(x0, x1, e); env.line([[x0, y], [x, y]], env.sc.accent, Math.max(1.4, u * 0.002), 0.75, false); star(env, x, y, u * 0.018, u * 0.026, env.sc.fg, show(env), 0.08); } });

/* ---------------- cuts ---------------- */
/* 裂け: the frame tears into a few horizontal strips for two or three frames */
function tear(ctx, img, info, k, amp, seed) { const { cw, ch } = info; let y = 0, i = 0; while (y < ch && i < 26) { const h = Math.max(4, ch * (0.012 + 0.07 * Math.pow(J.r(seed, i, 1), 2))), dx = J.r(seed, i, 2) < 0.6 ? J.rs(seed, i, 3) * cw * 0.09 * amp * (1 - k) : 0; ctx.drawImage(img, 0, y, cw, Math.min(h, ch - y), dx, y, cw, Math.min(h, ch - y)); y += h; i++; } if (y < ch) ctx.drawImage(img, 0, y, cw, ch - y, 0, y, cw, ch - y); }
reg('fx', 'stTear', ['裂け', 'Tear', '橫向撕裂', '横向撕裂'], { tags: ['graphic', 'emotional', 'pop', 'glitch'], w: 0.9, dur: 3, pre: 0, scratch: true, ae: 'slice', draw(ctx, ev, k, info) { tear(ctx, info.S, info, k, clamp(ev.amp ?? 1, 0.4, 1.2), info.step); } });
reg('trans', 'stTearCut', ['裂けて切替', 'Tear Cut', '撕裂切換', '撕裂切换'], { tags: ALL, w: 1, dur: 0.16, ae: 'cut', draw(ctx, A, B, p, info) { if (p <= 0) { ctx.drawImage(A, 0, 0); return; } if (p >= 1) { ctx.drawImage(B, 0, 0); return; } tear(ctx, p < 0.4 ? A : B, info, p < 0.4 ? 1 - p / 0.4 : (p - 0.4) / 0.6, 1, info.step + info.seed); } });
reg('trans', 'stDip', ['暗転', 'Dip', '暗場轉換', '暗场转换'], { tags: ALL, w: 0.8, dur: 0.22, ae: 'blur', draw(ctx, A, B, p, info) { ctx.drawImage(p < 0.45 ? A : B, 0, 0); const a = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55; if (a > 0.003) { ctx.globalAlpha = a; ctx.fillStyle = info.sc.bg; ctx.fillRect(0, 0, info.cw, info.ch); ctx.globalAlpha = 1; } } });
/* 星切替: the next frame opens inside a growing star */
reg('trans', 'stStarOpen', ['星で開く', 'Star Open', '星形展開', '星形展开'], { tags: ['graphic', 'pop', 'emotional'], w: 0.6, dur: 0.3, ae: 'wipe', draw(ctx, A, B, p, info) { ctx.drawImage(p >= 1 ? B : A, 0, 0); if (p <= 0 || p >= 1) return; const { cw, ch } = info, e = E.inCubic(p) * 0.4 + p * 0.6, R = Math.hypot(cw, ch) * 5 * e * e; ctx.save(); ctx.beginPath(); starPath(ctx, cw / 2, ch / 2, R, R * 1.2, 0.16 + 0.3 * e); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore(); } });

/* ---------------- colour sets ---------------- */
const F = { display: ['shippori', 'mincho_black'], serif: ['mincho_bold', 'mincho'], body: ['gothic_med'], mono: ['mono'] };
const own = (g, m) => Object.fromEntries(J.order(g).filter(k => J.registry(g)[k].pack === P).map(k => [k, m]));
const style = (k, nm, desc, schemes) => { const n = N(...nm), d = N(...desc); J.STYLES[k] = { name: n.name, desc: d.name, set: P, moods: ['graphic', 'emotional', 'calm'], schemes, fonts: F, texture: { grain: 0.45, paper: 0, scan: 0 }, ghost: 0.35,
  bias: { layout: own('layout', 3), enter: own('enter', 4), exit: own('exit', 4), hold: own('hold', 3), bg: own('bg', 5), cam: own('cam', 3), trans: own('trans', 4), treat: own('treat', 3) }, decor: own('decor', 2), hud: false }; if (!J.STYLE_ORDER.includes(k)) J.STYLE_ORDER.push(k); };
style('starblue', ['星夜・藍', 'Starry Blue', '星夜・藍', '星夜・蓝'], ['藍黒地・白の明朝・長い星', 'Blue-black, white serif, long stars', '藍黑底・白色粗明體・長星芒', '蓝黑底・白色粗宋体・长星芒'], [
  { bg: '#07070F', fg: '#F4F4FF', sub: '#A9ACD6', accent: '#8C99FF', accent2: '#B07CFF', ink: '#F4F4FF', dim: '#17182E', ghostA: '#4D5BFF', ghostB: '#B07CFF' },
  { bg: '#2A1FE0', fg: '#FFFFFF', sub: '#CDD1FF', accent: '#B9C0FF', accent2: '#0B0B24', ink: '#FFFFFF', dim: '#3930E8', ghostA: '#0B0B24', ghostB: '#8C99FF' }]);
style('starviolet', ['星夜・紫', 'Starry Violet', '星夜・紫', '星夜・紫'], ['紫黒地・淡紫の文字', 'Violet-black with pale violet type', '紫黑底・淡紫文字', '紫黑底・淡紫文字'], [
  { bg: '#0C0716', fg: '#F3ECFF', sub: '#BBA6DC', accent: '#B07CFF', accent2: '#6F7BFF', ink: '#F3ECFF', dim: '#221436', ghostA: '#7A2BF0', ghostB: '#6F7BFF' },
  { bg: '#C9B2FF', fg: '#14082B', sub: '#4B3580', accent: '#5A1FC0', accent2: '#FFFFFF', ink: '#14082B', dim: '#BBA0F8', ghostA: '#5A1FC0', ghostB: '#FFFFFF' }]);
style('starwhite', ['白夜', 'White Night', '白夜', '白夜'], ['白地・紺の明朝', 'Pale ground, navy serif', '白底・深藍明體', '白底・深蓝宋体'], [
  { bg: '#EDEDF8', fg: '#0B0B24', sub: '#4C4F7A', accent: '#2A1FE0', accent2: '#8A5BE8', ink: '#0B0B24', dim: '#DCDCEE', ghostA: '#8C99FF', ghostB: '#B07CFF' },
  { bg: '#0B0B24', fg: '#F4F4FF', sub: '#A9ACD6', accent: '#8C99FF', accent2: '#B07CFF', ink: '#F4F4FF', dim: '#1B1B3C', ghostA: '#4D5BFF', ghostB: '#B07CFF' }]);
J.STAR_THEME = N('星夜', 'Starry', '星夜', '星夜').name;
})();
