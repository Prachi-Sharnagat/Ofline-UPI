"""
Offline Engine - Unified Device Subsystem.
Coordinates Bluetooth Communication, Cryptography, and Local Storage into a secure offline wallet.
"""

import time
import uuid
import json
from typing import Optional, Dict, Any, Tuple
from .crypto.crypto_service import (
    generate_keypair,
    sign_payload,
    verify_signature,
    generate_nonce,
    hash_data
)
from .models import TransactionPacket, TransactionReceipt, SyncBatch
from .storage.local_storage import LocalStorageEngine
from .bluetooth.ble_channel import BluetoothChannel


class OfflineDevice:
    def __init__(
        self,
        upi_id: str,
        device_id: str,
        db_path: str,
        initial_balance: float = 1000.0,
        spending_limit: float = 2000.0
    ):
        self.upi_id = upi_id
        self.device_id = device_id
        self.db_path = db_path
        self.storage = LocalStorageEngine(db_path)
        
        # Cryptographic keypair
        self.private_key, self.public_key = generate_keypair()
        
        # Local Storage initialization
        self.storage.init_wallet(
            upi_id=self.upi_id,
            device_id=self.device_id,
            public_key=self.public_key,
            initial_balance=initial_balance,
            spending_limit=spending_limit
        )

    @property
    def balance(self) -> float:
        w = self.storage.get_wallet(self.upi_id)
        return w["balance"] if w else 0.0

    @property
    def current_sequence(self) -> int:
        w = self.storage.get_wallet(self.upi_id)
        return w["current_sequence"] if w else 0

    def create_payment(
        self,
        payee_upi_id: str,
        payee_device_id: str,
        amount: float,
        override_nonce: Optional[str] = None,
        override_sequence: Optional[int] = None,
        override_idempotency_key: Optional[str] = None
    ) -> TransactionPacket:
        """Constructs and digitally signs an offline payment packet using Ed25519."""
        wallet = self.storage.get_wallet(self.upi_id)
        if not wallet:
            raise ValueError("Wallet not initialized")
        
        if wallet["balance"] < amount:
            raise ValueError(f"Insufficient funds: Balance is ₹{wallet['balance']}, needed ₹{amount}")

        seq = override_sequence if override_sequence is not None else (wallet["current_sequence"] + 1)
        nonce = override_nonce if override_nonce is not None else generate_nonce(16)
        tx_id = f"TXN-{uuid.uuid4().hex[:12].upper()}"
        idem_key = override_idempotency_key or f"IDEM-{self.upi_id}-{seq}-{nonce[:8]}"

        packet = TransactionPacket(
            tx_id=tx_id,
            payer_upi_id=self.upi_id,
            payer_device_id=self.device_id,
            payer_public_key=self.public_key,
            payee_upi_id=payee_upi_id,
            payee_device_id=payee_device_id,
            amount=float(amount),
            timestamp=int(time.time() * 1000),
            expires_at=int(time.time() * 1000) + 300_000,
            nonce=nonce,
            sequence_number=seq,
            prev_tx_hash=wallet["last_tx_hash"],
            idempotency_key=idem_key
        )

        packet_dict = packet.to_dict()
        packet.signature = sign_payload(self.private_key, packet_dict)
        return packet

    def create_retry_packet(self, packet: TransactionPacket) -> TransactionPacket:
        """Generates an idempotent retry packet for unacknowledged BLE transmissions."""
        retry_packet = TransactionPacket.from_dict(packet.to_dict())
        retry_packet.is_retry = True
        packet_dict = retry_packet.to_dict()
        retry_packet.signature = sign_payload(self.private_key, packet_dict)
        return retry_packet

    def receive_payment(self, packet: TransactionPacket) -> TransactionReceipt:
        """
        Validates incoming offline payment packet against cryptographic integrity,
        replay attacks, and idempotency duplicates.
        """
        packet_dict = packet.to_dict()

        # 1. Cryptographic Signature Verification
        if not verify_signature(packet.payer_public_key, packet_dict, packet.signature):
            return TransactionReceipt(
                tx_id=packet.tx_id,
                status="TAMPER_DETECTED",
                payer_upi_id=packet.payer_upi_id,
                payee_upi_id=packet.payee_upi_id,
                amount=packet.amount,
                sequence_number=packet.sequence_number,
                idempotency_key=packet.idempotency_key,
                error_message="CRYPTOGRAPHIC INTEGRITY FAILURE: Modified amount or payload does not match digital signature!"
            )

        # 2. Replay Attack vs Duplicate Idempotency Check
        if self.storage.has_nonce(packet.nonce):
            if packet.is_retry:
                cached_receipt = self.storage.get_idempotent_receipt(packet.idempotency_key)
                return TransactionReceipt(
                    tx_id=cached_receipt["tx_id"] if cached_receipt else packet.tx_id,
                    status="DUPLICATE_IDEMPOTENT_IGNORED",
                    payer_upi_id=packet.payer_upi_id,
                    payee_upi_id=packet.payee_upi_id,
                    amount=packet.amount,
                    sequence_number=packet.sequence_number,
                    idempotency_key=packet.idempotency_key,
                    error_message="Duplicate request recognized via idempotency key: Returned cached receipt without second deduction."
                )
            else:
                return TransactionReceipt(
                    tx_id=packet.tx_id,
                    status="REPLAY_ATTACK_REJECTED",
                    payer_upi_id=packet.payer_upi_id,
                    payee_upi_id=packet.payee_upi_id,
                    amount=packet.amount,
                    sequence_number=packet.sequence_number,
                    idempotency_key=packet.idempotency_key,
                    error_message=f"REPLAY ATTACK BLOCKED: Nonce '{packet.nonce}' has already been processed and cannot be reused!"
                )

        # 3. Expiration Check
        if int(time.time() * 1000) > packet.expires_at:
            return TransactionReceipt(
                tx_id=packet.tx_id,
                status="EXPIRED_PACKET",
                payer_upi_id=packet.payer_upi_id,
                payee_upi_id=packet.payee_upi_id,
                amount=packet.amount,
                sequence_number=packet.sequence_number,
                idempotency_key=packet.idempotency_key,
                error_message="Payment packet has expired."
            )

        # 4. Generate Payee Counter-Signature ACK
        ack_payload = {
            "tx_id": packet.tx_id,
            "payee_upi_id": self.upi_id,
            "payer_upi_id": packet.payer_upi_id,
            "amount": packet.amount,
            "status": "SUCCESS"
        }
        ack_sig = sign_payload(self.private_key, ack_payload)

        receipt = TransactionReceipt(
            tx_id=packet.tx_id,
            status="SUCCESS",
            payer_upi_id=packet.payer_upi_id,
            payee_upi_id=self.upi_id,
            amount=packet.amount,
            sequence_number=packet.sequence_number,
            idempotency_key=packet.idempotency_key,
            payee_ack_signature=ack_sig
        )

        # 5. Atomic Credit with WAL logging
        self.storage.record_incoming_payment(
            packet=packet_dict,
            receipt=receipt.to_dict(),
            credit_amount=packet.amount
        )

        return receipt

    def finalize_outgoing_payment(self, packet: TransactionPacket, receipt: TransactionReceipt):
        if receipt.status == "SUCCESS":
            self.storage.record_outgoing_payment(
                packet=packet.to_dict(),
                receipt=receipt.to_dict()
            )

    def export_sync_batch(self) -> SyncBatch:
        unsynced = self.storage.get_unsynced_transactions()
        batch = SyncBatch(
            device_id=self.device_id,
            upi_id=self.upi_id,
            batch_id=f"BATCH-{uuid.uuid4().hex[:8].upper()}",
            packets=[json.loads(t["packet_json"]) for t in unsynced],
            receipts=[json.loads(t["receipt_json"]) for t in unsynced if t["receipt_json"]]
        )
        batch_dict = batch.to_dict()
        batch.batch_signature = sign_payload(self.private_key, batch_dict)
        return batch
