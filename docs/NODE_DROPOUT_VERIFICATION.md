# FedMed AI: Generalized Hospital Node Availability & Dropout Verification

**Date:** November 2, 2026  
**Status:** ALL SCENARIOS VERIFIED (PASS)  

---

## 1. Executive Summary

| Verification Scenario | Participating Nodes | Sample Count | Expected Weight Distribution | Model Aggregation Status | Result |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **All Hospitals Online** | Hospital A, B, C | $920$ | A: $47.5\%$, B: $41.7\%$, C: $10.8\%$ | Consensus FedAvg across all 3 nodes | **PASS** |
| **Hospital A Offline** | Hospital B, C | $483$ | A: $0.0\%$, B: $79.5\%$, C: $20.5\%$ | Model aggregated without Hospital A | **PASS** |
| **Hospital B Offline** | Hospital A, C | $536$ | A: $81.5\%$, B: $0.0\%$, C: $18.5\%$ | Model aggregated without Hospital B | **PASS** |
| **Hospital C Offline** | Hospital A, B | $821$ | A: $53.2\%$, B: $46.8\%$, C: $0.0\%$ | Model aggregated without Hospital C | **PASS** |
| **Hospitals A & C Offline** | Hospital B only | $384$ | A: $0.0\%$, B: $100.0\%$, C: $0.0\%$ | Global model updated directly from B | **PASS** |
| **All Hospitals Offline** | None | $0$ | None | **ABORTED**: Returns explicit error `ALL_HOSPITALS_OFFLINE` | **PASS** |
| **Node Reconnection** | Hospital A, B | $821$ | Reconnected nodes rejoin FedAvg | Dynamic participation restored | **PASS** |

---

## 2. Technical Architecture of Generalized Dropout Controls

### A. Backend Implementation
- **Node State Mutability**: Managed by `fl_manager.node_status` in [`backend/app/fl/simulation.py`](file:///f:/healthcareFL/backend/app/fl/simulation.py).
- **Endpoint**: `POST /api/v1/federation/toggle-node` accepts `{"node_id": "hospital_a" | "hospital_b" | "hospital_c"}` and flips between `"online"` and `"offline"`.
- **Dynamic Weight Normalization**:
  For active participating clients $S \subseteq \{A, B, C\}$:
  $$w_k = \frac{n_k}{\sum_{j \in S} n_j} \quad \forall k \in S, \quad w_k = 0 \quad \forall k \notin S$$
  - When $S = \{A, B, C\}$: weights are $47.5\%, 41.7\%, 10.8\%$.
  - When $S = \{B, C\}$: weights re-balance to $\frac{384}{483} \approx 79.5\%$ and $\frac{99}{483} \approx 20.5\%$.
  - When $S = \emptyset$: raises an explicit error and halts training execution before attempting parameter averaging.

### B. Frontend Implementation
- **Individual Hospital Pill Controls**: Replaced the previous single "Simulate Node C Dropout" button with individual node availability toggles for **Hospital A**, **Hospital B**, and **Hospital C**.
- **Real-Time Node Badges**: Displays actual node statuses:
  - `SYNCED`: Node is online, idle, and synchronized with current global weights.
  - `TRAINING`: Node is actively running local SGD epochs during a live communication round.
  - `OFFLINE`: Node is disconnected / heartbeat timed out.
- **Immediate State Synchronization**: Invoking a disconnect/reconnect immediately sends a REST request to `/api/v1/federation/toggle-node` and updates the React application state.

---

## 3. Practical Test Execution Evidence

### Test 1: All 3 Hospitals Offline Attempt
```json
// POST /api/v1/federation/simulate-round with all hospitals offline
{
  "status": "error",
  "error": "ALL_HOSPITALS_OFFLINE",
  "message": "Aggregation aborted: All hospital nodes are currently offline. Please bring at least one hospital online to proceed with federated training.",
  "round": 0
}
```
*Result:* Correctly aborts aggregation and logs an `ERROR` event in the system audit trail.

### Test 2: Hospital A Offline ($S = \{B, C\}$)
- Active sample count: $384 + 99 = 483$.
- Hospital B Weight: $\frac{384}{483} \times 100 = 79.5\%$.
- Hospital C Weight: $\frac{99}{483} \times 100 = 20.5\%$.
- Hospital A: $0.0\%$ (Excluded from FedAvg gradient accumulation).

### Test 3: Hospital Reconnection
- Hospital A toggled back to `online`.
- Next round executed: `participating_nodes: ["hospital_a", "hospital_b"]`.
- Checkpoint successfully saved to `backend/data/checkpoints/` and recorded in SQLite `audit_events`.

---

## 4. Verification Deliverables & Test Suite Results

1. **Automated Unit Tests**: [`backend/tests/test_generalized_dropout.py`](file:///f:/healthcareFL/backend/tests/test_generalized_dropout.py) (4 tests added).
2. **PyTest Execution**:
   ```powershell
   pytest backend/tests -v
   # 17 passed, 0 failed in 23.03s
   ```
3. **Frontend Production Build**:
   ```powershell
   npm run build
   # ✓ built in 12.17s (0 TypeScript errors)
   ```

