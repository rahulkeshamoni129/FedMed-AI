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
from pathlib import Path
import json

from app.config import DATA_DIR

PROCESSED_DIR = DATA_DIR / "processed"
RESULTS_DIR = DATA_DIR / "experiments"
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

def get_process_memory_mb() -> float:
    process = psutil.Process(os.getpid())
    return process.memory_info().rss / (1024 * 1024)

class LargeScaleStressTester:
    def __init__(self, data_path: Path = None):
        self.data_path = data_path or (PROCESSED_DIR / "diabetes_130_processed.csv")
        self.results = {}

    def run_stress_test(self, sample_sizes=[500, 5000, 10000, 50000]):
        print("="*65)
        print(" FEDMED AI: LARGE-SCALE DATASET STRESS & BENCHMARK SUITE")
        print("="*65)
        
        initial_mem = get_process_memory_mb()
        print(f"Base Process Memory: {initial_mem:.2f} MB")
        
        t0 = time.time()
        df = pd.read_csv(self.data_path)
        full_load_time = time.time() - t0
        print(f"Full Dataset Loaded: {len(df):,} records in {full_load_time:.3f}s. Memory: {get_process_memory_mb():.2f} MB")
        
        target_col = "readmitted_binary" if "readmitted_binary" in df.columns else "readmitted"
        feature_cols = [c for c in df.columns if c != target_col]
        input_dim = len(feature_cols)
        
        X_all = df[feature_cols].values
        y_all = df[target_col].values
        
        test_outcomes = []
        
        for n_samples in sample_sizes:
            if n_samples > len(df):
                continue
                
            print(f"\n--- Stress Sizing Benchmark: N = {n_samples:,} records ---")
            
            # Subsample
            t_sub = time.time()
            indices = np.random.RandomState(42).choice(len(df), n_samples, replace=False)
            X_sub = X_all[indices]
            y_sub = y_all[indices]
            
            # Preprocessing & normalization
            scaler = StandardScaler()
            X_scaled = scaler.fit_transform(X_sub)
            prep_time = time.time() - t_sub
            
            # PyTorch Model
            model = nn.Sequential(
                nn.Linear(input_dim, 64),
                nn.ReLU(),
                nn.Dropout(0.2),
                nn.Linear(64, 32),
                nn.ReLU(),
                nn.Linear(32, 1)
            )
            criterion = nn.BCEWithLogitsLoss()
            optimizer = optim.Adam(model.parameters(), lr=0.005)
            
            dataset = TensorDataset(torch.tensor(X_scaled, dtype=torch.float32), torch.tensor(y_sub, dtype=torch.float32).unsqueeze(1))
            loader = DataLoader(dataset, batch_size=32, shuffle=True)
            
            # Measure Training Epochs
            mem_before_train = get_process_memory_mb()
            t_train_start = time.time()
            epochs = 5
            for ep in range(epochs):
                for batch_x, batch_y in loader:
                    optimizer.zero_grad()
                    out = model(batch_x)
                    loss = criterion(out, batch_y)
                    loss.backward()
                    optimizer.step()
            total_train_time = time.time() - t_train_start
            time_per_epoch = total_train_time / epochs
            mem_after_train = get_process_memory_mb()
            peak_train_mem_delta = max(0.0, mem_after_train - mem_before_train)
            
            # Measure Prediction / Inference Latency (Batch & Single Instance)
            model.eval()
            with torch.no_grad():
                # Single patient latency
                single_sample = torch.tensor(X_scaled[:1], dtype=torch.float32)
                latencies = []
                for _ in range(100):
                    t_lat = time.perf_counter()
                    _ = model(single_sample)
                    latencies.append((time.perf_counter() - t_lat) * 1000.0) # ms
                single_latency_ms = float(np.median(latencies))
                
                # Full test batch latency
                batch_t0 = time.time()
                _ = model(torch.tensor(X_scaled, dtype=torch.float32))
                full_inference_throughput = n_samples / (time.time() - batch_t0)
                
            benchmark_result = {
                "dataset_size": n_samples,
                "input_features": input_dim,
                "preprocessing_time_s": round(prep_time, 4),
                "training_time_s": round(total_train_time, 3),
                "time_per_epoch_s": round(time_per_epoch, 4),
                "memory_delta_mb": round(peak_train_mem_delta, 2),
                "total_process_memory_mb": round(mem_after_train, 2),
                "single_patient_latency_ms": round(single_latency_ms, 3),
                "inference_throughput_records_per_s": round(full_inference_throughput, 1)
            }
            test_outcomes.append(benchmark_result)
            
            print(f"  Training Time (5 epochs): {total_train_time:.3f}s ({time_per_epoch:.4f}s/epoch)")
            print(f"  Memory Footprint: {mem_after_train:.2f} MB (Delta: +{peak_train_mem_delta:.2f} MB)")
            print(f"  Single Inference Latency: {single_latency_ms:.3f} ms")
            print(f"  Inference Throughput: {full_inference_throughput:,.1f} records/sec")
            
        report = {
            "dataset": "UCI Diabetes 130-US Hospitals (1999-2008)",
            "total_available_records": len(df),
            "feature_count": input_dim,
            "full_dataset_load_time_s": round(full_load_time, 3),
            "stress_benchmarks": test_outcomes
        }
        
        out_file = RESULTS_DIR / "dataset_stress_test_report.json"
        with open(out_file, "w") as f:
            json.dump(report, f, indent=2)
            
        print(f"\n✓ Stress Test Complete! Output saved to: {out_file}")
        return report

if __name__ == "__main__":
    tester = LargeScaleStressTester()
    tester.run_stress_test()
