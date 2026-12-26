<p align="center">
  <img src="docs/icon.svg" width="96" height="96" alt="JIZURA 字面圖示">
</p>

<h1 align="center">JIZURA 字面（星夜改版）</h1>

<p align="center">
  貼上歌詞、放進人物圖片，自動排成會動的歌詞影片。
</p>

<p align="center">
  <img src="https://img.shields.io/badge/%E7%89%88%E6%9C%AC-v0.15.0-8f9bff" alt="版本 v0.15.0">
  <img src="https://img.shields.io/badge/%E5%85%8D%E5%AE%89%E8%A3%9D-%E9%96%8B%E5%95%9F%E5%8D%B3%E7%94%A8-1b1b2e" alt="免安裝，開啟即用">
  <img src="https://img.shields.io/badge/%E6%AD%8C%E6%9B%B2%E8%88%87%E5%9C%96%E7%89%87-%E4%B8%8D%E4%B8%8A%E5%82%B3-b07cff" alt="歌曲與圖片不上傳">
  <img src="https://img.shields.io/badge/%E4%BB%8B%E9%9D%A2-7%20%E7%A8%AE%E8%AA%9E%E8%A8%80-1b1b2e" alt="介面有 7 種語言">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1b1b2e" alt="MIT License"></a>
</p>

<p align="center">
  <a href="https://ivantw829.github.io/JIZURA/zh-hant/"><b>線上使用</b></a>
  ・
  <a href="CHANGELOG.md">更新紀錄（日文）</a>
  ・
  <a href="https://github.com/852wa/JIZURA">原版專案</a>
</p>

<p align="center">
  其他語言介面：<a href="https://ivantw829.github.io/JIZURA/">日本語</a>・<a href="https://ivantw829.github.io/JIZURA/en/">English</a>・<a href="https://ivantw829.github.io/JIZURA/zh-hans/">简体中文</a>・<a href="https://ivantw829.github.io/JIZURA/ko/">한국어</a>・<a href="https://ivantw829.github.io/JIZURA/id/">Bahasa Indonesia</a>・<a href="https://ivantw829.github.io/JIZURA/vi/">Tiếng Việt</a>
</p>

<p align="center">
  <img src="docs/cast-editor.jpg" alt="編輯畫面：左邊是歌詞與行列表，中間是預覽畫面與時間軸，右邊是隨機生成按鈕、零件組與人物素材" width="760">
</p>

---

JIZURA 字面是在瀏覽器裡製作歌詞動態影片的工具。貼上歌詞後，程式會從 1,700 多種版面、動態、裝飾與轉場零件中挑選組合，排成一支影片，可以直接輸出 MP4。整個工具是一個網頁，不用安裝，也不用帳號，歌詞、歌曲和圖片都在你的瀏覽器裡處理，不會上傳。

> 這是 [852wa/JIZURA](https://github.com/852wa/JIZURA) 的 **Fork**，原作者是 hakoniwa，採 MIT License。這個版本以原版 v0.14.2 為基礎，加上人物素材、星夜零件組、整句一起動與新介面，原版的零件和 7 種語言全部保留。

## 目錄

**給使用者**：[這一版多了什麼](#這一版多了什麼)・[開始使用](#開始使用)・[歌詞寫法](#歌詞寫法)・[功能](#功能)・[快捷鍵](#快捷鍵)・[After Effects 面板](#after-effects-面板)・[隱私](#隱私)・[使用限制](#使用限制)・[常見問題](#常見問題)・[問題回報](#問題回報)

**給開發者**：[設計原則](#設計原則)・[建置與測試](#建置與測試)・[專案結構](#專案結構)・[參與貢獻](#參與貢獻)・[開發方式](#關於這個改版的開發方式)・[授權](#授權)

## 這一版多了什麼

| 項目 | 說明 |
| :--- | :--- |
| 人物素材 | 放進去背圖片，和歌詞一起排版、一起輸出 |
| 星夜零件組 | 28 種零件和 3 套配色，介面上以「★」標示 |
| 整句一起動 | 不會抽到逐字出現、回彈和劇烈晃動的動畫 |
| 新介面 | 深色配色、單行頂端列、時間軸上的人物素材列 |

### 人物素材

- 可以加入最多 12 張圖片，建議使用去背的 PNG 或 WebP，也可以把圖直接拖進視窗。
- 每一句會自動安排人物在左、中、右，以及全身、半身或特寫，歌詞會讓開人物。
- 影片暫停時，在預覽畫面拖曳可以移動人物，滾輪調整大小，連點兩下還原，只會改到目前這一句。
- 兩個人物可以輪流出場，也可以偶爾同框，色調有原色、夜色與黑白。
- MP4、連續 PNG 和透明 PNG 都會包含人物。

### 星夜零件組

包含長星芒背景、碰到星芒的部分會變成輪廓的文字、整句滑入、遮罩展開與橫向撕裂切換。在「主題」選「星夜」，再按「隨機生成一版」就會套用。

## 開始使用

1. 開啟[線上版](<https://ivantw829.github.io/JIZURA/zh-hant/>)，第一次進入會有 6 步的使用導覽，可以略過
2. 在左邊貼上歌詞，一行是一句
3. 按「匯入歌曲」，程式會偵測節拍並對齊片段。想自己對時間，就按「點擊對拍」，在每一句開始時按空白鍵
4. 在右邊的「素材」加入人物圖片，還沒有圖時可以「先用替身試排」
5. 按「隨機生成一版」，直到出現喜歡的版本，再逐句微調
6. 選擇畫面比例、解析度與影格率，輸出 MP4

建議使用 Chrome 或 Edge。Safari 16.4 以上與 Firefox 130 以上也能開啟，能不能輸出 H.264 的 MP4 要看瀏覽器與作業系統，不能輸出時仍然可以預覽和輸出連續 PNG。

## 歌詞寫法

| 寫法 | 效果 |
| :--- | :--- |
| `晚風把影子/拉成一條線` | 用 `/` 指定片段的切點 |
| `*微光*` | 強調這個詞，比較容易用上大字和醒目的動態 |
| 行尾加 `!` | 加上閃光與晃動 |
| `歌詞\|註解` | 註解以小字顯示 |
| `[01:23.45]歌詞` | 直接使用 LRC 的時間 |
| `[間奏 8]` | 8 秒間奏，只有背景與裝飾 |

也可以讀取 `.lrc`、`.srt` 與 `.vtt` 檔，直接拖進視窗即可。

## 功能

### 編排

- **隨機生成一版**：風格、氛圍、動態、配色與編排整組換新，隨時可以回到上一個方案。
- **逐句調整**：每一句都能改歌詞、改片段數、單獨重抽，滿意的句子可以鎖定。
- **逐片段替換**：進階模式可以指定某個片段的版面、進場、退場、裝飾、背景或運鏡。
- **主題與零件組**：除了星夜，還有文字排版、動態文字、和風、恐怖等方向，不想用的零件可以關掉。

### 輸出

- MP4（可包含歌曲）、連續 PNG 與透明 PNG。
- 綠幕與黑幕背景，方便疊在其他影片上。
- 畫面比例有 16:9、9:16、4:3、3:4、1:1、4:5 與 21:9，解析度從 720p 到 4K，影格率為 24、30 或 60 fps。
- 可以只輸出選取的句子，也能匯出 LRC 與 After Effects 用的編排資料。

## 快捷鍵

| 按鍵 | 動作 |
| :--- | :--- |
| `空白鍵` | 播放或暫停，對拍時記下一句的開始 |
| `←` `→` | 前後移動一格，加按 `Shift` 移動 1 秒 |
| `R` | 隨機生成一版 |
| `D` | 重抽目前這一句 |
| `L` | 鎖定或解鎖目前這一句 |
| `Ctrl` / `⌘` + `Z` | 復原歌詞與時間的修改 |

## After Effects 面板

面板可以把編排做成 After Effects 裡能繼續編輯的合成。

| 檔案 | 說明 |
| :--- | :--- |
| [JIZURA_AE.jsx](https://ivantw829.github.io/JIZURA/JIZURA_AE.jsx)・[英文版](https://ivantw829.github.io/JIZURA/JIZURA_AE_en.jsx) | 指令碼面板 |
| [JIZURA_CEP.zip](https://ivantw829.github.io/JIZURA/JIZURA_CEP.zip)・[英文版](https://ivantw829.github.io/JIZURA/JIZURA_CEP_en.zip) | CEP 面板，在 After Effects 裡使用網頁版的畫面 |

安裝步驟寫在原版的[日文說明](README.ja.md)與[英文說明](README.en.md)。這個改版只用模擬環境檢查過指令碼面板，還沒有在真正的 After Effects 上測試，CEP 面板也尚未測試。

## 隱私

- 歌詞、歌曲與圖片都在瀏覽器裡處理，沒有自己的伺服器，不上傳任何資料
- 匯入的歌曲與圖片會存在這個瀏覽器裡，重新開啟頁面時不用再匯入，按「初始化」可以清除
- 唯一載入的外部資源是 Google Fonts 的字型，離線時改用電腦裡的字型
- 儲存專案時，人物圖片會一起存進 `.json` 檔，分享檔案前請留意

## 使用限制

- After Effects 面板不會帶入人物圖片，要在 After Effects 裡自己放，星夜零件會換成相近的零件
- 開啟「中央留空」時不會顯示人物素材
- 程式不會幫圖片去背，要先準備好背景透明的圖
- 手機可以使用，但較長的歌曲或高解析度輸出建議用電腦

## 常見問題

**Q：做出來的影片可以商用嗎？**
可以。影片與圖片的權利屬於製作的人，商用與非商用都能使用，但歌詞、歌曲與人物圖片的權利仍屬於各自的權利人，使用前請確認已取得授權。

**Q：會用到 AI 嗎？**
工具本身不會。編排是程式依規則與亂數從零件中挑選，不連接任何 AI 服務。

**Q：原版存的專案可以打開嗎？**
專案格式沿用原版。新零件與新開關預設關閉，既有 27 種風格的自動編排經比對與 v0.14.2 相同。第一次開啟時的示範畫面會先打開星夜與替身人物。

**Q：可以離線使用嗎？**
可以。下載 `zh-hant/index.html`，用瀏覽器打開即可，字型會改用電腦裡的。

## 問題回報

人物素材、星夜零件組與新介面是這個改版加上的，相關問題請不要回報給原作者。這個 repo 目前沒有開放 Issues，可以直接開 [Pull Request](https://github.com/ivantw829/JIZURA/pulls) 修正。

如果問題在[原版網站](https://852wa.github.io/JIZURA/zh-hant/)也會發生，再到[原版的 Issues](https://github.com/852wa/JIZURA/issues) 回報。

---

## 技術文件

以下是給開發者與貢獻者的說明。

## 設計原則

- 沿用原版的方針：只靠靜態網頁運作，不連接外部服務，也不加入 AI 功能
- 每種語言建置成一個 HTML 檔，下載後可以單獨使用
- 新增的零件組預設關閉，同一個種子的既有結果不能改變

## 建置與測試

建置只需要 Python 3，測試另外需要 Node.js，介面測試需要 Playwright。

| 指令 | 說明 |
| :--- | :--- |
| `python3 build.py` | 產生 7 種語言的網頁 |
| `node tools/export_ae_data.js` | 修改 `src/` 後，更新 After Effects 面板用的資料 |
| `python3 build_ae.py` | 產生指令碼面板 |
| `python3 build_cep.py` | 產生 CEP 面板 |
| `node tools/check_seed_compat.js` | 檢查同一個種子的結果是否與基準相同 |
| `python3 tools/check_i18n.py` | 檢查各語言的翻譯 |
| `python3 dev/ui_test.py` | 介面測試 |

網站由 GitHub Pages 代管，推送到 `main` 就會重新部署。建置後的檔案也在 repo 裡，修改 `src/` 或 `app/` 後要先執行 `build.py` 再推送。

## 專案結構

```
index.html                 日文版網頁（建置產物）
en/ zh-hant/ zh-hans/      其他語言的網頁（建置產物）
ko/ id/ vi/
src/                       引擎與零件
  08_planner.js            決定每一句的編排
  08c_cast.js              人物素材的排版與繪製（本改版新增）
  09_render.js             畫面繪製
  11_export.js             輸出 MP4 與 PNG
  11p_*.js                 各組零件，11p_star.js 是星夜（本改版新增）
  12_ui.js                 介面
  12b_cast_ui.js           素材面板與拖曳操作（本改版新增）
app/                       頁面骨架、樣式與翻譯
ae/ cep/                   After Effects 面板的原始碼
vendor/                    內建的程式庫
dev/ tools/                測試與檢查工具
docs/EXPRESSION_PACKS.md   新增零件的說明（日文）
```

## 參與貢獻

歡迎修正錯誤、改進翻譯與新增零件。想改進原版就有的功能，建議直接到[原版專案](https://github.com/852wa/JIZURA)提出，所有使用者都能受惠。

開 PR 前請確認：

1. 不加入外部網路請求與 AI 功能
2. 新零件放在獨立的零件組，預設關閉
3. 通過種子相容檢查與介面測試
4. 新增的介面文字補齊 7 種語言

原版的貢獻方針見 [CONTRIBUTING.md](CONTRIBUTING.md)（日文與英文）。

## 關於這個改版的開發方式

原版由 hakoniwa 開發。v0.15.0 的改版內容由 Anthropic 的 Claude 撰寫，包括程式碼、介面文字、測試與這份說明，作者負責提出需求與決定方向。

AI 寫的程式碼一樣可能有錯，發現問題歡迎直接修正。

## 授權

[MIT License](LICENSE)，原版著作權屬於 hakoniwa。可以自由使用、修改、散布，但請保留授權聲明。內建程式庫與字型的授權見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

原版的完整說明另有[日本語](README.ja.md)・[English](README.en.md)・[한국어](README.ko.md)・[Bahasa Indonesia](README.id.md)・[Tiếng Việt](README.vi.md)。
