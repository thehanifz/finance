# FINANCE TRACKER WEB APP - FULL IMPLEMENTATION

Complete finance tracker with Google Sheets integration and modern UI.

## BACKEND SPECS (Node.js 18+ Express)
package.json dependencies:
express, express-session, googleapis, google-auth-library, cors, helmet, express-rate-limit, uuid, node-cron, dotenv, jsonwebtoken

Struktur:
src/
├── server.js
├── routes/auth.js
├── routes/admin.js
├── routes/webhook.js
├── services/googleSheets.js
├── services/auth.js
├── services/finance.js
├── middlewares/requireAdmin.js
└── config/google.js

PORT dari .env (default 4000)

## AUTH FLOW
GET /auth/google → Google OAuth redirect
GET /auth/google/callback → validate ADMIN_EMAILS → session
GET /api/admin/me → {email, name, picture}

## CRITICAL: SETIAP TRANSAKSI WAJIB 2 REKENING
source_account_id: rekening ASAL uang keluar/masuk
destination_account_id: rekening TUJUAN uang masuk/keluar

Contoh:
Gaji → source=null, dest=ACC-MANDIRI
Investasi Mandiri→Bibit → source=ACC-MANDIRI, dest=ACC-BIBIT
Piutang A → source=ACC-MANDIRI, dest=null
Bayar piutang → source=null, dest=ACC-JAGO

## ENDPOINTS (semua /api/admin/* pakai requireAdmin middleware)
POST /api/admin/transactions
Body: {date, type(income/expense/investment), category/newCategory, amount, source_account_id, destination_account_id, investment_symbol?, units?, note?}

GET /api/admin/transactions?month=2026-02&account=ACC-MANDIRI

GET /api/admin/categories → {income:[], expense:[], investment:[]}
POST /api/admin/categories → {type, category, description}

GET /api/admin/accounts

GET /api/admin/settings
POST /api/admin/settings → {MAX_PIUTANG: 5000000}

POST /api/admin/debts → {person_name, principal_amount, due_date, source_account_id}
POST /api/admin/debts/:id/payments → {amount, to_account_id}

GET /api/admin/summary?month=2026-02 → cashflow, portfolio, debts

POST /api/public/webhook/transactions?api_key=xxx → n8n integration

## MAX_PIUTANG LOGIC (CRITICAL)
Baca dari Settings sheet (key=MAX_PIUTANG)

Jika NULL/0 → ERROR "Set limit di Dashboard > Settings"

Hitung total outstanding piutang aktif

Jika total + principal baru > limit → ERROR "Melebihi limit"

## FRONTEND SPECS (HTML+Vanilla JS with enhanced UI)
Route: /admin/login → /admin/dashboard → /admin/transactions → /admin/debts → /admin/settings
Dashboard: cards(cashflow), charts(pie allocation), debts summary
Form: dropdown kategori + "kategori baru" text field
Table: filter date/type/account
Charts: Chart.js
Enhanced UI: Modern CSS with gradients, shadows, and animations
PWA ready

## ENV (.env.example)
PORT=4000
ADMIN_EMAILS=admin1@gmail.com,admin2@gmail.com
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_secret
GOOGLE_REDIRECT_URI=https://finance.thehanifz.fun/auth/google/callback
GOOGLE_APPLICATION_CREDENTIALS=./credential.json
FINANCE_SHEET_ID=1abc123def456...
SESSION_SECRET=supersecretkey123
WEBHOOK_API_KEYS=key1,key2,key3
TRUST_PROXY=1
NODE_ENV=production
FRONTEND_URL=http://localhost:3000
CLOUDFLARE_DOMAIN=https://finance.yourdomain.com

## DATABASE GOOGLE SHEETS (7 SHEETS - HEADER BARIS 1)
Accounts: id,name,type,account_number,description,is_active

Categories: id,type,category,description,is_active

Transactions: id,date,type,category,amount,currency,source_account_id,destination_account_id,investment_symbol,units,price_per_unit,note,linked_debt_id,created_at,created_by

Debts: id,debt_type,person_name,principal_amount,currency,start_date,due_date,source_account_id,status,total_paid,outstanding_amount,note,created_at,created_by

DebtPayments: id,debt_id,payment_date,amount,from_account_id,to_account_id,status_after_payment,note,created_at,created_by

InvestmentPrices: date_time,asset_type,symbol,buy_price,sell_price,source

Settings: key,value

## SECURITY ENHANCEMENTS
- Content Security Policy configured to allow external scripts (Chart.js, Cloudflare Insights)
- Custom CSP directives for style and script sources
- Enhanced button functionality with modal interactions
- Modern UI with gradient backgrounds, hover effects, and animations

## OUTPUT REQUIRED:
✅ Backend lengkap (package.json + src/ folder + PM2 config)
✅ Frontend lengkap (public/index.html dengan UI modern)
✅ .env.example
✅ README.md (setup + deploy)
✅ Postman collection test endpoints

## 📋 LANGKAH MANUAL DATABASE GOOGLE SHEETS (5 MENIT)
1. Buat Spreadsheet
sheets.google.com → Blank → Rename "FinanceTracker"
COPY SHEET_ID dari URL: docs.google.com/spreadsheets/d/[SHEET_ID]/edit
2. Buat 7 Tabs (rename persis):
Accounts | Categories | Transactions | Debts | DebtPayments | InvestmentPrices | Settings
3. Copy Header ke A1 (per sheet):
**Accounts:** `id,name,type,account_number,description,is_active`

**Categories:** `id,type,category,description,is_active`

**Transactions:** `id,date,type,category,amount,currency,source_account_id,destination_account_id,investment_symbol,units,price_per_unit,note,linked_debt_id,created_at,created_by`

**Debts:** `id,debt_type,person_name,principal_amount,currency,start_date,due_date,source_account_id,status,total_paid,outstanding_amount,note,created_at,created_by`

**DebtPayments:** `id,debt_id,payment_date,amount,from_account_id,to_account_id,status_after_payment,note,created_at,created_by`

**InvestmentPrices:** `date_time,asset_type,symbol,buy_price,sell_price,source`

**Settings:** `key,value`
4. Test Data (Opsional):
**Accounts A2:** `ACC-MANDIRI,Mandiri,bank,1234xxxx,Gaji utama,TRUE`
**Categories A2:** `CI1,income,Gaji,Gaji bulanan,TRUE`
**Settings A2:** `MAX_PIUTANG,5000000`
5. Download service account key as JSON file and save as `credential.json` in project root
6. Share ke Service Account:
Klik Share → masukkan [service@project.iam...].gserviceaccount.com → Editor

## 🎯 EXECUTION FLOW untuk Qwen Code CLI
1. qwen-code "PASTE PROMPT DI ATAS"
2. cd generated-finance-app/backend
3. npm install
4. cp .env.example .env → isi kredensial Google
5. pm2 start ecosystem.config.js
6. cd ../frontend
7. npm install && npm start (atau live-server)
8. Test: finance.thehanifz.fun/admin