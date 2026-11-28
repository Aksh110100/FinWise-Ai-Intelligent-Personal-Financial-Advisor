import uvicorn
from contextlib import asynccontextmanager
from typing import Optional, List
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from config import PORT, HOST
from services.savings_service import savings_service
from services.mf_service import mf_service
from services.etf_service import etf_service
from services.mediclaim_service import mediclaim_service

# ── Lifespan Event to Preload Models ───────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("=" * 60)
    print("FINWISE AI: Initializing ML Service & Preloading Models...")
    print("=" * 60)
    
    # 1. Savings model
    try:
        savings_service.load_model()
    except Exception as e:
        print(f"❌ Failed to load Savings Model: {e}")

    # 2. Mutual Fund model
    try:
        mf_service.load_model_and_data()
    except Exception as e:
        print(f"❌ Failed to load Mutual Fund Model: {e}")

    # 3. ETF model
    try:
        etf_service.load_model_and_data()
    except Exception as e:
        print(f"❌ Failed to load ETF Model: {e}")

    # 4. Mediclaim model
    try:
        mediclaim_service.load_model_and_data()
    except Exception as e:
        print(f"❌ Failed to load Mediclaim Model: {e}")

    print("=" * 60)
    print("FINWISE AI: ML Service is ready and listening!")
    print("=" * 60)
    yield
    print("Shutting down FinWise ML Service...")


app = FastAPI(
    title="FinWise AI - Machine Learning Prediction & Recommendation Service",
    version="1.0.0",
    description="Microservice providing AI predictions for Savings, Mutual Funds, ETFs, and Mediclaim.",
    lifespan=lifespan
)

# Enable CORS for Frontend & Backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Pydantic Request Schemas ───────────────────────────────────────────────────
class SavingsPredictionRequest(BaseModel):
    income: float = Field(..., ge=0, description="Monthly income in INR")
    age: int = Field(30, ge=18, le=100, description="Age of the user")
    rent: float = Field(0.0, ge=0)
    groceries: float = Field(0.0, ge=0)
    insurance: float = Field(0.0, ge=0)
    transport: float = Field(0.0, ge=0)
    eating_out: float = Field(0.0, ge=0)
    entertainment: float = Field(0.0, ge=0)
    healthcare: float = Field(0.0, ge=0)
    utilities: float = Field(0.0, ge=0)
    education: float = Field(0.0, ge=0)
    miscellaneous: float = Field(0.0, ge=0)
    occupation: Optional[str] = Field("salaried", description="salaried, self_employed, student, or retired")


class MutualFundRecommendationRequest(BaseModel):
    amount: float = Field(10000.0, ge=100.0, description="Investment amount in INR")
    duration_years: int = Field(5, ge=1, le=30, description="Horizon in years")
    risk_preference: str = Field("Medium", description="'Low', 'Medium', or 'High'")
    investment_type: str = Field("SIP", description="'SIP' or 'Lump Sum'")
    top_n: int = Field(5, ge=1, le=20)


class ETFRecommendationRequest(BaseModel):
    amount: float = Field(25000.0, ge=500.0, description="Investment amount in INR")
    horizon_years: int = Field(3, ge=1, le=30, description="Investment horizon in years")
    risk_tolerance: str = Field("Medium", description="'Low', 'Medium', or 'High'")
    asset_preference: str = Field("All / Any", description="e.g. 'All / Any', 'Index Broad Market', 'Sectoral Equity', 'Commodity', 'Debt / Liquid'")
    investment_goal: str = Field("Balanced Wealth Creation", description="e.g. 'Capital Preservation', 'Balanced Wealth Creation', 'Aggressive Growth', 'Inflation Hedge'")
    top_n: int = Field(5, ge=1, le=20)


class MediclaimRecommendationRequest(BaseModel):
    age: int = Field(..., ge=18, le=100)
    income: float = Field(..., ge=0, description="Annual income in INR")
    family_size: int = Field(3, ge=1, le=15)
    required_coverage: float = Field(1000000.0, ge=100000.0, description="Coverage needed in INR")
    budget: float = Field(15000.0, ge=1000.0, description="Annual premium budget in INR")
    top_n: int = Field(5, ge=1, le=20)


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    """Returns the operational status and loaded model inventory of the ML service."""
    return {
        "status": "healthy",
        "service": "FinWise ML Service",
        "models_status": {
            "savings_model_loaded": savings_service.is_loaded,
            "mutual_fund_model_loaded": mf_service.is_loaded,
            "etf_model_loaded": etf_service.is_loaded,
            "mediclaim_model_loaded": mediclaim_service.is_loaded,
        }
    }


@app.post("/api/ml/predict-savings")
def predict_savings(payload: SavingsPredictionRequest):
    """Predicts expected monthly savings and recommended savings rate using the XGBoost model."""
    try:
        result = savings_service.predict(payload.model_dump())
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Savings prediction error: {str(e)}"
        )


@app.post("/api/ml/recommend-mutual-funds")
def recommend_mutual_funds(payload: MutualFundRecommendationRequest):
    """Generates personalized Mutual Fund recommendations using the Random Forest scoring model."""
    try:
        recommendations = mf_service.recommend(
            amount=payload.amount,
            duration_years=payload.duration_years,
            risk_preference=payload.risk_preference,
            investment_type=payload.investment_type,
            top_n=payload.top_n
        )
        return {"success": True, "count": len(recommendations), "data": recommendations}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Mutual Fund recommendation error: {str(e)}"
        )


@app.post("/api/ml/recommend-etfs")
def recommend_etfs(payload: ETFRecommendationRequest):
    """Generates personalized ETF recommendations tailored to asset preferences and risk tolerance."""
    try:
        recommendations = etf_service.recommend(
            amount=payload.amount,
            horizon_years=payload.horizon_years,
            risk_tolerance=payload.risk_tolerance,
            asset_preference=payload.asset_preference,
            goal=payload.investment_goal,
            top_n=payload.top_n
        )
        return {"success": True, "count": len(recommendations), "data": recommendations}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"ETF recommendation error: {str(e)}"
        )


@app.post("/api/ml/recommend-mediclaim")
def recommend_mediclaim(payload: MediclaimRecommendationRequest):
    """Evaluates the health insurance catalog and ranks best matching policies for the user's demographic."""
    try:
        recommendations = mediclaim_service.recommend(
            customer_profile=payload.model_dump(),
            top_n=payload.top_n
        )
        return {"success": True, "count": len(recommendations), "data": recommendations}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Mediclaim recommendation error: {str(e)}"
        )


if __name__ == "__main__":
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False)
