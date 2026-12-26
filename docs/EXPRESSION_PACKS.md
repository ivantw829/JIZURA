# 新增零件

零件是版面、進場、退場、裝飾、背景這些可以抽選的表現方式。一組零件是一個檔案 `src/11p_名稱.js`，只做註冊，不修改核心檔案。

更完整的欄位說明（英文）在[原版的文件](https://github.com/852wa/JIZURA/blob/main/docs/EXPRESSION_PACKS.md)，兩邊的介面相同。

## 骨架

```js
/* JIZURA pack: 名稱 */
(() => {
'use strict';
const E = J.E, P = '名稱';
J.register('decor', 'myRing', { name: '我的圓環', tags: ['pop', 'graphic'], w: 1, layer: 'front',
  draw(env, bb, d) {
    const a = E.outExpo(J.clamp(env.lt / 0.35)) * (1 - E.inCubic(env.pOut)), b = J.centerBB(env, bb);
    env.circle(b.cx, b.cy, env.H * 0.3 * a, null, env.sc.accent, 4, a);
  } }, P);
})();
```

代號是不重複的英文，`name` 是介面上顯示的繁體中文名稱。原有零件的名稱集中在 `src/11z_names.js`，新零件直接寫在 `name` 就好。

## 每一類要提供什麼

| 類別 | 函式 | 說明 |
| :--- | :--- | :--- |
| `layout` 版面 | `fits(n)`、`plan(rng, cut, st)`、`render(env)` | 歌詞一定要用 `J.mainDraw` 畫，並回傳歌詞的範圍 |
| `enter` 進場 | `apply(env, it, p)` | `p` 從 0 到 1，`p = 1` 時要剛好是靜止的樣子 |
| `exit` 退場 | `apply(env, it, p)` | `p = 1` 時要完全消失 |
| `hold` 停留 | `apply(env, it, amt)` | `amt = 0` 時不能有任何變化 |
| `decor` 裝飾 | `draw(env, bb, d)` | `layer` 是 `back` 或 `front`，`bb` 可能是 `null` |
| `treat` 文字效果 | `apply(env, it, P)` | 保留 `it.color` 當作文字顏色 |
| `bg` 背景 | `plan(rng, st)`、`draw(env, P)` | 對比要低，文字才讀得清楚 |
| `cam` 運鏡 | `get(env, P)` | 回傳 `{x, y, s, rot, blur}` |
| `fx` 全畫面特效 | `draw(ctx, ev, k, info)` | 直接處理像素，`k` 是 0 到 1 的進度 |
| `trans` 轉場 | `draw(ctx, A, B, p, info)` | A 是上一個片段，B 是這個片段 |

## 規則

- 位置和大小一律用 `env.W`、`env.H` 的比例，橫式與直式都要能看。
- 只用 `env.sc` 裡的顏色，使用者改色時才會跟著變。
- 不可以用 `Math.random()`。`plan` 裡用 `rng`，繪製時用 `J.r(種子, 編號)`，同一個種子的結果才會相同。
- 版面和裝飾每一格會被呼叫 3 次（兩次色差、一次本體）。直接用 `ctx` 畫的時候，要先判斷 `env.pass === 'main'`。
- 裝飾、背景和全畫面特效會自動出現在「加入」分頁，也能當成獨立圖層使用，所以不能假設一定有歌詞。
- 不連接網路，也不呼叫任何服務。
- 新的零件組要預設關閉，並執行 `node tools/check_seed_compat.js`，確認舊的結果沒有改變。
