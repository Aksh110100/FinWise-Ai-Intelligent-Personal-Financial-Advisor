import os
import joblib
import pandas as pd
from typing import Dict, Any, Optional
from config import SAVINGS_MODEL_PATH

class SavingsPredictionService:
    def __init__(self):
        self.model = None
        self.is_loaded = False

    def load_model(self):
        if not os.path.exists(SAVINGS_MODEL_PATH):
            raise FileNotFoundError(f"Savings model file not found at {SAVINGS_MODEL_PATH}")
        
        pipeline = joblib.load(SAVINGS_MODEL_PATH)
        
        # Scikit-learn compatibility patch for SimpleImputer serialized in older version
        try:
            if hasattr(pipeline, "named_steps") and "preprocessing" in pipeline.named_steps:
                prep = pipeline.named_steps["preprocessing"]
                if hasattr(prep, "named_steps") and "imputer" in prep.named_steps:
                    imputer = prep.named_steps["imputer"]
                    if not hasattr(imputer, "_fill_dtype"):
                        imputer._fill_dtype = getattr(imputer, "_fit_dtype", None)
        except Exception as e:
            print(f"[SavingsService] Notice during compatibility patching: {e}")

        self.model = pipeline
        self.is_loaded = True
        print("[SavingsService] Savings prediction model loaded successfully.")

    def predict(self, data: Dict[str, Any]) -> Dict[str, Any]:
        if not self.is_loaded or self.model is None:
            self.load_model()

        # Expected features in the exact pipeline ordering:
        # ['Income', 'Age', 'Rent', 'Groceries', 'Insurance', 'Transport', 'Eating_Out',
        #  'Entertainment', 'Healthcare', 'Utilities', 'Education', 'Miscellaneous',
        #  'Occupation_Retired', 'Occupation_Self_Employed', 'Occupation_Student']
        
        income = float(data.get("income", data.get("Income", 0.0)))
        age = int(data.get("age", data.get("Age", 30)))
        rent = float(data.get("rent", data.get("Rent", 0.0)))
        groceries = float(data.get("groceries", data.get("Groceries", 0.0)))
        insurance = float(data.get("insurance", data.get("Insurance", 0.0)))
        transport = float(data.get("transport", data.get("Transport", 0.0)))
        eating_out = float(data.get("eating_out", data.get("Eating_Out", 0.0)))
        entertainment = float(data.get("entertainment", data.get("Entertainment", 0.0)))
        healthcare = float(data.get("healthcare", data.get("Healthcare", 0.0)))
        utilities = float(data.get("utilities", data.get("Utilities", 0.0)))
        education = float(data.get("education", data.get("Education", 0.0)))
        miscellaneous = float(data.get("miscellaneous", data.get("Miscellaneous", 0.0)))

        # Handle occupation mapping
        occupation = str(data.get("occupation", "salaried")).strip().lower()
        occ_retired = 1 if occupation in ["retired"] else int(data.get("occupation_retired", 0))
        occ_self = 1 if occupation in ["self_employed", "self-employed", "business", "freelance"] else int(data.get("occupation_self_employed", 0))
        occ_student = 1 if occupation in ["student"] else int(data.get("occupation_student", 0))

        df_row = pd.DataFrame([{
            "Income": income,
            "Age": age,
            "Rent": rent,
            "Groceries": groceries,
            "Insurance": insurance,
            "Transport": transport,
            "Eating_Out": eating_out,
            "Entertainment": entertainment,
            "Healthcare": healthcare,
            "Utilities": utilities,
            "Education": education,
            "Miscellaneous": miscellaneous,
            "Occupation_Retired": occ_retired,
            "Occupation_Self_Employed": occ_self,
            "Occupation_Student": occ_student
        }])

        predicted_savings = float(self.model.predict(df_row)[0])
        # Predicted savings cannot exceed income or be negative in sensible recommendations
        bounded_savings = max(0.0, min(predicted_savings, income))

        total_expenses = rent + groceries + insurance + transport + eating_out + entertainment + healthcare + utilities + education + miscellaneous
        current_balance = max(0.0, income - total_expenses)
        savings_rate = round((bounded_savings / income * 100), 2) if income > 0 else 0.0

        return {
            "predicted_monthly_savings": round(bounded_savings, 2),
            "estimated_savings_rate_percent": savings_rate,
            "income": round(income, 2),
            "total_expenses": round(total_expenses, 2),
            "current_balance": round(current_balance, 2),
            "insights": [
                f"Predicted potential savings of ₹{bounded_savings:,.2f} per month ({savings_rate}% of income).",
                "Based on XGBoost regression trained on demographic and living expense benchmarks."
            ]
        }

savings_service = SavingsPredictionService()
