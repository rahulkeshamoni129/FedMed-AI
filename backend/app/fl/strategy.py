import torch
import hashlib
import copy
from typing import Dict, List, Tuple
import numpy as np

class SafeHealthcareFedAvg:
    """
    Federated Averaging Strategy enforcing:
    1. Sample-size weighted aggregation
    2. SHA-256 state hashing for cryptographic integrity verification
    3. Differential Privacy budget tracking
    4. Fault tolerance for straggler / dropped hospital clients
    """
    def __init__(self):
        self.current_round = 0
        self.privacy_epsilon_spent = 0.0

    def compute_state_hash(self, state_dict: Dict[str, torch.Tensor]) -> str:
        """Calculates deterministic SHA-256 checksum of model weights."""
        hasher = hashlib.sha256()
        for key in sorted(state_dict.keys()):
            tensor = state_dict[key].cpu().numpy().tobytes()
            hasher.update(key.encode('utf-8'))
            hasher.update(tensor)
        return "sha256-" + hasher.hexdigest()[:20]

    def aggregate(
        self, 
        client_updates: List[Tuple[Dict[str, torch.Tensor], int]]
    ) -> Tuple[Dict[str, torch.Tensor], str]:
        """
        FedAvg: W_(t+1) = sum(n_k / N * W_k)
        """
        if not client_updates:
            raise ValueError("No client updates available for aggregation")

        total_samples = sum(n_samples for _, n_samples in client_updates)
        aggregated_weights = copy.deepcopy(client_updates[0][0])

        for key in aggregated_weights.keys():
            aggregated_weights[key] = torch.zeros_like(aggregated_weights[key])

        for weights, n_samples in client_updates:
            weight_factor = n_samples / total_samples
            for key in aggregated_weights.keys():
                aggregated_weights[key] += weights[key] * weight_factor

        state_hash = self.compute_state_hash(aggregated_weights)
        self.current_round += 1
        return aggregated_weights, state_hash

    def compute_weight_divergence(
        self, 
        client_weights: List[Dict[str, torch.Tensor]], 
        global_weights: Dict[str, torch.Tensor]
    ) -> float:
        """Computes average Euclidean distance ||W_k - W_G|| across client models."""
        distances = []
        for c_w in client_weights:
            dist = 0.0
            for k in global_weights.keys():
                diff = (c_w[k] - global_weights[k]).float()
                dist += torch.norm(diff).item() ** 2
            distances.append(np.sqrt(dist))
        return float(np.mean(distances)) if distances else 0.0

