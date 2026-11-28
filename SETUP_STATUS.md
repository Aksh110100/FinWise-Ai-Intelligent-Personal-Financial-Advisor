# FinWise SGP — Setup & Integration Status

## 1. Project Architecture Overview

| Layer | Technology | Details |
|---|---|---|
| **Frontend** | React 18, TypeScript, Vite | Custom CSS Design System, GSAP, Lenis, Lucide, Recharts, Axios |
| **Backend** | Node.js (v24.18.1), Express, TypeScript | Zod validation, JWT session management, bcryptjs, Helmet, CORS |
| **Database** | PostgreSQL 18.4 (x64) | Running locally as Windows Service `postgresql-x64-18` on port `5432` |
| **ORM** | Prisma 5.22.0 | Schema with 17 relational models located at `backend/prisma/schema.prisma` |

---

## 2. Issues Detected & Fixed During Debugging

1. **Database Schema Out of Sync (`P2022: Column does not exist`)**:
   - The `Investment` table was missing columns `symbol`, `currentPrice`, and `purchasePrice` in the PostgreSQL database, and tables `InvestmentPlan` and `PortfolioSnapshot` were missing.
   - When the Dashboard Summary attempted to aggregate investments, Prisma threw a `P2022` error, causing `GET /api/dashboard/summary` to fail with HTTP 500.
   - **Fix**: Synchronized schema using non-destructive `npx prisma db push`, creating the missing columns and tables.

2. **CORS Rejection on Port 3001**:
   - Backend CORS only allowed port `3000`. When Vite launched on `http://localhost:3001`, browser requests were blocked.
   - **Fix**: Updated `backend/src/server.ts` to allow all local ports (`localhost:3000-3099` and `5170-5179`).

3. **Missing Income Module in Backend**:
   - The database schema had an `Income` model and the frontend had an `IncomeForm`, but the backend lacked routes, controllers, and services for Income.
   - **Fix**: Created `income.validator.ts`, `income.service.ts`, `income.controller.ts`, and `income.routes.ts`, and mounted them on `/api/incomes` and `/api/income`.

4. **Frontend Overview Quick Actions Disconnected**:
   - In `Overview.tsx`, quick action forms (Expense, Income, Goal, Investment) only refreshed local state without sending API requests.
   - **Fix**: Updated `handleActionSuccess` in `Overview.tsx` to send `POST` requests to `/expenses`, `/incomes`, `/goals`, and `/investments/plans` before triggering `refresh()`.

5. **Goals Page Disconnected from API**:
   - `Goals.tsx` was using hardcoded mock goals from `goalsData.ts`.
   - **Fix**: Replaced mock state with the `useGoals()` hook, fetching real records from `GET /api/goals` and syncing additions, updates, and deletions to PostgreSQL.

6. **User Isolation & Data Seeding**:
   - Under FinWise AI's strict user isolation rules, newly registered accounts start with 0 records.
   - Seeded realistic starter financial data for `aksh@gmail.com` in PostgreSQL (Salary account balance of ₹1,42,500, Incomes of ₹1,00,000, 6 categorized Expenses, 4 Budgets, 4 Savings, 3 Goals, 3 Investments).

---

## 3. Real PostgreSQL Data Status for `aksh@gmail.com`

- **Account Balance**: ₹1,42,500 (HDFC Salary Account)
- **Total Income**: ₹1,00,000 (Tech Salary + Freelance)
- **Total Expenses**: ₹42,950 (Housing, Groceries, Utilities, Dining, Fuel)
- **Savings**: ₹1,59,000 (Emergency Fund, Hardware Reserve, Vacation)
- **Budgets**: 4 active monthly budgets with real utilization
- **Goals**: 3 active goals with tracking & progress
- **Investments**: 3 funds (Nifty 50, Flexi Cap, Sovereign Gold)

---

## 4. Machine Learning Models Integration (FastAPI Microservice)

The 4 ML models from `Finwise ML` have been fully integrated into `Finwise SGP`:

| Model | Technique / Algorithm | Served Endpoint | Functionality |
|---|---|---|---|
| **Mutual Fund Engine** | Random Forest Regressor Pipeline | `/api/investments/recommendations/mutual-funds` | Top 5 recommended mutual funds matching risk profile, CAGR, and SIP/lump sum mode |
| **ETF Engine** | Random Forest Portfolio Matcher | `/api/investments/recommendations/etfs` | Top 5 recommended ETFs based on asset preference, horizon, and Sharpe ratios |
| **Mediclaim Engine** | Classifier + Regressor Pipeline Bundle | `/api/investments/recommendations/mediclaim` | Top 5 health policies evaluated against age, family size, budget, and coverage |
| **Savings Predictor** | XGBoost Pipeline (`xgboost 3.4.1`) | `/api/savings/predict` | Predicted monthly savings and savings rate based on living cost breakdown |

- **Service Location**: `D:\SEM5\Finwise SGP\ml`
- **Execution Command**: `py -m uvicorn main:app --host 0.0.0.0 --port 8000`
- **Live Health Check**: `http://localhost:8000/health`
- **Interactive Documentation**: `http://localhost:8000/docs`

