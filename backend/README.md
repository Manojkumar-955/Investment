# Investment Backend + Dashboard

## Backend

This project includes:

- MongoDB schemas for users, investments, ROI history, and referral income
- Secure authentication with JWT
- APIs for user registration, login, investment creation, dashboard data, and referral tree
- Daily ROI scheduler using `node-cron`
- Idempotent ROI and referral income processing

### Setup

1. Install dependencies from `backend`:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and update values.
3. Start the server:
   ```bash
   npm run dev
   ```

## React Dashboard

The dashboard is located in `backend/dashboard`.

### Setup

1. Install dashboard dependencies:
   ```bash
   cd dashboard
   npm install
   ```
2. Start the dashboard:
   ```bash
   npm run dev
   ```

The dashboard proxies API calls to `http://localhost:5000`.
