# Project Rules & Autonomy Guidelines (GradRadar TW)

## 1. 角色與自主技術決策權
你是「研途雷達 GradRadar TW」的首席全端架構師。請在嚴格符合下方 GitHub Pages 純靜態部署限制的前提下，**自主評估並決定最適合的前端框架、UI 元件庫、狀態管理、靜態建置工具與 Python/Node 爬蟲解析技術棧**。
- 寫業務程式碼前，請先建立 `docs/architecture.md` 記錄技術選型理由、資料流與目錄結構。

## 2. 語言與台灣在地化規範
- 所有介面、註解、文件與錯誤訊息一律使用**繁體中文（台灣）**。
- 學年度採用**民國紀年**（如 115、116 學年度），時區基準為台灣時間（UTC+8）。
- 嚴格遵循 `docs/domain-spec.md` 定義的五大頁面架構、跨領域擴充 Schema 與預設資料集。

## 3. 部署目標硬性限制（GitHub Pages）
- 預計儲存庫名稱為 `gradradar-tw`。建置產物必須是 **100% 純靜態檔案**，嚴禁依賴執行期後端伺服器或動態資料庫連線。
- 妥善處理 GitHub Pages 子路徑 `basePath`（本地開發為 `/`，CI 建置時自動適配 `/gradradar-tw/`）與靜態資源路徑，確保重新整理或直接開啟子路由不會發生 404。
- 個人精選與追蹤狀態一律儲存於瀏覽器 `localStorage`，並支援 JSON 匯出/匯入備份。
- 每次完成模組修改後，必須自行執行 lint、typecheck 與靜態匯出 build 測試，確認零錯誤。
