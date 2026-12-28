# 研途雷達 GradRadar TW

[開啟研途雷達](https://chenyi-yuan.github.io/gradradar-tw/) 或執行 npm.cmd run build 後，以 Edge 或 Chrome 開啟 dist/研途雷達.html。若要維護資料或開發，請使用以下指令。追蹤清單保存在瀏覽器，使用不同檔案位置、網址或連接埠可能看到不同清單。無痕模式或清除網站資料可能使清單消失。

## 本機開發

請使用 Node.js 22.15 或更新的 22.x 版本，在本專案資料夾開啟 PowerShell。已安裝套件時可略過第一行。

```powershell
npm.cmd ci
npm.cmd run dev
```

開啟終端機顯示的網址，通常是 http://localhost:5173 。按 Ctrl+C 停止。每次建置都會重建 dist 與單檔版。網站版請使用 HTTP 預覽，直接開檔請選單檔版。

## 建立自己的 GitHub Pages 站台

1. 建立空的公開 GitHub 儲存庫，例如 `gradradar-tw`，不要預先建立 README。在 GitHub 儲存庫的 Settings → Pages → Build and deployment → Source 選取 **GitHub Actions**。若尚無分支，先完成下一步，設定後再到 Actions 重新執行工作流。
2. 在含有 package.json 和 .github 的專案根目錄執行下列 PowerShell 指令。先確認 git rev-parse 顯示的目錄就是專案本身，再加入檔案。請勿提交個人備份、原始簡章或未公開的草稿。

```powershell
git init -b main
git rev-parse --show-toplevel
git add .github .gitignore AGENTS.md README.md docs examples tests *.ts *.mjs *.js index.html style.css package.json package-lock.json tsconfig.json data scripts
git status --short
git commit -m "建立研途雷達 GradRadar TW與 GitHub Pages 部署流程"
$account = Read-Host "GitHub 帳號或組織"
$repo = Read-Host "儲存庫名稱"
git remote add origin "https://github.com/$account/$repo.git"
git push -u origin main
```

3. 在 Actions → 發布研途雷達 GradRadar TW 查看建置與部署結果。成功後從部署摘要開啟網站，通常為 `https://帳號.github.io/儲存庫名稱/`。如第一次執行時 Pages 尚未啟用，完成設定後按 Re-run all jobs。也可在 main 分支使用 Run workflow。

工作流只發布 dist。一般專案從 GITHUB_REPOSITORY 自動取得子路徑，帳號首頁型儲存庫與本地預設使用根路徑。網站以同一入口切換清單與搜尋，重新整理無須 404 轉址。若後續使用自訂網域根路徑，需同步調整 vite.config.ts 和 offline.mjs 的基底判斷。

## 本機模擬子路徑

```powershell
$env:GITHUB_ACTIONS = "true"
$env:GITHUB_REPOSITORY = "example/gradradar-tw"
npm.cmd run build
npm.cmd run preview
```

開啟預覽網址下的 `/gradradar-tw/`，確認重新整理後能載入分組。按 Ctrl+C 後關閉該終端機，在新終端機執行一般開發指令。

## 備份報考清單

到「個人精選」選「匯出個人設定」，在另一台裝置選「匯入並合併設定」。備份包含目前學年度、各年度收藏識別碼與個人備註，匯入會去重、略過不存在的分組，按最新簡章重算撞期。資料保留在本機，網站不會上傳備份。搬移網址或從離線版切換到 Pages 前，請先匯出。

## 試用

- 內建 116 學年度 20 校 111 筆，其中資電 52 筆、工程與數理 59 筆。已核對 33 筆（資電 17、工程與數理 16），詳見[本輪 102 筆查核紀錄](docs/verification-116.md)。剩餘 78 筆為模擬情境，名稱與分組參考台灣校系生態。範例的分組、名額、日期、考科、研究標籤與遞補均為測試資料，無法據此判定報考資格或實際安全名次。校方網站提供查證起點。
- 勾選「資工六科內或純書審」，可找出只需準備六科中部分或全部科目的組別及純書審組。資料結構和演算法合併為單一標籤。自訂科目是可接受範圍，排除條件優先。同一類研究領域任一符合即可。
- 首次進站自動載入四大四中二科的十個核心組。打開「個人精選」查看中央與中正 2 月 6 日、成大與中山 2 月 7 日的模擬撞期。點日期旁的項目查看評分與時程。只比對同一學年度內的考試日期，請另核對時段、共卷規定與交通。
- 系所參考包含[臺大招生系所表](https://www.aca.ntu.edu.tw/WebUPD/aca/LocalAdmissionClass/115%E6%8B%9B%E7%94%9F%E7%B3%BB%E6%89%80.pdf)、[陽明交大電機所分組](https://iece.dee.nycu.edu.tw/pages.php?locale=tw&pa=about_research)、[清大電資院](https://eecs.site.nthu.edu.tw/p/412-1005-154.php?Lang=zh-tw)及[臺科大招生網站](https://www.admission.ntust.edu.tw/)。

## 半自動匯入

也可直接編輯根目錄 `data/programs.json`。維持原有識別碼，執行下方驗證與建置後，使用 `git add data/programs.json`、`git commit -m "更新招生資料"`、`git push`。推送至 main 後會自動發布。請勿直接編輯 dist 中的副本。

在專案根目錄執行。先備份 data/programs.json，範例操作會用相同內容更新第一筆。

```powershell
npm.cmd run extract -- examples/sample.html sample.draft.json
npm.cmd run check -- examples/reviewed.json
npm.cmd run import -- examples/reviewed.json
npm.cmd run check
```

1. 將第一行來源換為下載的 PDF、UTF-8 HTML 或 TXT。輸出需使用新檔名。掃描檔請先做文字辨識。草稿含逐頁文字、可能的日期、考科與領域，僅支援含年份的完整日期，否定語句也可能命中。
2. 複製 examples/reviewed.json 為新的 JSON 陣列檔，依照 docs/architecture.md 和 model.ts 逐組人工填寫。草稿不能直接匯入。請核對系所、學年度、名額、考科、配分、日期與來源，只有確認無誤的正式紀錄才設定 demo 為 false、is_verified 為 true 並附上校方簡章網址。無筆試或面試填 null，純書審指定「純書審免筆試」，只有書審加面試時考科填空陣列。
3. 以新檔名取代第二、三行的 examples/reviewed.json。check 只驗證，import 才寫入。相同 id 會更新原組，新增年度或組別請用新的小寫英數連字號 id。正式上線前請自 data/programs.json 移除剩餘範例，保留至少一筆有效資料。
4. 重新驗證並建置。測試使用 tests/fixtures.json 保存的獨立情境。

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build

```





## 校方公告與排程

「榜單查找」顯示校方公開資訊，與簡章核對狀態分開管理。通知到某個名次僅代表校方要求該名次報到，不能推論已完成報到。名單階段也無法換算為備取名次。未列出的學校尚未接入。

- [中山大學資工系](https://cse.nsysu.edu.tw/p/403-1205-2646-1.php?Lang=zh-tw) 掃描索引頁前四則符合年度與管道的公告，分別讀取資工碩與資安碩的通知名次。
- [陽明交通大學資工系](https://www.cs.nycu.edu.tw/announcements) 讀取公告首頁可見的最新備取階段，不擷取考生姓名或准考證號碼。舊公告移出首頁、網站改版、擋海外 IP 或連線失敗時保留原紀錄。考試入學的標題格式仍待當期公告確認。
- 正式儲存庫預設分支請設 main。允許 Actions 使用內建權杖寫入 contents 和 actions，並確認 main 的分支規則允許此工作流提交。機器人只提交 data/admissions-status.json，成功後明確派送 deploy-pages.yml。若推送遭拒請檢查分支規則，若派送失敗可手動執行部署工作流。
- 台灣時間 3～8 月、11～12 月每天 12:30 和 00:30，其餘月份每週一 12:30。GitHub 排程實際啟動可能延遲。也可在 Actions → 更新放榜與遞補公告 → Run workflow 手動執行。公開儲存庫長期無活動時需檢查排程是否仍啟用。
- 10 月切到下一個民國學年度，全年追蹤該招生年度的甄試，3～9 月另查考試入學。每次查詢會更新 last_checked_at，即使排名未變也可能產生提交。last_success_at 表示該來源最後成功解析時間，並非公告刊登時間。查詢失敗、名次倒退或格式無效時保留前次成功值，首次失敗顯示無資料。

本機執行下列指令。第一行需要網路，且僅更新動態狀態檔。第三行會重新產生 JSON Schema，若修改 status.ts 請同步提交。

```powershell
npm.cmd run update:admissions
npm.cmd run check
node --import tsx scripts/update.ts --schema
npm.cmd test
npm.cmd run build
```

新增學校請在 scripts/adapters 實作 Adapter，使用指定校方來源、年度及管道，註冊到 scripts/update.ts，再加入不含個資的測試案例。kind 為 rank 表示通知名次，stage 表示公告階段，兩者均限正整數。狀態結構見 docs/admissions-status.schema.json，跨筆唯一性、時間順序及進度倒退另由程式檢查。

## 擴充學群

在 data/domains.json 設定學群名稱、科目 subjects、研究標籤 tags、系所類別 categories 與快捷條件 presets。各筆 data/programs.json 使用 domain 指向對應學群，以 subject_tags 與 tags 表示考科和研究方向。新增資料通過檢查後再把該學群 enabled 設為 true 並重新建置。目前開放資電與資訊、工程與數理。跨學門組別可在原資料加上 `"secondary_domains": ["management"]`，次學門啟用後即可共用同一筆資料及精選。離線檔或網站換網址前，請先匯出舊清單，於新網站合併匯入。


## 五頁操作與資料判讀

- 首頁 #home 以台灣時間計算日期，優先列出個人精選的時程。官方快訊以兩次擷取的名次、階段或原文網址是否改變判定，並以偵測日標記今天的異動。首次擷取僅建立基準。
- 簡章查找 #explore 可依學校類型、管道、考科、研究標籤交叉搜尋。星號切換精選，「分析」直接帶入該分組。
- 榜單查找 #updates 分開顯示兩校的公開進度與各組模擬遞補紀錄，歷年末位不保證今年錄取。資料仍以校方為準。
- 校系分析 #analysis 展開「選擇比較分組」，勾選一至三筆。手機可橫滑比較。報名人數與錄取率採 stats，實驗室分布採 labs。名額比較只配對同年度、學校、系所、組別與同等來源性質的一般生資料，缺少另一管道時顯示未收錄。歷年錄取與研究統計均為模擬。
- 個人精選 #list 只在瀏覽器完全沒有紀錄時預載。之前使用過舊版可按「恢復預設精選」。清空與重設只處理目前年度與領域，保留備註。匯入會合併精選，已有個人備註優先，不會被備份覆蓋。備份含私人文字，請勿上傳公開儲存庫。

以 data/programs.json 的 seed 標記十校核心組，tier 記錄搜尋分類，route 標記單招、校內聯招或台聯大聯招。session 僅在已確認共用同場筆試時使用。不同考試同日一律提醒，面試亦需核對實際時段。依[陽明交大 116 學年度招生資訊](https://exam.nycu.edu.tw/ma-me.html)，資科工甲組為校內資訊聯招 810，與台聯大系統招生區分。模擬簡章不能視為校方報名指引。

排程使用 GitHub Actions 的 Asia/Taipei 時區，直接以當地月份執行。對應一般日 UTC 04:30 及前一天 16:30，避免跨月漏跑或多跑。工作流只在 main 執行。公開網站部署後可直接開啟 https://帳號.github.io/gradradar-tw/#analysis 等分頁。

## 社群傳聞與社畜未來

點「校系分析」可並排比較至多三個分組，點標題開啟詳情。簡章卡的「查看詳情」也提供相同資料。兩區共用 data/programs.json 的 insights，離線版內嵌同一份資料。只有主動點選外部連結時才需要連網。GitHub Actions 不擷取 Dcard、PTT 或 104，也不改寫這些欄位。

### 資料如何判讀

- 三色燈號為操作示例。展示分組分別以實作、核心課程和在校成績示範三種準備方向，不能據此推論某校偏好本科生、校名或系排。準備標籤是整理建議，未經校方認定為加分項。個案不代表普遍經驗。請以當年度招生簡章及所辦答覆為準。
- 各筆附有社群原文與系所連結。討論參考包含 [資工推甄分享](https://www.dcard.tw/f/graduate_school/p/259912262)、[跨系申請案例](https://www.dcard.tw/f/graduate_school/p/254657121) 與 [找教授經驗](https://www.dcard.tw/f/graduate_school/p/260504738)。短評同時包含編輯整理的查證問題。請自行確認實驗室名額、先修、設備權限與論文要求。
- 職務以 [104 升學就業地圖](https://guide.104.com.tw/career/) 的分類和公開研究方向整理，提供求職關鍵字，未統計個別分組最常見的職稱。未核實的 GPU 配額、流片次數、校企合作數及兩年畢業率不列為事實。
- [海大資工](https://cs.ntou.edu.tw/p/412-1063-7502.php?Lang=zh-tw) 的數字為全系資訊產業工作機會分布，沒有單獨的碩士班比例。其餘分組暫無本組可核對比例，僅能展開 [東華資工碩士班](https://www.csie.ndhu.edu.tw/alumni/%E5%B0%B1%E6%A5%AD%E6%83%85%E5%BD%A2/) 的外校參考。兩者調查對象及分類方式不同，請勿以此比較校系高低。

### 每年本機更新

1. 參考 examples/reviewed.json 編修 insights。更新 reviewed_on（西元 ISO 日期）及 community_sources、lab_source、job_source。review_focus_tags、lab_resource_tags、top_job_roles 為不重複的文字陣列。community_rumor_summary 使用自己的摘要，不複製貼文、姓名或聯絡方式。
2. cross_background_friendly 可選 high、medium、low。rating_basis 的 example 僅供模擬，正式資料無充分依據請填 unknown 並將燈號設為 null。以 reviewed 發布前請核對來源和適用年度。Dcard 搜尋網址會依校名、系所、組別與入學管道產生，毋須手動查詢外站。
3. career_track_ratio 可留 null。若有資料，scope 以 program 表示該組、department 表示全系、external 表示外校。population 標明學制、母體與調查年，source 指向原始報告。values 每項有 label 和 percent，標籤不可重複，比例合計須為 100%。缺少完整分母時不要補造數字。
4. 執行 npm.cmd run check -- examples/reviewed.json 預檢，替換成實際核對的檔名後再執行 npm.cmd run import -- 檔名.json。未附 insights 時會保留同組既有補充資料。接著依上方步驟檢查、建置和推送。禁止把維護作業接入榜單排程。


## 圖表與外觀

- 右上角月亮或太陽切換外觀。「簡章查找」可切換卡片與表格，兩種偏好僅保留於目前瀏覽器。手機版從底部切換五個頁面，開啟篩選後點「查看結果」或按 Esc 關閉抽屜。
- 首頁里程碑依目前學群、學年度有資料的最早與最晚日期繪製，包含模擬時程。報名截止當日至前三個日曆日以紅色提醒。配分條的靛藍、藍、紫依序表示書審、筆試、面試。
- 榜單實線是已查得的校方通知名次。中山資工 116 學年度甄試甲、乙組以 [114 學年度首批](https://cse.nsysu.edu.tw/p/406-1205-345826,r2646.php?Lang=zh-tw) 和 [115 學年度首批](https://cse.nsysu.edu.tw/p/406-1205-368069,r2646.php?Lang=zh-tw) 通知末位中較小者作為虛線。這是歷史首批比較，無法推算最終錄取機率。尚無同組資料或只提供公告階段者不作比較。
- 環狀圖按實驗室數分布，示範資料沒有實際教師人數。個人精選日曆按事件日期排列，紅欄連接同日不同試場的分組，藍帶顯示報名期間。

## 簡章核對、分享與日曆

首頁與簡章查找共用學年度旁的「僅顯示已核對資料」開關。開關不會刪除收藏或隱藏獨立來源的榜單。現有範例均為 is_verified=false、demo=true。完成當年度簡章逐欄核對後才可反轉兩個欄位，並更新校方來源、移除示範評級與未核實統計。快捷膠囊可疊加，必須同時符合所有已選條件，再按一次即可取消。純書審只包含書審占 100% 的組別。

個人精選可匯出目前學年度所有已啟用學門的精選全天行程，含報名截止、筆試、面試與放榜。範例行程在標題標明，無日期則略過。下載後匯入手機或 Google 日曆，後續修改需重新匯出，請自行設定提醒。檔案不含個人備註。

在網站的校系分析選取一至三組，按「複製比較連結」即可分享。網址的 compare 參數依順序保存分組識別碼，不含精選或備註。單檔離線版不提供網址分享。

執行 npm run test:pages 會設定 BASE_PATH=/gradradar-tw，重新建置並檢查靜態資源與兩份 JSON 的前綴。一般建置未指定 BASE_PATH 時，本機使用根路徑，GitHub Actions 使用儲存庫名稱。子頁面使用雜湊路由，重新整理仍載入同一份首頁。

## 雙學門選校

從第二排選擇「⚙️ 工程與數理」，或以 `?domain=engineering#explore` 直接開啟。兩個學門各有四大四中二科十校範本。首訪依進入的學門初始化一次。切換學門不改動精選，可在個人精選加入另一學門預設，或只重設目前學門。清空會移除本學年度所有學門精選，保留備註。時程、搜尋與分析依學門顯示，撞期、個人精選及日曆匯出則跨學門合計。

工程與數理收錄 20 校 34 個分組。9 筆依[臺科大 116 學年度碩士班簡章](https://admission.ntust.edu.tw/var/file/52/1052/img/2674/143224768.pdf)核對報名、考試、放榜、簡章初列名額、配分和考科。PDF 第 2 頁為時程，第 24、25、27、30、37 頁為採用的分則。合卷依準備科目拆成標籤，請展開詳情查看權重與英文門檻。名額後續調整以校方公告為準。核對不涵蓋社群、就業或錄取歷史。另有 7 筆已核對、43 筆保留範例，校方系所及實驗室連結僅供查閱研究方向。工程與數理尚未接入即時榜單。

在本機整理工程簡章時，可用 `npm run extract -- 原始簡章.pdf 線索.json engineering` 載入對應詞表。
