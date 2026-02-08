# Finance Tracker Web App

Complete finance tracker with Google Sheets integration for storing and managing financial data.

## Features

- Google OAuth authentication
- Track income, expenses, and investments
- Manage debts and credits
- Financial dashboard with charts and statistics
- Google Sheets as database
- Webhook integration for n8n automation
- PWA-ready frontend

## Prerequisites

- Node.js 18+
- Google Cloud Project with:
  - Google Sheets API enabled
  - OAuth 2.0 credentials
  - Service Account for Google Sheets access

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd finance-tracker-app
npm install
```

### 2. Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Google Sheets API
4. Create OAuth 2.0 credentials:
   - Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client IDs"
   - Application type: Web application
   - Authorized redirect URIs: `http://localhost:4000/auth/google/callback`
5. Create a Service Account:
   - Go to "Credentials" → "Create Credentials" → "Service Account"
   - Grant Editor access to your Google Sheet
6. Download the service account key as JSON file and save it as `credential.json` in your project root

### 3. Google Sheets Setup

1. Create a new Google Sheet named "FinanceTracker"
2. Copy the Sheet ID from the URL: `https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit`
3. Create 7 tabs with these exact names:
   - Accounts
   - Categories
   - Transactions
   - Debts
   - DebtPayments
   - InvestmentPrices
   - Settings
4. Add headers to each sheet (see Database Schema below)
5. Share the sheet with your service account email (Editor access)

### 4. Environment Configuration

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=4000
ADMIN_EMAILS=admin1@gmail.com,admin2@gmail.com
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_secret
GOOGLE_REDIRECT_URI=http://localhost:4000/auth/google/callback
GOOGLE_APPLICATION_CREDENTIALS=./credential.json
FINANCE_SHEET_ID=your_sheet_id_here
SESSION_SECRET=your_session_secret
WEBHOOK_API_KEYS=your_webhook_api_key
TRUST_PROXY=1
NODE_ENV=development
FRONTEND_URL=http://localhost:4000
CLOUDFLARE_DOMAIN=https://finance.yourdomain.com
```

Make sure to place your `credential.json` file in the project root directory.

### 6. Cloudflare Domain Configuration (Optional)
If deploying behind Cloudflare, set the CLOUDFLARE_DOMAIN environment variable to your custom domain:
```env
CLOUDFLARE_DOMAIN=https://finance.yourdomain.com
```

### 7. Database Schema (Google Sheets)

#### Accounts Sheet
Headers: `id,name,type,account_number,description,is_active`

#### Categories Sheet
Headers: `id,type,category,description,is_active`

#### Transactions Sheet
Headers: `id,date,type,category,amount,currency,source_account_id,destination_account_id,investment_symbol,units,price_per_unit,note,linked_debt_id,created_at,created_by`

#### Debts Sheet
Headers: `id,debt_type,person_name,principal_amount,currency,start_date,due_date,source_account_id,status,total_paid,outstanding_amount,note,created_at,created_by`

#### DebtPayments Sheet
Headers: `id,debt_id,payment_date,amount,from_account_id,to_account_id,status_after_payment,note,created_at,created_by`

#### InvestmentPrices Sheet
Headers: `date_time,asset_type,symbol,buy_price,sell_price,source`

#### Settings Sheet
Headers: `key,value`

### 6. Run the Application

For development:
```bash
npm run dev
```

For production:
```bash
npm start
```

## API Endpoints

### Authentication
- `GET /auth/google` - Initiate Google OAuth
- `GET /auth/google/callback` - OAuth callback
- `GET /api/admin/me` - Get current admin user

### Admin API (`/api/admin/*`)
- `POST /transactions` - Add transaction
- `GET /transactions` - Get transactions (with filters)
- `GET /categories` - Get all categories
- `POST /categories` - Add category
- `GET /accounts` - Get all accounts
- `GET /settings` - Get settings
- `POST /settings` - Update settings
- `POST /debts` - Add debt/credit
- `POST /debts/:id/payments` - Add payment to debt
- `GET /summary` - Get financial summary

### Public Webhook API
- `POST /api/public/webhook/transactions?api_key=xxx` - Add transaction via webhook

## Frontend Routes

- `/` - Login page
- `/admin/dashboard` - Financial dashboard
- `/admin/transactions` - Transaction management
- `/admin/debts` - Debt management
- `/admin/settings` - Application settings

## Webhook Integration (n8n)

To integrate with n8n:
1. Generate an API key and add it to `WEBHOOK_API_KEYS` in your `.env`
2. Call the webhook endpoint: `POST /api/public/webhook/transactions?api_key=YOUR_KEY`
3. Send transaction data in the request body

## Deployment

### PM2 Configuration

The project includes a PM2 ecosystem file for production deployment:

```bash
# Install PM2 globally
npm install -g pm2

# Start the application
pm2 start ecosystem.config.js

# View logs
pm2 logs
```

### Environment Variables for Production

Make sure to set these environment variables in production:
- `NODE_ENV=production`
- `TRUST_PROXY=1` (if behind a proxy/load balancer)
- Proper domain in `GOOGLE_REDIRECT_URI`
- Valid `FRONTEND_URL`

## Troubleshooting

### Common Issues

1. **OAuth Error**: Make sure your redirect URI matches exactly what's configured in Google Cloud Console
2. **Sheet Access Error**: Verify the service account has Editor access to your Google Sheet
3. **Session Issues**: Ensure `SESSION_SECRET` is set in production
4. **CORS Issues**: Check that `FRONTEND_URL` is properly set

### Debugging

Enable debug logging by setting:
```bash
DEBUG=express:* npm start
```

## Security

- Implements CSRF protection via sessions
- Rate limiting to prevent abuse
- Input validation on all endpoints
- Secure session configuration
- Helmet for HTTP header security

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see the LICENSE file for details.