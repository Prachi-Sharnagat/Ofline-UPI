"""
Central Banking Reconciliation & Settlement Server for Secure Offline UPI.
Handles batch synchronization, digital signature verification, double-spending detection,
conflict resolution, and authoritative ledger updates.
"""

import sqlite3
import json
import time
import os
from typing import Dict, Any, List, Tuple, Optional
from .crypto import verify_signature, hash_data
from .models import SyncBatch


class CentralLedgerServer:
    def __init__(self, db_path: str = "data/server_central_ledger.db"):
        self.db_path = db_path
        db_dir = os.path.dirname(db_path)
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)
        self._init_db()

    def get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode = WAL;")
        return conn

    def _init_db(self):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Authoritative Master Accounts
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS accounts (
                    upi_id TEXT PRIMARY KEY,
                    public_key TEXT NOT NULL,
                    online_balance REAL NOT NULL,
                    allocated_offline_credit REAL DEFAULT 0.0,
                    status TEXT DEFAULT 'ACTIVE',  -- 'ACTIVE', 'FROZEN_FRAUD_DETECTED'
                    dispute_count INTEGER DEFAULT 0
                );
            """)

            # Central Transaction Ledger
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS settled_transactions (
                    tx_id TEXT PRIMARY KEY,
                    payer_upi_id TEXT NOT NULL,
                    payee_upi_id TEXT NOT NULL,
                    amount REAL NOT NULL,
                    sequence_number INTEGER NOT NULL,
                    nonce TEXT UNIQUE NOT NULL,
                    signature TEXT NOT NULL,
                    status TEXT NOT NULL,       -- 'SETTLED', 'CONFLICT_DOUBLE_SPEND', 'REPLAY_REJECTED'
                    synced_at INTEGER NOT NULL,
                    raw_packet TEXT NOT NULL
                );
            """)

            # Sequence tracking per payer
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS payer_sequences (
                    payer_upi_id TEXT NOT NULL,
                    sequence_number INTEGER NOT NULL,
                    tx_id TEXT NOT NULL,
                    amount REAL NOT NULL,
                    payee_upi_id TEXT NOT NULL,
                    PRIMARY KEY (payer_upi_id, sequence_number)
                );
            """)

            conn.commit()

    def register_account(self, upi_id: str, public_key: str, initial_balance: float):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO accounts (upi_id, public_key, online_balance, allocated_offline_credit, status)
                VALUES (?, ?, ?, 0.0, 'ACTIVE')
            """, (upi_id, public_key, initial_balance))
            conn.commit()

    def get_account(self, upi_id: str) -> Optional[Dict[str, Any]]:
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM accounts WHERE upi_id = ?", (upi_id,))
            row = cursor.fetchone()
            return dict(row) if row else None

    def reconcile_batch(self, batch: SyncBatch) -> Dict[str, Any]:
        """
        Processes a synchronized batch from a device.
        Detects signature tampering, replay nonces, and concurrent double spending.
        """
        results = {
            "batch_id": batch.batch_id,
            "processed_count": 0,
            "settled_count": 0,
            "conflicts_detected": [],
            "replayed_detected": [],
            "settled_tx_ids": [],
            "status": "COMPLETED"
        }

        with self.get_connection() as conn:
            cursor = conn.cursor()

            for packet in batch.packets:
                tx_id = packet["tx_id"]
                payer_upi = packet["payer_upi_id"]
                payee_upi = packet["payee_upi_id"]
                amount = float(packet["amount"])
                seq = int(packet["sequence_number"])
                nonce = packet["nonce"]
                sig = packet["signature"]

                results["processed_count"] += 1

                # 1. Verify digital signature
                sig_valid = verify_signature(packet["payer_public_key"], packet, sig)
                if not sig_valid:
                    results["conflicts_detected"].append({
                        "tx_id": tx_id,
                        "type": "INVALID_SIGNATURE",
                        "message": f"Signature invalid on tx {tx_id}"
                    })
                    continue

                # 2. Check for Replay Attack on Server (Global Nonce check)
                cursor.execute("SELECT * FROM settled_transactions WHERE nonce = ?", (nonce,))
                existing_nonce = cursor.fetchone()
                if existing_nonce:
                    results["replayed_detected"].append({
                        "tx_id": tx_id,
                        "type": "REPLAY_ATTACK",
                        "existing_tx": existing_nonce["tx_id"]
                    })
                    continue

                # 3. CONCURRENT DOUBLE SPENDING DETECTION
                # Check if this payer already submitted another transaction with this EXACT SAME sequence number!
                cursor.execute("""
                    SELECT * FROM payer_sequences 
                    WHERE payer_upi_id = ? AND sequence_number = ?
                """, (payer_upi, seq))
                existing_seq = cursor.fetchone()

                if existing_seq and existing_seq["tx_id"] != tx_id:
                    # FORK DETECTED! Payer produced two diverging transactions with the same sequence!
                    conflict = {
                        "tx_id": tx_id,
                        "conflicting_tx_id": existing_seq["tx_id"],
                        "payer_upi": payer_upi,
                        "sequence_number": seq,
                        "type": "DOUBLE_SPENDING_FORK_DETECTED",
                        "details": f"Payer {payer_upi} attempted concurrent spend at sequence #{seq} to both {existing_seq['payee_upi_id']} and {payee_upi}!"
                    }
                    results["conflicts_detected"].append(conflict)

                    # Freeze malicious account and flag fraud
                    cursor.execute("""
                        UPDATE accounts 
                        SET status = 'FROZEN_FRAUD_DETECTED', dispute_count = dispute_count + 1 
                        WHERE upi_id = ?
                    """, (payer_upi,))

                    # Record transaction as CONFLICT_DOUBLE_SPEND
                    cursor.execute("""
                        INSERT OR REPLACE INTO settled_transactions 
                        (tx_id, payer_upi_id, payee_upi_id, amount, sequence_number, nonce, signature, status, synced_at, raw_packet)
                        VALUES (?, ?, ?, ?, ?, ?, ?, 'CONFLICT_DOUBLE_SPEND', ?, ?)
                    """, (tx_id, payer_upi, payee_upi, amount, seq, nonce, sig, int(time.time() * 1000), json.dumps(packet)))
                    
                    conn.commit()
                    continue

                # Check account balance on server
                cursor.execute("SELECT * FROM accounts WHERE upi_id = ?", (payer_upi,))
                payer_acc = cursor.fetchone()
                if payer_acc and payer_acc["online_balance"] < amount:
                    # Account overspent offline!
                    conflict = {
                        "tx_id": tx_id,
                        "payer_upi": payer_upi,
                        "type": "DOUBLE_SPENDING_EXCEEDED_BALANCE",
                        "details": f"Payer {payer_upi} spent ₹{amount} offline, exceeding authoritative balance ₹{payer_acc['online_balance']}!"
                    }
                    results["conflicts_detected"].append(conflict)
                    cursor.execute("""
                        UPDATE accounts 
                        SET status = 'FROZEN_FRAUD_DETECTED', dispute_count = dispute_count + 1 
                        WHERE upi_id = ?
                    """, (payer_upi,))
                    conn.commit()
                    continue

                # 4. Valid Transaction - Settle on Central Ledger!
                # Record sequence allocation
                cursor.execute("""
                    INSERT OR REPLACE INTO payer_sequences (payer_upi_id, sequence_number, tx_id, amount, payee_upi_id)
                    VALUES (?, ?, ?, ?, ?)
                """, (payer_upi, seq, tx_id, amount, payee_upi))

                # Debit payer
                cursor.execute("""
                    UPDATE accounts SET online_balance = online_balance - ? WHERE upi_id = ?
                """, (amount, payer_upi))

                # Credit payee (if payee account exists, otherwise create or credit)
                cursor.execute("SELECT * FROM accounts WHERE upi_id = ?", (payee_upi,))
                if cursor.fetchone():
                    cursor.execute("""
                        UPDATE accounts SET online_balance = online_balance + ? WHERE upi_id = ?
                    """, (amount, payee_upi))

                # Insert into settled transactions
                cursor.execute("""
                    INSERT INTO settled_transactions 
                    (tx_id, payer_upi_id, payee_upi_id, amount, sequence_number, nonce, signature, status, synced_at, raw_packet)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'SETTLED', ?, ?)
                """, (tx_id, payer_upi, payee_upi, amount, seq, nonce, sig, int(time.time() * 1000), json.dumps(packet)))

                results["settled_count"] += 1
                results["settled_tx_ids"].append(tx_id)

            conn.commit()

        return results
