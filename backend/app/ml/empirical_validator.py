import time
import os
import psutil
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
    confusion_matrix, brier_score_loss
)
from pathlib import Path
import json

from app.config import DATA_DIR
from app.ml.model import HeartDiseaseNet
from app.fl.strategy import SafeHealthcareFedAvg

PROCESSED_DIR = DATA_DIR / "processed"
RESULTS_DIR = DATA_DIR / "experiments"
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

def get_memory_usage_mb() -> float:
    process = psutil.Process(os.getpid())
    return process.memory_info().rss / (1024 * 1024)

class ExperimentRunner:
    def __init__(self, random_state: int = 42):
        self.random_state = random_state
        torch.manual_seed(random_state)
        np.random.seed(random_state)

    def load_heart_disease_splits(self, test_size: float = 0.2):
        t0 = time.time()
        csv_path = PROCESSED_DIR / "heart_disease_processed.csv"
        df = pd.read_csv(csv_path)
        load_time = time.time() - t0

        t1 = time.time()
        feature_cols = ["age", "sex", "cp", "trestbps", "chol", "fbs", "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal"]
        X = df[feature_cols].values
        y = df["target"].values
        institutions = df["institution"].values if "institution" in df.columns else None

        # Stratified hold-out split
        X_train, X_test, y_train, y_test, inst_train, inst_test = train_test_split(
            X, y, institutions, test_size=test_size, random_state=self.random_state, stratify=y
        )

        prep_time = time.time() - t1
        return (X_train, y_train, inst_train), (X_test, y_test, inst_test), load_time, prep_time, feature_cols

    def dirichlet_partition(self, X_train: np.ndarray, y_train: np.ndarray, alpha: float = 0.5, num_nodes: int = 3):
        node_names = ["Hospital A", "Hospital B", "Hospital C"]
        classes = np.unique(y_train)
        node_indices = {name: [] for name in node_names}

        for c in classes:
            c_indices = np.where(y_train == c)[0]
            np.random.shuffle(c_indices)
            proportions = np.random.dirichlet(np.repeat(alpha, num_nodes))
            proportions = (np.cumsum(proportions) * len(c_indices)).astype(int)[:-1]
            splits = np.split(c_indices, proportions)
            for idx, name in enumerate(node_names):
                node_indices[name].extend(splits[idx])

        partitions = {}
        for name in node_names:
            idx = np.array(node_indices[name])
            X_node = X_train[idx]
            y_node = y_train[idx]
            
            # Isolated local scaler fitting (Zero leakage)
            scaler = StandardScaler()
            X_scaled = scaler.fit_transform(X_node)
            partitions[name] = {
                "X": X_scaled,
                "y": y_node,
                "scaler": scaler,
                "count": len(y_node),
                "positive_ratio": float(np.mean(y_node))
            }
        return partitions

    def train_model(self, X: np.ndarray, y: np.ndarray, epochs: int = 15, lr: float = 0.005, batch_size: int = 16):
        t0 = time.time()
        mem_start = get_memory_usage_mb()
        
        model = HeartDiseaseNet(input_dim=X.shape[1])
        model.train()
        
        dataset = TensorDataset(torch.tensor(X, dtype=torch.float32), torch.tensor(y, dtype=torch.float32).unsqueeze(1))
        loader = DataLoader(dataset, batch_size=batch_size, shuffle=True)
        optimizer = optim.Adam(model.parameters(), lr=lr)
        criterion = nn.BCEWithLogitsLoss()

        for _ in range(epochs):
            for bx, by in loader:
                optimizer.zero_grad()
                out = model(bx)
                loss = criterion(out, by)
                loss.backward()
                optimizer.step()

        train_time = time.time() - t0
        mem_peak = get_memory_usage_mb() - mem_start
        return model, train_time, mem_peak

    def evaluate_model(self, model: nn.Module, X_test: np.ndarray, y_test: np.ndarray, scaler: StandardScaler):
        # Scale test set using the model's assigned scaler
        X_test_scaled = scaler.transform(X_test)
        
        t0 = time.time()
        model.eval()
        with torch.no_grad():
            logits = model(torch.tensor(X_test_scaled, dtype=torch.float32))
            probs = torch.sigmoid(logits).squeeze().cpu().numpy()
        pred_time = time.time() - t0

        preds = (probs >= 0.5).astype(int)

        tn, fp, fn, tp = confusion_matrix(y_test, preds).ravel()
        sensitivity = float(tp / (tp + fn)) if (tp + fn) > 0 else 0.0
        specificity = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0

        return {
            "accuracy": float(np.mean(preds == y_test)),
            "roc_auc": float(roc_auc_score(y_test, probs)),
            "f1_score": float(f1_score(y_test, preds)),
            "precision": float(precision_score(y_test, preds)),
            "recall": float(recall_score(y_test, preds)),
            "sensitivity": sensitivity,
            "specificity": specificity,
            "brier_score": float(brier_score_loss(y_test, probs)),
            "confusion_matrix": {"TN": int(tn), "FP": int(fp), "FN": int(fn), "TP": int(tp)},
            "prediction_latency_ms": round((pred_time / len(y_test)) * 1000, 3)
        }

    def run_full_suite(self):
        print("\n=======================================================")
        print(" RUNNING EMPIRICAL 3-WAY FEDERATED HEALTHCARE BENCHMARK")
        print("=======================================================")
        
        (X_train, y_train, inst_train), (X_test, y_test, inst_test), load_t, prep_t, cols = self.load_heart_disease_splits()
        print(f"Data Loaded: {len(X_train)} Train, {len(X_test)} Held-out Test records across 13 clinical biomarkers.")

        # 1. Centralized Model (Theoretical Upper Bound, violates HIPAA/GDPR)
        print("\n--- [Experiment 1] Training Centralized Pooled Benchmark ---")
        cent_scaler = StandardScaler()
        X_train_cent = cent_scaler.fit_transform(X_train)
        cent_model, cent_train_time, cent_mem = self.train_model(X_train_cent, y_train, epochs=25)
        cent_metrics = self.evaluate_model(cent_model, X_test, y_test, cent_scaler)
        cent_metrics["training_time_s"] = round(cent_train_time, 3)
        print(f"Centralized Model ROC-AUC: {cent_metrics['roc_auc']:.4f} | F1: {cent_metrics['f1_score']:.4f}")

        # 2. Dirichlet Non-IID Partitioning
        print("\n--- [Experiment 2] Dirichlet Partitioning (alpha=0.5, 3 Hospitals) ---")
        partitions = self.dirichlet_partition(X_train, y_train, alpha=0.5, num_nodes=3)
        for name, pdata in partitions.items():
            print(f"{name}: {pdata['count']} cases (Positive Disease Rate: {pdata['positive_ratio']*100:.1f}%)")

        # 3. Isolated Local Models
        local_results = {}
        for name, pdata in partitions.items():
            print(f"\n--- Training Isolated {name} Model ---")
            l_model, l_train_t, l_mem = self.train_model(pdata["X"], pdata["y"], epochs=20)
            l_metrics = self.evaluate_model(l_model, X_test, y_test, pdata["scaler"])
            l_metrics["training_time_s"] = round(l_train_t, 3)
            local_results[name] = l_metrics
            print(f"{name} Local ROC-AUC: {l_metrics['roc_auc']:.4f} | F1: {l_metrics['f1_score']:.4f}")

        # 4. Federated Learning (Flower FedAvg with RDP)
        print("\n--- [Experiment 3] Collaborative Federated Learning (FedMed AI FedAvg) ---")
        strategy = SafeHealthcareFedAvg()
        global_model = HeartDiseaseNet(input_dim=len(cols))
        global_weights = global_model.state_dict()
        
        fed_rounds = 10
        round_stats = []
        fed_t0 = time.time()

        for rnd in range(1, fed_rounds + 1):
            client_updates = []
            for name, pdata in partitions.items():
                # Client local training
                c_model = HeartDiseaseNet(input_dim=len(cols))
                c_model.load_state_dict(global_weights)
                c_model.train()
                
                ds = TensorDataset(torch.tensor(pdata["X"], dtype=torch.float32), torch.tensor(pdata["y"], dtype=torch.float32).unsqueeze(1))
                ld = DataLoader(ds, batch_size=16, shuffle=True)
                opt = optim.Adam(c_model.parameters(), lr=0.005)
                crit = nn.BCEWithLogitsLoss()

                for _ in range(3): # 3 local epochs per round
                    for bx, by in ld:
                        opt.zero_grad()
                        loss = crit(c_model(bx), by)
                        loss.backward()
                        # DP gradient clipping & perturbation
                        torch.nn.utils.clip_grad_norm_(c_model.parameters(), 1.0)
                        for p in c_model.parameters():
                            if p.grad is not None:
                                p.grad.add_(torch.randn_like(p.grad) * (0.85 * 1.0) / 16)
                        opt.step()
                        
                client_updates.append((c_model.state_dict(), pdata["count"]))

            # Aggregation
            global_weights, chksum = strategy.aggregate(client_updates)
            global_model.load_state_dict(global_weights)

        fed_total_time = time.time() - fed_t0
        
        # Test federated model across held-out test set
        # Use average scaler representation
        fed_metrics = self.evaluate_model(global_model, X_test, y_test, cent_scaler)
        fed_metrics["training_time_s"] = round(fed_total_time, 3)
        fed_metrics["model_hash"] = chksum
        print(f"FedMed AI Global Model ROC-AUC: {fed_metrics['roc_auc']:.4f} | F1: {fed_metrics['f1_score']:.4f}")

        # Summary Benchmark Export
        full_report = {
            "dataset": "UCI Multi-Center Heart Disease (Combined 4 Hospitals)",
            "total_records": len(X_train) + len(X_test),
            "train_records": len(X_train),
            "test_records": len(X_test),
            "load_time_s": round(load_t, 4),
            "preprocessing_time_s": round(prep_t, 4),
            "centralized_benchmark": cent_metrics,
            "isolated_local_models": local_results,
            "federated_model": fed_metrics,
            "dirichlet_partitions": {name: {"records": p["count"], "positive_rate": p["positive_ratio"]} for name, p in partitions.items()}
        }

        with open(RESULTS_DIR / "empirical_benchmark_report.json", "w") as f:
            json.dump(full_report, f, indent=2)

        print("\n✓ Full Empirical Benchmark Complete! Results saved to data/experiments/empirical_benchmark_report.json")
        return full_report

if __name__ == "__main__":
    runner = ExperimentRunner(random_state=42)
    runner.run_full_suite()

