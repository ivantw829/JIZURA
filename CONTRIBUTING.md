# 參與貢獻

歡迎修正錯誤、改進文字與新增零件。原版就有的功能，建議直接到[原版專案](https://github.com/852wa/JIZURA)提出。

## 不會加入的功能

- 需要連接外部伺服器或服務的功能，例如帳號、雲端儲存、統計追蹤。唯一的例外是 Google Fonts 的字型
- AI 功能，包括不連網的

## 開 PR 前

1. 執行 `python3 build.py`，並通過 `dev/ui_test.py`、`dev/editor_test.py` 與 `tools/check_seed_compat.js`
2. 新零件放在獨立的零件組，預設關閉，做法見 [docs/EXPRESSION_PACKS.md](docs/EXPRESSION_PACKS.md)
3. 介面文字使用臺灣的繁體中文，直接寫在程式裡
4. 測試素材不要使用別人的歌曲、歌詞或圖片
