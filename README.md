# TripTogether 旅伴共編

TripTogether 是以 React、TypeScript、Tailwind CSS 與 Firebase 建立的多人旅行協作 SPA。旅伴可以共同編輯每日行程、開啟 Google Maps、記錄不同幣別支出，並在沒有匯率時依幣別分開結算。

## 本機啟動

```bash
npm install
npm run dev
```

未設定 Firebase 時，系統會自動使用瀏覽器 `localStorage` 示範模式。點選「直接進入示範旅程」即可完整操作。

## Firebase 設定

1. 將 `.env.example` 複製為 `.env.local`，填入 Firebase Web App 設定。
2. 在 Firebase Console 啟用 Google、電子郵件／密碼登入。
3. 建立 Cloud Firestore，並在正式環境開啟 App Check。
4. 執行 `npx firebase login` 與 `npx firebase use --add` 選擇專案。
5. 執行 `npm run build && npx firebase deploy`。

GitHub Actions 自動部署需要在 repository 設定 `FIREBASE_SERVICE_ACCOUNT`（完整 service account JSON）與 `FIREBASE_PROJECT_ID` 兩個 Secrets。尚未設定時，型別、測試與建置仍會執行，部署步驟會清楚標示為略過。

專案已將 `firebase-tools` 安裝為開發依賴，因此不需要全域安裝。CLI 可用 `npx firebase --version` 驗證。

## Firebase MCP

專案根目錄的 `.mcp.json` 已註冊官方 Firebase MCP Server：

```json
{
  "mcpServers": {
    "firebase": {
      "command": "npx",
      "args": ["firebase", "mcp"]
    }
  }
}
```

重新開啟支援 MCP 的開發工具後即可使用。首次使用 Firebase 服務仍需執行 `npx firebase login` 完成自己的帳號授權。

## 驗證

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run test:rules
```

`test:rules` 需要 Java 21 或以上，並會透過 Firebase Emulator 自動啟動 Firestore。

## 多幣別原則

- 金額使用各幣別的最小單位整數儲存，避免浮點誤差。
- 使用者可以輸入任意三碼幣別代號。
- 沒有手動匯率的支出永遠保留在原幣別中分開計算。
- 匯率必須由使用者明確輸入並套用，系統會保存當下快照；未來可在不改變結算核心的情況下換成匯率 API。
