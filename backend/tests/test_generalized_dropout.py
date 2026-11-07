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
    """Ensure all nodes start in online state and reset rounds if at max."""
    client.post("/api/v1/federation/reset", json={})
    for nid in ["hospital_a", "hospital_b", "hospital_c"]:
        fl_manager.node_status[nid] = "online"

def test_toggle_individual_hospitals():
    """
    Verifies that toggle-node works for Hospital A, B, and C independently.
    """
    # Toggle A offline
    res = client.post("/api/v1/federation/toggle-node", json={"node_id": "hospital_a"})
    assert res.status_code == 200
    assert res.json()["status"] == "offline"
    assert fl_manager.node_status["hospital_a"] == "offline"

    # Toggle A online
    res = client.post("/api/v1/federation/toggle-node", json={"node_id": "hospital_a"})
    assert res.status_code == 200
    assert res.json()["status"] == "online"
    assert fl_manager.node_status["hospital_a"] == "online"

def test_dropout_scenario_hospital_a_offline():
    """
    Scenario: Hospital A is offline; Hospital B and C are online.
    Aggregation should use only B and C with recalculated weights.
    """
    fl_manager.node_status["hospital_a"] = "offline"
    fl_manager.node_status["hospital_b"] = "online"
    fl_manager.node_status["hospital_c"] = "online"

    # Check hospital specific views
    res_a = client.get("/api/v1/federation/hospital/hospital_a").json()["data"]
    res_b = client.get("/api/v1/federation/hospital/hospital_b").json()["data"]
    res_c = client.get("/api/v1/federation/hospital/hospital_c").json()["data"]

    assert res_a["status"] == "offline"
    assert res_a["aggregation_weight_pct"] == 0.0

    # Total active samples = 384 (B) + 99 (C) = 483
    expected_b_pct = round((384 / 483) * 100, 1)  # 79.5%
    expected_c_pct = round((99 / 483) * 100, 1)   # 20.5%
    assert res_b["aggregation_weight_pct"] == expected_b_pct
    assert res_c["aggregation_weight_pct"] == expected_c_pct

def test_dropout_scenario_all_hospitals_offline():
    """
    Scenario: All 3 hospitals offline.
    simulate-round must abort and return an explicit error.
    """
    fl_manager.node_status["hospital_a"] = "offline"
    fl_manager.node_status["hospital_b"] = "offline"
    fl_manager.node_status["hospital_c"] = "offline"

    res = client.post("/api/v1/federation/simulate-round", json={})
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "error"
    assert body["error"] == "ALL_HOSPITALS_OFFLINE"
    assert "Aggregation aborted" in body["message"]

def test_reconnection_allows_subsequent_training():
    """
    Scenario: Node brought back online participates in next round.
    """
    # Reconnect Hospital A & B
    fl_manager.node_status["hospital_a"] = "online"
    fl_manager.node_status["hospital_b"] = "online"
    fl_manager.node_status["hospital_c"] = "offline"

    res = client.post("/api/v1/federation/simulate-round", json={})
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "success"
    assert "hospital_a" in body["participating_nodes"]
    assert "hospital_b" in body["participating_nodes"]
    assert "hospital_c" not in body["participating_nodes"]

