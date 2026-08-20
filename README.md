# 嘸蝦米拆碼查詢（Chrome 擴充套件）

查詢中文字的嘸蝦米（Boshiamy）拆碼與字根。兩種用法：

1. **彈出視窗**：點工具列圖示，輸入或貼上要查的字，即時顯示每個字的全碼／簡碼，點拆碼可複製。
2. **選取查詢**：在任何網頁選取文字 → 按右鍵 → 「查嘸蝦米拆碼」，頁面右上角會浮出結果卡。

拆碼以「鍵帽」呈現，直接對應你要按的鍵。

## 安裝（載入未封裝擴充功能）

1. 解壓縮本資料夾。
2. 開啟 Chrome，網址列輸入 `chrome://extensions`。
3. 右上角開啟「開發人員模式」。
4. 點「載入未封裝項目」，選擇本資料夾（含 `manifest.json` 的那層）。
5. 完成，工具列會出現圖示；建議按釘選圖釘固定。

> 更新資料或程式後，回到 `chrome://extensions` 對本擴充按「重新整理」即可。

## 檔案結構

- `manifest.json`：擴充設定（Manifest V3）
- `popup.html / popup.css / popup.js`：彈出視窗介面與邏輯
- `background.js`：右鍵選單與頁面結果卡（Service Worker）
- `data.json`：字 → 拆碼 對照資料
- `icons/`：圖示

## 拆碼資料來源與版權

`data.json` 由社群維護的 fcitx 嘸蝦米碼表（`fcitx/fcitx-table-extra` 之 `boshiamy.txt`）轉換而成，
格式為「字：拆碼陣列」，拆碼依長度排序（最長者標為「全碼」，較短者標為「簡碼」）。

嘸蝦米輸入法及其編碼由**行易有限公司**開發並擁有權利。本套件僅供個人查詢學習用途，
若需完整、官方且最新的碼表（含 Ext-A/B、日文漢字等），請支持並購買正版：<https://boshiamy.com>。

### 想改用「執行時下載、不內建碼表」

若不想內建 `data.json`，可將 `data.json` 移除，並改為在 `background.js` / `popup.js`
啟動時 `fetch` 公開來源後快取到 `chrome.storage.local`；同時在 `manifest.json` 的
`host_permissions` 加入該來源網域即可。

## 自行重建 data.json

```bash
# 1. 取得公開碼表
curl -sO https://raw.githubusercontent.com/fcitx/fcitx-table-extra/master/tables/boshiamy.txt
# 2. 轉檔（見下方 build_data.py）
python3 build_data.py boshiamy.txt data.json
```

`build_data.py` 內容參見本資料夾附檔。
