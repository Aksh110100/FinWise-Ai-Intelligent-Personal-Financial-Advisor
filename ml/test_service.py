import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from starlette.testclient import TestClient
from main import app

def test_ml_service():
    print("Testing ML Service with lifespan...")
    with TestClient(app) as client:
        # 1. Health
        res = client.get("/health")
        print("GET /health ->", res.status_code, res.json())
        assert res.status_code == 200
        assert res.json()["models_status"]["savings_model_loaded"] is True
        assert res.json()["models_status"]["mutual_fund_model_loaded"] is True
        assert res.json()["models_status"]["etf_model_loaded"] is True
        assert res.json()["models_status"]["mediclaim_model_loaded"] is True

        # 2. Savings Prediction
        savings_payload = {
            "income": 65000,
            "age": 28,
            "rent": 15000,
            "groceries": 8000,
            "insurance": 2000,
            "transport": 3000,
            "eating_out": 4000,
            "entertainment": 2500,
            "healthcare": 1000,
            "utilities": 2500,
            "education": 0,
            "miscellaneous": 2000,
            "occupation": "salaried"
        }
        res = client.post("/api/ml/predict-savings", json=savings_payload)
        print("POST /api/ml/predict-savings ->", res.status_code, res.json())
        assert res.status_code == 200
        assert "predicted_monthly_savings" in res.json()["data"]

        # 3. Mutual Funds
        mf_payload = {
            "amount": 12000,
            "duration_years": 5,
            "risk_preference": "Medium",
            "investment_type": "SIP",
            "top_n": 3
        }
        res = client.post("/api/ml/recommend-mutual-funds", json=mf_payload)
        print("POST /api/ml/recommend-mutual-funds ->", res.status_code, f"Returned {res.json()['count']} funds")
        assert res.status_code == 200
        assert len(res.json()["data"]) == 3

        # 4. ETF
        etf_payload = {
            "amount": 30000,
            "horizon_years": 4,
            "risk_tolerance": "High",
            "asset_preference": "Sectoral Equity",
            "investment_goal": "Aggressive Growth",
            "top_n": 3
        }
        res = client.post("/api/ml/recommend-etfs", json=etf_payload)
        print("POST /api/ml/recommend-etfs ->", res.status_code, f"Returned {res.json()['count']} ETFs")
        assert res.status_code == 200
        assert len(res.json()["data"]) == 3

        # 5. Mediclaim
        med_payload = {
            "age": 32,
            "income": 900000,
            "family_size": 4,
            "required_coverage": 1500000,
            "budget": 20000,
            "top_n": 3
        }
        res = client.post("/api/ml/recommend-mediclaim", json=med_payload)
        print("POST /api/ml/recommend-mediclaim ->", res.status_code, f"Returned {res.json()['count']} policies")
        assert res.status_code == 200
        assert len(res.json()["data"]) == 3

    print("\nALL 5 ML SERVICE ENDPOINTS PASSED DIRECT VERIFICATION!")

if __name__ == "__main__":
    test_ml_service()
