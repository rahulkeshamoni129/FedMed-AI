import sys
import os
from pathlib import Path

# When Render runs from repo root without rootDir='backend', bridge directly to backend/run.py
repo_root = Path(__file__).resolve().parent
backend_dir = repo_root / "backend"
sys.path.insert(0, str(backend_dir))
os.chdir(str(backend_dir))

if __name__ == "__main__":
    import run
    run.uvicorn.run("app.main:app", host=os.environ.get("HOST", "0.0.0.0"), port=int(os.environ.get("PORT", 8000)), workers=1, log_level="info")
