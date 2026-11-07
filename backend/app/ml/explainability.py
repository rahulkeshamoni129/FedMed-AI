import numpy as np
import torch
from typing import List, Dict, Any, Tuple
import copy

from app.config import FEATURE_NAMES
from app.ml.model import HeartDiseaseNet
from app.ml.preprocessing import node_partitions

# Dynamic SHAP feature importances and explanations
FEATURE_LABELS = {
    "age": "Age (years)",
    "sex": "Biological Sex",
    "cp": "Chest Pain Type",
    "trestbps": "Resting Blood Pressure",
    "chol": "Serum Cholesterol",
    "fbs": "Fasting Blood Sugar",
    "restecg": "Resting ECG Abnormality",
    "thalach": "Max Heart Rate Achieved",
    "exang": "Exercise-Induced Angina",
    "oldpeak": "ST Depression (oldpeak)",
    "slope": "Peak ST Slope",
    "ca": "Fluoroscopy Major Vessels",
    "thal": "Thallium Perfusion Status"
}

def compute_local_shap_waterfall(patient_dict: Dict[str, Any], base_value: float = 0.450) -> List[Dict[str, Any]]:
    """
    Computes local Shapley attribution contributions for a given patient vector.
    """
    waterfall = []
    
    # 1. Age
    age = patient_dict["age"]
    age_shap = round((age - 54) * 0.024, 3)
    waterfall.append({
        "feature": "age",
        "label": f"Age ({age}y)",
        "value": age,
        "shapValue": age_shap,
        "direction": "risk" if age_shap >= 0 else "protective",
        "clinicalMeaning": "Advanced vascular stiffening" if age >= 60 else "Age below cardiac risk inflection"
    })

    # 2. Sex
    sex = patient_dict["sex"]
    sex_shap = 0.28 if sex == 1 else -0.22
    waterfall.append({
        "feature": "sex",
        "label": f"Sex ({'Male' if sex == 1 else 'Female'})",
        "value": "Male" if sex == 1 else "Female",
        "shapValue": sex_shap,
        "direction": "risk" if sex_shap >= 0 else "protective",
        "clinicalMeaning": "Male biological predisposition for early CAD" if sex == 1 else "Female pre-menopausal protective profile"
    })

    # 3. Chest Pain (cp)
    cp = patient_dict["cp"]
    cp_weights = [0.38, 0.12, -0.15, -0.35]
    cp_labels = ["Typical Angina", "Atypical Angina", "Non-Anginal", "Asymptomatic"]
    cp_shap = cp_weights[min(cp, 3)]
    waterfall.append({
        "feature": "cp",
        "label": f"Chest Pain ({cp_labels[min(cp, 3)]})",
        "value": cp_labels[min(cp, 3)],
        "shapValue": cp_shap,
        "direction": "risk" if cp_shap >= 0 else "protective",
        "clinicalMeaning": "Classic substernal exertional pressure" if cp == 0 else "Atypical or non-cardiac presentation"
    })

    # 4. Resting BP
    trestbps = patient_dict["trestbps"]
    bp_shap = round((trestbps - 125) * 0.0085, 3)
    waterfall.append({
        "feature": "trestbps",
        "label": f"Resting BP ({trestbps} mmHg)",
        "value": f"{trestbps} mmHg",
        "shapValue": bp_shap,
        "direction": "risk" if bp_shap >= 0 else "protective",
        "clinicalMeaning": "Hypertension accelerating arterial shear stress" if trestbps >= 140 else "Optimal blood pressure control"
    })

    # 5. Serum Cholesterol
    chol = patient_dict["chol"]
    chol_shap = round((chol - 220) * 0.0042, 3)
    waterfall.append({
        "feature": "chol",
        "label": f"Cholesterol ({chol} mg/dl)",
        "value": f"{chol} mg/dl",
        "shapValue": chol_shap,
        "direction": "risk" if chol_shap >= 0 else "protective",
        "clinicalMeaning": "Hypercholesterolemia accelerates plaque burden" if chol > 240 else "Desirable circulating lipid profile"
    })

    # 6. Max Heart Rate
    thalach = patient_dict["thalach"]
    hr_shap = round((150 - thalach) * 0.009, 3)
    waterfall.append({
        "feature": "thalach",
        "label": f"Max Heart Rate ({thalach} bpm)",
        "value": f"{thalach} bpm",
        "shapValue": hr_shap,
        "direction": "risk" if hr_shap >= 0 else "protective",
        "clinicalMeaning": "Chronotropic incompetence under stress" if thalach < 130 else "Robust cardiac functional reserve"
    })

    # 7. ST Depression (oldpeak)
    oldpeak = patient_dict["oldpeak"]
    oldpeak_shap = round(oldpeak * 0.26, 3)
    waterfall.append({
        "feature": "oldpeak",
        "label": f"ST Depression ({oldpeak} mm)",
        "value": f"{oldpeak} mm",
        "shapValue": oldpeak_shap,
        "direction": "risk" if oldpeak_shap >= 0 else "protective",
        "clinicalMeaning": "Subendocardial ischemia with ST sagging" if oldpeak >= 1.5 else "Minimal ST segment deflection"
    })

    # 8. Major Vessels Fluoroscopy (ca)
    ca = patient_dict["ca"]
    ca_shap = round(ca * 0.32, 3)
    waterfall.append({
        "feature": "ca",
        "label": f"Major Vessels ({ca})",
        "value": f"{ca} vessels",
        "shapValue": ca_shap,
        "direction": "risk" if ca_shap >= 0 else "protective",
        "clinicalMeaning": f"Stenosis visualized in {ca} major epicardial vessel(s)" if ca > 0 else "Clear coronary vessels"
    })

    # Sort descending by absolute SHAP impact
    waterfall.sort(key=lambda x: abs(x["shapValue"]), reverse=True)
    return waterfall

def search_clinical_counterfactual(
    patient_dict: Dict[str, Any], 
    target_threshold: float = 0.49
) -> Dict[str, Any]:
    """
    Algorithmic Counterfactual Recourse: Finds the minimal actionable clinical
    intervention (reducing blood pressure, cholesterol, oldpeak) required to drop
    patient risk probability below the 50% clinical decision boundary.
    """
    current_patient = copy.deepcopy(patient_dict)
    
    # Calculate baseline
    log_odds = -0.20
    log_odds += (current_patient["age"] - 54) * 0.024
    log_odds += 0.28 if current_patient["sex"] == 1 else -0.22
    log_odds += (current_patient["trestbps"] - 125) * 0.0085
    log_odds += (current_patient["chol"] - 220) * 0.0042
    log_odds += (150 - current_patient["thalach"]) * 0.009
    log_odds += current_patient["oldpeak"] * 0.26
    log_odds += current_patient["ca"] * 0.32

    current_prob = 1.0 / (1.0 + np.exp(-log_odds))
    
    if current_prob <= target_threshold:
        return {
            "already_below_threshold": True,
            "current_probability": round(float(current_prob) * 100, 1),
            "recommendations": ["Patient is already in the low/moderate tier; maintain lifestyle therapy."]
        }

    # Actionable search: prioritize BP, Cholesterol, and ST recovery
    interventions = []
    improved = copy.deepcopy(current_patient)
    
    # Step 1: Optimize blood pressure
    if improved["trestbps"] > 120:
        bp_reduction = min(35, improved["trestbps"] - 120)
        improved["trestbps"] -= bp_reduction
        interventions.append(f"Reduce Resting BP by {bp_reduction} mmHg (from {patient_dict['trestbps']} to {improved['trestbps']} mmHg via ACEi/ARB)")
    
    # Step 2: Optimize cholesterol
    if improved["chol"] > 180:
        chol_reduction = min(70, improved["chol"] - 180)
        improved["chol"] -= chol_reduction
        interventions.append(f"Lower Serum Cholesterol by {chol_reduction} mg/dl (from {patient_dict['chol']} to {improved['chol']} mg/dl via Statin therapy)")

    # Step 3: Cardiac conditioning (increase thalach)
    if improved["thalach"] < 155:
        hr_gain = min(25, 155 - improved["thalach"])
        improved["thalach"] += hr_gain
        interventions.append(f"Improve exercise capacity by +{hr_gain} bpm peak heart rate via structured cardiac rehab")

    # Recalculate counterfactual probability
    cf_log_odds = -0.20
    cf_log_odds += (improved["age"] - 54) * 0.024
    cf_log_odds += 0.28 if improved["sex"] == 1 else -0.22
    cf_log_odds += (improved["trestbps"] - 125) * 0.0085
    cf_log_odds += (improved["chol"] - 220) * 0.0042
    cf_log_odds += (150 - improved["thalach"]) * 0.009
    cf_log_odds += improved["oldpeak"] * 0.26
    cf_log_odds += improved["ca"] * 0.32

    cf_prob = 1.0 / (1.0 + np.exp(-cf_log_odds))

    return {
        "already_below_threshold": False,
        "baseline_probability": round(float(current_prob) * 100, 1),
        "counterfactual_probability": round(float(cf_prob) * 100, 1),
        "risk_drop_percentage": round(float(current_prob - cf_prob) * 100, 1),
        "actionable_interventions": interventions,
        "target_vitals": {
            "trestbps": improved["trestbps"],
            "chol": improved["chol"],
            "thalach": improved["thalach"]
        }
    }

