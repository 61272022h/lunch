# 午餐偵探展場雲端設定

## Google 試算表
1. 建立空白 Google 試算表，複製網址中 /d/ 與 /edit 之間的 ID。
2. 選「擴充功能 → Apps Script」，將 Code.gs 內容貼入並儲存。
3. 在「專案設定 → 指令碼屬性」新增 SPREADSHEET_ID（試算表 ID）及 ADMIN_KEY（自行設定足夠長的隨機管理密碼，建議至少 24 字元）。
4. 選「部署 → 新增部署作業 → 網頁應用程式」。執行身分選自己，存取權選任何人（若學校帳號政策不允許，請洽管理員）。授權存取試算表並部署。
5. 複製以 /exec 結尾的網址，填入 cloud-config.js 的 EXHIBIT_CLOUD_URL。
6. 把 cloud-config.js、cloud-client.js 和各自 HTML 一起上傳至護照及 lunch 的 GitHub Pages 根目錄。護照使用 index.html，第一展間將 lunch-time-machine.html 改名 index.html，並上傳 food-images 資料夾。兩處設定相同的 /exec 網址。
7. 使用兩台裝置測試投票、留言及領章。護照後台輸入 ADMIN_KEY 查詢並下載雲端 CSV。試算表的 ExhibitEvents 分頁保存逐筆事件。

## 注意
- 未填網址時仍是本機模式。舊瀏覽器資料不會自動上傳；既有留言與票數需另行匯入。
- 第一展間約每 20 秒更新公開票數與留言。網路中斷時資料暫存於該瀏覽器並重試，清除網站資料會遺失未同步資料。護照進度依分頁保存，請使用「換下一位」。
- 公開留言可被其他訪客讀取，請勿輸入姓名、聯絡資料等個資。公開網頁端點可被濫用，正式大量使用前請評估學校的資料管理與防濫用需求。
- 管理碼只在 Apps Script 的指令碼屬性與管理者輸入框使用，勿放入公開 GitHub 檔案。Google 試算表請維持私人。
- 修改 Code.gs 後需在部署管理中建立新版本。Apps Script 有執行配額，請依展場人數測試。
