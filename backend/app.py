"""
Backend Server - Python / FastAPI implementation.
Provides identical REST API endpoints to server.js for systems where Node is not in PATH.
"""

import os
import sys
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

# Link to sync_engine
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from sync_engine.reconciliation.reconciler import SyncReconciler
from offline_engine.models import SyncBatch

app = FastAPI(title="Offline UPI Central Banking Backend")
reconciler = SyncReconciler("data/central_ledger.db")


class RegisterAccountDTO(BaseModel):
    upiId: str
    publicKey: str
    onlineBalance: float = 1000.0


@app.get("/health")
def health():
    return {"status": "HEALTHY", "engine": "Offline UPI Central Backend"}


@app.post("/api/accounts/register")
def register_account(dto: RegisterAccountDTO):
    reconciler.register_account(dto.upiId, dto.publicKey, dto.onlineBalance)
    return reconciler.get_account(dto.upiId)


@app.get("/api/accounts/{upi_id}")
def get_account(upi_id: str):
    acc = reconciler.get_account(upi_id)
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
    return acc


@app.post("/api/sync/reconcile")
def reconcile_batch(payload: Dict[str, Any]):
    batch = SyncBatch(
        device_id=payload.get("deviceId", ""),
        upi_id=payload.get("upiId", ""),
        batch_id=payload.get("batchId", ""),
        packets=payload.get("packets", []),
        receipts=payload.get("receipts", []),
        batch_signature=payload.get("batchSignature", "")
    )
    result = reconciler.reconcile_batch(batch)
    return {"success": True, "result": result}
