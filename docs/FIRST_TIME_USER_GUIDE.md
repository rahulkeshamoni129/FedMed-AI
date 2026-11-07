# FedMed AI — First-Time User Guide & Guided Demonstration Workflow

**Document Reference**: `docs/FIRST_TIME_USER_GUIDE.md` and `docs/FINAL_DEMO_WORKFLOW.md`  
**Target Audience**: Clinicians, First-Time Users, B.Tech Project Evaluators, Academic Examiners  

---

## 1. What is FedMed AI? (Plain-Language Explanation)

In healthcare, patient records cannot be centralized due to patient privacy laws, institutional policies, and data security risks.

**FedMed AI** solves this problem through **Federated Learning (FL)**:
1. **Local Training**: Three independent hospitals (Hospital A, B, and C) train an AI model locally inside their own secure boundary using their own patient records. Raw patient data never leaves the hospital.
2. **Secure Updates Only**: Instead of sending patient data, each hospital sends only encrypted model mathematical parameter updates ($\Delta W_k$). Differential privacy noise is added to prevent gradient reconstruction.
3. **Global Consensus (FedAvg)**: The central aggregator combines the updates into a single global AI model using sample-weighted averaging, then distributes the improved model back to all hospitals.

---

## 2. Recommended Final Demonstration Workflow (Step-by-Step)

When presenting to evaluators or running through a demonstration, follow this 7-step sequence:

### Step 1: Home Dashboard & Architectural Overview
- **Action**: Open the application at `http://localhost:5173/`.
- **Key Talking Points**:
  - Show the **3-Step Plain Language Infographic** at the top.
  - Click **Start Guided Tour** to demonstrate the interactive onboarding modal.
  - Open the **Dataset Metadata & Provenance Drawer** to explain the 920 total records, 736 training records, 184 held-out test records, and the Non-IID Dirichlet distribution across the 3 hospitals.
  - Highlight the unified metrics: Round 1 global ROC-AUC is $90.14\%$.

### Step 2: Federated Learning & Generalized Hospital Dropout
- **Action**: Navigate to **Federated Learning** in the sidebar.
- **Key Talking Points**:
  - Show the three participating hospitals and their authentic local sample counts ($437, 384, 99$).
  - **Simulate Hospital Dropout**: Click "Disconnect" on Hospital B. Note the UI badge changes to `OFFLINE` and the FedAvg contribution weight re-balances between Hospital A and C.
  - Click **Start Training**: Watch the animated SGD $\rightarrow$ DP Noise $\rightarrow$ Model Delta $\rightarrow$ FedAvg aggregation pipeline execute.
  - Reconnect Hospital B and demonstrate that it seamlessly rejoins subsequent training rounds.

### Step 3: Disease Prediction & Uncertainty Estimation
- **Action**: Navigate to **Disease Prediction**.
- **Key Talking Points**:
  - Select representative research profiles:
    - **Patient #104**: Severe typical angina, marked ST depression $\rightarrow$ High Risk Category ($\sim 98\%$).
    - **Patient #218**: Middle-aged atypical angina $\rightarrow$ Moderate Risk Category ($\sim 69\%$).
    - **Patient #305**: Young athletic normal baseline $\rightarrow$ Low Risk Category ($\sim 12\%$).
  - Point out that these are representative research profiles, not real patient identities.
  - Point out the **Estimated Uncertainty Interval** powered by 20-pass Monte Carlo Dropout.

### Step 4: AI Explainability (SHAP Waterfall)
- **Action**: Navigate to **AI Explainability**.
- **Key Talking Points**:
  - Show the SHAP waterfall chart explaining which clinical features pushed the risk score higher (red) or lower (blue).
  - Emphasize the academic notice: SHAP explains model behavior; it does not establish medical causation.

### Step 5: What-If Counterfactual Simulation
- **Action**: Scroll down to the **What-If Counterfactual Vitals Simulator**.
- **Key Talking Points**:
  - Point out the clear separation: **Original Patient Data (Read-Only)** on the left with all 13 features, vs. **Hypothetical Scenario (Editable)** on the right.
  - Adjust resting blood pressure or cholesterol and click **Run What-If Simulation**.
  - Highlight the side-by-side comparison showing the score delta computed by genuine backend PyTorch inference. Click **Reset** to restore original values.

### Step 6: Model Evaluation (Empirical Benchmarks)
- **Action**: Navigate to **Model Evaluation**.
- **Key Talking Points**:
  - Show the 3-way comparison table:
    - **Isolated Local Models**: Limited by small cohort sizes and domain shift.
    - **Centralized Pooled Benchmark**: Theoretical upper-bound that pools all data (violates data-locality).
    - **FedMed AI (Federated)**: Matches centralized performance while keeping all patient data local.
  - Point out the empirical confusion matrix evaluated on the 184 held-out cases.

### Step 7: Privacy, Physician Report Card & Audit Trail
- **Action**: Navigate to **Privacy & Reports**.
- **Key Talking Points**:
  - **Tab 1 (Differential Privacy & Security)**: Show the Opacus RDP accountant cumulative expenditure ($\varepsilon=11.257, \delta=10^{-5}$) and MIA/DLG attack resistance metrics.
  - **Tab 2 (Physician Report Card)**: Select Patient #104, #218, or #305 to generate an Academic Research Prediction Report with live model inference and SHAP attribution. Test the Export JSON action.
  - **Tab 3 (Append-Only Audit Trail)**: Inspect the sequential log of events. Point out the SHA-256 cryptographic hash chaining ($H_i = \text{SHA256}(H_{i-1} \parallel \text{data})$) and click **Verify Integrity** to demonstrate that all events are tamper-free.

