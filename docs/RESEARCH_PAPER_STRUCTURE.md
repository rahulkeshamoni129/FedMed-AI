# FedMed AI: Collaborative Privacy-Preserving Federated Healthcare Decision Platform

## Abstract
Privacy regulations and institutional boundaries prevent electronic health records from being centralized for machine learning development, creating clinical data silos and regional demographic bias. In this paper, we present **FedMed AI**, an enterprise-grade collaborative federated decision-support platform for cardiovascular disease prediction. 

FedMed AI integrates Federated Averaging (FedAvg) with strict per-sample Differential Privacy (DP-SGD) utilizing Poisson subsampling and Rényi Differential Privacy (RDP) accounting. The platform incorporates model interpretability through PyTorch KernelExplainer SHAP and mathematical counterfactual recourse. Evaluated on the 920-patient UCI Multi-Center Heart Disease benchmark across non-IID hospital client partitions, FedMed AI achieves an ROC-AUC of **0.885** and F1-score of **0.826** on held-out validation data, substantially outperforming isolated single-institution models ($0.691$ to $0.852$) while remaining competitive with an unconstrained centralized model ($0.902$). 

Furthermore, empirical security evaluations demonstrate effective defense against Membership Inference Attacks ($50.43\%$ attacker accuracy, near random guessing) and Deep Leakage Gradient Inversion (reconstruction MSE of $3.190$), ensuring zero protected health information egress.

---

## 1. Introduction & Problem Statement
* Background on Electronic Health Records (EHR) and Protected Health Information (PHI).
* The tension between collaborative medical AI and data protection statutes (HIPAA, GDPR).
* The failure modes of isolated hospital models: overfitting and out-of-distribution demographic drift.
* Key Contributions:
  1. End-to-end federated pipeline with strict per-sample DP-SGD and Poisson subsampling.
  2. Integration of post-hoc KernelExplainer SHAP and actionable counterfactual vital recourse for clinical transparency.
  3. Immutable append-only audit logging and SHA-256 model weight integrity hashing.
  4. Multi-center empirical benchmarking across non-IID clinical silos on genuine UCI cohorts.

---

## 2. Related Work
* **Federated Learning in Healthcare**: McMahan et al. (FedAvg), Li et al. (FedProx), Flower framework.
* **Differential Privacy in Machine Learning**: Abadi et al. (DP-SGD), Mironov et al. (Rényi Differential Privacy), Opacus.
* **Explainable AI (XAI)**: Lundberg & Lee (SHAP), Wachter et al. (Counterfactual Explanations for Machine Learning).
* **Privacy Vulnerabilities in Distributed Learning**: Shokri et al. (Membership Inference Attacks), Zhu et al. (Deep Leakage from Gradients).

---

## 3. System Architecture & Methodology
* **Network & Simulation Design**: Client-server federated architecture coordinating hospital partitions.
* **Model Architecture**: Deep Multilayer Perceptron (`HeartDiseaseNet`) with Monte Carlo Dropout.
* **Federated Aggregation**: Weighted FedAvg with cryptographic SHA-256 state tracking.
* **Differential Privacy Formulation**:
  * Poisson mini-batch inclusion: $q = \frac{B}{N_k}$.
  * Per-sample gradient clipping: $\|g_i\|_2 \le C$.
  * Calibrated Gaussian perturbation: $\mathcal{N}(0, \sigma^2 C^2 \mathbf{I})$.
  * Rényi Differential Privacy composition and conversion to $(\epsilon, \delta)$-DP.
* **Explainability Framework**:
  * Local additive feature attributions: $f(x) = \phi_0 + \sum_{j=1}^M \phi_j$.
  * Constrained counterfactual recourse for clinically modifiable vitals.

---

## 4. Experimental Setup
* **Dataset**: UCI Multi-Center Heart Disease Database (Cleveland, Hungarian, Switzerland, Long Beach cohorts).
* **Partitioning**: Non-IID Dirichlet distribution ($\alpha=0.5$) simulating realistic institutional prevalence disparities.
* **Evaluation Metrics**: ROC-AUC, F1-Score, Precision, Recall, Brier Score, and Demographic Parity Disparity Gap.
* **Security Threat Model**: Black-box shadow model Membership Inference and gradient inversion under honest-but-curious assumptions.

---

## 5. Results & Discussion
* **Consensus Performance vs. Isolated Baselines**: Comprehensive comparison of single-hospital models vs. centralized pooled baseline vs. FedMed AI.
* **Subgroup Fairness**: Mitigation of performance disparity across vulnerable demographic cohorts.
* **Privacy-Utility Trade-off**: Analysis of clinical diagnostic retention across noise regimes ($\sigma \in \{0.0, 0.40, 0.85, 1.40\}$).
* **Security Validation**: Quantitative evaluation of MIA and DLG defenses.
* **Clinical Interpretability**: Case study demonstrating patient risk decomposition and counterfactual vital adjustments.

---

## 6. Limitations & Future Directions
* Physical network latency simulation versus distributed edge hardware.
* Expansion to multi-disease diagnostic suites (Diabetes, Chronic Kidney Disease).
* Advanced secure multi-party computation (SMPC) integration for aggregator privacy.

---

## 7. Conclusion
Summary of demonstrated achievements in privacy preservation, clinical utility, and regulatory auditability.

