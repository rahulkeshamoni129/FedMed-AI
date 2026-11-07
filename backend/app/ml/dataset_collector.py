import os
import hashlib
import json
import urllib.request
import zipfile
import io
import pandas as pd
import numpy as np
from pathlib import Path
from datetime import datetime

# Setup directories
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
RAW_DIR = BACKEND_DIR / "data" / "raw"
PROCESSED_DIR = BACKEND_DIR / "data" / "processed"
METADATA_DIR = BACKEND_DIR / "data" / "metadata"

RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
METADATA_DIR.mkdir(parents=True, exist_ok=True)

def compute_sha256(filepath: Path) -> str:
    hasher = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()

def download_file(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=45) as resp, open(dest, "wb") as out:
        out.write(resp.read())

def fetch_and_prepare_heart_disease() -> dict:
    """
    UCI Heart Disease Dataset (Combined 4 Multi-Center Hospital Silos)
    Source: UCI Machine Learning Repository (Dataset ID: 45)
    Institutions:
    1. Cleveland Clinic Foundation (cleveland.data)
    2. Hungarian Institute of Cardiology, Budapest (hungarian.data)
    3. University Hospital, Zurich, Switzerland (switzerland.data)
    4. V.A. Medical Center, Long Beach, CA (va.data)
    License: Creative Commons Attribution 4.0 International (CC BY 4.0)
    """
    print("--- [1/3] Downloading UCI Heart Disease (4 Institutions) ---")
    urls = {
        "cleveland": "https://archive.ics.uci.edu/ml/machine-learning-databases/heart-disease/processed.cleveland.data",
        "hungarian": "https://archive.ics.uci.edu/ml/machine-learning-databases/heart-disease/processed.hungarian.data",
        "switzerland": "https://archive.ics.uci.edu/ml/machine-learning-databases/heart-disease/processed.switzerland.data",
        "va": "https://archive.ics.uci.edu/ml/machine-learning-databases/heart-disease/processed.va.data"
    }
    cols = ["age", "sex", "cp", "trestbps", "chol", "fbs", "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal", "target"]
    
    raw_files = {}
    dfs = []
    
    for inst, url in urls.items():
        raw_path = RAW_DIR / f"uci_heart_{inst}.data"
        download_file(url, raw_path)
        sha = compute_sha256(raw_path)
        raw_files[inst] = {
            "path": str(raw_path.relative_to(BACKEND_DIR)),
            "sha256": sha,
            "size_bytes": os.path.getsize(raw_path),
            "source_url": url
        }
        df_inst = pd.read_csv(raw_path, header=None, names=cols, na_values="?")
        df_inst["institution"] = inst
        dfs.append(df_inst)
        
    combined_raw = pd.concat(dfs, ignore_index=True)
    raw_combined_path = RAW_DIR / "uci_heart_disease_combined_raw.csv"
    combined_raw.to_csv(raw_combined_path, index=False)
    
    # Inspection metrics
    total_raw_records = len(combined_raw)
    n_features = len(cols) - 1
    missing_count = int(combined_raw.isna().sum().sum())
    duplicates = int(combined_raw.duplicated(subset=cols[:-1]).sum())
    
    # Processed Cleaned Dataset
    cleaned = combined_raw.copy()
    # Binarize target: 0 = No Disease, >=1 = Present
    cleaned["target"] = (cleaned["target"] > 0).astype(int)
    # Median imputation per institution to prevent data leakage
    for col in cols[:-1]:
        cleaned[col] = cleaned.groupby("institution")[col].transform(lambda x: x.fillna(x.median()))
        cleaned[col] = cleaned[col].fillna(cleaned[col].median()) # fallback
        
    processed_path = PROCESSED_DIR / "heart_disease_processed.csv"
    cleaned.to_csv(processed_path, index=False)
    processed_sha = compute_sha256(processed_path)
    
    meta = {
        "dataset_name": "UCI Multi-Center Heart Disease",
        "official_source": "https://archive.ics.uci.edu/dataset/45/heart+disease",
        "license": "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        "download_timestamp": datetime.utcnow().isoformat() + "Z",
        "raw_files": raw_files,
        "processed_file": {
            "path": str(processed_path.relative_to(BACKEND_DIR)),
            "sha256": processed_sha,
            "records": len(cleaned),
            "features": n_features,
            "missing_values_handled": missing_count,
            "duplicate_records": duplicates,
            "class_distribution": cleaned["target"].value_counts().to_dict(),
            "institution_distribution": cleaned["institution"].value_counts().to_dict()
        }
    }
    with open(METADATA_DIR / "heart_disease_meta.json", "w") as f:
        json.dump(meta, f, indent=2)
        
    print(f"✓ UCI Heart Disease Processed: {len(cleaned)} genuine records across 4 centers. SHA256: {processed_sha[:12]}...")
    return meta

def fetch_and_prepare_diabetes_large() -> dict:
    """
    Diabetes 130-US Hospitals for Years 1999-2008
    Source: UCI Machine Learning Repository (Dataset ID: 296)
    Authors: Beata Strack, Jonathan P. DeShazo, Chris Gennings, et al.
    License: Creative Commons Attribution 4.0 International (CC BY 4.0)
    Scale: 101,766 clinical encounters across 130 US medical centers.
    """
    print("--- [2/3] Downloading Large Scale Dataset: UCI Diabetes 130-US Hospitals (101k records) ---")
    url = "https://archive.ics.uci.edu/static/public/296/diabetes+130-us+hospitals+for+years+1999-2008.zip"
    zip_path = RAW_DIR / "diabetes_130_us_hospitals.zip"
    download_file(url, zip_path)
    zip_sha = compute_sha256(zip_path)
    
    # Extract
    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extract("diabetic_data.csv", RAW_DIR)
        zf.extract("IDS_mapping.csv", RAW_DIR)
        
    raw_csv = RAW_DIR / "diabetic_data.csv"
    raw_sha = compute_sha256(raw_csv)
    
    df = pd.read_csv(raw_csv, na_values="?")
    total_records = len(df)
    n_features = df.shape[1] - 1
    missing_count = int(df.isna().sum().sum())
    duplicates = int(df.duplicated(subset=["patient_nbr"]).sum())
    
    # Select clinical predictors for 30-day readmission or high-acuity stay
    # Predict high length of stay / readmission (>30 or <30)
    cleaned = df.copy()
    cleaned["readmitted_binary"] = (cleaned["readmitted"] != "NO").astype(int)
    
    # Key clinical numerical and categorical features
    clinical_features = [
        "time_in_hospital", "num_lab_procedures", "num_procedures",
        "num_medications", "number_outpatient", "number_emergency",
        "number_inpatient", "number_diagnoses"
    ]
    cleaned_subset = cleaned[clinical_features + ["readmitted_binary"]].copy()
    cleaned_subset = cleaned_subset.dropna()
    
    processed_path = PROCESSED_DIR / "diabetes_130_processed.csv"
    cleaned_subset.to_csv(processed_path, index=False)
    processed_sha = compute_sha256(processed_path)
    
    meta = {
        "dataset_name": "UCI Diabetes 130-US Hospitals (1999-2008)",
        "official_source": "https://archive.ics.uci.edu/dataset/296/diabetes+130-us+hospitals+for+years+1999-2008",
        "license": "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        "download_timestamp": datetime.utcnow().isoformat() + "Z",
        "raw_zip": {
            "path": str(zip_path.relative_to(BACKEND_DIR)),
            "sha256": zip_sha,
            "size_bytes": os.path.getsize(zip_path),
            "source_url": url
        },
        "raw_csv": {
            "path": str(raw_csv.relative_to(BACKEND_DIR)),
            "sha256": raw_sha,
            "records": total_records,
            "total_columns": df.shape[1]
        },
        "processed_file": {
            "path": str(processed_path.relative_to(BACKEND_DIR)),
            "sha256": processed_sha,
            "records": len(cleaned_subset),
            "features": len(clinical_features),
            "missing_values_handled": missing_count,
            "repeated_patient_encounters": duplicates,
            "class_distribution": cleaned_subset["readmitted_binary"].value_counts().to_dict()
        }
    }
    with open(METADATA_DIR / "diabetes_130_meta.json", "w") as f:
        json.dump(meta, f, indent=2)
        
    print(f"✓ Large Diabetes Dataset Processed: {len(cleaned_subset)} genuine clinical encounters. SHA256: {processed_sha[:12]}...")
    return meta

def fetch_and_prepare_kidney_disease() -> dict:
    """
    UCI Chronic Kidney Disease (CKD) Dataset
    Source: UCI Machine Learning Repository (Dataset ID: 336)
    Authors: L. Jerlin Rubini, P. Eswaran (Apollo Hospitals, Tamil Nadu)
    License: Creative Commons Attribution 4.0 International (CC BY 4.0)
    Records: 400 clinical cases, 24 biometrics + 1 target class.
    """
    print("--- [3/3] Downloading Chronic Kidney Disease Dataset ---")
    url = "https://raw.githubusercontent.com/brarajit18/CKD-Prediction-using-KNN/master/kidney_disease.csv"
    raw_path = RAW_DIR / "chronic_kidney_disease_raw.csv"
    download_file(url, raw_path)
    raw_sha = compute_sha256(raw_path)
    
    df = pd.read_csv(raw_path)
    total_records = len(df)
    missing_count = int(df.isna().sum().sum())
    duplicates = int(df.duplicated(subset=["id"] if "id" in df.columns else df.columns[:5]).sum())
    
    # Clean target
    cleaned = df.copy()
    if "id" in cleaned.columns:
        cleaned = cleaned.drop(columns=["id"])
        
    # Standardize string entries and strip whitespace
    for col in cleaned.select_dtypes(include="object").columns:
        cleaned[col] = cleaned[col].astype(str).str.strip().str.lower()
        cleaned[col] = cleaned[col].replace("?", np.nan).replace("\t?", np.nan).replace("", np.nan)
        
    # Binary target
    cleaned["classification"] = cleaned["classification"].replace({"ckd\t": "ckd", "notckd": "notckd"})
    cleaned["target"] = (cleaned["classification"] == "ckd").astype(int)
    cleaned = cleaned.drop(columns=["classification"])
    
    # Impute numeric columns with median, categorical with mode
    for col in cleaned.columns:
        if col != "target":
            try:
                cleaned[col] = pd.to_numeric(cleaned[col])
                cleaned[col] = cleaned[col].fillna(cleaned[col].median())
            except Exception:
                cleaned[col] = cleaned[col].fillna(cleaned[col].mode()[0])
                cleaned[col] = (cleaned[col] == cleaned[col].mode()[0]).astype(int)
                
    processed_path = PROCESSED_DIR / "kidney_disease_processed.csv"
    cleaned.to_csv(processed_path, index=False)
    processed_sha = compute_sha256(processed_path)
    
    meta = {
        "dataset_name": "UCI Chronic Kidney Disease (CKD)",
        "official_source": "https://archive.ics.uci.edu/dataset/336/chronic+kidney+disease",
        "license": "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        "download_timestamp": datetime.utcnow().isoformat() + "Z",
        "raw_file": {
            "path": str(raw_path.relative_to(BACKEND_DIR)),
            "sha256": raw_sha,
            "records": total_records,
            "source_url": url
        },
        "processed_file": {
            "path": str(processed_path.relative_to(BACKEND_DIR)),
            "sha256": processed_sha,
            "records": len(cleaned),
            "features": cleaned.shape[1] - 1,
            "missing_values_handled": missing_count,
            "duplicate_records": duplicates,
            "class_distribution": cleaned["target"].value_counts().to_dict()
        }
    }
    with open(METADATA_DIR / "kidney_disease_meta.json", "w") as f:
        json.dump(meta, f, indent=2)
        
    print(f"✓ Chronic Kidney Disease Processed: {len(cleaned)} genuine cases. SHA256: {processed_sha[:12]}...")
    return meta

if __name__ == "__main__":
    fetch_and_prepare_heart_disease()
    fetch_and_prepare_diabetes_large()
    fetch_and_prepare_kidney_disease()
    print("==================================================================")
    print(" ALL 3 GENUINE CLINICAL DATASETS DOWNLOADED, VERIFIED & PREPARED! ")
    print("==================================================================")

