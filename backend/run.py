import uvicorn
import os
import sys

# Ensure immediate unbuffered console logging for cloud providers (Render, Railway, Fly.io)
os.environ["PYTHONUNBUFFERED"] = "1"

# Ensure backend root is on sys.path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

if __name__ == "__main__":
    print("==================================================================", flush=True)
    print(" FedMed AI — Enterprise Federated Healthcare Decision Platform    ", flush=True)
    print(" Flower FLWR v1.7+ | PyTorch Opacus DP-SGD | SHAP XAI | FastAPI  ", flush=True)
    print("==================================================================", flush=True)
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", 8000))
    print(f"Starting server on {host}:{port} (1 worker)...", flush=True)
    
    # Use log_level="info" and single worker for federated simulation thread safety
    uvicorn.run("app.main:app", host=host, port=port, reload=False, workers=1, log_level="info")


