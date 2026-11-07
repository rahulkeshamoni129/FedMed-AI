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
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=False)

