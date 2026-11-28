import os
import joblib
import pandas as pd
from typing import Dict, Any, List
from config import ETF_MODEL_PATH, ETF_DATA_PATH

class ETFService:
    def __init__(self):
        self.model = None
        self.df_etf = None
        self.is_loaded = False

    def load_model_and_data(self):
        if not os.path.exists(ETF_DATA_PATH):
            raise FileNotFoundError(f"Clean ETF data not found at: {ETF_DATA_PATH}")
        if not os.path.exists(ETF_MODEL_PATH):
            raise FileNotFoundError(f"Trained ETF model not found at: {ETF_MODEL_PATH}")

        self.df_etf = pd.read_csv(ETF_DATA_PATH)
        self.model = joblib.load(ETF_MODEL_PATH)
        self.is_loaded = True
        print("[ETFService] Model and ETF catalog loaded successfully.")

    def _generate_explanation(self, etf_row: pd.Series, horizon_years: int, risk_tolerance: str, goal: str) -> str:
        reasons = []
        category = str(etf_row.get("category", "Index"))
        risk = str(etf_row.get("risk_level", "Medium"))
        ret_1y = float(etf_row.get("return_1y", 0.0))
        vol = float(etf_row.get("volatility", 0.0))

        # 1. Risk match
        if risk.lower() == risk_tolerance.lower():
            reasons.append(f"Matches your {risk_tolerance} risk tolerance with {vol:.1f}% annualized volatility.")
        else:
            reasons.append(f"Provides calibrated {risk} risk exposure within the {category} asset class.")

        # 2. Goal alignment
        if "Preservation" in goal or horizon_years <= 1:
            if "Debt" in category:
                reasons.append(f"Highly suited for capital preservation with high liquidity and sovereign-backed stability.")
            else:
                reasons.append(f"Provides stable defensive buffer for short horizon ({horizon_years} yr).")
        elif "Inflation" in goal:
            if "Commodity" in category:
                reasons.append(f"Direct hedge against inflation and currency debasement backed by physical bullion.")
            else:
                reasons.append(f"Offers real asset exposure to counter purchasing power erosion.")
        elif "Growth" in goal or horizon_years >= 5:
            reasons.append(f"Targeted for aggressive long-term compounding over {horizon_years} years.")
        else:
            reasons.append(f"Ideal core holding for balanced long-term wealth generation ({horizon_years} yrs).")

        # 3. Performance note
        reasons.append(f"Recent 1-Year return of {ret_1y:+.1f}%.")

        return " ".join(reasons)

    def recommend(self, amount: float = 25000.0, horizon_years: int = 3,
                  risk_tolerance: str = "Medium", asset_preference: str = "All / Any",
                  goal: str = "Balanced Wealth Creation", top_n: int = 5) -> List[Dict[str, Any]]:
        if not self.is_loaded or self.model is None or self.df_etf is None:
            self.load_model_and_data()

        risk_tol = risk_tolerance.capitalize()
        if risk_tol not in ["Low", "Medium", "High"]:
            risk_tol = "Medium"

        amt = max(1000.0, float(amount))
        horizon = max(1, min(int(horizon_years), 30))
        n = max(1, min(int(top_n), 20))

        df_eval = pd.DataFrame({
            "investment_amount": [amt] * len(self.df_etf),
            "horizon_years": [horizon] * len(self.df_etf),
            "risk_tolerance": [risk_tol] * len(self.df_etf),
            "asset_preference": [asset_preference] * len(self.df_etf),
            "investment_goal": [goal] * len(self.df_etf),
            "category": self.df_etf["category"],
            "etf_risk_level": self.df_etf["risk_level"],
            "latest_price": self.df_etf["latest_price"],
            "return_1y": self.df_etf["return_1y"],
            "volatility": self.df_etf["volatility"],
            "sharpe_ratio": self.df_etf["sharpe_ratio"]
        })

        predicted_scores = self.model.predict(df_eval)
        results = self.df_etf.copy()
        results["suitability_score"] = [round(float(s), 2) for s in predicted_scores]

        explanations = []
        for _, row in results.iterrows():
            explanations.append(self._generate_explanation(row, horizon, risk_tol, goal))
        results["recommendation_reason"] = explanations

        results = results.sort_values(by="suitability_score", ascending=False).reset_index(drop=True)
        top_slice = results.head(n)

        output: List[Dict[str, Any]] = []
        for rank, (_, row) in enumerate(top_slice.iterrows(), start=1):
            output.append({
                "rank": rank,
                "ticker": str(row.get("ticker", "")),
                "etf_name": str(row.get("etf_name", "")),
                "category": str(row.get("category", "")),
                "risk_level": str(row.get("risk_level", "")),
                "latest_price": round(float(row.get("latest_price", 0.0)), 2),
                "return_1y": round(float(row.get("return_1y", 0.0)), 2),
                "volatility": round(float(row.get("volatility", 0.0)), 2),
                "sharpe_ratio": round(float(row.get("sharpe_ratio", 0.0)), 2),
                "suitability_score": round(float(row.get("suitability_score", 0.0)), 1),
                "recommendation_reason": str(row.get("recommendation_reason", ""))
            })

        return output

etf_service = ETFService()
