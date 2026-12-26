"""把 src/、app/、vendor/ 組成單一檔案的網頁 index.html（繁體中文）。
用法：python3 build.py            -> index.html、zh-hant/index.html（舊網址轉址）、sitemap.xml
      python3 build.py --dev      -> 另外產生 dev/www/ 給測試工具使用"""
import datetime, glob, os, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
BASE = 'https://ivantw829.github.io/JIZURA/'
TITLE = 'JIZURA 字面｜歌詞動態影片編輯器'
DESC = '貼上歌詞、放進圖片與影片，排成會動的歌詞影片，直接在瀏覽器輸出 MP4 或透明 MOV。'
read = lambda p: open(p, encoding='utf-8').read()
VERSION = read('VERSION').strip()
js = '\n'.join(read(f) for f in sorted(glob.glob('src/*.js')))
mux = '/*! mp4-muxer v5.2.2 | MIT License | (c) 2023 Vanilagy | see THIRD_PARTY_NOTICES.md */\n' + read('vendor/mp4-muxer.min.js')
html = f'''<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{BASE}">
<meta property="og:type" content="website">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{BASE}">
<meta name="twitter:card" content="summary">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<style>
{read('app/style.css')}
</style>
</head>
<body>
{read('app/body.html').replace('@VERSION@', VERSION)}
<script>
{mux}
</script>
<script>
{js.replace('@VERSION@', VERSION)}
</script>
</body>
</html>
'''
open('index.html', 'w', encoding='utf-8').write(html)
print('index.html', len(html), 'bytes')
# 0.15 以前的繁中網址
os.makedirs('zh-hant', exist_ok=True)
open('zh-hant/index.html', 'w', encoding='utf-8').write(f'<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>{TITLE}</title><link rel="canonical" href="{BASE}"><meta http-equiv="refresh" content="0;url=../"><a href="../">前往 JIZURA 字面</a></html>\n')
open('sitemap.xml', 'w', encoding='utf-8').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>{BASE}</loc><lastmod>{datetime.date.today().isoformat()}</lastmod></url>\n</urlset>\n')
if '--dev' in sys.argv:
    os.makedirs('dev/www', exist_ok=True)
    open('dev/www/jizura.js', 'w', encoding='utf-8').write(js)
    open('dev/www/test.html', 'w', encoding='utf-8').write(read('dev/test.html'))
    print('dev/www ready: cd dev/www && python3 -m http.server 8765')
