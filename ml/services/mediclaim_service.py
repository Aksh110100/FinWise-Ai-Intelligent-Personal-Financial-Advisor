import os
import ast
import joblib
import pandas as pd
from typing import Dict, Any, List
from config import MEDICLAIM_MODEL_PATH, MEDICLAIM_DATA_PATH

def engineer_features(data: pd.DataFrame) -> pd.DataFrame:
    df_feat = data.copy()

    # Calculate coverage ratio (Requested / Maximum offered by plan)
    max_cov = df_feat["Max_Coverage"].replace(0, 1)
    df_feat["Coverage_Ratio"] = df_feat["Required_Coverage"] / max_cov

    # Calculate budget ratios
    min_prem = df_feat["Min_Premium"].replace(0, 1)
    df_feat["Budget_Min_Ratio"] = df_feat["Budget"] / min_prem

    max_prem = df_feat["Max_Premium"].replace(0, 1)
    df_feat["Budget_Max_Ratio"] = df_feat["Budget"] / max_prem

    # Calculate financial capacity (Income / Min Premium)
    df_feat["Income_Premium_Ratio"] = df_feat["Income"] / min_prem

    # Calculate per-person coverage amount
    fam_size = df_feat["Family_Size"].replace(0, 1)
    df_feat["Per_Person_Coverage"] = df_feat["Required_Coverage"] / fam_size

    # Evaluate age eligibility (1 if within policy age range, else 0)
    df_feat["Age_Eligible"] = (
        (df_feat["Age"] >= df_feat["Min_Age"]) & (df_feat["Age"] <= df_feat["Max_Age"])
    ).astype(int)

    # Count special features / riders
    def count_special_features(val):
        if isinstance(val, (list, tuple)):
            return len(val)
        if isinstance(val, str) and val.strip().startswith("["):
            try:
                parsed = ast.literal_eval(val)
                return len(parsed) if isinstance(parsed, list) else 1
            except Exception:
                return 1
        return 0

    if "Special_Features" in df_feat.columns:
        df_feat["Num_Special_Features"] = df_feat["Special_Features"].apply(count_special_features)
    else:
        df_feat["Num_Special_Features"] = 0

    return df_feat


class MediclaimService:
    def __init__(self):
        self.bundle = None
        self.raw_catalog = None
        self.is_loaded = False

    def load_model_and_data(self):
        if not os.path.exists(MEDICLAIM_DATA_PATH):
            raise FileNotFoundError(f"Mediclaim catalog not found at: {MEDICLAIM_DATA_PATH}")
        if not os.path.exists(MEDICLAIM_MODEL_PATH):
            raise FileNotFoundError(f"Mediclaim model not found at: {MEDICLAIM_MODEL_PATH}")

        self.raw_catalog = pd.read_csv(MEDICLAIM_DATA_PATH)
        self.bundle = joblib.load(MEDICLAIM_MODEL_PATH)
        self.is_loaded = True
        print("[MediclaimService] Pipeline bundle and insurance catalog loaded successfully.")

    def recommend(self, customer_profile: Dict[str, Any], top_n: int = 5) -> List[Dict[str, Any]]:
        if not self.is_loaded or self.bundle is None or self.raw_catalog is None:
            self.load_model_and_data()

        age = int(customer_profile.get("age", customer_profile.get("Age", 30)))
        income = float(customer_profile.get("income", customer_profile.get("Income", 600000.0)))
        family_size = max(1, int(customer_profile.get("family_size", customer_profile.get("Family_Size", 3))))
        required_cov = float(customer_profile.get("required_coverage", customer_profile.get("Required_Coverage", 1000000.0)))
        budget = float(customer_profile.get("budget", customer_profile.get("Budget", 15000.0)))
        n = max(1, min(int(top_n), 20))

        clf_pipe = self.bundle["classifier_pipeline"]
        reg_pipe = self.bundle["regressor_pipeline"]
        feature_cols = self.bundle["all_feature_columns"]

        evaluated_plans = []

        for _, row in self.raw_catalog.iterrows():
            insurer = str(row.get("insurerName", "Unknown Insurer"))
            plan_name = str(row.get("productName", "Health Plan"))
            min_prem = int(row.get("premiumRange.illustrativeMin", 10000))
            max_prem = int(row.get("premiumRange.illustrativeMax", 20000))
            min_cov = int(row.get("sumInsured.min", 500000))
            max_cov = int(row.get("sumInsured.max", 10000000))
            min_age = int(row.get("eligibility.minAge", 18))
            max_age = int(row.get("eligibility.maxAge", 65))
            hospitals = int(row.get("networkHospitals.count", 10000))
            special_features = str(row.get("specialFeatures", "[]"))

            plan_dict = {
                "Age": age,
                "Income": income,
                "Family_Size": family_size,
                "Required_Coverage": required_cov,
                "Budget": budget,
                "Insurance_Company": insurer,
                "Plan_Name": plan_name,
                "Min_Premium": min_prem,
                "Max_Premium": max_prem,
                "Min_Coverage": min_cov,
                "Max_Coverage": max_cov,
                "Min_Age": min_age,
                "Max_Age": max_age,
                "Network_Hospitals": hospitals,
                "Special_Features": special_features
            }

            df_single = pd.DataFrame([plan_dict])
            df_eng = engineer_features(df_single)
            X_input = df_eng[feature_cols]

            pred_class = int(clf_pipe.predict(X_input)[0])
            prob = float(clf_pipe.predict_proba(X_input)[0][1])
            score = float(reg_pipe.predict(X_input)[0])

            is_affordable = budget >= min_prem
            is_coverage_sufficient = max_cov >= required_cov

            evaluated_plans.append({
                "insurance_company": insurer,
                "plan_name": plan_name,
                "recommendation": "Recommended" if pred_class == 1 else "Not Recommended",
                "recommendation_score": round(score, 1),
                "confidence_percent": round(prob * 100, 1),
                "is_affordable": is_affordable,
                "is_coverage_sufficient": is_coverage_sufficient,
                "budget": budget,
                "min_premium": min_prem,
                "max_premium": max_prem,
                "estimated_premium_range": f"₹{min_prem:,} - ₹{max_prem:,}",
                "min_coverage": min_cov,
                "max_coverage": max_cov,
                "network_hospitals": hospitals,
                "age_eligible": (age >= min_age and age <= max_age)
            })

        # Sort descending by recommendation_score
        evaluated_plans.sort(key=lambda p: p["recommendation_score"], reverse=True)
        top_plans = evaluated_plans[:n]
        for idx, p in enumerate(top_plans, start=1):
            p["rank"] = idx

        return top_plans

mediclaim_service = MediclaimService()
