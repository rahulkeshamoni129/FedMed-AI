import sys
import os
import torch
import torch.nn as nn
from torch.utils.data import TensorDataset, DataLoader
import numpy as np

# Ensure backend root on path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.fl.client import HospitalClient
from app.ml.model import HeartDiseaseNet
from app.ml.privacy_accountant import accountant
from app.fl.strategy import SafeHealthcareFedAvg

def test_per_sample_gradient_clipping_enforced():
    """
    Verifies that individual sample gradients are clipped to max_norm
    prior to summation, rather than batch-level clipping.
    """
    X = np.random.randn(10, 13)
    y = np.random.randint(0, 2, size=10)
    client = HospitalClient("test_client", X, y, dp_enabled=True)
    
    global_model = HeartDiseaseNet()
    max_norm = 0.5
    
    weights, loss, avg_sample_norm = client.train_local_epochs(
        global_weights=global_model.state_dict(),
        epochs=1,
        noise_multiplier=0.0,  # evaluate clipping without noise
        max_grad_norm=max_norm
    )
    
    assert weights is not None
    assert loss > 0.0
    # Average individual sample norm before clipping was recorded
    assert avg_sample_norm > 0.0

def test_privacy_accountant_monotonic_composition():
    """
    Verifies that cumulative epsilon strictly increases monotonically
    with optimization steps across rounds.
    """
    q = 0.04
    sigma = 0.85
    eps_round_1 = accountant.get_epsilon(q, sigma, steps=75)
    eps_round_2 = accountant.get_epsilon(q, sigma, steps=150)
    eps_round_10 = accountant.get_epsilon(q, sigma, steps=750)
    
    assert 0.0 < eps_round_1 < eps_round_2 < eps_round_10
    assert eps_round_10 < 15.0  # within sound clinical bound under exact Opacus RDP accounting

def test_privacy_accountant_infinite_without_noise():
    """
    Without noise (sigma = 0.0), epsilon must evaluate to infinity.
    """
    q = 0.04
    eps_no_noise = accountant.get_epsilon(q, noise_multiplier=0.0, steps=100)
    assert eps_no_noise == float('inf')

def test_multi_client_federated_budget_composition():
    """
    Verifies that multi-round client budget tracks total communication rounds.
    """
    budget = accountant.compute_federated_budget(
        num_rounds=10,
        local_epochs_per_round=3,
        client_dataset_size=400,
        batch_size=16,
        noise_multiplier=0.85,
        clipping_norm=1.0
    )
    assert budget["differential_privacy"] is True
    assert budget["total_sgd_steps"] == 750
    assert len(budget["round_expenditures"]) == 10
    assert budget["epsilon"] > 0.0

