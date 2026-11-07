from fastapi import APIRouter
from app.ml.benchmark_runner import get_research_benchmarks

router = APIRouter(prefix="/api/v1", tags=["Research Benchmarking"])

@router.get("/benchmarks")
def get_benchmarks():
    """
    Returns empirical research benchmarks comparing:
    Isolated local models vs. Centralized upper-bound vs. Federated learning model.
    """
    return get_research_benchmarks()

