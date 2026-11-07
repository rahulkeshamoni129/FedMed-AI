import sqlite3
import json
import torch
import threading
from pathlib import Path
from typing import Dict, Any, List, Optional
from datetime import datetime

from app.config import DATA_DIR, MODELS_DIR

DB_DIR = DATA_DIR / "database"
CHECKPOINTS_DIR = DATA_DIR / "checkpoints"

DB_DIR.mkdir(parents=True, exist_ok=True)
CHECKPOINTS_DIR.mkdir(parents=True, exist_ok=True)
MODELS_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = DB_DIR / "fedmed.db"

class FLStateStorage:
    """
    SQLite-backed relational and checkpoint persistence engine for FedMed AI.
    Saves and restores:
      - Current training round and total rounds
      - Global and per-node convergence metrics
      - Cryptographic state checksums
      - Training status and telemetry logs
      - PyTorch model state_dict weights
      - Append-only audit trail with SHA-256 hash chaining
    """
    def __init__(self, db_path: Path = DB_PATH):
        self.db_path = str(db_path)
        self._audit_lock = threading.Lock()
        self.init_db()

    def init_db(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # 1. Experiments table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS experiments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                experiment_name TEXT NOT NULL,
                model_architecture TEXT NOT NULL,
                dataset TEXT NOT NULL,
                differential_privacy_enabled INTEGER NOT NULL,
                dp_epsilon REAL NOT NULL,
                dp_delta REAL NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        
        # 2. Rounds table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS rounds (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                experiment_id INTEGER NOT NULL,
                round_number INTEGER NOT NULL,
                global_loss REAL NOT NULL,
                global_auc REAL NOT NULL,
                global_f1 REAL NOT NULL,
                hospital_a_loss REAL,
                hospital_b_loss REAL,
                hospital_c_loss REAL,
                weight_divergence REAL,
                payload_kb REAL,
                state_hash TEXT NOT NULL,
                checkpoint_path TEXT NOT NULL,
                active_nodes_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (experiment_id) REFERENCES experiments (id),
                UNIQUE(experiment_id, round_number)
            )
        """)
        
        # 3. Telemetry Logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS telemetry_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                log_id TEXT UNIQUE,
                timestamp TEXT NOT NULL,
                level TEXT NOT NULL,
                source TEXT NOT NULL,
                message TEXT NOT NULL
            )
        """)

        # 4. Append-Only System Audit Trail (Events) with Cryptographic Hash Chaining
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS audit_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                entity_id TEXT,
                model_version TEXT,
                state_hash TEXT,
                details_json TEXT,
                timestamp TEXT NOT NULL,
                prev_event_hash TEXT,
                event_hash TEXT
            )
        """)
        
        # Check if hash chaining columns exist (for backwards compatibility migration)
        cursor.execute("PRAGMA table_info(audit_events)")
        existing_cols = [row[1] for row in cursor.fetchall()]
        if "prev_event_hash" not in existing_cols:
            cursor.execute("ALTER TABLE audit_events ADD COLUMN prev_event_hash TEXT")
        if "event_hash" not in existing_cols:
            cursor.execute("ALTER TABLE audit_events ADD COLUMN event_hash TEXT")
        
        conn.commit()
        conn.close()

    def record_audit_event(
        self,
        event_type: str,
        entity_id: Optional[str] = None,
        model_version: Optional[str] = None,
        state_hash: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None
    ):
        """
        Records an append-only application event into audit_events table
        with cryptographic SHA-256 hash chaining to ensure tamper-evident sequencing.
        Thread-safe to prevent race conditions during concurrent API requests.
        """
        import hashlib
        with self._audit_lock:
            try:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                
                # Fetch previous event's hash to form the chain
                cursor.execute("SELECT event_hash FROM audit_events ORDER BY id DESC LIMIT 1")
                last_row = cursor.fetchone()
                prev_hash = last_row[0] if (last_row and last_row[0]) else "GENESIS_ROOT_HASH_0000000000000000"
                
                ts = datetime.now().isoformat()
                details_str = json.dumps(details or {}, sort_keys=True)
                
                # Compute current event block hash
                block_data = f"{prev_hash}|{event_type}|{entity_id or ''}|{model_version or ''}|{state_hash or ''}|{details_str}|{ts}"
                current_event_hash = "sha256-" + hashlib.sha256(block_data.encode("utf-8")).hexdigest()[:24]

                cursor.execute("""
                    INSERT INTO audit_events (event_type, entity_id, model_version, state_hash, details_json, timestamp, prev_event_hash, event_hash)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    event_type,
                    entity_id,
                    model_version,
                    state_hash,
                    details_str,
                    ts,
                    prev_hash,
                    current_event_hash
                ))
                conn.commit()
                conn.close()
            except Exception as e:
                print(f"Audit log write failed: {e}")

    def verify_hash_chain_integrity(self) -> Dict[str, Any]:
        """
        Validates the complete SHA-256 hash chain from genesis root to the latest event.
        Returns:
          - is_valid: True if intact, False if broken
          - total_events: Count of events examined
          - broken_event_id: First corrupted event ID if tampering detected
          - broken_reason: Explanation of link breakage
          - verified_root: Genesis root hash
          - latest_event_hash: Tip of the verified hash chain
        """
        import hashlib
        with self._audit_lock:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            cursor.execute("""
                SELECT id, event_type, entity_id, model_version, state_hash, details_json, timestamp, prev_event_hash, event_hash
                FROM audit_events
                ORDER BY id ASC
            """)
            rows = cursor.fetchall()
            conn.close()

            if not rows:
                return {
                    "is_valid": True,
                    "status": "Verified",
                    "total_events": 0,
                    "broken_event_id": None,
                    "broken_reason": None,
                    "latest_event_hash": None,
                    "message": "Audit trail is empty (no events recorded)."
                }

            expected_prev = "GENESIS_ROOT_HASH_0000000000000000"
            for r in rows:
                ev_id, ev_type, ent_id, m_ver, st_hash, det_json, ts, p_h, e_h = r
                ent_str = ent_id if ent_id is not None else ""
                m_str = m_ver if m_ver is not None else ""
                st_str = st_hash if st_hash is not None else ""
                
                # Check link to previous hash
                if p_h != expected_prev:
                    return {
                        "is_valid": False,
                        "status": "Verification Failed",
                        "total_events": len(rows),
                        "broken_event_id": ev_id,
                        "broken_reason": f"Previous hash mismatch at Event #{ev_id}. Expected {expected_prev}, found {p_h}. Chain discontinuity detected.",
                        "latest_event_hash": e_h
                    }
                
                # Check current hash computation
                block_data = f"{p_h}|{ev_type}|{ent_str}|{m_str}|{st_str}|{det_json}|{ts}"
                recomputed = "sha256-" + hashlib.sha256(block_data.encode("utf-8")).hexdigest()[:24]
                if e_h != recomputed:
                    return {
                        "is_valid": False,
                        "status": "Verification Failed",
                        "total_events": len(rows),
                        "broken_event_id": ev_id,
                        "broken_reason": f"Hash integrity failure at Event #{ev_id}. Block contents do not match recorded signature ({e_h} vs recomputed {recomputed}). Tampering detected.",
                        "latest_event_hash": e_h
                    }
                
                expected_prev = e_h

            return {
                "is_valid": True,
                "status": "Verified",
                "total_events": len(rows),
                "broken_event_id": None,
                "broken_reason": None,
                "latest_event_hash": rows[-1][8],
                "message": f"Cryptographic SHA-256 hash chain verified across all {len(rows)} sequential events."
            }

    def get_audit_trail(self, limit: int = 100) -> List[Dict[str, Any]]:
        """
        Retrieves the append-only audit trail in reverse chronological order.
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, event_type, entity_id, model_version, state_hash, details_json, timestamp, prev_event_hash, event_hash
            FROM audit_events
            ORDER BY id DESC
            LIMIT ?
        """, (limit,))
        rows = cursor.fetchall()
        conn.close()
        events = []
        for r in rows:
            events.append({
                "id": r[0],
                "event_type": r[1],
                "entity_id": r[2],
                "model_version": r[3],
                "state_hash": r[4],
                "details": json.loads(r[5]) if r[5] else {},
                "timestamp": r[6],
                "prev_event_hash": r[7] if len(r) > 7 else None,
                "event_hash": r[8] if len(r) > 8 else None
            })
        return events


    def get_or_create_active_experiment(self, name: str = "FedMed-Primary-Consensus") -> int:
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM experiments WHERE experiment_name = ? AND status = 'active' ORDER BY id DESC LIMIT 1", (name,))
        row = cursor.fetchone()
        if row:
            exp_id = row[0]
        else:
            now_iso = datetime.now().isoformat()
            cursor.execute("""
                INSERT INTO experiments (experiment_name, model_architecture, dataset, differential_privacy_enabled, dp_epsilon, dp_delta, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (name, "HeartDiseaseNet (PyTorch MLP)", "UCI Multi-Center Heart Disease", 1, 1.20, 1e-5, "active", now_iso))
            conn.commit()
            exp_id = cursor.lastrowid
        conn.close()
        return exp_id

    def save_round_state(
        self,
        exp_id: int,
        round_number: int,
        round_metrics: Dict[str, Any],
        state_dict: Dict[str, torch.Tensor],
        state_hash: str,
        active_nodes: Dict[str, str]
    ) -> str:
        """
        Saves weights checkpoint to disk and records round telemetry into SQLite.
        """
        checkpoint_filename = f"round_{round_number}.pt"
        checkpoint_path = CHECKPOINTS_DIR / checkpoint_filename
        global_model_path = MODELS_DIR / "global_model.pt"

        # Save PyTorch checkpoints
        torch.save({
            "round": round_number,
            "state_dict": state_dict,
            "state_hash": state_hash,
            "metrics": round_metrics,
            "saved_at": datetime.now().isoformat()
        }, checkpoint_path)
        
        # Also maintain latest global_model.pt
        torch.save(state_dict, global_model_path)

        # Record in SQLite
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("""
            INSERT OR REPLACE INTO rounds (
                experiment_id, round_number, global_loss, global_auc, global_f1,
                hospital_a_loss, hospital_b_loss, hospital_c_loss,
                weight_divergence, payload_kb, state_hash, checkpoint_path,
                active_nodes_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            exp_id,
            round_number,
            float(round_metrics.get("globalLoss", 0.0)),
            float(round_metrics.get("globalAuc", 0.0)),
            float(round_metrics.get("globalF1", 0.0)),
            float(round_metrics.get("hospitalALoss", 0.0)),
            float(round_metrics.get("hospitalBLoss", 0.0)),
            float(round_metrics.get("hospitalCLoss", 0.0)),
            float(round_metrics.get("weightDivergence", 0.0)),
            float(round_metrics.get("payloadKB", 142.0)),
            state_hash,
            str(checkpoint_path),
            json.dumps(active_nodes),
            round_metrics.get("timestamp", datetime.now().strftime("%H:%M:%S"))
        ))
        conn.commit()
        conn.close()
        return str(checkpoint_path)

    def load_latest_state(self, exp_id: int) -> Optional[Dict[str, Any]]:
        """
        Loads the latest valid training round, convergence history, and PyTorch weights.
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Load all completed rounds in order
        cursor.execute("""
            SELECT round_number, global_loss, global_auc, global_f1,
                   hospital_a_loss, hospital_b_loss, hospital_c_loss,
                   weight_divergence, payload_kb, state_hash, checkpoint_path,
                   created_at
            FROM rounds
            WHERE experiment_id = ?
            ORDER BY round_number ASC
        """, (exp_id,))
        rows = cursor.fetchall()
        conn.close()

        if not rows:
            return None

        history = []
        latest_checkpoint_path = None
        latest_round = 0

        for r in rows:
            round_num = r[0]
            latest_round = round_num
            latest_checkpoint_path = r[10]
            history.append({
                "round": round_num,
                "globalLoss": round(r[1], 3),
                "globalAuc": round(r[2], 3),
                "globalF1": round(r[3], 3),
                "hospitalALoss": round(r[4], 3),
                "hospitalBLoss": round(r[5], 3),
                "hospitalCLoss": round(r[6], 3),
                "weightDivergence": round(r[7], 3),
                "payloadKB": round(r[8], 1),
                "timestamp": r[11]
            })

        # Load PyTorch weights from checkpoint
        weights = None
        if latest_checkpoint_path and Path(latest_checkpoint_path).exists():
            try:
                ckpt = torch.load(latest_checkpoint_path, map_location="cpu")
                weights = ckpt.get("state_dict")
            except Exception as e:
                print(f"Warning: Failed to load checkpoint {latest_checkpoint_path}: {e}")

        return {
            "round": latest_round,
            "convergence_history": history,
            "weights": weights,
            "checkpoint_path": latest_checkpoint_path
        }

    def reset_experiment(self, exp_id: int):
        """Resets rounds for given experiment."""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM rounds WHERE experiment_id = ?", (exp_id,))
        conn.commit()
        conn.close()

