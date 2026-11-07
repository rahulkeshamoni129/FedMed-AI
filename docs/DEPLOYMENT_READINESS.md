# FedMed AI — Complete Deployment Readiness Audit Report

**Project**: FedMed AI — Privacy-Preserving Collaborative Federated Learning Platform for Healthcare  
**Audit Date**: November 7, 2026  
**Auditor**: Senior Full-Stack & Systems Architecture Reviewer  
**Audit Type**: Non-Destructive Codebase & Infrastructure Inspection  
**Deployment Status**: **BLOCKER (RESOLVABLE WITH CONFIGURATION ADJUSTMENTS BEFORE LAUNCH)**

---

## 1. Actual Technology Stack Discovered

The technology stack was identified directly from dependency manifests, source imports, and runtime configuration files (no assumptions or migrations applied):

| Layer / Subsystem | Actual Technologies Discovered | Primary Source File(s) |
|---|---|---|
| **Frontend Framework** | **React 18.3.1**, React DOM 18.3.1 | [`package.json`](file:///f:/healthcareFL/package.json#L15-L16) |
| **Frontend Language & Tooling**| **TypeScript 5.6.3**, **Vite 5.4.11** (ES Modules, `@vitejs/plugin-react` 4.3.3) | [`package.json`](file:///f:/healthcareFL/package.json#L30-L31), [`vite.config.ts`](file:///f:/healthcareFL/vite.config.ts) |
| **Styling & UI Components** | **Tailwind CSS 3.4.15**, PostCSS 8.4.49, Autoprefixer 10.4.20, Lucide React 0.460.0, Framer Motion 11.11.17, Recharts 2.13.3, Canvas Confetti 1.9.3 | [`package.json`](file:///f:/healthcareFL/package.json#L12-L29), [`tailwind.config.js`](file:///f:/healthcareFL/tailwind.config.js) |
| **Frontend Routing** | Custom Native HTML5 History API (`window.history.pushState`, `popstate` listener) with SPA fallback | [`src/context/AppContext.tsx`](file:///f:/healthcareFL/src/context/AppContext.tsx#L85-L125), [`src/App.tsx`](file:///f:/healthcareFL/src/App.tsx) |
| **Backend Framework** | **FastAPI 0.138.2**, Starlette 1.3.1, Pydantic 2.13.4 | [`backend/requirements.txt`](file:///f:/healthcareFL/backend/requirements.txt#L2-L5), [`backend/app/main.py`](file:///f:/healthcareFL/backend/app/main.py#L1-L15) |
| **ASGI Web Server** | **Uvicorn 0.49.0**, WebSockets 17.4 | [`backend/requirements.txt`](file:///f:/healthcareFL/backend/requirements.txt#L3-L4), [`backend/run.py`](file:///f:/healthcareFL/backend/run.py#L1-L14) |
| **Backend Language & Runtime** | **Python 3.11.9** (tested and verified on x86_64/win32) | Verified via `python --version` |
| **Machine Learning & Deep Learning**| **PyTorch 2.15.0** (TorchScript/Eager CPU evaluation, `nn.Module`), NumPy 2.4.6, SciPy 1.17.1, Scikit-learn 1.9.1 | [`backend/app/ml/model.py`](file:///f:/healthcareFL/backend/app/ml/model.py#L1-L24), [`backend/requirements.txt`](file:///f:/healthcareFL/backend/requirements.txt#L6-L9) |
| **Differential Privacy** | **Opacus 1.6.0** (`opacus.accountants.RDPAccountant` for exact numerical Rényi DP-SGD tracking) | [`backend/app/ml/privacy_accountant.py`](file:///f:/healthcareFL/backend/app/ml/privacy_accountant.py#L7-L23) |
| **Explainable AI (XAI)** | **SHAP 0.51.0** (`shap.KernelExplainer` executing over PyTorch probability vectors) | [`backend/app/ml/explainability_engine.py`](file:///f:/healthcareFL/backend/app/ml/explainability_engine.py#L3-L103) |
| **Federated Learning Strategy** | In-process FedAvg with Dirichlet Non-IID Partitioning ($\alpha=0.5$), dynamic client dropout tolerance | [`backend/app/fl/strategy.py`](file:///f:/healthcareFL/backend/app/fl/strategy.py), [`backend/app/fl/simulation.py`](file:///f:/healthcareFL/backend/app/fl/simulation.py) |
| **Database & Persistence** | **SQLite 3** (`backend/data/database/fedmed.db`) with SHA-256 hash-chained audit logging and checkpoint state | [`backend/app/storage.py`](file:///f:/healthcareFL/backend/app/storage.py#L1-L35) |
| **Model Weights Management** | PyTorch serialization (`.pt` files containing state dictionaries, hashes, round telemetry) | [`backend/data/checkpoints/`](file:///f:/healthcareFL/backend/data/checkpoints), [`backend/models/global_model.pt`](file:///f:/healthcareFL/backend/models/global_model.pt) |
| **Authentication & Authorization** | None (open academic simulation API; all endpoints public) | Verified in [`backend/app/main.py`](file:///f:/healthcareFL/backend/app/main.py) |
| **Container & Cloud Configs** | No Dockerfile, `docker-compose.yml`, or CI/CD cloud configuration files currently present in repository | Verified via repository search |

---

## 2. Verified Application Architecture

```mermaid
flowchart TD
    subgraph ClientBrowser["Client Browser (End User)"]
        UI["React 18 SPA (Vite / Tailwind)"]
        State["AppContext (Native History Routing, Client Cache)"]
        UI <--> State
    end

    subgraph WebReverseProxy["Production Web Edge / CDN"]
        Edge["Nginx / Caddy / Cloudflare / Vercel Edge"]
    end

    subgraph BackendAPI["Backend Service (FastAPI / Uvicorn)"]
        RouterPredict["/api/v1/predict, /explain, /counterfactual"]
        RouterFL["/api/v1/federation/*, /health, /privacy/audit"]
        RouterBench["/api/v1/benchmarks"]
        WS["/ws/telemetry (WebSocket Stream)"]
    end

    subgraph MLSubsystems["In-Process PyTorch & XAI Runtime"]
        GlobalModel["HeartDiseaseNet (PyTorch MLP + LayerNorm + MC Dropout)"]
        SHAP["SHAP KernelExplainer (40 background samples)"]
        DP["Opacus RDPAccountant"]
        Sim["HospitalClient Nodes (A, B, C with Dirichlet Partitions)"]
    end

    subgraph FileSystemStorage["Persistent Disk Storage (Required)"]
        DB["SQLite fedmed.db (Audit Logs, Experiments, Rounds)"]
        Checkpoints["Checkpoints Dir (round_0.pt ... round_10.pt)"]
        ProcessedData["Data Dir (UCI heart_disease_processed.csv, 920 rows)"]
        ModelsDir["Models Dir (global_model.pt)"]
    end

    ClientBrowser <-->|HTTPS REST| Edge
    Edge <-->|HTTP /ws| BackendAPI
    BackendAPI --> MLSubsystems
    MLSubsystems <--> FileSystemStorage
```

---

## 3. Frontend Deployment Readiness

| Checkpoint | Status | Verified Findings | Required Changes Before Production |
|---|:---:|---|---|
| **Entry Point** | **PASS** | [`index.html`](file:///f:/healthcareFL/index.html) mounts `<div id="root"></div>` via `src/main.tsx`. Valid HTML5 metadata present. | None. |
| **Production Build** | **PASS** | `npm run build` (`tsc && vite build`) compiles in $19.85\text{s}$ to `dist/` ($733\text{ kB}$ JS bundle, $46\text{ kB}$ CSS). | None. |
| **API Base URL Configuration** | **BLOCKER** | In [`src/services/federationApi.ts#L1`](file:///f:/healthcareFL/src/services/federationApi.ts#L1), the backend API URL is hardcoded: `const API_BASE = 'http://127.0.0.1:8000';`. In production, this causes client browsers to make requests to the user's localhost instead of the public server. | **Must be parameterized**: Replace with `import.meta.env.VITE_API_BASE_URL || ''`. In production, set `VITE_API_BASE_URL` to the public backend domain or use relative paths `/` if proxied behind Nginx/Caddy. |
| **Client-Side Routing & Refresh** | **PARTIAL** | The app uses native `pushState` for routes (`/`, `/federated-learning`, `/prediction`, `/explainability`, `/evaluation`, `/privacy-reports`, `/developer-tools`). A clean `NotFoundView` handles invalid routes. | **Server rewrite rule required**: Static file hosts (Vercel, Netlify, Nginx, Cloudflare Pages) must route all non-file requests (`/*`) to `/index.html` (e.g. `try_files $uri $uri/ /index.html;`). |
| **API Error Handling & Graceful Fallback** | **PASS** | In [`AppContext.tsx`](file:///f:/healthcareFL/src/context/AppContext.tsx#L206-L211), if the backend connection fails, the frontend catches the error and falls back to offline analytical calculations (`computeFedMedPrediction`) without crashing the UI. | None. |
| **Secrets & Credential Leakage** | **PASS** | No API keys, database passwords, or JWT secrets exist in `src/`. Checked for tokens, passwords, and private keys. | None. |

---

## 4. Backend Deployment Readiness

| Checkpoint | Status | Verified Findings | Required Changes Before Production |
|---|:---:|---|---|
| **Entry Point & Startup** | **BLOCKER** | [`backend/run.py`](file:///f:/healthcareFL/backend/run.py#L13) hardcodes `host="127.0.0.1", port=8000`. Cloud container environments (Docker, Render, Railway, AWS ECS) bind to `0.0.0.0` and read `$PORT`. | Replace or configure startup to bind to `0.0.0.0` and use `int(os.environ.get("PORT", 8000))`. |
| **Health Check Endpoint** | **PASS** | `GET /api/v1/health` exists in [`backend/app/api/federation.py`](file:///f:/healthcareFL/backend/app/api/federation.py) and returns `HTTP 200` with nodes online, round number, and DP status. | Compatible with container health checks. |
| **CORS Middleware** | **PASS (DEV) / PARTIAL (PROD)** | [`backend/app/main.py#L17-L23`](file:///f:/healthcareFL/backend/app/main.py#L17-L23) sets `allow_origins=["*"]`. This allows all origins during development. | For production security, configure `allow_origins` via environment variable `CORS_ORIGINS` to allow only the production frontend domain (while maintaining wildcard for open API access if desired). |
| **File System Paths** | **PASS** | [`backend/app/config.py`](file:///f:/healthcareFL/backend/app/config.py#L5-L10) resolves paths dynamically using `Path(__file__).resolve().parent.parent`. It does not rely on Windows-specific drive letters (`F:\`). | Directory resolution works cross-platform on Linux containers. |
| **Database Auto-Initialization** | **PASS** | `FLStateStorage` initializes tables (`experiments`, `rounds`, `telemetry_logs`, `audit_events`) automatically upon startup if `fedmed.db` does not exist. | Safe on clean start. |
| **Process Model & Concurrency** | **BLOCKER (SINGLE-WORKER REQUIREMENT)** | The federated simulation manager (`fl_manager`) and explainability engine (`explainer_engine`) maintain in-memory state and singletons (`self._lock`). Multi-worker deployment (`uvicorn --workers 4`) would cause state desynchronization across round simulations and file locks on SQLite. | **Production must run with exactly 1 Uvicorn worker per persistent node** (`uvicorn app.main:app --workers 1`). |

---

## 5. Database, Models, and Persistent Storage Requirements

Because FedMed AI maintains genuine federated checkpoints, audit logs, and datasets, the deployment environment has specific persistence requirements:

### 5.1 Storage Inventory & Sensitivity Matrix

| Directory / File | Size | Role in Production | Ephemeral Loss Consequence | Persistence Required? |
|---|:---:|---|---|:---:|
| `backend/data/database/fedmed.db` | $381\text{ kB}$ | SQLite database containing the SHA-256 hash-chained audit trail (628+ events), telemetry history, and experiment metadata. | **Severe**: Historical audit trail, telemetry logs, and round records will be erased back to Round 0 on container restart. | **YES (CRITICAL)** |
| `backend/data/checkpoints/round_*.pt` | $\sim 90\text{ kB}$ ($11$ files) | PyTorch weights for rounds 0 through 10. | **Severe**: Historical checkpoint evaluation will fail if requests reference earlier rounds. | **YES (CRITICAL)** |
| `backend/models/global_model.pt` | $8.8\text{ kB}$ | Active global model weights used by `explainer_engine` for live inference. | **High**: Falls back to random uninitialized weights if missing. | **YES (CRITICAL)** |
| `backend/data/processed/heart_disease_processed.csv` | $65\text{ kB}$ | Standard 920-patient dataset used to initialize the Dirichlet partitions and background SHAP distributions. | **High**: Explainer and Dirichlet partitioner will fail to initialize. | **YES (MUST COMMIT/BUNDLE)** |
| `backend/data/experiments/*.json` | $\sim 15\text{ kB}$ | Precomputed benchmark reports (empirical benchmark, controlled scaler experiment). | Low: Static benchmark tabs will return 404 or empty data. | **YES (COMMIT TO REPO)** |
| `backend/data/raw/` | $22.4\text{ MB}$ | Raw archive datasets (Cleveland, Hungarian, VA, Diabetes 130). | None: Processed CSVs are already built and used. | Optional (Exclude to save space) |

### 5.2 Backup and Restoration Strategy
Before any deployment or hosting change:
1. **Archive Checkpoint & Database State**:
   ```powershell
   tar -czf fedmed_state_backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').tar.gz backend/data/database/fedmed.db backend/data/checkpoints/ backend/models/global_model.pt backend/data/experiments/
   ```
2. **Mount Persistent Volume**: When deploying to platforms like Railway, Render, Fly.io, or AWS, mount a persistent volume at `/app/backend/data`.

---

## 6. Machine Learning Performance & Resource Assessment

We directly measured the computational and memory requirements of the active PyTorch runtime on the real implementation:

### 6.1 Direct Empirical Benchmarks

| Operation | Measured Latency | Measured RAM Usage | Hosting Impact |
|---|:---:|:---:|---|
| **Cold Startup & Weight Loading** | $27.24\text{s}$ | $396.17\text{ MB}$ (Peak RSS) | First boot requires at least $512\text{ MB}$ RAM. On free-tier instances with $512\text{ MB}$, memory limits could trigger an OOM crash during initial PyTorch + SHAP imports. |
| **Deterministic Forward Pass** | **$3.01\text{ ms}$** | Negligible ($\sim 0.1\text{ MB}$) | High throughput for pure risk scoring. |
| **Monte Carlo Dropout (100 passes)** | **$24.99\text{ ms}$** | Negligible ($\sim 0.5\text{ MB}$) | Very responsive; executes 100 stochastic forward passes smoothly on a single vCPU. |
| **SHAP KernelExplainer (80 samples)** | **$38.38\text{ ms}$** | $\sim 8\text{ MB}$ per call | Fast because background sample size is capped at 40 rows. |
| **Simulate Full Federated Round** | **$11.09\text{s}$** | Peak $445\text{ MB}$ | Involves local DP-SGD across all 3 hospitals, per-sample clipping, and held-out validation. CPU-bound for 11 seconds. |

### 6.2 Minimum & Recommended Hosting Specifications
- **Minimum Instance (Single Student/Academic Tier)**:
  - **vCPU**: $1$ vCPU (2.0 GHz+)
  - **RAM**: $1.0\text{ GB}$ (Minimum safe threshold; $512\text{ MB}$ will risk OOM kill during PyTorch initialization or round simulations)
  - **Disk**: $2.0\text{ GB}$ persistent storage
- **Recommended Production Tier**:
  - **vCPU**: $2$ vCPUs
  - **RAM**: $2.0\text{ GB}$ RAM
  - **Disk**: $5.0\text{ GB}$ persistent NVMe volume

---

## 7. Security and Public Access Assessment

| Security Dimension | Current State | Risk Level | Mitigation for Public Academic Access |
|---|:---:|:---:|---|
| **API Authentication** | None (Endpoints open) | Low (Academic Prototype) | Add a lightweight shared API key or header guard for administrative endpoints (`/api/v1/federation/simulate-round`, `/api/v1/federation/reset`) to prevent public users from repeatedly triggering 11-second simulation loops and exhausting CPU. |
| **Input Validation** | Strict Pydantic models in [`schemas/patient.py`](file:///f:/healthcareFL/backend/app/schemas/patient.py) | **PASS** | Validates biometric ranges (e.g. age: 18–100, BP: 70–240, chol: 100–600). Rejecting out-of-bounds numbers prevents model errors. |
| **PHI / Real Patient Data** | None in production | **PASS** | Dataset consists exclusively of de-identified public academic UCI benchmarks and synthetic presets. No HIPAA-protected PHI exists. |
| **Rate Limiting** | None | Medium | Public access without rate limiting allows malicious users to spam SHAP or simulation endpoints. Recommend adding `slowapi` (e.g. 30 requests/minute per IP) or Cloudflare rate limiting at the reverse proxy. |
| **CORS Restriction** | `allow_origins=["*"]` | Low/Medium | Permissible for public demo; recommend locking down to the specific frontend domain in production. |

---

## 8. Hosting Platform Compatibility Comparison

| Platform Option | Frontend Hosting | Backend Python/PyTorch | Persistent Disk for SQLite & Checkpoints | Estimated Cost | Recommendation |
|---|:---:|:---:|:---:|:---:|---|
| **Option 1: Split Architecture (Vercel + Railway/Render)** | **PASS** (Vercel CDN, free, instantaneous global edges) | **PASS** (Railway / Render Docker service) | **PASS** (Railway supports persistent volume mounts for `/app/backend/data`) | **Free to $\sim \$5$/mo** (Railway Hobby or Render $7/mo with 1GB RAM) | **STRONGLY RECOMMENDED**: Lowest operational overhead, zero cold-starts on frontend, isolates frontend assets from ML backend. |
| **Option 2: Single Unified VPS (DigitalOcean / Hetzner / AWS Lightsail)** | **PASS** (Nginx serving `dist/`) | **PASS** (Systemd managing Uvicorn) | **PASS** (Standard local NVMe filesystem) | **$\$4$ to $\$6$/mo** (Hetzner Cloud or DigitalOcean $6/mo Droplet: 1 vCPU, 1GB RAM) | **RECOMMENDED FOR COMPLETE CONTROL**: Everything runs on one machine behind Nginx with Let's Encrypt SSL, persistent disk guaranteed, zero container volume complexities. |
| **Option 3: Pure Serverless (Vercel Functions / AWS Lambda)** | **PASS** | **FAIL** (Lambda bundle size limit is $250\text{ MB}$; PyTorch + Scikit-Learn + SHAP + Opacus exceeds $1.2\text{ GB}$) | **FAIL** (Ephemeral disk resets on cold invocation) | N/A | **DO NOT USE**: Serverless is incompatible with unbundled PyTorch/Opacus ML binaries and SQLite persistence. |

---

## 9. Recommended Deployment Architecture & Implementation Plan

### Recommended Target: **Split Modern Cloud (Frontend on Vercel + Backend on Railway/Render)** OR **Unified VPS (Ubuntu + Nginx + Systemd)**

### 9.1 Exact Code Adjustments Required Before Launch (Summary of Blockers)

1. **Frontend API URL Parameterization**:
   In `src/services/federationApi.ts`:
   ```typescript
   // Currently:
   // const API_BASE = 'http://127.0.0.1:8000';
   
   // Production-ready:
   const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
   ```
2. **Backend Host/Port Parameterization**:
   In `backend/run.py`:
   ```python
   # Currently:
   # uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=False)
   
   # Production-ready:
   host = os.environ.get("HOST", "0.0.0.0")
   port = int(os.environ.get("PORT", 8000))
   uvicorn.run("app.main:app", host=host, port=port, reload=False)
   ```
3. **SPA Fallback Configuration**:
   - For Vercel: Add `vercel.json`:
     ```json
     {
       "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
     }
     ```
   - For Nginx VPS:
     ```nginx
     location / {
         try_files $uri $uri/ /index.html;
     }
     ```

### 9.2 Exact Production Commands

#### Building Frontend:
```bash
npm install
npm run build
# Outputs static production bundle into dist/
```

#### Starting Backend (Linux/Production Container):
```bash
cd backend
pip install -r requirements.txt
export PYTHONPATH="."
python run.py
# Or directly via Uvicorn with single worker:
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1
```

---

## 10. Deployment Readiness Checklist

| Item | Status | Verification Detail |
|---|:---:|---|
| Code base inspection completed | **PASS** | Verified without altering files. |
| Checkpoints, weights, and database preserved | **PASS** | Checkpoints `round_0.pt` to `round_10.pt` and `fedmed.db` intact. |
| Test suite status | **PASS** | 17/17 pytest tests pass. |
| Frontend compilation status | **PASS** | TypeScript compiles with 0 errors (`npm run build`). |
| API URL parameterized | **BLOCKER** | Hardcoded `http://127.0.0.1:8000` in `federationApi.ts` must be changed to `VITE_API_BASE_URL`. |
| Backend host bind parameterized | **BLOCKER** | `backend/run.py` hardcoded to `127.0.0.1`; must bind to `0.0.0.0` and read `$PORT`. |
| Single Uvicorn worker constraint documented | **PASS** | Must use `--workers 1` to prevent in-memory FL simulation and SQLite concurrency race conditions. |
| Persistent disk configuration planned | **PASS** | `/app/backend/data` identified for persistent volume mount. |
| Rate limiting on simulate round endpoint | **RECOMMENDED** | Protects server CPU from infinite client-triggered training loops. |

