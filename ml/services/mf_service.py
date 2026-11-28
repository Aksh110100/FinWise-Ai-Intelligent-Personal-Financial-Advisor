import os
import joblib
import pandas as pd
from typing import Dict, Any, List
from config import MF_MODEL_PATH, MF_DATA_PATH

class MutualFundService:
    def __init__(self):
        self.model = None
        self.df_funds = None
        self.is_loaded = False

    def load_model_and_data(self):
        if not os.path.exists(MF_DATA_PATH):
            raise FileNotFoundError(f"Cleaned fund data not found at: {MF_DATA_PATH}")
        if not os.path.exists(MF_MODEL_PATH):
            raise FileNotFoundError(f"Trained MF model not found at: {MF_MODEL_PATH}")

        self.df_funds = pd.read_csv(MF_DATA_PATH)
        self.model = joblib.load(MF_MODEL_PATH)
        self.is_loaded = True
        print("[MutualFundService] Model and funds catalog loaded successfully.")

    def _generate_explanation(self, fund_row: pd.Series, duration_years: int, risk_preference: str, investment_type: str) -> str:
        reasons = []
        fund_risk = str(fund_row.get("fund_risk_level", "Moderate"))
        ret_3y = float(fund_row.get("return_3y", 0.0))
        ret_1y = float(fund_row.get("return_1y", 0.0))
        vol = float(fund_row.get("volatility", 0.0))
        category = str(fund_row.get("broad_category", "Equity"))

        # 1. Risk match explanation
        if fund_risk.lower() == risk_preference.lower():
            reasons.append(f"Directly matches your {risk_preference} risk appetite with {vol:.1f}% annualized volatility.")
        elif risk_preference.lower() == "medium" and fund_risk.lower() in ["low", "high"]:
            reasons.append(f"Provides balanced portfolio diversification ({fund_risk} risk tier) suitable for medium risk investors.")
        else:
            reasons.append(f"Provides stable asset allocation in the {category} category.")

        # 2. Duration match explanation
        if duration_years <= 2:
            if fund_risk.lower() == "low":
                reasons.append(f"Ideal for short-term horizon ({duration_years} yr) focusing on capital preservation and steady liquidity.")
            else:
                reasons.append(f"Provides controlled short-term exposure with 1-Year return of {ret_1y:.1f}%.")
        elif duration_years <= 5:
            reasons.append(f"Well-suited for medium-term wealth creation ({duration_years} yrs) with a consistent 3-Year CAGR of {ret_3y:.1f}%.")
        else:
            reasons.append(f"Excellent compounding potential over long horizon ({duration_years} yrs), delivering {ret_3y:.1f}% 3-Year CAGR.")

        # 3. Investment mode synergy
        if investment_type.upper() == "SIP":
            reasons.append("Benefits from Rupee Cost Averaging in SIP mode to smooth out market swings.")
        else:
            reasons.append("Suitable for Lump Sum deployment based on risk-adjusted stability.")

        return " ".join(reasons)

    def recommend(self, amount: float = 10000.0, duration_years: int = 5,
                  risk_preference: str = "Medium", investment_type: str = "SIP",
                  top_n: int = 5) -> List[Dict[str, Any]]:
        if not self.is_loaded or self.model is None or self.df_funds is None:
            self.load_model_and_data()

        # Input normalization
        risk_pref = risk_preference.capitalize()
        if risk_pref not in ["Low", "Medium", "High"]:
            risk_pref = "Medium"

        inv_type = "SIP" if "sip" in investment_type.lower() else "Lump Sum"
        duration = max(1, min(int(duration_years), 30))
        amt = max(500.0, float(amount))
        n = max(1, min(int(top_n), 20))

        df_eval = pd.DataFrame({
            "investment_amount": [amt] * len(self.df_funds),
            "duration_years": [duration] * len(self.df_funds),
            "user_risk_preference": [risk_pref] * len(self.df_funds),
            "investment_type": [inv_type] * len(self.df_funds),
            "fund_risk_level": self.df_funds["fund_risk_level"],
            "broad_category": self.df_funds["broad_category"],
            "latest_nav": self.df_funds["latest_nav"],
            "return_1y": self.df_funds["return_1y"],
            "return_3y": self.df_funds["return_3y"],
            "volatility": self.df_funds["volatility"]
        })

        predicted_scores = self.model.predict(df_eval)
        results = self.df_funds.copy()
        results["suitability_score"] = [round(float(s), 2) for s in predicted_scores]

        explanations = []
        for _, row in results.iterrows():
            explanations.append(self._generate_explanation(row, duration, risk_pref, inv_type))
        results["recommendation_reason"] = explanations

        # Sort descending by suitability score
        results = results.sort_values(by="suitability_score", ascending=False).reset_index(drop=True)
        top_slice = results.head(n)

        output: List[Dict[str, Any]] = []
        for rank, (_, row) in enumerate(top_slice.iterrows(), start=1):
            output.append({
                "rank": rank,
                "scheme_code": str(row.get("scheme_code", "")),
                "scheme_name": str(row.get("scheme_name", "")),
                "broad_category": str(row.get("broad_category", "")),
                "fund_risk_level": str(row.get("fund_risk_level", "")),
                "latest_nav": round(float(row.get("latest_nav", 0.0)), 2),
                "return_1y": round(float(row.get("return_1y", 0.0)), 2),
                "return_3y": round(float(row.get("return_3y", 0.0)), 2),
                "volatility": round(float(row.get("volatility", 0.0)), 2),
                "suitability_score": round(float(row.get("suitability_score", 0.0)), 1),
                "recommendation_reason": str(row.get("recommendation_reason", ""))
            })

        return output

mf_service = MutualFundService()
