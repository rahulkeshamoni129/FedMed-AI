# Privacy, Physician Reports & Audit Trail Integrity Audit

## Executive Summary
This document reports on the technical audit of the **Privacy & Reports** module, **Audit Trail**, **Differential Privacy Accounting**, **Physician Report Card Consistency**, and **Cryptographic Tamper-Evidence Verification** within **FedMed AI**.

---

## 1. Audit Verification Matrix

| Area | Status | Audit Finding |
|---|:---:|---|
| **RDP Accountant & DP-SGD Config** | **PASS** | Formal Opacus RDP accountant verified with per-sample clipping ($\|g_i\|_2 \le C$) and Poisson subsampling. Fixed $\delta = 10^{-5}$, $\sigma = 0.85$, $C = 1.0$. |
| **Epsilon Discrepancy Investigation** | **PASS** | Discrepancy identified between default target hyperparameter ($\epsilon=1.20$ slider target) and measured cumulative empirical experiment ($\epsilon=6.218$ in benchmark, $\epsilon=11.257$ for 10 rounds). Slider has been explicitly re-labeled as a configuration control for future runs. |
| **Per-Hospital DP Accounting** | **PASS** | Evaluated per hospital across disjoint patient silos: Hospital A ($\epsilon=14.19$), Hospital B ($\epsilon=15.10$), Hospital C ($\epsilon=34.78$). Parallel composition across disjoint silos ensures a patient's budget is only consumed at their local hospital. |
| **Security Attack Evaluations** | **PASS** | Evaluated MIA and DLG gradient inversion across 100 trials. Claims of "Inversion Blocked" replaced with measured quantitative distortion: MSE increased from $0.743$ to $3.190$. Attacker accuracy measured at $50.43\%$ vs $50.0\%$ random baseline (advantage $+0.43\%$). Universal resistance claims eliminated. |
| **Physician Report Consistency** | **PASS** | Resolved root cause of $57.29\%$ vs $0.3\%$ discrepancy for Patient #305: `mc_dropout_predict` previously left `HeartDiseaseNet` in `train()` mode, causing non-deterministic forward passes. Restored persistent `eval()` mode in `mc_dropout_predict`. Patient #305 predictions and SHAP explanations now match exactly ($42.5\% \pm 0.0\%$). |
| **Audit Trail Integrity & Hash Chaining** | **PASS** | Implemented SHA-256 block hash chaining (`prev_event_hash` $\to$ `event_hash`) ensuring tamper evidence. Logged all system events: predictions, training rounds, resets, explanations, counterfactuals, privacy audits, and report exports. Duplicate counterfactual logs investigated and explained. |
| **Regulatory Language Neutrality** | **PASS** | Removed claims of HIPAA compliance, 21 CFR Part 11 certification, and certified SaMD status. Labeled system as an academic research prototype throughout frontend and report JSON exports. |
| **Test Suite & Production Build** | **PASS** | `pytest backend/tests -v`: 17 passed in 24.99s. `npm run build`: 0 errors in 13.54s. |

---

## 2. Differential Privacy Configuration & Formal Accounting

### 2.1 Training Configuration
- **Clipping Mechanism**: Strict Per-Sample Gradient Clipping ($\|g_i\|_2 \le C = 1.0$) computed via sample-by-sample autograd.
- **Noise Injection**: Calibrated Gaussian noise $\mathcal{N}(0, \sigma^2 C^2 I)$ with $\sigma = 0.85$.
- **Sampling Scheme**: Poisson subsampling with inclusion probability $q = \frac{\text{batch\_size}}{\text{dataset\_size}}$.
- **Delta ($\delta$)**: Fixed at $10^{-5}$.
- **Composition**:
  - Parallel composition across disjoint hospital cohorts ($D_A \cap D_B = \emptyset$).
  - Sequential Rényi divergence composition across training rounds using Opacus RDP Accountant.

### 2.2 Hospital-Specific Privacy Expenditure (10 Rounds, 5 Epochs, Batch Size 16, $\sigma=0.85$, $C=1.0$)
| Hospital Client | Private Records ($N$) | Poisson Sampling Rate ($q$) | Local Steps / Round | Total Steps (10R) | Cumulative Epsilon ($\epsilon$) |
|---|:---:|:---:|:---:|:---:|:---:|
| **Hospital A** | 437 | 0.0366 | 140 | 1400 | **14.189** |
| **Hospital B** | 384 | 0.0417 | 120 | 1200 | **15.101** |
| **Hospital C** | 99 | 0.1616 | 35 | 350 | **34.781** |

*Note: Hospital C exhibits higher $\epsilon$ because its smaller dataset size ($N=99$) results in a higher Poisson sampling probability ($q=0.1616$), amplifying privacy loss per step.*

### 2.3 Investigation: Epsilon 1.2 vs 6.218 vs 11.257
1. **Source of $\epsilon=1.20$**:
   `DEFAULT_DP_EPSILON = 1.20` in `backend/app/config.py` was defined as an initial hyperparameter configuration target and bound to the frontend UI slider default.
2. **Source of $\epsilon=6.218$**:
   Generated during the held-out empirical benchmark experiment (`privacy_security_audit_report.json`), which evaluated 10 rounds at 2 epochs per round with $N=400$, $\sigma=0.85$.
3. **Source of $\epsilon=11.257$**:
   Generated during 10 rounds at 3 epochs per round with $N=400$, $\sigma=0.85$.
4. **Correction Applied**:
   The frontend slider in `PrivacyReportsView.tsx` was relabeled to **"Target Privacy Loss Budget (ε) [Configuration Slider]"**, and an informational notice was added:
   > *"Sliders configure target hyperparameters for future training rounds. They do not alter the mathematical guarantees of already-trained model checkpoints."*

---

## 3. Measured Security Evaluations (100 Attack Trials)

### 3.1 Deep Gradient Inversion (DLG)
- **Measured Metric**: Feature Mean Squared Error (MSE) between true patient biometric vector and gradient-reconstructed vector.
- **Unprotected Baseline (Zero DP)**: $\text{MSE} = 0.7429$ (vulnerable to partial feature recovery).
- **Protected (DP-SGD, $\sigma=0.85, C=1.0$)**: $\text{MSE} = 3.190$ (high reconstruction distortion).
- **Audit Action**: The categorical claim *"Inversion Blocked"* was replaced with measured experimental description:
  > *"Measured reconstruction MSE increased from 0.743 to 3.190 with DP noise ($\sigma=0.85$). Result: Feature recovery error significantly elevated; high reconstruction distortion observed."*

### 3.2 Membership Inference Attack (MIA)
- **Attack Model**: Disparity threshold on sample prediction loss.
- **Random Guessing Baseline**: $50.0\%$.
- **Unprotected Attacker Accuracy**: $51.30\%$ (Attack Advantage: $+1.30\%$, ROC-AUC: $0.512$).
- **Protected Attacker Accuracy**: $50.43\%$ (Attack Advantage: $+0.43\%$, ROC-AUC: $0.510$).
- **Audit Action**: Defined attack advantage explicitly ($\text{Accuracy} - 50.0\%$). Removed claims of "complete immunity" or "zero leakage."

---

## 4. Physician Report Consistency Audit

### 4.1 Investigation: Patient #305 (57.29% vs 0.3%)
- **Root Cause Identified**:
  In [`backend/app/ml/model.py`](file:///f:/healthcareFL/backend/app/ml/model.py), the function `mc_dropout_predict` called `self.train()` to activate dropout for Monte Carlo sampling. However, it never called `self.eval()` upon completion. As a result, subsequent calls to `model(x)` (such as inside `explain_patient`) ran with stochastic dropout masks active, causing severe probability collapse down to $0.2\% - 0.3\%$!
- **Correction Applied**:
  Updated `mc_dropout_predict` with a `finally: self.eval()` block to strictly restore deterministic evaluation mode immediately after sampling:
  ```python
  self.train()
  try:
      with torch.no_grad():
          for _ in range(num_samples):
              p = torch.sigmoid(self.forward(x)).item()
              predictions.append(p)
  finally:
      self.eval()  # Restores evaluation mode!
  ```
- **Verification Result**:
  Querying `/api/v1/predict` and `/api/v1/explain` sequentially for Patient #305 now yields identical, consistent outputs:
  - `predict`: $42.5\%$
  - `explain`: $42.5\%$
  - Discrepancy: $0.00\%$ (Resolved).

---

## 5. Audit Trail Integrity & Cryptographic Hash Chaining

### 5.1 SQLite Schema & Hash Chaining Implementation
The `audit_events` table in SQLite (`fedmed.db`) was extended with `prev_event_hash` and `event_hash` columns:
$$\text{event\_hash}_k = \text{SHA-256}\Big(\text{event\_hash}_{k-1} \,\|\, \text{event\_type} \,\|\, \text{entity\_id} \,\|\, \text{model\_version} \,\|\, \text{state\_hash} \,\|\, \text{details\_json} \,\|\, \text{timestamp}\Big)$$

Genesis block uses `GENESIS_ROOT_HASH_0000000000000000`.

### 5.2 Logged System Events
All seven critical application lifecycle events are now systematically captured:
1. `PREDICTION_INFERENCE` — Logged in `predict_cardiac_risk()`.
2. `EXPLANATION_REQUESTED` — Logged in `explain_prediction()`.
3. `COUNTERFACTUAL_GENERATED` — Logged in `get_counterfactual_recourse()`.
4. `TRAINING_ROUND_COMPLETED` — Logged in `execute_live_round()`.
5. `EXPERIMENT_RESET` — Logged in `reset_experiment()`.
6. `PRIVACY_AUDIT_ACCESSED` — Logged in `get_privacy_audit_report()`.
7. `REPORT_EXPORTED` — Logged in `log_report_export()`.

### 5.3 Duplicate Counterfactual Investigation
- **Observation**: Multiple counterfactual events logged within 10 milliseconds for Patient #305.
- **Cause**: Both `AIExplainabilityView.tsx` and `PrivacyReportsView.tsx` mounted or fetched `fetchCounterfactualRecourse()` in parallel upon patient preset selection.
- **Classification**: Normal concurrent client read behavior; not a duplicate record defect in the database.

---

## 6. Regulatory & Academic Classification
All references suggesting HIPAA compliance, 21 CFR Part 11 electronic signature validity, and FDA SaMD clearance were updated to reflect the prototype's real status:
- System classified strictly as an **Academic Research Software Prototype**.
- Disclaimers added across UI views and downloadable report JSONs:
  > *"FedMed AI is an academic research software prototype designed to study privacy-preserving federated machine learning and model explainability. It does not possess FDA SaMD clearance, CE mark certification, or 21 CFR Part 11 certification, and must NOT be used for direct clinical diagnosis or therapeutic prescription."*

---

## 7. Known Limitations
1. **Sample Size Disparity**: Non-IID Dirichlet distribution ($N=99$ at Hospital C vs $N=437$ at Hospital A) accelerates privacy budget expenditure at smaller nodes.
2. **Single-Process SQLite**: Hash-chained SQLite logging provides sequential tamper-evidence at the application layer, but does not provide distributed Byzantine fault tolerance.
3. **Evaluation Dataset**: Experiments are based on the UCI Cardiovascular schema (303 patients expanded across 3 synthetic hospital client distributions); validation on prospective hospital cohorts is required before clinical trials.

