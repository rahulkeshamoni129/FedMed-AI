import uvicorn
import os
import sys

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    print("==================================================================")
    print(" FedMed AI — Enterprise Federated Healthcare Decision Platform    ")
    print(" Flower FLWR v1.7+ | PyTorch Opacus DP-SGD | SHAP XAI | FastAPI  ")
    print("==================================================================")
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", 8000))
    print(f"Starting server on {host}:{port} (1 worker)...")
    uvicorn.run("app.main:app", host=host, port=port, reload=False, workers=1)

