# FedMed AI — Differential Privacy & Security Verification

**Document Reference**: `docs/PRIVACY_ACCOUNTING_VERIFICATION.md`  
**Date**: November 3, 2026  

---

## 1. Differential Privacy Accounting (DP-SGD & RDP)

FedMed AI enforces client-side Differential Privacy during local stochastic gradient descent using Rényi Differential Privacy (RDP) composition (Mironov et al., Opacus accountant).

### Mathematical Configuration
- **Per-Sample Gradient Clipping Bound ($C$)**: $1.0$ (enforces $L_2$ sensitivity: $\|\nabla_\theta \ell(x_i)\|_2 \le C$).
- **Noise Multiplier ($\sigma$)**: $0.85$ ($\mathcal{N}(0, \sigma^2 C^2 \mathbf{I})$ added to aggregated batch gradients).
- **Poisson Subsampling Ratio ($q$)**: $0.04$ (batch size $16$ over local dataset).
- **Target $\delta$**: $10^{-5}$ ($10^{-5} \ll \frac{1}{N}$).
- **Active Model Privacy Expenditure**:
  - Total local optimization steps across rounds: $750$
  - Cumulative $\varepsilon$ computed by Opacus RDPAccountant: **$11.257$**

### Clarification of Epsilon in UI
The interface now strictly distinguishes:
1. **Target Privacy Budget Slider**: A configuration control for future simulated training rounds. Changing this does not alter the mathematical guarantee of an already-trained checkpoint.
2. **Actual Privacy Expenditure ($\varepsilon=11.257, \delta=1e-5$)**: The genuine mathematical guarantee computed by the accountant on the loaded model checkpoint.

---

## 2. Empirical Attack Benchmarks

### Membership Inference Attack (MIA)
- **Objective**: Evaluates whether an adversary can predict whether a specific patient's record was part of a hospital's private training cohort.
- **Random Baseline**: $50.0\%$ (coin flip).
- **Unprotected Model (No DP)**: $51.3\%$ attack accuracy (Advantage $+2.6\%$).
- **Protected Model (DP-SGD $\sigma=0.85, C=1.0$)**: $50.43\%$ attack accuracy (Advantage $+0.86\%$).
- **Conclusion**: DP-SGD reduces MIA advantage to near random guessing.

### Deep Leakage from Gradients (DLG / Inversion)
- **Objective**: Reconstruct patient raw features from transmitted gradient updates via $L_2$ gradient matching optimization.
- **Unprotected Model Reconstruction MSE**: $0.7429$ (moderate reconstruction fidelity).
- **Protected Model Reconstruction MSE**: $3.190$ (gradient noise destroys feature fidelity).
- **Audit Statement**: Gradient inversion is significantly attenuated by DP noise; no raw patient records are transmitted or reconstructed.

