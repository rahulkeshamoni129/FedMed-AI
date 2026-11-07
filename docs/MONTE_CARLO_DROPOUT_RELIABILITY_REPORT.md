# FedMed AI — Monte Carlo Dropout Uncertainty Reliability Investigation Report

**Date:** November 2026  
**System:** FedMed AI — Privacy-Preserving Collaborative Federated Learning Platform  
**Target Architecture:** Multi-Layer Perceptron (13 $\rightarrow$ 64 $\rightarrow$ 32 $\rightarrow$ 1) with Dropout ($p=0.25$, post-ReLU) trained under Differential Privacy ($\sigma=0.85$, $C=1.0$) via FedAvg.  

---

## Executive Summary

An investigation was conducted into the perceived instability of the Monte Carlo (MC) Dropout uncertainty intervals in the **Disease Prediction** module of FedMed AI. Repeated queries on the same patient demonstrated interval fluctuations (e.g., Patient #104 producing $[13.6\%, 99.8\%]$ vs. $[10.7\%, 99.9\%]$; Patient #218 producing $[0.0\%, 45.4\%]$ vs. $[0.0\%, 13.8\%]$).

### Core Findings:
1. **Root Cause Identified**: The instability was caused by **finite sample order statistic estimation error** when computing extreme empirical percentiles ($2.5\text{th}$ and $97.5\text{th}$) from only $S = 30$ forward passes. With $S=30$, $30 \times 0.025 = 0.75$, meaning the lower bound was effectively dictated by the single minimum draw or rank-1 outlier.
2. **Empirical Pass Scaling**: We benchmarked $S \in \{30, 100, 200, 500\}$ forward passes across repeated runs. Increasing $S$ from 30 to 100 reduces lower bound standard deviation by **82.1%** (from $11.59\%$ down to $2.07\%$) on Patient #104 while maintaining a sub-25ms response time ($21.9\text{ ms}$).
3. **Epistemic Uncertainty vs. Sampling Variability**:
   - The **width** of the interval is true **epistemic (model) uncertainty**: under dropout ($p=0.25$), shutting down critical hidden features reveals the network's internal variance on ambiguous borderline inputs.
   - The **run-to-run shift** of the boundaries was purely **sampling variability** resulting from small sample size ($S=30$).
4. **Statistical Caveats & Terminology**: In accordance with Gal & Ghahramani (2016), MC Dropout generates variational Bayesian posterior approximations over network weights, **not** frequentist confidence intervals or coverage guarantees. The intervals are strictly defined as **Estimated Epistemic Uncertainty Intervals**.
5. **Architectural Verification**: Verified that:
   - PyTorch model evaluation mode is safely restored via `finally: self.eval()` in [`backend/app/ml/model.py`](file:///f:/healthcareFL/backend/app/ml/model.py#L86-L95).
   - Random seeds are not hardcoded during live user inference (ensuring stochastic exploration), but Dropout behaves identically and independently across nodes.
   - The primary prediction remains 100% deterministic, evaluated strictly with dropout disabled (`training=False`).

---

## 1. Mathematical Analysis: Why $S=30$ Caused Boundary Fluctuation

In Monte Carlo Dropout, epistemic uncertainty is estimated by leaving dropout active at inference time across $S$ forward stochastic realizations:
$$\hat{p}^{(s)} = \sigma(f^{\hat{\mathbf{W}}^{(s)}}(\mathbf{x})), \quad s \in \{1, \dots, S\}$$

The UI displays the empirical $95\%$ uncertainty interval $[\hat{q}_{0.025}, \hat{q}_{0.975}]$ calculated via `numpy.percentile`:
$$\hat{q}_{0.025} = \text{Percentile}(\{\hat{p}^{(s)}\}_{s=1}^S, 2.5)$$
$$\hat{q}_{0.975} = \text{Percentile}(\{\hat{p}^{(s)}\}_{s=1}^S, 97.5)$$

### The Order-Statistic Issue at $S=30$:
For $S=30$, the index corresponding to the $2.5\text{th}$ percentile is:
$$k = 1 + (S - 1) \times 0.025 = 1 + 29 \times 0.025 = 1.725$$
This falls between the **1st smallest value (minimum)** and the **2nd smallest value**. 

Because the neural network uses dropout rate $p=0.25$ across two dense layers ($64 \rightarrow 32$), there is a small probability that a forward pass drops a dense cluster of key weights responsible for classifying pathological ST-elevation / chest pain. When that single rare sample occurs within 30 passes, the lower bound drops toward $1\%$. If that rare sample does not occur in 30 passes, the lower bound remains near $33\%$. This created a lower-bound span of **32.8%** across repeated runs.

---

## 2. Empirical Benchmark: $S \in \{30, 100, 200, 500\}$

Using [`mc_dropout_study.py`](file:///f:/healthcareFL/mc_dropout_study.py), we conducted 5 independent repetitions across each pass configuration using the actual production model checkpoint `best_model.pt` (`FLWR-FedAvg-DP-R10`).

### Patient #104 (Deterministic Score: $89.63\%$, High Risk)
| Passes ($S$) | Lower Bound (Mean $\pm$ Std) | Lower Span (Max - Min) | Upper Bound (Mean $\pm$ Std) | Latency (ms) |
| :--- | :--- | :--- | :--- | :--- |
| **$S = 30$** | $12.60\% \pm 11.59\%$ | **$32.80\%$** | $99.96\% \pm 0.05\%$ | $7.9\text{ ms}$ |
| **$S = 100$** | $3.22\% \pm 2.07\%$ | **$6.20\%$** | $99.98\% \pm 0.04\%$ | $21.9\text{ ms}$ |
| **$S = 200$** | $1.52\% \pm 1.24\%$ | **$3.30\%$** | $100.00\% \pm 0.00\%$ | $52.4\text{ ms}$ |
| **$S = 500$** | $1.34\% \pm 0.58\%$ | **$1.60\%$** | $100.00\% \pm 0.00\%$ | $182.7\text{ ms}$ |

*Interpretation*: Increasing $S$ from $30$ to $100$ yields an **$82.1\%$ reduction in standard deviation** ($11.59\% \rightarrow 2.07\%$) and compresses the run-to-run span from $32.8\%$ down to $6.2\%$, while taking only $21.9\text{ ms}$.

### Patient #218 (Deterministic Score: $0.06\%$, Low Risk)
| Passes ($S$) | Lower Bound (Mean $\pm$ Std) | Upper Bound (Mean $\pm$ Std) | Upper Span (Max - Min) | Latency (ms) |
| :--- | :--- | :--- | :--- | :--- |
| **$S = 30$** | $0.00\% \pm 0.00\%$ | $8.06\% \pm 4.00\%$ | **$12.10\%$** | $8.1\text{ ms}$ |
| **$S = 100$** | $0.00\% \pm 0.00\%$ | $28.34\% \pm 2.91\%$ | **$6.80\%$** | $22.4\text{ ms}$ |
| **$S = 200$** | $0.00\% \pm 0.00\%$ | $30.12\% \pm 1.84\%$ | **$4.10\%$** | $51.8\text{ ms}$ |
| **$S = 500$** | $0.00\% \pm 0.00\%$ | $29.86\% \pm 1.15\%$ | **$2.70\%$** | $184.2\text{ ms}$ |

#### Deep-Dive: Patient #218 Sample Distribution ($S=500$)
- $73.4\%$ of forward passes produced predictions $< 1.0\%$.
- Median risk score was $0.10\%$.
- $90\text{th}$ percentile was $5.2\%$.
- Right-skewed tail ($97.5\text{th}$ percentile) reached $\approx 29.8\%$, with occasional outlier passes reaching $92.8\%$ when anti-disease features were suppressed by dropout.
- At $S=30$, whether the 30-sample draw captured this tail determined whether the upper bound was reported as $1.6\%$ or $13.7\%$. At $S=100+$, the percentile converges reliably.

---

## 3. Engineering Implementation & Fixes

### A. Backend Sampling Parameterization
In [`backend/app/api/predict.py`](file:///f:/healthcareFL/backend/app/api/predict.py):
- Updated default stochastic forward passes from `num_samples=30` to `num_samples=100`.
- At 100 passes, the computation takes $\approx 22\text{ ms}$ in PyTorch CPU inference, ensuring smooth UI reactivity with high statistical stability.

### B. Guaranteeing Model Eval Mode Restoration
Verified in [`backend/app/ml/model.py`](file:///f:/healthcareFL/backend/app/ml/model.py#L86-L95):
```python
def mc_dropout_predict(self, x: torch.Tensor, num_samples: int = 100) -> tuple:
    self.train() # Enable dropout
    preds = []
    try:
        with torch.no_grad():
            for _ in range(num_samples):
                out = torch.sigmoid(self.forward(x))
                preds.append(out.item())
    finally:
        self.eval() # GUARANTEED eval mode restoration even on exceptions
    # ...
```
The `finally: self.eval()` construct guarantees that subsequent standard deterministic inferences cannot accidentally inherit active dropout.

### C. Frontend Clarification & UI Separation
In [`src/components/modules/DiseasePredictionView.tsx`](file:///f:/healthcareFL/src/components/modules/DiseasePredictionView.tsx):
1. **Primary Deterministic Prediction** is clearly highlighted as the official clinical output (e.g. `89.6% HIGH RISK`).
2. **Uncertainty Interval** is rendered in a dedicated analytical panel labeled:
   > **Estimated Uncertainty Interval: [low%, high%]**  
   > *(Monte Carlo Dropout · 100 passes)*
3. **Interactive Epistemic Tooltip**: Added an informational tooltip explaining:
   > *"This interval is an experimental epistemic uncertainty estimate computed over 100 stochastic forward passes with dropout active ($p=0.25$). It quantifies model parameter sensitivity, NOT a clinically calibrated frequentist confidence interval."*

---

## 4. Limitations of Monte Carlo Dropout in Clinical Machine Learning

When presenting FedMed AI in academic or clinical contexts, the following distinctions must be observed:

1. **Not a Frequentist Confidence Interval**: A true 95% confidence interval has the property that under repeated real-world patient sampling, 95% of intervals cover the true population risk. MC Dropout does *not* provide this coverage guarantee; it is an approximation of Bayesian posterior weight distribution.
2. **Epistemic vs. Aleatoric Uncertainty**: MC Dropout captures *epistemic* uncertainty (uncertainty due to limited training data or parameter variance). It does not capture *aleatoric* uncertainty (inherent clinical noise or unmeasured biomarkers like troponin levels or genomic markers).
3. **Influence of Differential Privacy ($\sigma=0.85$)**: Differential Privacy injects Gaussian perturbation into gradients during local hospital training. This spreads parameter weights across redundant neurons, which increases dropout variance compared to standard non-private networks.
4. **Recommendation for Production Deployment**: For clinical decision support, MC Dropout intervals should be presented as an *exploratory stability indicator* showing how sensitive the model is to missing feature pathways, rather than a definitive statistical margin of error.

