import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = Path(os.getenv("ML_MODELS_DIR", BASE_DIR / "models"))
DATA_DIR = Path(os.getenv("ML_DATA_DIR", BASE_DIR / "data"))

# Model file paths
SAVINGS_MODEL_PATH = MODELS_DIR / "savings_prediction_pipeline.pkl"
MF_MODEL_PATH = MODELS_DIR / "mutual_fund_model.pkl"
ETF_MODEL_PATH = MODELS_DIR / "etf_model.pkl"
MEDICLAIM_MODEL_PATH = MODELS_DIR / "mediclaim_pipeline.pkl"

# Data file paths
MF_DATA_PATH = DATA_DIR / "mutual_fund_clean.csv"
ETF_DATA_PATH = DATA_DIR / "etf_clean.csv"
MEDICLAIM_DATA_PATH = DATA_DIR / "mediclaim_raw.csv"

# Server configuration
PORT = int(os.getenv("ML_PORT", "8000"))
HOST = os.getenv("ML_HOST", "0.0.0.0")
