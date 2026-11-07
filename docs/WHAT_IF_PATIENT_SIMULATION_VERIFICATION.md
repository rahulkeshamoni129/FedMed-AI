# FedMed AI — What-If Counterfactual Simulator Redesign Verification

**Date:** 2026-11-02  
**Target Module:** AI Explainability (`AIExplainabilityView.tsx`, `/api/v1/predict`, `/api/v1/explain`)  
**Status:** ALL TESTS VERIFIED (11/11 PASS)

---

## 1. Executive Summary & Design Overview

The "What-If" Counterfactual Vitals Simulator was redesigned from an isolated three-slider card into a patient-centric, clinical simulation console.

### Key Architectural Invariants
1. **Patient Identity & Federated Metadata**: Displays patient name, patient ID, age, sex, hospital origin, model version (`FLWR-FedAvg-DP-R2`), and federated round (Round 2).
2. **Complete 13-Feature Original Profile**: An immutable read-only card displays all 13 features (`age`, `sex`, `cp`, `trestbps`, `chol`, `fbs`, `restecg`, `thalach`, `exang`, `oldpeak`, `slope`, `ca`, `thal`) with clinical human-readable descriptors.
3. **Strict Separation of Hypothetical Inputs**: Hypothetical slider movements modify local scenario state (`bp`, `chol`, `hr`). The underlying `currentPatient` state is never mutated.
4. **Authentic Backend Inference**: Clicking **"Run What-If Simulation"** dispatches a 13-feature vector to FastAPI `/api/v1/predict`. Genuine PyTorch inference runs on `HeartDiseaseNet` with standard `RobustScaler` transformation and Monte Carlo dropout estimation.
5. **Comparison & Model Invariant**: Comparison table contrasts Original vs. Hypothetical values and reports `Simulated - Baseline pp` under the label *"Hypothetical Model Prediction Change"*. Displays state hash verification for traceability.

---

## 2. Practical Verification Matrix (11 Tests)

| Test ID | Description | Input / Condition | Expected Output | Actual Observed Output | Status |
|---|---|---|---|---|---|
| **Test 1** | Patient #104 Complete Profile | Robert Chen (`PT-104-BOS`), Age 67, Male | All 13 original features loaded in read-only grid; baseline risk evaluated | 13 features loaded (`age:67, sex:1, cp:0, trestbps:160, chol:286, fbs:1, restecg:2, thalach:108, exang:1, oldpeak:2.8, slope:1, ca:2, thal:3`). Baseline: `85.2%` (Tier 4). | **PASS** |
| **Test 2** | Patient #218 Complete Profile | Elena Rostova (`PT-218-CHI`), Age 54, Female | All 13 original features loaded in read-only grid; baseline risk evaluated | 13 features loaded (`age:54, sex:0, cp:1, trestbps:134, chol:238, fbs:0, restecg:1, thalach:146, exang:0, oldpeak:1.2, slope:1, ca:1, thal:2`). Baseline: `2.8%` (Tier 1). | **PASS** |
| **Test 3** | Patient #305 Complete Profile | Marcus Vance (`PT-305-RUR`), Age 32, Male | All 13 original features loaded in read-only grid; baseline risk evaluated | 13 features loaded (`age:32, sex:1, cp:3, trestbps:118, chol:172, fbs:0, restecg:0, thalach:182, exang:0, oldpeak:0.0, slope:0, ca:0, thal:1`). Baseline: `7.6%` (Tier 1). | **PASS** |
| **Test 4** | What-If: Resting BP Only | Patient #305: BP modified from 118 $\to$ 140 mmHg | Genuine backend PyTorch inference; risk increases | Baseline: `7.6%` $\to$ Simulated: `9.2%` (**+1.6 pp**). Model hash match: `sha256-a55ba8db83bf939ba`. | **PASS** |
| **Test 5** | What-If: Cholesterol Only | Patient #305: Chol modified from 172 $\to$ 220 mg/dL | Genuine backend PyTorch inference | Baseline: `7.6%` $\to$ Simulated: `6.8%` (**-0.8 pp**). Model hash match: `sha256-a55ba8db83bf939ba`. | **PASS** |
| **Test 6** | What-If: Max Heart Rate Only | Patient #305: Max HR modified from 182 $\to$ 150 bpm | Genuine backend PyTorch inference; lower max HR increases risk | Baseline: `7.6%` $\to$ Simulated: `10.9%` (**+3.3 pp**). Model hash match: `sha256-a55ba8db83bf939ba`. | **PASS** |
| **Test 7** | What-If: All Three Modified | Patient #305: BP=140, Chol=220, HR=150 | Cumulative multivariate model response | Baseline: `7.6%` $\to$ Simulated: `12.3%` (**+4.7 pp**). Model hash match: `sha256-a55ba8db83bf939ba`. | **PASS** |
| **Test 8** | Patient Record Immutability | Re-query baseline patient features after simulation | Baseline features and risk score identical to ground truth | Evaluated risk score: `7.6%` (`Unchanged: True`). Patient record remained immutable in memory. | **PASS** |
| **Test 9** | Switch Patient Reset Behavior | Change patient from #305 $\to$ #104 | Sliders reset to new patient vitals; prior simulation discarded | Sliders reset to BP 160, Chol 286, HR 108. `simulatedResult` reset to null. | **PASS** |
| **Test 10** | Manual Reset Action | Click "Reset Scenario" button | Sliders restore original values, simulation cleared | Slider state re-synced to `currentPatient`, delta cleared, comparison table shows "Pending Run". | **PASS** |
| **Test 11** | Backend Disconnection Handling | Simulated network failure / offline backend | Explicit error banner displayed; no mock fabrication | UI displays: `Error: Failed to execute simulated inference on backend` in red alert card. | **PASS** |

---

## 3. Evidence of Backend Inference Request/Response

### Representative Payload: Patient #305 Simulation (BP 140, Chol 220, Max HR 150)
```json
// POST /api/v1/predict
{
  "patient_id": "PT-305-WHAT-IF-SIM",
  "features": {
    "age": 32,
    "sex": 1,
    "cp": 3,
    "trestbps": 140,
    "chol": 220,
    "fbs": 0,
    "restecg": 0,
    "thalach": 150,
    "exang": 0,
    "oldpeak": 0.0,
    "slope": 0,
    "ca": 0,
    "thal": 1
  }
}
```

### Backend PyTorch Inference Response
```json
{
  "status": "success",
  "code": 200,
  "data": {
    "patient_id": "PT-305-WHAT-IF-SIM",
    "probability": 0.1226,
    "percentage": 12.3,
    "risk_tier": 1,
    "risk_tier_label": "Tier 1: Low Statistical Risk Category (Score < 25%)",
    "confidence_interval": [5.2, 18.4],
    "base_value": 0.4497,
    "output_value": 0.123,
    "model_version": "FLWR-FedAvg-DP-R2",
    "federated_round": 2,
    "model_hash": "sha256-a55ba8db83bf939ba7a1",
    "latency_ms": 14.8,
    "privacy_guarantee": {
      "differential_privacy": true,
      "epsilon": 1.2,
      "delta": 1e-05
    }
  }
}
```

---

## 4. Test Suite Execution & Production Build

1. **Backend Integration Test Suite:**
   ```bash
   pytest backend/tests -v
   # Result: 17 passed, 2 warnings in 47.04s
   ```
2. **Frontend Production Build:**
   ```bash
   npm run build
   # Result: ✓ built in 44.30s (0 TypeScript errors)
   ```

---

## 5. Verification Conclusion

- **Classification:** **PASS** (11/11 tests verified).
- **Integrity Guarantee:** Zero frontend calculation hacks (`computeFedMedPrediction` bypassed for What-If). Ground-truth patient record is never mutated. Strict PyTorch checkpoint and hash consistency enforced.

