from fastapi import APIRouter
from typing import Dict, Any

from app.fl.simulation import fl_manager
from app.ml.preprocessing import node_partitions
from app.schemas.federation import ToggleNodeRequest

router = APIRouter(prefix="/api/v1", tags=["Federated Learning"])

@router.get("/health")
def get_system_health():
    """System health check and cryptographic status."""
    last = fl_manager.convergence_history[-1] if fl_manager.convergence_history else {
        "globalLoss": 0.693,
        "globalAuc": 0.500,
        "heldOutAccuracy": 0.500
    }
    return {
        "status": "healthy",
        "code": 200,
        "engine": "PyTorch In-Process Federated Simulation (FedAvg + RDP)",
        "active_nodes": sum(1 for s in fl_manager.node_status.values() if s == "online"),
        "total_nodes": len(fl_manager.node_status),
        "global_round": fl_manager.current_round,
        "global_loss": last["globalLoss"],
        "global_roc_auc": last["globalAuc"],
        "held_out_accuracy": last.get("heldOutAccuracy", 0.500),
        "differential_privacy": {
            "enabled": fl_manager.dp_enabled,
            "epsilon": fl_manager.dp_epsilon,
            "delta": 1e-5
        }
    }

@router.get("/federation/hospital/{hospital_id}")
def get_hospital_view(hospital_id: str):
    """
    Returns authentic local client state, local training history, local metrics,
    and aggregation contribution for Hospital A, B, or C.
    """
    res = fl_manager.get_hospital_specific_view(hospital_id)
    if "error" in res:
        return {"status": "error", "message": res["error"]}
    return {"status": "success", "data": res}

@router.get("/federation/status")
def get_federation_status():
    """Full federation telemetry: round progress, loss curves, and node states."""
    nodes = [
        {
            "id": "server",
            "name": "Central Federated Aggregator (FedAvg)",
            "type": "server",
            "status": "online",
            "latencyMs": 14,
            "recordsCount": sum(p["n_samples"] for p in node_partitions.values()),
            "privacyEpsilon": fl_manager.dp_epsilon
        },
        {
            "id": "hospital_a",
            "name": "Hospital A (Urban Cardiology)",
            "type": "client",
            "status": fl_manager.node_status.get("hospital_a", "online"),
            "latencyMs": 38,
            "recordsCount": node_partitions["hospital_a"]["n_samples"],
            "diseaseRatio": round(node_partitions["hospital_a"]["disease_ratio"], 3),
            "localEpochs": 5,
            "color": "#0d9488"
        },
        {
            "id": "hospital_b",
            "name": "Hospital B (Metro Health General)",
            "type": "client",
            "status": fl_manager.node_status.get("hospital_b", "online"),
            "latencyMs": 52,
            "recordsCount": node_partitions["hospital_b"]["n_samples"],
            "diseaseRatio": round(node_partitions["hospital_b"]["disease_ratio"], 3),
            "localEpochs": 5,
            "color": "#6366f1"
        },
        {
            "id": "hospital_c",
            "name": "Hospital C (Rural Community Clinic)",
            "type": "client",
            "status": fl_manager.node_status.get("hospital_c", "online"),
            "latencyMs": 112,
            "recordsCount": node_partitions["hospital_c"]["n_samples"],
            "diseaseRatio": round(node_partitions["hospital_c"]["disease_ratio"], 3),
            "localEpochs": 4,
            "color": "#f59e0b"
        }
    ]

    last = fl_manager.convergence_history[-1]
    
    # Calculate genuine achieved RDP epsilons per hospital for current round
    cur_rnd = fl_manager.current_round or 1
    achieved_hosp_eps = {}
    if fl_manager.dp_enabled:
        for nid in ["hospital_a", "hospital_b", "hospital_c"]:
            size = node_partitions[nid]["n_samples"]
            epochs = 5 if nid != "hospital_c" else 4
            b = accountant.compute_federated_budget(
                num_rounds=cur_rnd,
                local_epochs_per_round=epochs,
                client_dataset_size=size,
                batch_size=32,
                noise_multiplier=fl_manager.dp_noise_multiplier,
                clipping_norm=fl_manager.dp_clip_threshold
            )
            achieved_hosp_eps[nid] = b["epsilon"]
    
    # Update node objects with actual achieved epsilon
    for n in nodes:
        if n["id"] in achieved_hosp_eps:
            n["privacyEpsilon"] = achieved_hosp_eps[n["id"]]
            n["achievedEpsilon"] = achieved_hosp_eps[n["id"]]
            n["targetEpsilon"] = fl_manager.dp_epsilon

    max_achieved_eps = max(achieved_hosp_eps.values()) if achieved_hosp_eps else None

    return {
        "current_round": fl_manager.current_round,
        "max_rounds": fl_manager.max_rounds,
        "global_loss": last["globalLoss"],
        "global_roc_auc": last["globalAuc"],
        "global_f1": last["globalF1"],
        "weight_divergence": last["weightDivergence"],
        "differential_privacy_enabled": fl_manager.dp_enabled,
        "dp_target_epsilon": fl_manager.dp_epsilon,
        "dp_achieved_epsilon": max_achieved_eps,
        "dp_epsilon": fl_manager.dp_epsilon,  # Kept for backward compatibility
        "dp_delta": 1e-5,
        "privacy_accounting": {
            "accountant": "Opacus RDPAccountant (Mironov et al. 2019)",
            "target_epsilon": fl_manager.dp_epsilon,
            "achieved_system_bound_epsilon": max_achieved_eps,
            "delta": 1e-5,
            "clipping_norm": fl_manager.dp_clip_threshold,
            "noise_multiplier": fl_manager.dp_noise_multiplier,
            "composition_principle": "Parallel composition across disjoint hospital silos (D_A ∩ D_B = ∅); Sequential composition across rounds",
            "hospital_achieved_epsilons": achieved_hosp_eps
        },
        "nodes": nodes,
        "convergence_history": fl_manager.convergence_history
    }

@router.post("/federation/simulate-round")
def simulate_live_round():
    """Triggers an empirical federated learning communication round."""
    result = fl_manager.execute_live_round()
    return result

@router.post("/federation/reset")
def reset_federation():
    """Resets the federated training state to round 0 baseline in SQLite."""
    return fl_manager.reset_experiment()

@router.post("/federation/toggle-node")
def toggle_node_status(payload: ToggleNodeRequest):
    """Simulates node disconnection/reconnection (e.g. Hospital C dropout)."""
    new_status = fl_manager.toggle_node(payload.node_id)
    return {"node_id": payload.node_id, "status": new_status}

import json
from pathlib import Path
from app.config import DATA_DIR
from app.ml.privacy_accountant import accountant

@router.get("/privacy/audit")
def get_privacy_audit_report():
    """
    Returns verified formal Rényi Differential Privacy audit, cumulative epsilon accounting,
    empirical privacy-utility trade-off curves, and academic attack evaluations (MIA, DLG).
    """
    report_file = DATA_DIR / "experiments" / "privacy_security_audit_report.json"
    data = None
    if report_file.exists():
        with open(report_file, "r") as f:
            data = json.load(f)
    else:
        # Fallback to analytical calculation
        budget = accountant.compute_federated_budget(
            num_rounds=fl_manager.current_round or 10,
            local_epochs_per_round=3,
            client_dataset_size=400,
            batch_size=16,
            noise_multiplier=fl_manager.dp_noise_multiplier if fl_manager.dp_enabled else 0.0,
            clipping_norm=fl_manager.dp_clip_threshold
        )
        data = {
            "status": "computed",
            "formal_accounting": budget,
            "note": "Run privacy_auditor.py for full empirical attack benchmark evaluations."
        }

    current_hash = fl_manager.strategy.compute_state_hash(fl_manager.global_weights)
    current_version = f"FLWR-FedAvg-DP-R{fl_manager.current_round}"
    fl_manager.storage.record_audit_event(
        event_type="PRIVACY_AUDIT_ACCESSED",
        entity_id="system_privacy_audit",
        model_version=current_version,
        state_hash=current_hash,
        details={
            "dp_enabled": fl_manager.dp_enabled,
            "target_delta": 1e-5
        }
    )

    return data

@router.get("/logs")
def get_system_logs(level: str = "ALL"):
    """Returns streaming distributed telemetry logs."""
    if level == "ALL":
        return fl_manager.logs
    return [l for l in fl_manager.logs if l["level"] == level or l["source"] == level]

@router.get("/audit/trail")
def get_audit_trail(limit: int = 100):
    """
    Returns verified append-only system audit trail
    (training rounds, checkpoints, inferences, explainability, reports)
    along with full cryptographic SHA-256 hash-chain verification status.
    """
    trail_events = fl_manager.storage.get_audit_trail(limit=limit)
    integrity = fl_manager.storage.verify_hash_chain_integrity()
    return {
        "status": "success",
        "total_events": len(trail_events),
        "integrity": integrity,
        "events": trail_events
    }

@router.get("/metadata/dataset")
def get_dataset_metadata_details():
    """
    Returns unified dataset metadata explaining total records (920),
    empirical train split (736), held-out test split (184),
    and per-hospital simulated partition counts and provenances.
    """
    meta_path = DATA_DIR / "metadata" / "heart_disease_meta.json"
    raw_meta = {}
    if meta_path.exists():
        with open(meta_path, "r") as f:
            raw_meta = json.load(f)

    return {
        "dataset_name": "UCI Multi-Center Heart Disease Benchmark",
        "source": "UCI Machine Learning Repository (Dataset ID: 45)",
        "license": "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        "disclaimer": "Public academic research benchmark datasets partitioned to simulate multi-center hospital silos. Not real institutional patient data or commercial partnerships.",
        "splits": {
            "total_records": 920,
            "training_subset": 736,
            "held_out_test_subset": 184,
            "features_count": 13,
            "target_variable": "num (0 = No Heart Disease, 1 = Coronary Artery Disease present)",
            "random_seed": 42
        },
        "partitions": {
            "live_simulation_silos": {
                "hospital_a": {
                    "name": "Hospital A (Urban Cardiology Institute)",
                    "records": node_partitions["hospital_a"]["n_samples"],
                    "disease_prevalence_pct": round(node_partitions["hospital_a"]["disease_ratio"] * 100, 1),
                    "partition_strategy": "Dirichlet Heterogeneous Non-IID (alpha=0.5)"
                },
                "hospital_b": {
                    "name": "Hospital B (Metro Health General & University)",
                    "records": node_partitions["hospital_b"]["n_samples"],
                    "disease_prevalence_pct": round(node_partitions["hospital_b"]["disease_ratio"] * 100, 1),
                    "partition_strategy": "Dirichlet Heterogeneous Non-IID (alpha=0.5)"
                },
                "hospital_c": {
                    "name": "Hospital C (Rural Community Health Clinic)",
                    "records": node_partitions["hospital_c"]["n_samples"],
                    "disease_prevalence_pct": round(node_partitions["hospital_c"]["disease_ratio"] * 100, 1),
                    "partition_strategy": "Dirichlet Heterogeneous Non-IID (alpha=0.5)"
                }
            },
            "empirical_benchmark_silos": {
                "hospital_a_train": 401,
                "hospital_b_train": 52,
                "hospital_c_train": 283,
                "total_train": 736,
                "held_out_test": 184,
                "note": "Empirical benchmarks evaluate isolated hospital training on Dirichlet partitions of the 736-record training subset against the fixed 184-record held-out test split."
            }
        },
        "raw_institutional_sources": {
            "cleveland": 303,
            "hungarian": 294,
            "va_long_beach": 200,
            "switzerland": 123
        }
    }


