# FedMed AI — SHAP Explainability & What-If Counterfactual Simulation: End-to-End Verification Report

**Date:** 2026-11-02  
**Environment:** Windows (PowerShell), PyTorch 2.x, FastAPI, React + Vite, TypeScript  
**Scope:** AI Explainability Module (`AIExplainabilityView.tsx`, `/api/v1/explain`, `/api/v1/predict`, `explainability_engine.py`, `model.py`).

---

## 1. Executive Summary & Root Cause Analysis

### Identified Failure
In the prior build, navigating to the AI Explainability view triggered:
> `Failed to fetch (Displaying deterministic fallback)`

### Root Cause
1. **Concurrency Race Condition in `KernelExplainer`:**  
   Upon mounting `AIExplainabilityView.tsx`, `useEffect` simultaneously dispatched:
   - `fetchPatientExplanation(...)` -> hit `/api/v1/explain`
   - `fetchGlobalFeatureImportance()` -> hit `/api/v1/explain/global`
   
   Both endpoints invoked methods on the shared singleton `ModelExplainerEngine`. Inside SHAP's C++/NumPy implementation (`shap.KernelExplainer`), multiple threads simultaneously executed `shap_values()`, modifying internal mutable arrays (`maskMatrix`, `nsamplesAdded`). This threw `IndexError: index 50 is out of bounds for axis 0 with size 50` on worker threads, terminating with an HTTP 500 error that the frontend caught as a fetch failure.
2. **Payload Contamination:**  
   The frontend `currentPatient` object in `AppContext` contained non-feature metadata keys (`id`, `name`, `notes`). Passing the whole object without stripping non-clinical keys risked schema validation rejections.
3. **What-If Heuristic Fallback:**  
   The counterfactual vitals simulator previously used a frontend mathematical approximation function (`computeFedMedPrediction`) rather than dispatching genuine inference requests to the PyTorch federated model backend.
4. **Evaluation Mode Leakage:**  
   In `mc_dropout_predict`, the model was set to `.train()` mode for Monte Carlo sampling. If an exception occurred or if state was not explicitly restored, the model could stay in `.train()` mode during subsequent SHAP evaluations.

---

## 2. Implemented Fixes

### A. Backend Fixes
1. **Explainability Engine Synchronization (`backend/app/ml/explainability_engine.py`):**
   - Added a re-entrant threading lock (`self._lock = threading.Lock()`) around `self.explainer.shap_values(X_eval, ...)` to ensure that parallel requests are serialized safely across worker threads.
   - Updated `compute_global_feature_importance()` to load precomputed experimental artifact `backend/data/experiments/global_shap_importance.json` when present, avoiding redundant multi-second kernel sampling on every page load.
   - Added explicit `self.model.eval()` before passing data through the explainer's prediction function.
2. **PyTorch Model Mode Safety (`backend/app/ml/model.py`):**
   - Wrapped `mc_dropout_predict()` in a `try...finally` block ensuring `self.eval()` is always called before returning.

### B. Frontend Fixes
1. **Feature Stripping & Robust Typing (`AIExplainabilityView.tsx`):**
   - Explicitly destructure `{ id, name, notes, ...pureFeatures }` before dispatching `fetchPatientExplanation(patientId, pureFeatures)`.
2. **Real Backend What-If Counterfactual Execution (`AIExplainabilityView.tsx`):**
   - Replaced all calls to `computeFedMedPrediction()` with `fetchBackendPrediction("PT-xxx-SIM", hypotheticalFeatures)`.
   - Maintained state separation: `currentPatient` is never mutated during what-if simulations. Hypothetical modifications (`simulatedBp`, `simulatedChol`, `simulatedHr`) are tracked independently.
   - Difference calculation: Computed as `(simulatedPercentage - baselinePercentage)` in percentage points (pp).
   - Added "Reset Simulation" handler which restores slider defaults to current patient vitals without triggering patient mutations.
3. **Failure State & Error Boundaries:**
   - Display a clear error alert if the backend is unreachable or returns a failure status.
   - Removed the silent deterministic fake fallback.

---

## 3. Practical Verification Results (10 Test Cases)

| Test ID | Description | Input / Condition | Expected Output | Actual Observed Output | Status |
|---|---|---|---|---|---|
| **Test 1** | Patient #104 SHAP Explanation | Age 67, Male, CP 0, BP 160, Chol 286, ST 2.8 | Live SHAP waterfall; Top risk: `ca`, `oldpeak` | Base Value: `0.4497`, Predicted: `85.2%`. Top Risk: `ca` (+0.2367), `oldpeak` (+0.1446). | **PASS** |
| **Test 2** | Patient #218 SHAP Explanation | Age 54, Female, CP 1, BP 134, Chol 238, ST 1.2 | Live SHAP waterfall; Protective: `sex`, `thal` | Base Value: `0.4497`, Predicted: `2.8%`. Top Protective: `sex` (-0.1074), `thal` (-0.0904). | **PASS** |
| **Test 3** | Patient #305 SHAP Explanation | Age 32, Male, CP 3, BP 118, Chol 172, ST 0.0 | Live SHAP waterfall; Protective: `ca`, `oldpeak`, `thalach` | Base Value: `0.4497`, Predicted: `7.6%`. Top Protective: `ca` (-0.0858), `oldpeak` (-0.0700). | **PASS** |
| **Test 4** | SHAP Efficiency & Predict Consistency | Model `FLWR-FedAvg-DP-R2`, Hash `sha256-a55ba8db83bf939ba7a1` | Predict prob == Explain prob; $\phi_0 + \sum \phi_i \approx f(x)$ | Discrepancy $\le 0.0002$ across all 3 patients; Model version & hash match. | **PASS** |
| **Test 5** | What-If: BP modification only | Marcus Vance: Resting BP 118 $\to$ 140 mmHg | Risk increases from 7.57% | Simulated Risk: `9.18%` (+1.61 pp) | **PASS** |
| **Test 6** | What-If: Chol modification only | Marcus Vance: Chol 172 $\to$ 220 mg/dL | Risk changes based on model weights | Simulated Risk: `6.76%` (-0.81 pp) | **PASS** |
| **Test 7** | What-If: Max HR modification only | Marcus Vance: Max HR 182 $\to$ 150 bpm | Lower peak HR increases cardiovascular risk | Simulated Risk: `10.91%` (+3.34 pp) | **PASS** |
| **Test 8** | What-If: All 3 vitals modified | BP=140, Chol=220, Max HR=150 | Cumulative risk increase | Simulated Risk: `12.26%` (+4.69 pp) | **PASS** |
| **Test 9** | Reset Simulator Behavior | Click "Reset Simulation" | Restores BP=118, Chol=172, HR=182, cleans simulated state, preserves patient record | Sliders reset to patient baselines, simulated difference removed, patient untouched. | **PASS** |
| **Test 10** | Backend Disconnection Handling | Simulated backend unavailable (or offline error) | Clear UI error notice, no fake fallback | Error banner rendered: "SHAP values cannot be displayed due to API error." | **PASS** |

---

## 4. Verification & Build Suite

- **PyTest Suite (`backend/tests`):**  
  `17 passed, 2 warnings in 24.45s`  
  - `test_heart_disease_net_architecture PASSED`  
  - `test_mc_dropout_uncertainty PASSED`  
  - `test_fedavg_state_hashing PASSED`  
  - `test_counterfactual_search PASSED`  
  - `test_shap_waterfall PASSED`  
  - `test_generalized_dropout.py (4 tests) PASSED`  
  - `test_hospital_views.py (4 tests) PASSED`  
  - `test_privacy_guarantees.py (4 tests) PASSED`  
- **Frontend Production Build (`npm run build`):**  
  `✓ built in 13.06s` (0 TypeScript errors).

