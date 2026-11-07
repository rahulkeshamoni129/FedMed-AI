from pydantic import BaseModel, Field
from typing import Dict, Any, List, Optional, Tuple

class PatientFeatures(BaseModel):
    age: int = Field(..., ge=18, le=100, description="Age in years")
    sex: int = Field(..., ge=0, le=1, description="Biological sex (1=Male, 0=Female)")
    cp: int = Field(..., ge=0, le=3, description="Chest pain type (0-3)")
    trestbps: int = Field(..., ge=70, le=240, description="Resting blood pressure (mmHg)")
    chol: int = Field(..., ge=100, le=600, description="Serum cholesterol (mg/dl)")
    fbs: int = Field(..., ge=0, le=1, description="Fasting blood sugar > 120 mg/dl")
    restecg: int = Field(..., ge=0, le=2, description="Resting ECG results (0-2)")
    thalach: int = Field(..., ge=60, le=220, description="Maximum heart rate achieved (bpm)")
    exang: int = Field(..., ge=0, le=1, description="Exercise induced angina")
    oldpeak: float = Field(..., ge=0.0, le=7.0, description="ST depression induced by exercise (mm)")
    slope: int = Field(..., ge=0, le=2, description="Slope of the peak exercise ST segment")
    ca: int = Field(..., ge=0, le=3, description="Number of major vessels (0-3) colored by flourosopy")
    thal: int = Field(..., ge=1, le=3, description="Thallium stress test result (1-3)")

class PredictRequest(BaseModel):
    patient_id: str = Field(default="PT-DEFAULT")
    features: PatientFeatures
    federated_checkpoint: Optional[str] = None

class CounterfactualRequest(BaseModel):
    patient_id: str
    features: PatientFeatures
    target_probability: Optional[float] = 0.49

class ShapAttribution(BaseModel):
    feature: str
    label: str
    value: Any
    shapValue: float
    direction: str
    clinicalMeaning: str

class PredictionResponse(BaseModel):
    status: str
    code: int
    data: Dict[str, Any]

class UCICohortPatientItem(BaseModel):
    record_id: str
    dataset_index: int
    institution: str
    actual_target: int
    actual_diagnosis: str
    features: PatientFeatures

class UCICohortListResponse(BaseModel):
    status: str
    code: int
    total_records: int
    limit: int
    offset: int
    institution_counts: Dict[str, int]
    patients: List[UCICohortPatientItem]

