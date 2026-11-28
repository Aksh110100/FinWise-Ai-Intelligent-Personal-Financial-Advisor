# FinWise AI Machine Learning Service

This microservice hosts and serves all four trained machine learning models for FinWise SGP using FastAPI.

## Models Included

1. **Mutual Fund Recommendation Engine**
   - **Model**: `models/mutual_fund_model.pkl` (Random Forest pipeline)
   - **Catalog**: `data/mutual_fund_clean.csv`
   - **Endpoint**: `POST /api/ml/recommend-mutual-funds`
   - **Parameters**: `amount` (INR), `duration_years` (1-15), `risk_preference` (`Low`, `Medium`, `High`), `investment_type` (`SIP` or `Lump Sum`), `top_n` (default 5).

2. **ETF Recommendation Engine**
   - **Model**: `models/etf_model.pkl` (Random Forest pipeline)
   - **Catalog**: `data/etf_clean.csv`
   - **Endpoint**: `POST /api/ml/recommend-etfs`
   - **Parameters**: `amount` (INR), `horizon_years` (1-15), `risk_tolerance` (`Low`, `Medium`, `High`), `asset_preference` (`All / Any`, `Index Broad Market`, `Sectoral Equity`, `Commodity`, `Debt / Liquid`), `investment_goal` (`Balanced Wealth Creation`, `Aggressive Growth`, `Capital Preservation`, `Inflation Hedge`), `top_n` (default 5).

3. **Mediclaim Health Insurance Predictor & Recommender**
   - **Model**: `models/mediclaim_pipeline.pkl` (Classifier + Regressor pipeline bundle)
   - **Catalog**: `data/mediclaim_raw.csv`
   - **Endpoint**: `POST /api/ml/recommend-mediclaim`
   - **Parameters**: `age`, `income` (annual INR), `family_size`, `required_coverage` (INR), `budget` (annual premium INR), `top_n` (default 5).

4. **Demographic & Living Expense Savings Prediction Model**
   - **Model**: `models/savings_prediction_pipeline.pkl` (XGBoost Regressor pipeline)
   - **Endpoint**: `POST /api/ml/predict-savings`
   - **Parameters**: `income`, `age`, `rent`, `groceries`, `insurance`, `transport`, `eating_out`, `entertainment`, `healthcare`, `utilities`, `education`, `miscellaneous`, `occupation`.

---

## Setup & Running on Windows

### 1. Requirements
Ensure Python 3.10+ (or Python 3.14) is installed. Install required packages:
```bash
py -m pip install -r requirements.txt
```

### 2. Start the Service
From `D:\SEM5\Finwise SGP\ml`:
```bash
py -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
Once started, the interactive API documentation is available at:
`http://localhost:8000/docs`

### 3. Health Check
```bash
curl http://localhost:8000/health
```

---

## Backend Integration
The Node.js Express backend communicates with this service via `ML_SERVICE_URL=http://localhost:8000` defined in `backend/.env`.

Backend Endpoints:
- `POST /api/investments/recommendations/mutual-funds`
- `POST /api/investments/recommendations/etfs`
- `POST /api/investments/recommendations/mediclaim`
- `POST /api/savings/predict`
