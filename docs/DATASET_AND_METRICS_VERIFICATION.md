# FedMed AI — Dataset & Evaluation Metrics Verification

**Document Reference**: `docs/DATASET_AND_METRICS_VERIFICATION.md`  
**Date**: November 3, 2026  

---

## 1. Dataset Provenance & Cohort Breakdown

The FedMed AI system processes the standard Multi-Center Coronary Artery Disease benchmark dataset compiled from 4 clinical institutions:
1. **Cleveland Clinic Foundation** (Cleveland, OH, USA)
2. **Hungarian Institute of Cardiology** (Budapest, Hungary)
3. **University Hospital Basel and Zurich** (Switzerland)
4. **V.A. Medical Center** (Long Beach, CA, USA)

### Provenance Structure
- **Total Combined Dataset Records**: **920 cases** (13 physiological and clinical input features, 1 binary target: presence of coronary artery disease $\ge 50\%$ diameter stenosis).
- **Held-Out Test Partition**: **184 records** ($20\%$, stratified across outcome classes). This test set is fixed and permanently isolated from training. All models (Centralized, Isolated Silos, and Federated Global) are evaluated strictly on these 184 cases.
- **Training Partition**: **736 records** ($80\%$).

### Why Hospital Record Counts Differ Between Views
- **Simulation View (Live Federated Simulation)**:
  - Total records = **920**
  - Partitioned across the 3 hospital silos:
    - **Hospital A** (Urban Cardiology Institute): **437 records** ($47.5\%$)
    - **Hospital B** (Metro Health General): **384 records** ($41.7\%$)
    - **Hospital C** (Rural Community Health): **99 records** ($10.8\%$)
- **Benchmark Evaluation View (Isolated vs. Centralized)**:
  - Benchmark training records = **736**
  - Partitioned across 3 benchmark silos using Dirichlet distribution ($\alpha=0.5$):
    - **Hospital A Benchmark**: **401 training records**
    - **Hospital B Benchmark**: **52 training records**
    - **Hospital C Benchmark**: **283 training records**
  - Both partition schemes are explicitly documented in the dataset metadata drawer on the Home Dashboard and via `/api/v1/metadata/dataset`.

---

## 2. Centralized Evaluation Consistency

Prior to this audit, a discrepancy existed where the dashboard convergence curve initialized at $0.50$ and artificially incremented $+0.01$ per round, whereas the Model Evaluation view computed genuine evaluation ($90.1\%$).

### Unified Ground-Truth Implementation
- **Source of Truth**: `evaluate_global_model()` in `backend/app/fl/simulation.py`.
- **Held-out Split**: 184 test records evaluated with PyTorch inference in `eval()` mode.
- **Metrics for Active Model (Round 1)**:
  - **Accuracy**: $83.15\%$
  - **ROC-AUC**: $90.14\%$
  - **Precision**: $83.00\%$
  - **Recall**: $87.13\%$
  - **F1-Score**: $85.02\%$
  - **Brier Score**: $0.123$
- **Confusion Matrix on 184 Cases**:
  - True Negatives ($TN$): $67$
  - False Positives ($FP$): $16$
  - False Negatives ($FN$): $13$
  - True Positives ($TP$): $88$

All frontend components (`HomeDashboardView`, `ModelEvaluationView`, `TopBar`, and `DeveloperToolsView`) now pull directly from this single evaluation service.

