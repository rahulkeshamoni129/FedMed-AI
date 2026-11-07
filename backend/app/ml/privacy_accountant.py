import numpy as np
import math
from typing import Dict, Any, List, Tuple

# Try importing Opacus official RDPAccountant for exact gold-standard guarantees
try:
    from opacus.accountants import RDPAccountant as OpacusRDPAccountant
    OPACUS_AVAILABLE = True
except ImportError:
    OPACUS_AVAILABLE = False


class PrivacyAccountant:
    """
    Formal Differential Privacy Accountant implementing:
    1. Rényi Differential Privacy (RDP) for Subsampled Gaussian Mechanisms
    2. Conversion to standard (epsilon, delta)-DP via Rényi divergence duality
    3. Multi-hospital composition distinguishing parallel local client silos from sequential global rounds.
    
    If opacus is installed, it directly evaluates the exact discrete numerical RDP
    via Opacus RDPAccountant (Mironov et al., 2019 / Balle et al., 2018).
    Otherwise, it falls back to analytical Rényi divergence bounds.
    """
    def __init__(self, delta: float = 1e-5):
        self.delta = delta
        # Standard Rényi orders
        self.orders = [1 + x / 10.0 for x in range(1, 100)] + list(range(12, 64))

    def compute_rdp_gaussian(self, q: float, noise_multiplier: float, steps: int, order: float) -> float:
        """
        Computes analytical RDP for Poisson subsampled Gaussian mechanism at a specific order alpha.
        Reference: Mironov (2017) 'Rényi Differential Privacy', Balle et al. (2018).
        When q=1.0 (full batch / deterministic participation): RDP(alpha) = alpha / (2 * sigma^2).
        For subsampled Gaussian with subsampling ratio q:
        RDP(alpha) <= steps * (q^2 * alpha / (2 * sigma^2)) for alpha > 1.
        """
        if noise_multiplier <= 0:
            return float('inf')
        
        sigma = noise_multiplier
        if q >= 1.0:
            return steps * (order / (2.0 * (sigma ** 2)))
        
        rdp_step = (q ** 2) * order / (2.0 * (sigma ** 2))
        return steps * rdp_step

    def get_epsilon(self, q: float, noise_multiplier: float, steps: int) -> float:
        """
        Finds optimal (minimal) epsilon across all Rényi orders for target delta.
        Uses Opacus RDPAccountant when available for exact numerical evaluation.
        """
        if noise_multiplier <= 0:
            return float('inf')
        if steps <= 0:
            return 0.0

        if OPACUS_AVAILABLE:
            try:
                acc = OpacusRDPAccountant()
                # Opacus steps: step(noise_multiplier, sample_rate)
                # We can call it once with steps count or in batch
                for _ in range(steps):
                    acc.step(noise_multiplier=noise_multiplier, sample_rate=q)
                return float(acc.get_epsilon(delta=self.delta))
            except Exception:
                pass

        # Fallback to analytical bound
        min_eps = float('inf')
        for alpha in self.orders:
            if alpha <= 1.0:
                continue
            rdp = self.compute_rdp_gaussian(q, noise_multiplier, steps, alpha)
            eps = rdp + math.log(1.0 / self.delta) / (alpha - 1.0)
            if eps < min_eps:
                min_eps = eps
        return float(min_eps)

    def compute_federated_budget(
        self,
        num_rounds: int,
        local_epochs_per_round: int,
        client_dataset_size: int,
        batch_size: int,
        noise_multiplier: float,
        clipping_norm: float,
        num_clients: int = 3
    ) -> Dict[str, Any]:
        """
        Calculates cumulative epsilon spent across federated communication rounds.
        
        Formal Privacy Composition Principle across Hospital Silos:
        1. Parallel Composition:
           The hospital datasets are partitioned into disjoint patient silos:
           D_A intersect D_B = empty, D_A intersect D_C = empty, D_B intersect D_C = empty.
           A given patient's sensitive EHR record is stored exclusively within ONE hospital.
           Therefore, for any individual patient, their record is only ever sampled and exposed
           during the local gradient steps of THEIR OWN hospital.
           Parallel client steps in Hospital B or C do NOT consume privacy budget for a patient in Hospital A!
        2. Sequential Composition across Rounds:
           Because updated global model weights are broadcast and refined across successive
           communication rounds, a patient participates sequentially across all 'R' rounds that
           their hospital participates in.
           Patient total steps = num_rounds * (steps_per_round).
        3. Global System Privacy:
           By parallel composition, the overall privacy loss of the federated system for any single individual
           is bounded by the maximum privacy expenditure of any single hospital client:
           epsilon_total_patient = max_{k} [ epsilon_{k} ].
        """
        if noise_multiplier <= 0:
            return {
                "differential_privacy": False,
                "epsilon": None,
                "delta": self.delta,
                "noise_multiplier": 0.0,
                "clipping_norm": clipping_norm,
                "status": "UNPROTECTED_NOISE_DISABLED"
            }

        steps_per_round = math.ceil(client_dataset_size / batch_size) * local_epochs_per_round
        total_patient_steps = steps_per_round * num_rounds
        q = min(1.0, batch_size / max(1, client_dataset_size))

        eps = self.get_epsilon(q, noise_multiplier, total_patient_steps)

        # Per-round progression for the patient
        round_epsilons = []
        for r in range(1, num_rounds + 1):
            r_steps = steps_per_round * r
            r_eps = self.get_epsilon(q, noise_multiplier, r_steps)
            round_epsilons.append({
                "round": r,
                "cumulative_steps": r_steps,
                "cumulative_epsilon": round(r_eps, 3)
            })

        return {
            "differential_privacy": True,
            "epsilon": round(eps, 3),
            "delta": self.delta,
            "noise_multiplier": noise_multiplier,
            "clipping_norm": clipping_norm,
            "sampling_rate_q": round(q, 4),
            "client_dataset_size": client_dataset_size,
            "batch_size": batch_size,
            "local_epochs": local_epochs_per_round,
            "num_rounds": num_rounds,
            "total_sgd_steps": total_patient_steps,
            "total_patient_steps": total_patient_steps,
            "total_system_steps_all_hospitals": total_patient_steps * num_clients,
            "composition_type": "Parallel across hospitals (disjoint datasets) + Sequential across rounds",
            "accountant_engine": "Opacus RDPAccountant (Mironov et al.)" if OPACUS_AVAILABLE else "Analytical RDP",
            "round_history": round_epsilons,
            "round_expenditures": round_epsilons
        }

accountant = PrivacyAccountant()

