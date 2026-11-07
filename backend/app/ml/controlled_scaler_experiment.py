"""
Controlled Preprocessing Experiment (Task 4)
Compares:
1. Original local-scaler FedAvg
2. Shared-scaler FedAvg
3. Centralized baseline

Strictly keeps identical:
- Dataset and train/test split (80/20, random_state=42)
- Dirichlet partition (alpha=0.5, 3 nodes, random_state=42)
- Model architecture (HeartDiseaseNet)
- Optimizer (Adam lr=0.005)
- Local epochs (3) and Federated rounds (10)
- Batch size (16)
- Privacy configuration (clip=1.0, noise=0.85)
- Seed (42)
"""

import time
import os
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import TensorDataset, DataLoader
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    roc_auc_score, f1_score, precision_score, recall_score,
    confusion_matrix, brier_score_loss, accuracy_score
)
from pathlib import Path
import json

from app.config import DATA_DIR
from app.ml.model import HeartDiseaseNet
from app.fl.strategy import SafeHealthcareFedAvg

PROCESSED_DIR = DATA_DIR / "processed"
RESULTS_DIR = DATA_DIR / "experiments"
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

def run_controlled_experiment():
    random_state = 42
    torch.manual_seed(random_state)
    np.random.seed(random_state)

    # 1. Load Data
    csv_path = PROCESSED_DIR / "heart_disease_processed.csv"
    df = pd.read_csv(csv_path)
    feature_cols = ["age", "sex", "cp", "trestbps", "chol", "fbs", "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal"]
    X = df[feature_cols].values
    y = df["target"].values

    X_train_raw, X_test_raw, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=random_state, stratify=y
    )

    # Global shared scaler fitted only on X_train_raw
    shared_scaler = StandardScaler()
    shared_scaler.fit(X_train_raw)
    X_test_scaled_shared = shared_scaler.transform(X_test_raw)

    # 2. Dirichlet Partitioning on Train
    node_names = ["Hospital A", "Hospital B", "Hospital C"]
    classes = np.unique(y_train)
    node_indices = {name: [] for name in node_names}

    np.random.seed(random_state)
    for c in classes:
        c_indices = np.where(y_train == c)[0]
        np.random.shuffle(c_indices)
        proportions = np.random.dirichlet(np.repeat(0.5, 3))
        proportions = (np.cumsum(proportions) * len(c_indices)).astype(int)[:-1]
        splits = np.split(c_indices, proportions)
        for idx, name in enumerate(node_names):
            node_indices[name].extend(splits[idx])

    # Build local datasets
    local_scalers = {}
    X_train_local = {}
    X_train_shared = {}
    y_train_nodes = {}

    for name in node_names:
        idx = np.array(node_indices[name])
        X_node = X_train_raw[idx]
        y_node = y_train[idx]
        y_train_nodes[name] = y_node

        # Local scaler
        sc = StandardScaler()
        X_train_local[name] = sc.fit_transform(X_node)
        local_scalers[name] = sc

        # Shared scaler
        X_train_shared[name] = shared_scaler.transform(X_node)

    def eval_model_metrics(model, X_eval, y_eval):
        model.eval()
        with torch.no_grad():
            logits = model(torch.tensor(X_eval, dtype=torch.float32))
            probs = torch.sigmoid(logits).squeeze().cpu().numpy()
        preds = (probs >= 0.5).astype(int)
        tn, fp, fn, tp = confusion_matrix(y_eval, preds).ravel()
        
        # Expected Calibration Error (ECE) - 10 bins
        bin_boundaries = np.linspace(0, 1, 11)
        ece = 0.0
        for i in range(10):
            bin_lower, bin_upper = bin_boundaries[i], bin_boundaries[i+1]
            in_bin = (probs >= bin_lower) & (probs < bin_upper)
            prop_in_bin = np.mean(in_bin)
            if prop_in_bin > 0:
                acc_in_bin = np.mean(preds[in_bin] == y_eval[in_bin])
                conf_in_bin = np.mean(probs[in_bin])
                ece += np.abs(acc_in_bin - conf_in_bin) * prop_in_bin

        return {
            "roc_auc": float(roc_auc_score(y_eval, probs)),
            "accuracy": float(accuracy_score(y_eval, preds)),
            "precision": float(precision_score(y_eval, preds)),
            "recall": float(recall_score(y_eval, preds)),
            "f1_score": float(f1_score(y_eval, preds)),
            "brier_score": float(brier_score_loss(y_eval, probs)),
            "ece": float(ece),
            "confusion_matrix": {"TN": int(tn), "FP": int(fp), "FN": int(fn), "TP": int(tp)}
        }

    # -------------------------------------------------------------
    # EXP 1: Centralized Baseline
    # -------------------------------------------------------------
    torch.manual_seed(random_state)
    np.random.seed(random_state)
    t0_cent = time.time()
    cent_model = HeartDiseaseNet(input_dim=13)
    cent_model.train()
    cent_ds = TensorDataset(torch.tensor(shared_scaler.transform(X_train_raw), dtype=torch.float32), torch.tensor(y_train, dtype=torch.float32).unsqueeze(1))
    cent_loader = DataLoader(cent_ds, batch_size=16, shuffle=True)
    cent_opt = optim.Adam(cent_model.parameters(), lr=0.005)
    cent_crit = nn.BCEWithLogitsLoss()
    for _ in range(30): # 30 total epochs (equivalent to 10 rounds * 3 epochs)
        for bx, by in cent_loader:
            cent_opt.zero_grad()
            out = cent_model(bx)
            loss = cent_crit(out, by)
            loss.backward()
            cent_opt.step()
    cent_time = time.time() - t0_cent
    cent_metrics = eval_model_metrics(cent_model, X_test_scaled_shared, y_test)
    cent_metrics["training_time_s"] = round(cent_time, 3)

    # -------------------------------------------------------------
    # EXP 2: Original Local-Scaler FedAvg (Inconsistent Coordinate Systems)
    # -------------------------------------------------------------
    torch.manual_seed(random_state)
    np.random.seed(random_state)
    t0_local = time.time()
    strategy = SafeHealthcareFedAvg()
    model_local_fed = HeartDiseaseNet(input_dim=13)
    weights_local = model_local_fed.state_dict()

    for rnd in range(10):
        client_updates = []
        for name in node_names:
            c_model = HeartDiseaseNet(input_dim=13)
            c_model.load_state_dict(weights_local)
            c_model.train()
            ds = TensorDataset(torch.tensor(X_train_local[name], dtype=torch.float32), torch.tensor(y_train_nodes[name], dtype=torch.float32).unsqueeze(1))
            ld = DataLoader(ds, batch_size=16, shuffle=True)
            opt = optim.Adam(c_model.parameters(), lr=0.005)
            crit = nn.BCEWithLogitsLoss()
            for _ in range(3):
                for bx, by in ld:
                    opt.zero_grad()
                    loss = crit(c_model(bx), by)
                    loss.backward()
                    torch.nn.utils.clip_grad_norm_(c_model.parameters(), 1.0)
                    for p in c_model.parameters():
                        if p.grad is not None:
                            p.grad.add_(torch.randn_like(p.grad) * (0.85 * 1.0) / 16)
                    opt.step()
            client_updates.append((c_model.state_dict(), len(y_train_nodes[name])))
        weights_local, _ = strategy.aggregate(client_updates)
    
    local_time = time.time() - t0_local
    model_local_fed.load_state_dict(weights_local)
    # Evaluated using the shared test scaler (as is done in production)
    local_fed_metrics = eval_model_metrics(model_local_fed, X_test_scaled_shared, y_test)
    local_fed_metrics["training_time_s"] = round(local_time, 3)

    # -------------------------------------------------------------
    # EXP 3: Shared-Scaler FedAvg (Consistent Shared Coordinate System)
    # -------------------------------------------------------------
    torch.manual_seed(random_state)
    np.random.seed(random_state)
    t0_shared = time.time()
    model_shared_fed = HeartDiseaseNet(input_dim=13)
    weights_shared = model_shared_fed.state_dict()

    for rnd in range(10):
        client_updates = []
        for name in node_names:
            c_model = HeartDiseaseNet(input_dim=13)
            c_model.load_state_dict(weights_shared)
            c_model.train()
            ds = TensorDataset(torch.tensor(X_train_shared[name], dtype=torch.float32), torch.tensor(y_train_nodes[name], dtype=torch.float32).unsqueeze(1))
            ld = DataLoader(ds, batch_size=16, shuffle=True)
            opt = optim.Adam(c_model.parameters(), lr=0.005)
            crit = nn.BCEWithLogitsLoss()
            for _ in range(3):
                for bx, by in ld:
                    opt.zero_grad()
                    loss = crit(c_model(bx), by)
                    loss.backward()
                    torch.nn.utils.clip_grad_norm_(c_model.parameters(), 1.0)
                    for p in c_model.parameters():
                        if p.grad is not None:
                            p.grad.add_(torch.randn_like(p.grad) * (0.85 * 1.0) / 16)
                    opt.step()
            client_updates.append((c_model.state_dict(), len(y_train_nodes[name])))
        weights_shared, _ = strategy.aggregate(client_updates)

    shared_time = time.time() - t0_shared
    model_shared_fed.load_state_dict(weights_shared)
    shared_fed_metrics = eval_model_metrics(model_shared_fed, X_test_scaled_shared, y_test)
    shared_fed_metrics["training_time_s"] = round(shared_time, 3)

    results = {
        "centralized": cent_metrics,
        "local_scaler_fedavg": local_fed_metrics,
        "shared_scaler_fedavg": shared_fed_metrics
    }

    out_file = RESULTS_DIR / "controlled_scaler_experiment.json"
    with open(out_file, "w") as f:
        json.dump(results, f, indent=2)

    print("=== EXPERIMENT RESULTS ===")
    print("Centralized:        ", cent_metrics)
    print("Local Scaler FedAvg:", local_fed_metrics)
    print("Shared Scaler FedAvg:", shared_fed_metrics)
    print(f"Saved to {out_file}")

if __name__ == "__main__":
    run_controlled_experiment()

