"""
Data models and schemas for Secure Offline UPI transactions.
"""

from dataclasses import dataclass, field, asdict
from typing import Optional, Dict, Any, List
import time
import uuid
from .crypto import hash_data


@dataclass
class TransactionPacket:
    tx_id: str
    payer_upi_id: str
    payer_device_id: str
    payer_public_key: str
    payee_upi_id: str
    payee_device_id: str
    amount: float
    currency: str = "INR"
    timestamp: int = field(default_factory=lambda: int(time.time() * 1000))
    expires_at: int = field(default_factory=lambda: int(time.time() * 1000) + 300_000)  # 5 min validity
    nonce: str = ""
    sequence_number: int = 1
    prev_tx_hash: str = "0" * 64
    idempotency_key: str = ""
    is_retry: bool = False
    signature: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "TransactionPacket":
        return cls(**data)

    def calculate_hash(self) -> str:
        payload = {k: v for k, v in self.to_dict().items() if k != "signature"}
        return hash_data(payload)


@dataclass
class TransactionReceipt:
    tx_id: str
    status: str  # SUCCESS, REPLAY_ATTACK, TAMPER_DETECTED, DUPLICATE, FAILED
    payer_upi_id: str
    payee_upi_id: str
    amount: float
    sequence_number: int
    timestamp: int = field(default_factory=lambda: int(time.time() * 1000))
    idempotency_key: str = ""
    payee_ack_signature: str = ""
    error_message: str = ""
    synced_with_server: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "TransactionReceipt":
        return cls(**data)


@dataclass
class SyncBatch:
    device_id: str
    upi_id: str
    batch_id: str = field(default_factory=lambda: str(uuid.uuid4()))
    packets: List[Dict[str, Any]] = field(default_factory=list)
    receipts: List[Dict[str, Any]] = field(default_factory=list)
    timestamp: int = field(default_factory=lambda: int(time.time() * 1000))
    batch_signature: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
