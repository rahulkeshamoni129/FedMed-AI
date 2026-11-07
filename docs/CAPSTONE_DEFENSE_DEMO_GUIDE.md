# FedMed AI: Capstone Defense & Live Demonstration Guide

This guide provides a repeatable, 10-step demonstration script for academic committees, technical reviews, and research presentations.

---

## 🛠️ Pre-Flight Verification & Environment Setup

1. **Verify Backend**:
   - Ensure the FastAPI server is running on `http://127.0.0.1:8000`.
   - Health check: `curl http://127.0.0.1:8000/api/v1/health`
2. **Verify Frontend**:
   - Start the Vite development server: `npm run dev`
   - Open browser at `http://localhost:5173` (or the indicated port).

---

## 🎬 Step-by-Step Demonstration Script

### Step 1: Platform Overview & System Telemetry
- **Action**: Navigate to **Home Dashboard**.
- **Talking Point**: 
  *"FedMed AI is a collaborative federated decision-support platform designed for privacy-sensitive clinical environments. It allows hospital silos to collaboratively train deep learning models without transferring private patient electronic health records outside institutional boundaries."*
- **Verify**: The header indicates `● LIVE BACKEND (SQLite & Checkpoints)`. Show the current global round, consensus ROC-AUC ($0.885$), and active hospital client cards.

### Step 2: Multi-Hospital Client Partitioning (Non-IID Heterogeneity)
- **Action**: Navigate to **Federated Learning** view.
- **Talking Point**:
  *"Notice our three hospital clients: Hospital A (Urban Cardiology, 437 records), Hospital B (Metro Health General, 384 records), and Hospital C (Rural Community Clinic, 99 records). Data is partitioned non-IID via a Dirichlet distribution ($\alpha=0.5$), reflecting real-world clinical skew."*
- **Demonstrate**: Point out Hospital C's straggler status switch and data quality indicators.

### Step 3: Trigger a Live Federated Round
- **Action**: Click the **Start Training (Round X/10)** button.
- **Talking Point**:
  *"When we trigger a round, the orchestrator dispatches the current global model weights $W_t$ to each active hospital client. Each hospital performs local training with strict per-sample DP-SGD (clipping each individual patient gradient to $C=1.0$ and adding calibrated Gaussian noise)."*
- **Verify**: Telemetry updates in real-time, nodes indicate transmitting/aggregating state, and a completion alert announces the new aggregated FedAvg weights and cryptographic SHA-256 state hash.

### Step 4: Checkpoint Persistence & Database Integrity
- **Action**: Inspect Developer Tools or SQLite state.
- **Talking Point**:
  *"Every completed round is persisted to both an SQLite database and serialized PyTorch checkpoint files (`round_{t}.pt` and `global_model.pt`). In the event of a crash or server restart, the platform restores the exact state without progress loss."*

### Step 5: Clinical Patient Risk Stratification
- **Action**: Navigate to **Disease Prediction**.
- **Action**: Click on **Load Representative Case** (e.g., select *Arthur Pendelton (High Risk)*).
- **Talking Point**:
  *"Here we evaluate a genuine patient's 13 clinical biomarkers against the latest federated consensus weights. The platform calculates a probability score, a 95% confidence interval via Monte Carlo dropout, and assigns a risk tier (Tier 4: Critical High Risk)."*
- **Verify**: Point out the mandatory clinical prototype disclaimer emphasizing that this is a research decision-support tool, not an autonomous diagnostic device.

### Step 6: PyTorch Explainable AI (Local SHAP Waterfall)
- **Action**: Navigate to **AI Explainability**.
- **Talking Point**:
  *"Black-box predictions are unacceptable in clinical medicine. FedMed AI employs PyTorch KernelExplainer SHAP to decompose the patient's risk into specific biometric drivers against a baseline population expected value."*
- **Verify**: Show that Fluoroscopy Major Vessels (`ca=2`) and Thallium Perfusion (`thal=2`) are flagged as primary risk factors.

### Step 7: Algorithmic Counterfactual Recourse
- **Action**: Scroll down to the **Counterfactual Recourse & Vital Simulation** section.
- **Talking Point**:
  *"Counterfactual explainability answers the clinician's question: 'What is the minimal clinical vital modification required to lower this patient's cardiac risk below a safe threshold?'"*
- **Verify**: The algorithm identifies actionable targets: titrating blood pressure, reducing serum cholesterol, and increasing functional peak exercise heart rate.

### Step 8: Empirical Research Benchmarks (Local vs Centralized vs Federated)
- **Action**: Navigate to **Model Evaluation**.
- **Talking Point**:
  *"To scientifically validate that federated learning works effectively, we benchmarked the federated consensus model against three isolated single-hospital models and a theoretical pooled centralized model across 184 genuine holdout patients."*
- **Highlight**:
  1. *Isolated Models*: Hospital C achieves only $0.691$ ROC-AUC due to small sample size ($n=99$).
  2. *Federated Model*: Achieves $0.885$ ROC-AUC, outperforming all isolated models and approaching the theoretical centralized bound ($0.902$) without violating HIPAA/PHI boundaries.
  3. *Fairness*: Reduces the demographic parity gap from $18.2\%$ to $6.1\%$.

### Step 9: Formal Privacy Accounting & Security Defense Audit
- **Action**: Navigate to **Privacy & Reports** $\to$ **Differential Privacy & Security**.
- **Talking Point**:
  *"FedMed AI enforces formal Rényi Differential Privacy. Using official Opacus RDP accounting, our cumulative privacy expenditure across 10 rounds evaluates to $\epsilon=6.218$ at $\delta=10^{-5}$."*
- **Show Attack Benchmarks**:
  - *Membership Inference*: Attacker accuracy is reduced to $50.43\%$ (near-random guessing).
  - *Gradient Inversion (DLG)*: Reconstruction MSE is $3.190$, demonstrating that raw patient features cannot be inverted from shared gradient updates.

### Step 10: Immutable Audit Trail & Report Generation
- **Action**: Click on **Append-Only Audit Trail**. Show the recorded `TRAINING_ROUND_COMPLETED`, `PREDICTION_INFERENCE`, and `COUNTERFACTUAL_GENERATED` events with timestamps and SHA-256 hashes.
- **Action**: Switch to **Physician Report Card** and click **Export Experimental JSON**.
- **Talking Point**:
  *"Finally, clinicians can export a complete experimental report containing patient inputs, model version, state hash, SHAP attributions, counterfactual recommendations, and digital validation signatures."*

---

## 🚨 Troubleshooting & Recovery Steps

| Issue | Root Cause | Recovery Step |
| :--- | :--- | :--- |
| **Backend Unreachable** | Server process terminated | Open terminal and execute: `$env:PYTHONPATH="f:/healthcareFL/backend"; python backend/run.py` |
| **Round Number Reset** | Database file deleted or locked | Call `POST /api/v1/federation/reset` or verify `backend/data/database/fedmed.db` write permissions. |
| **Port Conflict (8000)** | Another process bound to 8000 | Terminate orphaned Python task or run `netstat -ano \| findstr 8000` and kill the PID. |
| **Frontend Out of Sync** | Browser cached old state | Hard refresh the browser (`Ctrl + Shift + R`). |

