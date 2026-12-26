"""編輯器的實際操作測試：在瀏覽器裡用真的滑鼠和鍵盤，再比對畫面像素與輸出檔。
用法：python3 build.py && python3 dev/editor_test.py      需要 playwright、numpy、ffmpeg"""
import asyncio, os, subprocess, sys, tempfile
import numpy as np
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = 'file://' + os.path.join(ROOT, 'index.html')
T = tempfile.mkdtemp()
ff = lambda *a: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
# 測試素材：左半邊紅色、右半邊透明；第 n 格的綠色 = n × 10
SRC = ['-f', 'lavfi', '-i', "color=black:s=640x360:r=24:d=1,format=rgba,geq=r=255:g='N*10':b=0:a='if(lt(X,320),255,0)'"]
ff(*SRC, '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709', f'{T}/prores.mov')
ff(*SRC, '-c:v', 'png', f'{T}/png.mov'); ff(*SRC, '-c:v', 'qtrle', '-pix_fmt', 'argb', f'{T}/rle.mov'); ff(*SRC, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '3M', f'{T}/alpha.webm')
ff('-f', 'lavfi', '-i', 'color=blue:s=640x360:d=1:r=24', '-c:v', 'libx265', '-tag:v', 'hvc1', f'{T}/hevc.mov')
ff('-f', 'lavfi', '-i', 'color=#00c040:s=1920x1080', '-frames:v', '1', f'{T}/green.png'); ff('-f', 'lavfi', '-i', 'color=#ff0000:s=300x300', '-frames:v', '1', f'{T}/red.png')
ff('-f', 'lavfi', '-i', "color=black:s=320x180:r=12:d=30,format=rgba,geq=r=255:g=0:b=0:a='if(lt(X,160),255,0)'", '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', f'{T}/long.mov')
LYR = '晚風把影子拉成一條線\n口袋裡還藏著一封信\n現在追上去還來得及嗎\n微光也要燒到最後'
JS = r"""window.X = {
  px(t, o = {}) { const S = J.ui, c = document.createElement('canvas'); c.width = 480; c.height = Math.round(480 * S.plan.H / S.plan.W); const x = c.getContext('2d', { willReadFrequently: true }); S.renderer.frame(x, S.plan, t ?? S.t, Object.assign({ scale: 480 / S.plan.W, noPost: true }, o)); return x.getImageData(0, 0, c.width, c.height); },
  count(f, t, o) { const d = X.px(t, o).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (f(d[i], d[i + 1], d[i + 2], d[i + 3])) n++; return n; },
  mean(f, t, o) { const I = X.px(t, o), d = I.data; let n = 0, a = 0, b = 0; for (let i = 0; i < d.length; i += 4) if (f(d[i], d[i + 1], d[i + 2], d[i + 3])) { n++; a += i / 4 % I.width; b += Math.floor(i / 4 / I.width); } return n ? [a / n / I.width, b / n / I.height, n] : null; },
  diff(a, b) { let n = 0; for (let i = 0; i < a.data.length; i += 4) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 30) n++; return n; },
  red: (r, g, b, a) => r > 200 && g < 250 && b < 40 && a > 200, white: (r, g, b) => r > 225 && g > 225 && b > 225, ids: () => J.ui.project.layers.items.map(i => i.id), it: () => J.ui.project.layers.items[J.ui.project.layers.items.length - 1],
};"""
res = []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel=os.environ.get('JIZURA_BROWSER') or None, args=['--autoplay-policy=no-user-gesture-required'])
        async def fresh(vp=(1440, 900), lyr=LYR, extra=None, touch=False):
            cx = await b.new_context(viewport={'width': vp[0], 'height': vp[1]}, accept_downloads=True); g = await cx.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e.stack)[:300])); g.on('console', lambda m: g.errs.append(m.text[:200]) if m.type in ('error', 'warning') and 'net::' not in m.text else None)
            await g.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'blob:', 'data:')) else r.abort())
            await g.add_init_script("try{localStorage.setItem('jizura.tourDone','1')}catch(e){}"); await g.goto(PAGE); await g.wait_for_timeout(400); await g.evaluate(JS)
            await g.evaluate("""l => { const S = J.ui, P = Object.assign(S.project, { lyrics: l, cast: null, style: 'noir', seed: 5, star: false, whole: true, overrides: {}, layers: null, colors: { enabled: false } }); P.enabled = J.defaultProject().enabled; P.fx.decor = 1; P.fx.bgSwitch = 0; P.fx.texture = 0; P.fx.chroma = 0; J.uiApi.syncUI(); J.uiApi.replan(); const c = S.plan.cuts.find(c => c.line === 1); J.uiApi.seek(c.start + c.dur * .55); J.uiApi.unMark(); }""", lyr); await g.wait_for_timeout(500); return g
        async def view(g, x, y): r = await g.locator('#view').bounding_box(); return r['x'] + r['width'] * x, r['y'] + r['height'] * y
        async def click(g, x, y): await g.mouse.click(*await view(g, x, y)); await g.wait_for_timeout(120)
        async def dragto(g, a, c, steps=6): await g.mouse.move(*a); await g.mouse.down(); await g.mouse.move(*c, steps=steps); await g.mouse.up(); await g.wait_for_timeout(120)
        async def pick_text(g):  # 用滑鼠點到歌詞
            q = await g.evaluate("(() => { const S = J.ui, c = J.cutAt(S.plan, S.t), m = S.renderer.mask(S.plan, S.t, { line: c.line, el: 'text' }); const L = []; for (let i = 0; i < m.m.length; i++) if (m.m[i]) L.push(i); for (const i of L.sort((a, b) => Math.abs(a % m.w - m.w / 2) - Math.abs(b % m.w - m.w / 2))) { const x = i % m.w / m.w, y = Math.floor(i / m.w) / m.h, h = J.editor.hits(x * S.plan.W, y * S.plan.H)[0]; if (h && h.key === 'text') return [x, y]; } })()")
            await click(g, *q); return q
        async def addfile(g, f, wait=700): await g.click('.ltabs button[data-k=add]'); await g.set_input_files('#addMedia', f'{T}/{f}'); await g.wait_for_timeout(wait)
        ev = lambda g, s, a=None: g.evaluate(s, a)
        async def case(name, fn, **k):
            if len(sys.argv) > 1 and sys.argv[1] not in name: return
            g = await fresh(**k)
            loc = {}
            def prof(f, e, a):
                if e == 'return' and f.f_code is fn.__code__: loc.update({k: v for k, v in f.f_locals.items() if k not in ('g', 'g2', 'raw', 'd', 's0', 's1') and len(repr(v)) < 300})
            sys.setprofile(prof)
            try: ok = await fn(g)
            except Exception as e: ok = False; g.errs.append(repr(e)[:400])
            sys.setprofile(None); bad = not ok or g.errs; res.append(not bad); print('FAIL' if bad else 'ok  ', name, *(g.errs[:2]), flush=True)
            if bad: await g.screenshot(path=f'{T}/fail{len(res)}.png'); print('     ', f'{T}/fail{len(res)}.png', loc)
            await g.context.close()

        async def t(g):
            d0 = await ev(g, 'J.ui.plan.duration'); await addfile(g, 'long.mov', 1500); i = await ev(g, 'X.it()'); d1 = await ev(g, 'J.ui.plan.duration'); r = await ev(g, 'X.count(X.red, 28)')
            await pick_text(g); q = await pick_text(g); await dragto(g, await view(g, *q), await view(g, q[0], q[1] - .1)); moved = await ev(g, "!!Object.values(J.ui.project.overrides).find(o => o.el && o.el.text && o.el.text.y)")
            await ev(g, "J.uiApi.seek(0)"); await g.click('#btnPlay'); await g.wait_for_timeout(1200); t = await ev(g, 'J.ui.t'); await g.click('#btnPlay')
            await ev(g, "J.editor.select({ t: 'item', id: X.ids()[0] })"); await g.keyboard.press('Delete'); await g.wait_for_timeout(200); d2 = await ev(g, 'J.ui.plan.duration')
            return i['t0'] == 0 and abs(d1 - 30) < .1 and d0 < 25 and r > 20000 and moved and t > .4 and abs(d2 - d0) < .01
        await case('透明 MOV 比歌詞長：從頭放到影片播完，歌詞可以疊在上面改', t)
        async def t(g):
            await ev(g, "document.getElementById('btnTour').click()"); await g.wait_for_timeout(300); ok = []
            for _ in range(6): ok.append(await ev(g, "(() => { const r = document.querySelector('.tour-spot').getBoundingClientRect(), s = document.querySelector('.col-stage').getBoundingClientRect(), n = document.querySelector('.tour-step').textContent[0]; return n === '3' || n === '6' || r.top >= s.bottom - 8 || r.right <= s.left + 8 || r.left >= s.right - 8; })()")); await g.click('.tour-next'); await g.wait_for_timeout(200)
            return all(ok)
        await case('使用導覽：窄視窗也會框在正確的位置', t, vp=(1040, 992))
        async def t(g):
            await pick_text(g); s = await ev(g, 'J.editor.sel'); m0 = await ev(g, 'X.mean(X.white)'); q = await ev(g, "(() => { const f = J.editor.boxOf(J.editor.sel).b; return [(f.x0 + f.x1) / 2 / J.ui.plan.W, (f.y0 + f.y1) / 2 / J.ui.plan.H]; })()"); q = await pick_text(g)
            await dragto(g, await view(g, *q), await view(g, q[0] + .1, q[1] - .12)); m1 = await ev(g, 'X.mean(X.white)'); oth = await ev(g, "Object.keys(J.ui.project.overrides).join()")
            return s['key'] == 'text' and await g.locator('#viewport > .selbox').first.is_visible() and abs(m1[0] - m0[0] - .1) < .03 and abs(m1[1] - m0[1] + .12) < .03 and oth == '1'
        await case('點歌詞 → 出現外框 → 拖曳會移動，而且只改這一句', t)
        async def t(g):
            await pick_text(g); wh = '(r, g, b) => r > 110 && g > 110 && b > 110'; a = await ev(g, f'X.count({wh})'); h = await g.locator('.selbox .se').first.bounding_box(); c = (h['x'] + 6, h['y'] + 6); f = await ev(g, "(() => { const f = J.editor.boxOf(J.editor.sel).b, r = document.getElementById('view').getBoundingClientRect(); return [r.left + (f.x0 + f.x1) / 2 / J.ui.plan.W * r.width, r.top + (f.y0 + f.y1) / 2 / J.ui.plan.H * r.height]; })()")
            await dragto(g, c, (c[0] + (f[0] - c[0]) / 2, c[1] + (f[1] - c[1]) / 2)); k = await ev(g, 'J.ui.project.overrides[1].el.text.k'); n = await ev(g, f'X.count({wh})')
            h = await g.locator('.selbox .rot').first.bounding_box(); f2 = f; r0 = (h['x'] + 6, h['y'] + 6); d = f2[1] - r0[1]; await dragto(g, r0, (f2[0] + d, f2[1])); r = await ev(g, 'J.ui.project.overrides[1].el.text.r')
            return .4 < k < .6 and .15 < n / a < .4 and abs(r - 90) < 3
        await case('拉角落縮放、轉圓點旋轉', t)
        async def t(g):
            await pick_text(g); await g.fill('#propBox [data-cx=c]', '#FF0000'); await g.wait_for_timeout(100); one = await ev(g, 'X.count(X.red)'); other = await ev(g, "(() => { const c = J.ui.plan.cuts.find(c => c.line === 2); return X.count(X.red, c.start + c.dur * .55); })()")
            await g.click('#propBox [data-scope] [data-v=all]'); await g.fill('#propBox [data-cx=c]', '#FF0000'); await g.wait_for_timeout(300)
            allc = await ev(g, "J.ui.plan.cuts.filter(c => c.line >= 0 && c.layout !== 'interlude').map(c => X.count(X.red, c.start + c.dur * .6))"); sch = await ev(g, 'new Set(J.ui.plan.cuts.map(c => c.scheme)).size'); return one > 300 and other < 20 and min(allc) > 60 and sch >= 1
        await case('改字色：單句只改單句；全曲時每個片段都變色', t)
        async def t(g):
            await g.click('.ltabs button[data-k=style]'); await ev(g, "J.ui.project.fx.bgSwitch = 1, J.uiApi.replan()"); await g.fill('#allBgHex', '#FFFFFF'); await g.fill('#allFgHex', '#0000FF'); await g.wait_for_timeout(300)
            return await ev(g, "J.ui.plan.cuts.filter(c => c.line >= 0 && c.layout !== 'interlude').every(c => { const t = c.start + c.dur * .6; return X.count((r, g, b) => b > r + 50 && b > g + 50, t) > 100 && X.count((r, g, b) => r > 215 && g > 215 && b > 215, t) > 30000; })")
        await case('全曲背景色與文字色，換片段也不會跳回去', t)
        async def t(g):
            await g.click('.ltabs button[data-k=style]'); a = await ev(g, '(window._a = J.ui.plan.cuts.filter(c => c.line >= 0).map(c => X.px(c.start + c.dur * .6)), 1)'); await ev(g, "J.addUserFont('user:t1', '測試', 'monospace', 700)"); k = await ev(g, "Object.keys(J.FONTS).find(k => J.FONTS[k].kind === 'mincho')"); await g.select_option('#allFont', k); await g.wait_for_timeout(400)
            return await ev(g, "k => J.fontsOfPlan(J.ui.plan).length > 0 && ['display', 'serif', 'body'].every(r => J.ui.plan.style.fonts[r].join() === k) && J.ui.project.fonts.all === k", k)
        await case('一次換掉全曲字型', t)
        async def t(g):
            await addfile(g, 'green.png'); gr = "(r, g, b) => g > 150 && r < 60"; a = await ev(g, f'X.count({gr})'); top = await ev(g, 'X.count(X.white)')
            row = lambda n: g.locator('#layerList .lrow', has_text=n).first
            await row('歌詞').click(); 
            for _ in range(4): await row('歌詞').locator('[data-a=up]').click()
            up = await ev(g, 'X.count(X.white)'); o1 = await ev(g, 'J.ui.project.layers.order.join()')
            gp = await row('歌詞').locator('.grip').bounding_box(); bg = await row('背景').bounding_box(); await dragto(g, (gp['x'] + 5, gp['y'] + 12), (gp['x'] + 5, bg['y'] + bg['height'] + 20), 12); o2 = await ev(g, 'J.ui.project.layers.order.join()'); dn = await ev(g, 'X.count(X.white)')
            return a > 100000 and top < 30 and up > 400 and dn < 30 and o2.startswith('text,') and o1 != o2
        await case('圖層順序：圖片可以蓋住歌詞，歌詞也能放到最上或最下（按鈕與拖曳）', t)
        async def t(g):
            for n in ['歌詞', '前方裝飾', '後方裝飾', '全畫面特效']: await g.locator('#layerList .lrow:not(.sub)', has_text=n).first.locator('[data-a=eye]').click()
            z = await ev(g, 'X.count(X.white)'); await click(g, .5, .97); s = await ev(g, 'J.editor.sel'); await g.fill('#propBox [data-cx=bg]', '#FF0000'); await g.wait_for_timeout(300); r = await ev(g, 'X.count(X.red)')
            await ev(g, "(e => { e.value = 50; e.dispatchEvent(new Event('input', { bubbles: true })); })(document.querySelector('#propBox [data-r=a]'))"); h = await ev(g, 'X.count((r, g, b, a) => r > 200 && a > 100 && a < 150)'); return z < 30 and s == {'t': 'base', 'id': 'bg'} and r > 60000 and h > 60000
        await case('點背景會選到背景，可以改顏色和透明度；眼睛可以隱藏', t)
        for f in ['prores.mov', 'png.mov', 'rle.mov', 'alpha.webm']:
            async def t(g, f=f):
                await addfile(g, f, 1200); r = await ev(g, "(() => { const i = X.it(); return [X.count(X.red), J.mediaGet(i.media).constructor.name]; })()"); I = await ev(g, "(() => { J.ui.project.layers.items = []; J.ui.project.layers.order = J.LAYER_BASE.slice(); return 0; })()"); return 55000 < r[0] < 72000
            await case(f'透明影片 {f}：有畫面，右半邊透出底下的內容', t)
        async def t(g):
            await addfile(g, 'hevc.mov', 1500); d = g.locator('dialog[open] p').first; tx = await d.inner_text() if await d.count() else ''; g.errs = []; await g.locator('dialog[open] button').click(); return 'HEVC' in tx and 'ProRes 4444' in tx
        await case('不支援的影片會說明原因與改法，不會只剩一片黑', t)
        async def t(g):
            out = []
            for k, n in [('decor', 6), ('bg', 4), ('fx', 5)]:
                await g.click('.ltabs button[data-k=add]'); await g.click(f'#partSeg [data-g={k}]'); await g.wait_for_timeout(200); a = await ev(g, "(window._a = X.px(null, {noPost: false}), J.ui.project.layers ? J.ui.project.layers.items.length : 0)"); await g.locator('#partGrid .tcard').nth(n).click(); await g.wait_for_timeout(200); await ev(g, "Object.assign(X.it(), { t0: J.ui.t - .1, t1: J.ui.t + .4 }), J.uiApi.replan()"); c = await ev(g, "[X.diff(window._a, X.px(null, {noPost: false})), J.ui.project.layers.items.length]"); out.append(c[0] > 20 and c[1] == a + 1)
            return all(out)
        await case('單獨加入一個裝飾、背景或全畫面特效，都會變成自己的圖層', t)
        async def t(g):
            ok = await ev(g, "(() => { const S = J.ui; for (let s = 1; s < 60; s++) { S.project.seed = s; J.uiApi.replan(); for (const c of S.plan.cuts) if (c.line >= 0 && (c.decor || []).length) { S.t = c.start + c.dur * .6; const m = S.renderer.mask(S.plan, S.t, { el: 'd:' + c.k + ':' + c.decor[0].id }); if (m) { J.uiApi.seek(S.t); return c.decor[0].id; } } } })()"); await g.wait_for_timeout(200)
            await g.locator('#layerList .lrow.sub .nm').first.click(); s = await ev(g, 'J.editor.sel.key'); await g.click('#propBox [data-do=detach]'); await g.wait_for_timeout(100); r = await ev(g, "[X.it().p, J.editor.sel.t, Object.values(J.ui.project.overrides).some(o => o.el && Object.values(o.el).some(q => q.hide))]"); return s.startswith('d:') and r[0] and r[1] == 'item' and r[2]
        await case('自動產生的裝飾可以單獨選，也能拆成獨立圖層', t)
        async def t(g):
            await g.click('.ltabs button[data-k=add]'); await g.click('#addText'); await g.fill('#pText', '獨立文字'); await g.fill('#propBox [data-cx=c]', '#FF0000'); await g.wait_for_timeout(150); a = await ev(g, 'X.count(X.red)'); await g.click('#propBox [data-do=dup]'); n = await ev(g, 'X.ids().length'); await g.locator('.col-stage').click(position={'x': 4, 'y': 4}); await g.keyboard.press('Delete'); m = await ev(g, 'X.ids().length'); return a > 200 and n == 2 and m == 1
        await case('加文字、改內容和顏色、複製、按 Delete 刪除', t)
        async def t(g):
            s0 = await ev(g, 'JSON.stringify(J.ui.project)'); await pick_text(g); q = await pick_text(g); await dragto(g, await view(g, *q), await view(g, q[0] + .1, q[1])); await addfile(g, 'red.png'); await g.click('.ltabs button[data-k=style]'); await g.fill('#allFgHex', '#00FF00'); await g.wait_for_timeout(600); await g.click('.ltabs button[data-k=lyrics]'); await g.fill('#lyrics', LYR + '\n新的一句'); await g.wait_for_timeout(800); s1 = await ev(g, 'JSON.stringify(J.ui.project)')
            n = 0
            while not await g.locator('#btnUndoEdit').is_disabled() and n < 30 and not await ev(g, 's => { const a = JSON.parse(s), b = J.ui.project; return a.lyrics === b.lyrics && JSON.stringify(a.overrides) === JSON.stringify(b.overrides) && !b.layers && !b.colors.allFg; }', s0): await g.click('#btnUndoEdit'); n += 1
            b0 = await ev(g, 's => { const a = JSON.parse(s), b = J.ui.project; return [a.lyrics === b.lyrics, JSON.stringify(a.overrides) === JSON.stringify(b.overrides), !b.layers, !b.colors.allFg]; }', s0)
            while not await g.locator('#btnRedoEdit').is_disabled(): await g.click('#btnRedoEdit')
            return all(b0) and 3 < n < 14 and await ev(g, 's => { const a = JSON.parse(s), b = J.ui.project; return a.lyrics === b.lyrics && b.layers.items.length === 1 && b.colors.allFg === "#00FF00" && !!b.overrides[1].el; }', s1)
        await case('復原與重做：移動、加圖、改色、改歌詞，全部用同一個按鈕', t)
        async def t(g):
            await addfile(g, 'prores.mov', 1000); await addfile(g, 'red.png'); await pick_text(g) if False else None; await ev(g, 'J.uiApi.flushSave()'); a = await ev(g, '[X.count(X.red), J.ui.t]'); await g.reload(); await ev(g, JS); await g.wait_for_function('J.mediaAll().size === 2', timeout=15000); await g.wait_for_timeout(300); await ev(g, 't => J.uiApi.seek(t)', a[1]); await g.wait_for_timeout(900); st = await ev(g, "JSON.stringify([J.ui.t, X.ids(), J.ui.plan.layers && J.ui.plan.layers.order, [...J.mediaAll().values()].map(m => [m.name, !!m.draw(0)])])"); c = await ev(g, 'X.count(X.red)'); return a[0] > 5000 and abs(c - a[0]) < 400
        await case('重新整理後，圖片和影片圖層都還在', t)
        async def t(g):
            await addfile(g, 'red.png'); await ev(g, "document.querySelector('.ltabs button').click()"); l = g.locator('.bar-i').first; r = await l.bounding_box(); t1 = await ev(g, 'X.it().t1'); await dragto(g, (r['x'] + r['width'] - 4, r['y'] + 8), (r['x'] + r['width'] * .5, r['y'] + 8)); t2 = await ev(g, 'X.it().t1'); r = await l.bounding_box(); await dragto(g, (r['x'] + r['width'] / 2, r['y'] + 8), (r['x'] + r['width'] / 2 + 100, r['y'] + 8)); t0 = await ev(g, 'X.it().t0'); return t2 < t1 * .6 and t0 > .5
        await case('時間軸上拖曳圖層：拉尾端改長度，拖中間改時間', t)
        async def t(g):
            async with g.expect_download() as d: await g.click('#btnSave') if False else await ev(g, "document.getElementById('btnSave').click()")
            await addfile(g, 'red.png'); n = await ev(g, 'X.count(X.red)')
            async with g.expect_download() as d: await g.click('#btnSave')
            f = f'{T}/p.json'; await (await d.value).save_as(f); await ev(g, "J.forgetMedia()"); g2 = await fresh(); await g2.set_input_files('#fileProject', f); await g2.wait_for_timeout(900); await ev(g2, 't => J.uiApi.seek(t)', await ev(g, 'J.ui.t')); m = await ev(g2, 'X.count(X.red)'); await g2.context.close(); return n > 3000 and abs(n - m) < 300
        await case('存成專案檔，在另一個瀏覽器打開，圖片還在', t)
        async def t(g):
            await addfile(g, 'prores.mov', 1000); await ev(g, "Object.assign(X.it(), { t0: 0, t1: 2 }); J.ui.project.res = 720; J.ui.project.exportRange = { from: 0, to: 0 }; J.uiApi.replan(); J.uiApi.syncUI()"); await g.click('#btnOut')
            async with g.expect_download(timeout=240000) as d: await g.click('#btnMOV')
            f = f'{T}/out.mov'; await (await d.value).save_as(f); info = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=codec_name,pix_fmt,width,height,nb_frames,r_frame_rate', '-of', 'csv=p=0', f], text=True).strip()
            raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-frames:v', '24', '-pix_fmt', 'rgba', '-f', 'rawvideo', '-']); a = np.frombuffer(raw, np.uint8).reshape(-1, 720, 1280, 4).astype(int); gr = [int(a[i, 40, 60, 1]) for i in range(24)]; print('     ', info, gr)
            return 'png,1280,720,rgba,24/1' in info and all(abs((gr[i + 1] - gr[i]) % 240 - 10) <= 2 for i in range(23)) and a[5, 700, 1270, 3] == 0 and a[5, 40, 60, 3] > 250
        await case('輸出透明 MOV：回讀後背景是透明的，影片逐格正確', t)
        async def t(g):
            if not await ev(g, "(async () => (await J.videoAttempts(1280, 720, 24, 5e6)).length > 0)()"): print('      （這個瀏覽器沒有影片編碼器，略過）'); return True
            await addfile(g, 'png.mov', 800); await ev(g, "Object.assign(X.it(), { t0: 0, t1: 2 }); J.ui.project.res = 720; J.ui.project.exportRange = { from: 0, to: 0 }; J.uiApi.replan(); J.uiApi.syncUI()"); await g.click('#btnOut')
            async with g.expect_download(timeout=240000) as d: await g.click('#btnMP4')
            f = f'{T}/out.mp4'; await (await d.value).save_as(f); raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-frames:v', '24', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']); a = np.frombuffer(raw, np.uint8).reshape(-1, 720, 1280, 3).astype(int); gr = [int(a[i, 200:240, 100:140, 1].mean()) for i in range(len(a))]; print('     ', len(a), gr); return a[5, 200:240, 100:140, 0].mean() > 170 and all(6 <= (gr[i + 1] - gr[i]) % 224 <= 13 for i in range(20) if gr[i + 1] > gr[i])
        await case('輸出 MP4：影片圖層逐格對上', t)
        async def t(g):
            a = await ev(g, "(() => { const S = J.ui, r = []; for (let i = 0; i < 24; i++) { const t = S.plan.duration * (i + .5) / 24, A = (S.plan.layers = null, X.px(t, { noPost: false })); S.plan.layers = { order: J.LAYER_BASE.slice(), st: {}, items: {} }; r.push(X.diff(A, X.px(t, { noPost: false }))); } S.plan.layers = null; return r; })()"); print('     ', a); return max(a) < 300
        await case('開啟圖層後，沒改的部分和原本的畫面一致', t)
        async def t(g):
            await ev(g, "J.castAddFiles; J.ui.project.cast = Object.assign(J.castDefault(), { on: true, items: [{ id: 'demo1', name: 'A', demo: 1 }] }); J.castPut('demo1', J.castDemo(1)); J.uiApi.replan()"); await g.wait_for_timeout(200); c = await ev(g, "(() => { const S = J.ui, s = J.castShotAt(S.plan, S.t), p = J.castPose(s, J.castArt(s.who), S.plan.W, S.plan.H, false); return [p.x / S.plan.W, .45]; })()"); await click(g, *c); s = await ev(g, 'J.editor.sel'); await dragto(g, await view(g, *c), await view(g, c[0] - .08, c[1] + .05)); d = await ev(g, 'J.ui.project.overrides[1].cast'); return s['t'] == 'cast' and abs(d['dx'] + .08) < .02 and abs(d['dy'] - .05) < .02
        await case('人物也用同一種外框移動', t)
        async def t(g):
            await pick_text(g); ok = await g.locator('.selbox').first.is_visible(); w = await ev(g, 'document.documentElement.scrollWidth <= innerWidth + 1'); return ok and w
        await case('手機寬度（390）可以點選，也不會左右捲動', t, vp=(390, 844))
        await b.close()
    print(f'{sum(res)}/{len(res)} 通過'); sys.exit(0 if all(res) else 1)
asyncio.run(main())
