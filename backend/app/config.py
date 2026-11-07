import os
from pathlib import Path

# Base Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"

DATA_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

# Dataset & Clinical Features
NUM_FEATURES = 13
FEATURE_NAMES = [
    "age", "sex", "cp", "trestbps", "chol", 
    "fbs", "restecg", "thalach", "exang", 
    "oldpeak", "slope", "ca", "thal"
]

# Differential Privacy Hyperparameters
DEFAULT_DP_EPSILON = 1.20
DEFAULT_DP_DELTA = 1e-5
DEFAULT_DP_MAX_GRAD_NORM = 1.0  # L2 clipping bound C
DEFAULT_DP_NOISE_MULTIPLIER = 0.85  # Gaussian sigma

# Federated Learning Settings
TOTAL_ROUNDS = 10
LOCAL_EPOCHS = 5
BATCH_SIZE = 16
LEARNING_RATE = 0.005
DIRICHLET_ALPHA = 0.5  # Non-IID concentration parameter

