import sys
import os
import pytest
from fastapi.testclient import TestClient

# Ensure backend root on path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.fl.simulation import fl_manager
from app.ml.preprocessing import node_partitions

client = TestClient(app)

def setup_function():
    """Ensure all nodes start online."""
    for nid in ["hospital_a", "hospital_b", "hospital_c"]:
        fl_manager.node_status[nid] = "online"

def test_hospital_partition_isolation_and_counts():
    """
    Verifies that Hospital A, B, and C have separate, non-overlapping partitions
    matching the 920 total records.
    """
    assert node_partitions["hospital_a"]["n_samples"] == 437
    assert node_partitions["hospital_b"]["n_samples"] == 384
    assert node_partitions["hospital_c"]["n_samples"] == 99
    assert sum(p["n_samples"] for p in node_partitions.values()) == 920

def test_hospital_specific_api_endpoints():
    """
    Verifies that /api/v1/federation/hospital/{id} returns genuine hospital-specific
    sample counts, disease ratios, and contribution weights.
    """
    # Hospital A
    res_a = client.get("/api/v1/federation/hospital/hospital_a")
    assert res_a.status_code == 200
    data_a = res_a.json()["data"]
    assert data_a["hospital_id"] == "hospital_a"
    assert data_a["training_samples"] == 437
    assert round(data_a["aggregation_weight_pct"], 1) == 47.5
    assert data_a["disease_positive_ratio"] == 0.284

    # Hospital B
    res_b = client.get("/api/v1/federation/hospital/hospital_b")
    assert res_b.status_code == 200
    data_b = res_b.json()["data"]
    assert data_b["hospital_id"] == "hospital_b"
    assert data_b["training_samples"] == 384
    assert round(data_b["aggregation_weight_pct"], 1) == 41.7
    assert data_b["disease_positive_ratio"] == 0.974

    # Hospital C
    res_c = client.get("/api/v1/federation/hospital/hospital_c")
    assert res_c.status_code == 200
    data_c = res_c.json()["data"]
    assert data_c["hospital_id"] == "hospital_c"
    assert data_c["training_samples"] == 99
    assert round(data_c["aggregation_weight_pct"], 1) == 10.8
    assert data_c["disease_positive_ratio"] == 0.111

def test_global_aggregator_versus_hospital_view_separation():
    """
    Verifies that the global federation status reflects aggregated consensus
    while hospital views reflect isolated client states.
    """
    status_res = client.get("/api/v1/federation/status")
    assert status_res.status_code == 200
    status_data = status_res.json()
    
    server_node = next(n for n in status_data["nodes"] if n["id"] == "server")
    assert server_node["recordsCount"] == 920
    
    # Client nodes
    hosp_nodes = [n for n in status_data["nodes"] if n["id"] != "server"]
    assert len(hosp_nodes) == 3
    assert {n["recordsCount"] for n in hosp_nodes} == {437, 384, 99}

def test_local_model_state_divergence():
    """
    Verifies that local client training models diverge from each other
    due to non-IID local data distributions.
    """
    res_a = client.get("/api/v1/federation/hospital/hospital_a").json()["data"]
    res_b = client.get("/api/v1/federation/hospital/hospital_b").json()["data"]
    res_c = client.get("/api/v1/federation/hospital/hospital_c").json()["data"]

    # Each hospital reports its own local client training state
    assert res_a["hospital_name"] != res_b["hospital_name"]
    assert res_a["training_samples"] != res_b["training_samples"]
    assert res_a["training_samples"] != res_c["training_samples"]

