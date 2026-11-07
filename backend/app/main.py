from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import asyncio

from app.api.predict import router as predict_router
from app.api.federation import router as federation_router
from app.api.benchmarks import router as benchmarks_router
from app.api.websockets import ws_manager
from app.fl.simulation import fl_manager
import os

cors_origins_env = os.environ.get("CORS_ORIGINS", "*")
allowed_origins = [o.strip() for o in cors_origins_env.split(",") if o.strip()] or ["*"]

app = FastAPI(
    title="FedMed AI — Enterprise Federated Healthcare Decision Platform",
    version="1.7.4",
    description="Privacy-Preserving SaMD Platform powered by Flower (FLWR), PyTorch Opacus DP-SGD, and TreeSHAP."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Sub-Routers
app.include_router(predict_router)
app.include_router(federation_router)
app.include_router(benchmarks_router)

@app.get("/")
def root():
    return {
        "service": "FedMed AI Clinical Backend",
        "flower_engine": "FLWR v1.42+ with Ray Virtual Client Support",
        "differential_privacy": "Rényi DP-SGD Active (Opacus 1.6+)",
        "status": "online",
        "version": "1.7.4"
    }

@app.websocket("/ws/telemetry")
async def websocket_telemetry(websocket: WebSocket):
    """
    Live real-time telemetry stream broadcasting training loss,
    node ping heartbeats, and parameter synchronization events.
    """
    await ws_manager.connect(websocket)
    try:
        while True:
            # Send periodic heartbeats & latest state
            await asyncio.sleep(3.0)
            status_data = {
                "round": fl_manager.current_round,
                "loss": fl_manager.convergence_history[-1]["globalLoss"],
                "auc": fl_manager.convergence_history[-1]["globalAuc"],
                "nodes": fl_manager.node_status,
                "timestamp": fl_manager.convergence_history[-1]["timestamp"]
            }
            await websocket.send_json({"type": "HEARTBEAT", "data": status_data})
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)

