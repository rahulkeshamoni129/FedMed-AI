from pydantic import BaseModel
from typing import Dict, Any, List, Optional

class NodeStatus(BaseModel):
    id: str
    name: str
    status: str
    records_count: int
    disease_ratio: float
    latency_ms: int
    local_epochs: int

class FederationStatusResponse(BaseModel):
    current_round: int
    max_rounds: int
    global_loss: float
    global_roc_auc: float
    global_f1: float
    differential_privacy_enabled: bool
    dp_epsilon: float
    dp_delta: float
    nodes: List[Dict[str, Any]]
    convergence_history: List[Dict[str, Any]]

class ToggleNodeRequest(BaseModel):
    node_id: str

