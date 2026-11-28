# FinWise SGP — Intelligent Personal Financial Advisor

FinWise AI is a full-stack personal finance application with AI insights, expense tracking, budgeting, savings, goals, investments, and financial reports.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Axios, Recharts, Lucide Icons, GSAP
- **Backend**: Node.js, Express, TypeScript, Zod, JWT Sessions, bcryptjs, Helmet, CORS
- **Database & ORM**: PostgreSQL, Prisma 5.22.0

---

## 📋 Prerequisites & Required Software (Windows)

1. **Node.js**: Recommended version `v20.x` or later (`v24` supported).
2. **PostgreSQL**: Version 14 or higher (e.g., PostgreSQL 18).
3. **Git**: Installed and configured for Windows.

---

## 🚀 Complete Beginner Setup Guide (Windows)

### Step 1: Clone the Repository

```powershell
git clone https://github.com/Aksh110100/FinWise-Ai-Intelligent-Personal-Financial-Advisor.git "Finwise SGP"
cd "Finwise SGP"
```

---

### Step 2: Configure Environment Files

#### Backend Environment:
1. Copy the template:
   ```powershell
   copy backend\.env.example backend\.env
   ```
2. Open `backend/.env` in your text editor and fill in your PostgreSQL password:
   ```env
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/FinWise?schema=public"
   JWT_ACCESS_SECRET="your_secure_dev_jwt_access_secret_12345"
   JWT_REFRESH_SECRET="your_secure_dev_jwt_refresh_secret_67890"
   ACCESS_TOKEN_EXPIRES_IN="15m"
   REFRESH_TOKEN_EXPIRES_IN="7d"

   # Optional Integrations
   GEMINI_API_KEY=""
   GEMINI_MODEL="gemini-1.5-flash"
   IPOALERTS_API_KEY=""
   ```

#### Frontend Environment:
1. Copy the template:
   ```powershell
   copy frontend\.env.example frontend\.env
   ```
2. Ensure `frontend/.env` contains:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

*(Note: `.env` files are ignored by git to protect your credentials.)*

---

### Step 3: Verify PostgreSQL & Create the Database

1. Verify the PostgreSQL Windows Service is running:
   ```powershell
   Get-Service -Name *postgres*
   ```
2. Create the `FinWise` database (replace with your PostgreSQL binary path if needed):
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -p 5432 -c 'CREATE DATABASE "FinWise";'
   ```
   *(Or open **pgAdmin 4**, right-click **Databases** -> **Create** -> **Database...**, and name it `FinWise`.)*

---

### Step 4: Install Dependencies & Setup Database

#### 1. Backend Setup:
Open PowerShell in the `backend/` folder:
```powershell
cd backend
npm install
npm run prisma:generate
npx prisma migrate deploy
```

#### 2. Frontend Setup:
Open a second PowerShell window in the `frontend/` folder:
```powershell
cd frontend
npm install --legacy-peer-deps
```

---

### Step 5: Start the Development Servers

#### Terminal 1 — Start Backend:
```powershell
cd backend
npm run dev
```
*Backend runs on: `http://localhost:5000`*

#### Terminal 2 — Start Frontend:
```powershell
cd frontend
npm run dev
```
*Frontend runs on: `http://localhost:3000`*

---

## 🌐 Accessing the Application

- **Web Application URL**: [http://localhost:3000](http://localhost:3000)
- **Backend Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- **Database Connection Check**: [http://localhost:5000/api/health/db](http://localhost:5000/api/health/db)

---

## 🧪 Running Verification Tests

To verify that registration, login, expenses CRUD, PostgreSQL storage, and user isolation are all working correctly:

```powershell
cd backend
npx tsx tests/auth.test.ts
npx tsx tests/full_verification.ts
```

---

## ❓ Common Troubleshooting & Solutions

| Issue | Cause | Solution |
|---|---|---|
| `P1000: Authentication failed` | Incorrect password in `backend/.env` | Open `backend/.env` and update the password in `DATABASE_URL`. If special characters exist, URL-encode them (e.g. `@` -> `%40`). |
| `P1003: Database FinWise does not exist` | Database not yet created | Run `CREATE DATABASE "FinWise";` via psql or pgAdmin. |
| `Port 5000 already in use` | A lingering Node process is running | Find and terminate it with `Get-Process node | Stop-Process` in PowerShell. |
| `GEMINI_API_KEY warning` | No Gemini key specified | The system will run all core features without it. To enable AI Advisor responses, add a free API key from Google AI Studio to `backend/.env`. |
