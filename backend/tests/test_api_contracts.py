import sys
import os

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.ml.model import HeartDiseaseNet
from app.fl.strategy import SafeHealthcareFedAvg
from app.ml.explainability import compute_local_shap_waterfall, search_clinical_counterfactual
import torch

def test_heart_disease_net_architecture():
    model = HeartDiseaseNet()
    dummy_input = torch.randn(4, 13)
    output = model(dummy_input)
    assert output.shape == (4, 1)

def test_mc_dropout_uncertainty():
    model = HeartDiseaseNet()
    dummy_input = torch.randn(1, 13)
    mean, ci_low, ci_high = model.mc_dropout_predict(dummy_input, num_samples=15)
    assert 0.0 <= mean <= 1.0
    assert ci_low <= ci_high

def test_fedavg_state_hashing():
    strategy = SafeHealthcareFedAvg()
    model = HeartDiseaseNet()
    state_hash = strategy.compute_state_hash(model.state_dict())
    assert state_hash.startswith("sha256-")
    assert len(state_hash) == 27  # 'sha256-' + 20 chars

def test_counterfactual_search():
    patient = {
        "age": 67, "sex": 1, "cp": 0, "trestbps": 165, "chol": 290,
        "fbs": 1, "restecg": 2, "thalach": 105, "exang": 1,
        "oldpeak": 2.8, "slope": 1, "ca": 2, "thal": 3
    }
    result = search_clinical_counterfactual(patient, target_threshold=0.50)
    assert "counterfactual_probability" in result
    assert result["counterfactual_probability"] < result["baseline_probability"]
    assert len(result["actionable_interventions"]) > 0

def test_shap_waterfall():
    patient = {
        "age": 60, "sex": 1, "cp": 0, "trestbps": 150, "chol": 250,
        "fbs": 0, "restecg": 1, "thalach": 120, "exang": 1,
        "oldpeak": 2.0, "slope": 1, "ca": 1, "thal": 2
    }
    waterfall = compute_local_shap_waterfall(patient)
    assert len(waterfall) == 8
    assert all("shapValue" in item and "direction" in item for item in waterfall)
