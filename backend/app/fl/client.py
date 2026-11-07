import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import TensorDataset, DataLoader
import numpy as np
import copy
from typing import Dict, Any, Tuple

from app.ml.model import HeartDiseaseNet
from app.fl.samplers import PoissonSampler
from app.config import (
    BATCH_SIZE, 
    LOCAL_EPOCHS, 
    LEARNING_RATE, 
    DEFAULT_DP_MAX_GRAD_NORM, 
    DEFAULT_DP_NOISE_MULTIPLIER
)

# Optional Opacus DP-SGD import
try:
    from opacus import PrivacyEngine
    OPACUS_AVAILABLE = True
except ImportError:
    OPACUS_AVAILABLE = False

class HospitalClient:
    """
    Simulated Hospital Client running isolated local SGD with differential privacy guarantees.
    """
    def __init__(self, node_id: str, X: np.ndarray, y: np.ndarray, dp_enabled: bool = True):
        self.node_id = node_id
        self.X = torch.tensor(X, dtype=torch.float32)
        self.y = torch.tensor(y, dtype=torch.float32).unsqueeze(1)
        self.dataset = TensorDataset(self.X, self.y)
        self.dp_enabled = dp_enabled

    def train_local_epochs(
        self, 
        global_weights: Dict[str, torch.Tensor], 
        epochs: int = LOCAL_EPOCHS,
        noise_multiplier: float = DEFAULT_DP_NOISE_MULTIPLIER,
        max_grad_norm: float = DEFAULT_DP_MAX_GRAD_NORM,
        use_poisson_sampling: bool = True
    ) -> Tuple[Dict[str, torch.Tensor], float, float]:
        """
        Executes local DP-SGD over private EHR records with strict per-sample gradient
        clipping: ||g_i||_2 <= C, summation, and calibrated Gaussian perturbation N(0, (sigma * C)^2).
        Supports Poisson subsampling (independent Bernoulli inclusion) matching formal RDP bounds.
        Returns: (local_weights, local_loss, avg_sample_grad_norm)
        """
        model = HeartDiseaseNet()
        model.load_state_dict(global_weights)
        model.train()
        
        sample_rate = float(BATCH_SIZE / max(1, len(self.dataset)))
        if use_poisson_sampling and self.dp_enabled and noise_multiplier > 0:
            poisson_sampler = PoissonSampler(dataset_size=len(self.dataset), sample_rate=sample_rate)
            loader = DataLoader(self.dataset, batch_sampler=poisson_sampler)
        else:
            loader = DataLoader(self.dataset, batch_size=BATCH_SIZE, shuffle=True)

        optimizer = optim.Adam(model.parameters(), lr=LEARNING_RATE)
        criterion = nn.BCEWithLogitsLoss()

        total_loss = 0.0
        sample_grad_norms = []

        for _ in range(epochs):
            for batch_x, batch_y in loader:
                current_batch_size = batch_x.size(0)
                optimizer.zero_grad()

                if self.dp_enabled and noise_multiplier > 0:
                    # STRICT PER-SAMPLE GRADIENT CLIPPING (Canonical DP-SGD)
                    # Initialize accumulator for sum of clipped gradients: sum_i [ g_i * min(1, C / ||g_i||_2) ]
                    clipped_grad_accum = [torch.zeros_like(p) for p in model.parameters()]
                    
                    for i in range(current_batch_size):
                        xi = batch_x[i:i+1]
                        yi = batch_y[i:i+1]
                        pred_i = model(xi)
                        loss_i = criterion(pred_i, yi)
                        
                        # Per-sample gradient vector g_i
                        grads_i = torch.autograd.grad(
                            loss_i, 
                            model.parameters(), 
                            retain_graph=(i < current_batch_size - 1)
                        )
                        
                        # Calculate per-sample L2 norm: ||g_i||_2
                        norm_sq = sum(torch.sum(g ** 2) for g in grads_i)
                        norm_i = float(torch.sqrt(norm_sq).item())
                        sample_grad_norms.append(norm_i)
                        
                        # Per-sample clip factor
                        clip_factor = min(1.0, float(max_grad_norm / (norm_i + 1e-6)))
                        
                        for acc, g in zip(clipped_grad_accum, grads_i):
                            acc.add_(g * clip_factor)

                    # Add calibrated Gaussian noise scaled to clipping bound C: N(0, sigma^2 * C^2 * I)
                    for p, clipped_sum in zip(model.parameters(), clipped_grad_accum):
                        noise = torch.randn_like(p) * (noise_multiplier * max_grad_norm)
                        p.grad = (clipped_sum + noise) / current_batch_size

                    # Compute batch loss for reporting
                    with torch.no_grad():
                        out = model(batch_x)
                        loss = criterion(out, batch_y)
                        total_loss += loss.item()
                else:
                    # Standard un-noised SGD (Non-private benchmark)
                    out = model(batch_x)
                    loss = criterion(out, batch_y)
                    loss.backward()
                    total_loss += loss.item()

                optimizer.step()

        avg_loss = total_loss / (epochs * len(loader))
        avg_grad_norm = float(np.mean(sample_grad_norms)) if sample_grad_norms else 0.05
        
        # Extract weights dict
        if hasattr(model, "_module"):
            clean_weights = copy.deepcopy(model._module.state_dict())
        else:
            clean_weights = copy.deepcopy(model.state_dict())

        return clean_weights, float(avg_loss), float(avg_grad_norm)

        return clean_weights, float(avg_loss), float(avg_grad_norm)
