# JIZURA 字面：After Effects 面板（CEP 版）

在 After Effects 裡使用網頁版的畫面。決定編排後按「在 AE 建立合成」，就會做出可以繼續編輯的合成。

- 支援 After Effects 2022（22.0）以後的版本，Windows 與 Mac 都可以使用
- 面板本體是 `com.852wa.jizura` 資料夾
- 圖片、影片、自己加的文字與特效圖層，以及單一物件的位置調整，不會帶進合成

## 安裝

1. 把整個資料夾解壓縮到方便的位置，不要移動裡面的 `com.852wa.jizura`。
2. 執行安裝檔。
   - Mac：連點兩下 `install_mac.command`。如果顯示無法打開，按右鍵再選「打開」。
   - Windows：連點兩下 `install_win.bat`。
3. 重新啟動 After Effects，開啟「視窗 > 延伸功能 > JIZURA」。

## 製作簽署過的 .zxp（要發給別人時）

1. 取得 Adobe 的 ZXPSignCmd（在 GitHub 的 Adobe-CEP／CEP-Resources），放進這個資料夾。
2. 執行 `sign_zxp_mac.sh` 或 `sign_zxp_win.bat`。憑證密碼用環境變數 `JIZURA_CERT_PASS` 指定。

## 無法使用時

- 選單裡找不到：完全結束 After Effects 再開啟，仍然沒有就重新執行安裝檔。
- 無法連線 After Effects：關閉面板再開啟，並確認 `com.852wa.jizura/jsx/` 裡有 `host.jsx` 和 `jizura_core.jsx`。
