import torch
import torch.nn as nn
import torch.nn.functional as F
import numpy as np

class HeartDiseaseNet(nn.Module):
    """
    3-Layer Clinical MLP with LayerNorm, Dropout, and Temperature Scaling
    for calibrated uncertainty estimation in cardiovascular SaMD.
    """
    def __init__(self, input_dim: int = 13, hidden_dim: int = 32, dropout_rate: float = 0.25):
        super(HeartDiseaseNet, self).__init__()
        self.fc1 = nn.Linear(input_dim, hidden_dim)
        self.ln1 = nn.LayerNorm(hidden_dim)
        self.dropout1 = nn.Dropout(dropout_rate)
        
        self.fc2 = nn.Linear(hidden_dim, 16)
        self.ln2 = nn.LayerNorm(16)
        self.dropout2 = nn.Dropout(dropout_rate)
        
        self.fc3 = nn.Linear(16, 1)
        # Learnable or fixed temperature parameter for calibration (Platt scaling)
        self.temperature = nn.Parameter(torch.ones(1) * 1.15)

    def forward(self, x: torch.Tensor, stochastic_dropout: bool = False) -> torch.Tensor:
        # Layer 1
        x = F.relu(self.ln1(self.fc1(x)))
        if stochastic_dropout:
            x = F.dropout(x, p=self.dropout1.p, training=True)
        else:
            x = self.dropout1(x)
        
        # Layer 2
        x = F.relu(self.ln2(self.fc2(x)))
        if stochastic_dropout:
            x = F.dropout(x, p=self.dropout2.p, training=True)
        else:
            x = self.dropout2(x)
        
        # Logits scaled by temperature
        logits = self.fc3(x) / self.temperature
        return logits

    def predict_probability(self, x: torch.Tensor) -> float:
        """Standard deterministic evaluation (eval mode, zero dropout perturbation)."""
        self.eval()
        with torch.no_grad():
            logits = self.forward(x, stochastic_dropout=False)
            prob = torch.sigmoid(logits).item()
        return prob

    def mc_dropout_predict(self, x: torch.Tensor, num_samples: int = 100) -> tuple[float, float, float]:
        """
        Monte Carlo Dropout for FDA SaMD Clinical Uncertainty (95% CI).
        Uses functional stochastic dropout without mutating model.training state.
        The model remains strictly in eval() mode, completely preventing concurrency race conditions
        where a parallel request might evaluate with active dropout.
        """
        self.eval()  # Strictly keep model in eval mode
        predictions = []
        with torch.no_grad():
            for _ in range(num_samples):
                logits = self.forward(x, stochastic_dropout=True)
                p = torch.sigmoid(logits).item()
                predictions.append(p)
        
        preds_arr = np.array(predictions)
        mean_prob = float(np.mean(preds_arr))
        # 95% Confidence Interval (2.5% and 97.5% percentiles)
        ci_lower = float(np.percentile(preds_arr, 2.5))
        ci_upper = float(np.percentile(preds_arr, 97.5))
        return mean_prob, ci_lower, ci_upper

