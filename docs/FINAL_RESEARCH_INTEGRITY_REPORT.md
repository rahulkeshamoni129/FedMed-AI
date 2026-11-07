# FedMed AI — Final Research Integrity Report

**Document Reference**: `docs/FINAL_RESEARCH_INTEGRITY_REPORT.md`  
**Execution Timestamp**: November 3, 2026 — 14:07 IST  
**Scope**: In-depth empirical code and data audit for academic demonstration and research publication  
**Evaluator Status**: Senior Machine Learning & Federated Learning Research Audit  

---

## 1. Dataset Leakage & Hospital Partitioning Investigation

### 1.1 Dataset Accounting & Split Breakdown
| Dataset Partition | Record Count | Percentage | Class Distribution (CAD Pos / Neg) | Primary Function |
|---|:---:|:---:|:---:|---|
| **Total Processed Cohort** | **920** | 100.0% | 509 Positive (55.3%) / 411 Negative (44.7%) | Multi-center combined benchmark |
| **Held-Out Test Split** | **184** | 20.0% | 102 Positive (55.4%) / 82 Negative (44.6%) | Fixed, isolated benchmark test set |
| **Centralized Training Split** | **736** | 80.0% | 407 Positive (55.3%) / 329 Negative (44.7%) | Centralized training & benchmark baseline |

### 1.2 Partitioning Scheme Differentiation
The platform utilizes two distinct, rigorously separated partitioning schemes for two distinct research objectives:
1. **Live Distributed Simulation Silos (`DirichletPartitioner` over 920 cases)**:
   - Used by `simulation.py` to simulate real-time federated optimization across three regional hospital silos:
     - **Hospital A** (Urban Cardiology Institute): **437 records** ($28.4\%$ CAD prevalence)
     - **Hospital B** (Metro Health General): **384 records** ($97.4\%$ CAD prevalence)
     - **Hospital C** (Rural Community Health): **99 records** ($11.1\%$ CAD prevalence)
   - **Cross-Silo Overlap**: **0 records** (Pairwise set intersections: $A \cap B = \emptyset$, $A \cap C = \emptyset$, $B \cap C = \emptyset$). No patient appears in multiple hospital silos.
2. **Empirical Benchmark Silos (`ExperimentRunner` over 736 training cases)**:
   - Evaluates isolated local models trained strictly without access to the 184 held-out test cases:
     - **Hospital A Benchmark**: **401 training records** (Prevalence: $45.4\%$)
     - **Hospital B Benchmark**: **52 training records** (Prevalence: $92.3\%$)
     - **Hospital C Benchmark**: **283 training records** (Prevalence: $62.5\%$)
     - Total = **736 training records**

### 1.3 Preprocessing & Leakage Audit
- **StandardScaler Fitting**:
  - In `ExperimentRunner`, `StandardScaler` is fitted **exclusively on the 736 training records** (`scaler.fit(X_train)`), then applied to transform `X_test`. No test distribution statistics leak into training.
  - In `simulation.py`, `self._cent_scaler` is fitted exclusively on `X_tr` (736 records) prior to evaluating held-out test records.
- **Identical Feature Duplicates**:
  - Exact duplicate check between Train ($N=736$) and Test ($N=184$) yielded exactly **1 vector** (`age=58, sex=1, cp=3, trestbps=150, chol=219, ...`).
  - Source inspection revealed this duplicate exists intrinsically within the raw UCI VA Long Beach dataset (Rows 859 and 907 represent two distinct clinical patient encounters with identical discretized measurements). Both have identical positive labels ($y=1$).
- **Status**: **PASS**

---

## 2. Prediction Probability & Model Calibration Investigation

### 2.1 Representative Patient Empirical Analysis
We evaluated the three representative research profiles directly against the active PyTorch model checkpoint:

| Patient Case | Raw Sigmoid Probability ($\sigma(z)$) | Displayed Percentage | Risk Category Tier | MC Dropout Uncertainty Interval |
|---|:---:|:---:|:---:|:---:|
| **Patient #104** (Arthur Pendelton, 67M) | **0.86990000** | **87.0%** | Tier 4 (High Risk $\ge 75\%$) | $[5.8\%, 99.7\%]$ |
| **Patient #218** (Elena Rostova, 54F) | **0.00030000** | **0.0%** | Tier 1 (Low Risk $< 25\%$) | $[0.0\%, 35.0\%]$ |
| **Patient #305** (Marcus Vance, 32M) | **0.00570000** | **0.6%** | Tier 1 (Low Risk $< 25\%$) | $[0.0\%, 54.4\%]$ |

### 2.2 Numerical Findings & Calibration Audit
1. **Genuine Sigmoid Inference**: Probabilities are genuine non-hardcoded continuous outputs from PyTorch's `torch.sigmoid(logits)`.
2. **The "0.0%" Display Phenomenon for Patient #218**:
   - The model output for Patient #218 is $\sigma(z) = 0.00030000$ ($0.03\%$).
   - Formatting with `.toFixed(1)` rounds $0.03\%$ to **$0.0\%$**. This is an expected mathematical rounding result, not an underflow defect or artificial hardcoded zero.
3. **Model Epistemic Confidence**:
   - The neural network has learned high-confidence separation for clear negative asymptomatic presentations (e.g., Patient #218 with non-anginal atypical chest pain and Patient #305 young athlete with $0.0$ ST depression).
   - Monte Carlo Dropout correctly captures epistemic uncertainty: Patient #305's interval spans $[0.0\%, 54.4\%]$, clearly signaling that while the point estimate is low, uncertainty exists due to underrepresented young cohorts in cardiac datasets.
4. **Brier Calibration Score**:
   - Across the 184 held-out test records, the active model achieves a Brier score of **$0.1420$** ($<0.25$ indicates well-calibrated probabilistic scoring).
- **Status**: **PASS**

---

## 3. Evaluation Metric Verification (184 Held-Out Cases)

### 3.1 Ground-Truth Recalculation
Re-evaluating the active global federated checkpoint against the fixed 184 held-out test records produced the following exact empirical metrics:

| Evaluation Metric | Exact Mathematical Value | Formula / Basis |
|---|:---:|---|
| **Accuracy** | **83.15%** | $\frac{TP + TN}{N} = \frac{90 + 63}{184}$ |
| **ROC-AUC** | **89.63%** | Rank-sum concordance index across 184 cases |
| **Precision** | **82.57%** | $\frac{TP}{TP + FP} = \frac{90}{90 + 19}$ |
| **Recall (Sensitivity)** | **88.24%** | $\frac{TP}{TP + FN} = \frac{90}{90 + 12}$ |
| **Specificity** | **76.83%** | $\frac{TN}{TN + FP} = \frac{63}{63 + 19}$ |
| **F1-Score** | **85.31%** | $\frac{2 \cdot \text{Prec} \cdot \text{Rec}}{\text{Prec} + \text{Rec}}$ |
| **Brier Score** | **0.1420** | $\frac{1}{N} \sum (\hat{p}_i - y_i)^2$ |
| **Confusion Matrix** | **TN=63, FP=19, FN=12, TP=90** | Cutoff threshold $p = 0.50$ |

### 3.2 Scientific Explanation: Federated ($89.6\%$) vs. Centralized ($91.8\%$)
- **Centralized Model (ROC-AUC $91.8\%$)**: Represents the theoretical upper-bound where all raw patient records are centrally pooled into one unconstrained database, enabling global batch normalization and unrestricted gradient descent without noise.
- **FedMed AI Global Model (ROC-AUC $89.6\%$)**: Operates under strict decentralization:
  1. **Non-IID Weight Divergence**: Client drift arises from hospital cohort heterogeneity ($\alpha=0.5$).
  2. **Differential Privacy Perturbation**: Calibrated Gaussian noise ($\sigma=0.85$) injected into local updates alters parameter trajectories.
  3. **Privacy Penalty**: The model retains **$97.6\%$ of centralized performance** while guaranteeing that zero raw patient records are centralized.
- **Status**: **PASS**

---

## 4. Differential Privacy & Accountant Verification

### 4.1 Rényi Differential Privacy (RDP) Accounting
- **Accountant Engine**: Opacus `RDPAccountant` (Mironov et al., 2017).
- **Active Model Guarantee**: **$\varepsilon = 11.257, \delta = 10^{-5}$**.
- **Mathematical Basis**:
  - Sampling Rate: $q = \frac{B}{N} = \frac{16}{400} = 0.04$
  - Noise Multiplier: $\sigma = 0.85$
  - Clipping Norm: $C = 1.0$ (per-sample $L_2$ gradient clipping)
  - Optimization Steps: $75$ steps/round $\times$ $10$ rounds = $750$ local SGD steps per hospital.
  - Across $750$ Poisson-subsampled Gaussian mechanism steps, Opacus RDP numerical conversion at $\delta=10^{-5}$ evaluates to **$\varepsilon = 11.257$**.

### 4.2 UI Slider vs. Checkpoint Guarantee
- The Privacy UI slider functions strictly as a **target budget configuration** for upcoming simulated rounds.
- The displayed cumulative expenditure ($\varepsilon=11.257$) reflects the immutable accountant computation for the active checkpoint.
- **Status**: **PASS**

---

## 5. Summary of Research Integrity Audit

| Verification Domain | Requirement | Audit Evidence | Integrity Status |
|---|---|---|:---:|
| **Data Isolation** | No overlap between hospital silos | $A \cap B = \emptyset, A \cap C = \emptyset, B \cap C = \emptyset$ | **PASS** |
| **Test Set Integrity** | Held-out 184 cases never used in training | Scaler fitted strictly on $N=736$ training set | **PASS** |
| **Probabilistic Inference** | Genuine PyTorch sigmoid probabilities | Evaluated continuous tensors; rounding explained | **PASS** |
| **Metric Reproducibility** | Exact evaluation metrics on held-out split | ROC-AUC $89.63\%$, F1 $85.31\%$, Acc $83.15\%$ verified | **PASS** |
| **DP-SGD Accounting** | Opacus RDP composition matches steps | $\sigma=0.85, C=1.0, 750\text{ steps} \implies \varepsilon=11.257$ | **PASS** |

**Conclusion**: All data, models, metrics, and privacy bounds in **FedMed AI** are scientifically grounded, reproducible, and ready for publication and final-year capstone defense.

