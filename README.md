# FedMed AI — Privacy-Preserving Collaborative Federated Learning Platform for Healthcare

[![Flower FLWR](https://img.shields.io/badge/Flower-FLWR%20v1.42%2B-06b6d4?style=flat-square)](https://flower.ai)
[![PyTorch](https://img.shields.io/badge/Deep%20Learning-PyTorch%202.x-ee4c2c?style=flat-square)](https://pytorch.org)
[![Differential Privacy](https://img.shields.io/badge/Privacy-Opacus%20RDP--SGD-10b981?style=flat-square)](https://opacus.ai)
[![FastAPI](https://img.shields.io/badge/API-FastAPI%20%2B%20WebSockets-009688?style=flat-square)](https://fastapi.tiangolo.com)
[![TypeScript](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-Academic%20Research%20Prototype-purple?style=flat-square)]()

**FedMed AI** is an academic research software prototype demonstrating collaborative, privacy-preserving federated machine learning, formal differential privacy accounting, and explainable AI (XAI) for cardiovascular disease risk stratification across heterogeneous hospital clinical silos.

---

## 📌 Repository Information

- **GitHub Repository**: [https://github.com/rahulkeshamoni129/FedMed-AI](https://github.com/rahulkeshamoni129/FedMed-AI)
- **Author Profile**: [https://github.com/rahulkeshamoni129](https://github.com/rahulkeshamoni129)
- **Target Deployment**:
  - **Frontend (SPA)**: Vercel Static Hosting (Edge CDN)
  - **Backend API**: Render / Railway Linux Container (FastAPI, PyTorch CPU, SQLite volume)

---

## 🏗️ Architecture & Technology Stack

```
FedMed-AI/
├── src/                         # React 18 / TypeScript SPA
│   ├── components/modules/      # 7 Dedicated Research Views:
│   │   ├── HomeDashboardView.tsx          # Real-time telemetry, model metrics, system status
│   │   ├── FederatedLearningView.tsx      # Multi-silo simulation, FedAvg orchestration, node toggles
│   │   ├── DiseasePredictionView.tsx      # SaMD Risk stratification, preset cases, manual input
│   │   ├── AIExplainabilityView.tsx       # PyTorch Kernel SHAP waterfalls & counterfactuals
│   │   ├── ModelEvaluationView.tsx        # Held-out ROC-AUC (0.91), confusion matrix, calibration
│   │   ├── PrivacyReportsView.tsx         # Rényi DP Accountant, empirical epsilon, audit log
│   │   └── DeveloperToolsView.tsx         # API inspector, WebSocket health, diagnostic logs
│   ├── context/AppContext.tsx   # Native HTML5 History SPA routing & shared clinical context
│   └── services/federationApi.ts# Environment-parameterized REST & WebSocket client
├── backend/
│   ├── app/
│   │   ├── api/                 # FastAPI REST Endpoints (/predict, /explain, /federation/*)
│   │   ├── fl/                  # Flower (FLWR) in-process FedAvg & Poisson subsamplers
│   │   ├── ml/                  # PyTorch HeartDiseaseNet, Opacus RDPAccountant, SHAP Engine
│   │   ├── schemas/             # Pydantic v2 typed data contracts with clinical boundary checks
│   │   └── storage.py           # SQLite FLStateStorage with SHA-256 hash-chained audit trail
│   ├── data/
│   │   ├── checkpoints/         # Verified PyTorch round weights (round_0.pt - round_10.pt)
│   │   ├── database/fedmed.db   # Relational audit log (1,100+ events) & experiment history
│   │   └── processed/           # Processed UCI multi-center dataset (920 records)
│   ├── models/global_model.pt   # Active consensus PyTorch weights
│   ├── requirements.txt         # Pinned backend dependencies
│   └── run.py                   # Self-bootstrapping ASGI server (0.0.0.0, configurable $PORT)
└── docs/                        # Formal Academic Audit Reports & Research Specifications
```

---

## 🌟 Key Research Capabilities

### 1. Dirichlet Non-IID Multi-Center Partitioning ($\alpha = 0.5$)
- Partitions 920 clinical cases from the official UCI Multi-Center Heart Disease benchmark across 3 simulated medical centers:
  - **Hospital A (Urban Cardiology)**: 437 cases, $28.4\%$ disease prevalence (elderly cohort).
  - **Hospital B (Metropolitan General)**: 384 cases, $97.4\%$ disease prevalence (severe ischemia cohort).
  - **Hospital C (Rural Community Clinic)**: 99 cases, $11.1\%$ disease prevalence (small sample regime).
- **Isolated Normalization**: StandardScaler is fitted locally inside each hospital partition to guarantee zero cross-silo data leakage.

### 2. Differentially Private Federated Averaging (`SafeHealthcareFedAvg`)
- Parameter aggregation follows:
  $$W_{\text{global}} = \sum_{k \in \mathcal{S}_{\text{active}}} \frac{n_k}{N} W_k$$
- **L2 Gradient Clipping**: Per-sample clipping $\|g_i\|_2 \le C$ with calibrated Gaussian perturbation $\mathcal{N}(0, \sigma^2 C^2 I)$ ($C=1.0, \sigma=0.85$).
- **Formal Privacy Composition**: Tracked via Opacus official `RDPAccountant`.
  - Parallel composition holds across disjoint hospital silos: $\varepsilon_{\text{system}} = \max_k \varepsilon_k$.
  - Cumulative Round 10 privacy expenditures: Hospital A $\varepsilon=21.16$, Hospital B $\varepsilon=22.46$, Hospital C $\varepsilon=46.81$ ($\delta=10^{-5}$).

### 3. Explainable AI & Algorithmic Clinical Recourse
- **Kernel SHAP Attributions**: Evaluated directly against the active PyTorch checkpoint ($80$ Monte Carlo evaluations over background empirical baselines). Satisfies local accuracy $\sum \phi_i + \phi_0 = f(x)$.
- **Counterfactual Scenarios**: Nelder-Mead optimization on continuous biomarkers (`trestbps`, `chol`, `thalach`, `oldpeak`) with immutable clinical constraints (`age`, `sex` fixed) to compute minimal actionable risk reduction.
- **Epistemic Uncertainty Estimation**: Monte Carlo Dropout ($100$ stochastic forward passes) generating $95\%$ empirical dispersion intervals $[q_{2.5}, q_{97.5}]$ without perturbing the deterministic primary prediction.

---

## 🚀 Local Installation & Setup

### Prerequisites
- Node.js $\ge 18.0.0$ and npm $\ge 9.0.0$
- Python $\ge 3.10$ (Python 3.11 recommended)

### 1. Clone Repository
```bash
git clone https://github.com/rahulkeshamoni129/FedMed-AI.git
cd FedMed-AI
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
export PYTHONPATH="."
python run.py
```
Backend API will start on `http://127.0.0.1:8000`. Test via `http://127.0.0.1:8000/api/v1/health`.

### 3. Frontend Setup
In a new terminal window:
```bash
npm install
npm run dev
```
Frontend interface will open at `http://localhost:3000`.

### 4. Running Backend Verification Tests
```bash
pytest backend/tests/
# All 17 automated unit and contract tests will execute and pass.
```

---

## 🌐 Cloud Deployment Instructions

### Backend (Render or Railway)
1. **Repository**: Select `rahulkeshamoni129/FedMed-AI`.
2. **Root Directory**: `backend` (or run from root with command below).
3. **Build Command**: `pip install -r backend/requirements.txt`.
4. **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`.
5. **Environment Variables**:
   - `PYTHONPATH`: `backend`
   - `CORS_ORIGINS`: `https://your-frontend.vercel.app` (or `*` for open academic access).
6. **Persistent Disk Mount**:
   - Mount path: `/app/backend/data` (preserves SQLite audit logs and checkpoints).

### Frontend (Vercel)
1. **Repository**: Select `rahulkeshamoni129/FedMed-AI`.
2. **Framework Preset**: `Vite`.
3. **Build Command**: `npm run build`.
4. **Output Directory**: `dist`.
5. **Environment Variable**:
   - `VITE_API_BASE_URL`: `https://your-backend-service.onrender.com` (no trailing slash).
6. The included `vercel.json` automatically routes all SPA paths (`/federated-learning`, `/prediction`, etc.) to `/index.html`.

---

## ⚖️ Academic Limitations & Ethical Disclaimer

1. **Simulation Prototype**: FedMed AI is designed strictly as an academic research demonstrator. It has not undergone clinical trials, FDA 510(k) clearance, or CE mark certification, and is **not intended for direct clinical patient diagnosis or emergency triage**.
2. **Differential Privacy Guarantee**: Privacy bounds apply under **record-level substitution adjacency** across the public UCI multi-center benchmark. The nominal design budget ($\varepsilon=1.20$) reflects per-step parameters; cumulative empirical privacy expenditure across 10 rounds reaches $\varepsilon = 46.81$ ($\delta=10^{-5}$) at Hospital C due to its smaller sample size ($n=99$).
3. **Associative Explainability**: SHAP values compute statistical game-theoretic attribution of the model's decision manifold; they describe mathematical model sensitivity and do not establish medical causality or biological etiology.
