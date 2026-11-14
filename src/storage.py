"""
Secure local storage engine with Write-Ahead Logging (WAL) and atomic transactions.
Protects offline UPI records against crashes, power failures, and silent corruption.
"""

import sqlite3
import json
import time
import os
import hashlib
from typing import Optional, Dict, Any, List, Tuple


class StorageEngine:
    def __init__(self, db_path: str):
        self.db_path = db_path
        # Ensure directory exists
        db_dir = os.path.dirname(db_path)
        if db_dir and not os.path.exists(db_dir):
            os.makedirs(db_dir, exist_ok=True)
            
        self._init_db()

    def get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        conn.row_factory = sqlite3.Row
        # Enable Write-Ahead Logging for crash resilience and concurrency
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("PRAGMA synchronous = NORMAL;")
        return conn

    def _init_db(self):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Wallet State table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS wallet (
                    upi_id TEXT PRIMARY KEY,
                    device_id TEXT NOT NULL,
                    public_key TEXT NOT NULL,
                    balance REAL NOT NULL,
                    offline_spending_limit REAL NOT NULL,
                    spent_in_cycle REAL NOT NULL,
                    current_sequence INTEGER NOT NULL,
                    last_tx_hash TEXT NOT NULL,
                    status TEXT NOT NULL,
                    state_checksum TEXT NOT NULL
                );
            """)

            # Transactions table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS transactions (
                    tx_id TEXT PRIMARY KEY,
                    direction TEXT NOT NULL,  -- 'OUTGOING' or 'INCOMING'
                    peer_upi_id TEXT NOT NULL,
                    amount REAL NOT NULL,
                    sequence_number INTEGER NOT NULL,
                    nonce TEXT NOT NULL,
                    idempotency_key TEXT NOT NULL,
                    packet_json TEXT NOT NULL,
                    receipt_json TEXT,
                    status TEXT NOT NULL,      -- 'SUCCESS', 'PENDING', 'FAILED', 'TAMPERED'
                    synced INTEGER DEFAULT 0,  -- 0 = pending sync, 1 = synced
                    timestamp INTEGER NOT NULL,
                    record_checksum TEXT NOT NULL
                );
            """)

            # Processed Nonces table (Fast O(1) Replay Attack Protection)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS processed_nonces (
                    nonce TEXT PRIMARY KEY,
                    tx_id TEXT NOT NULL,
                    payer_upi_id TEXT NOT NULL,
                    timestamp INTEGER NOT NULL
                );
            """)

            # Idempotency Records table (Duplicate Request deduplication)
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS idempotency_records (
                    idempotency_key TEXT PRIMARY KEY,
                    tx_id TEXT NOT NULL,
                    receipt_json TEXT NOT NULL,
                    timestamp INTEGER NOT NULL
                );
            """)

            # WAL Journal for Crash & Network Failure Recovery
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS wal_journal (
                    entry_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    tx_id TEXT NOT NULL,
                    stage TEXT NOT NULL,       -- 'PREPARED', 'COMMITTED', 'ABORTED'
                    snapshot_json TEXT NOT NULL,
                    checksum TEXT NOT NULL,
                    timestamp INTEGER NOT NULL
                );
            """)

            conn.commit()

        # Run crash recovery check
        self.recover_crashes()

    def _compute_checksum(self, data: str) -> str:
        return hashlib.sha256(data.encode('utf-8')).hexdigest()

    def recover_crashes(self):
        """
        Scans WAL journal for incomplete transactions (e.g. abrupt power drop or network disconnect).
        Rolls back uncommitted PREPARED operations to guarantee atomic state integrity.
        """
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM wal_journal WHERE stage = 'PREPARED'")
            uncommitted = cursor.fetchall()
            
            for entry in uncommitted:
                tx_id = entry["tx_id"]
                snapshot = json.loads(entry["snapshot_json"])
                # Rollback wallet balance and sequence
                if "wallet" in snapshot:
                    w = snapshot["wallet"]
                    chk = self._compute_checksum(f"{w['balance']}:{w['current_sequence']}:{w['last_tx_hash']}")
                    cursor.execute("""
                        UPDATE wallet 
                        SET balance = ?, spent_in_cycle = ?, current_sequence = ?, last_tx_hash = ?, state_checksum = ?
                        WHERE upi_id = ?
                    """, (w["balance"], w["spent_in_cycle"], w["current_sequence"], w["last_tx_hash"], chk, w["upi_id"]))
                
                # Mark transaction as ABORTED_CRASH_RECOVERED
                cursor.execute("""
                    UPDATE transactions SET status = 'ABORTED_CRASH_RECOVERED' WHERE tx_id = ?
                """, (tx_id,))
                
                # Mark journal entry aborted
                cursor.execute("UPDATE wal_journal SET stage = 'ABORTED' WHERE entry_id = ?", (entry["entry_id"],))

            conn.commit()

    def init_wallet(self, upi_id: str, device_id: str, public_key: str, initial_balance: float, spending_limit: float = 2000.0):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM wallet WHERE upi_id = ?", (upi_id,))
            if not cursor.fetchone():
                init_hash = "0" * 64
                chk = self._compute_checksum(f"{initial_balance}:0:{init_hash}")
                cursor.execute("""
                    INSERT INTO wallet 
                    (upi_id, device_id, public_key, balance, offline_spending_limit, spent_in_cycle, current_sequence, last_tx_hash, status, state_checksum)
                    VALUES (?, ?, ?, ?, ?, 0.0, 0, ?, 'ACTIVE', ?)
                """, (upi_id, device_id, public_key, initial_balance, spending_limit, init_hash, chk))
                conn.commit()

    def get_wallet(self, upi_id: str) -> Optional[Dict[str, Any]]:
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM wallet WHERE upi_id = ?", (upi_id,))
            row = cursor.fetchone()
            if not row:
                return None
            
            data = dict(row)
            # Verify internal integrity checksum
            expected_chk = self._compute_checksum(f"{data['balance']}:{data['current_sequence']}:{data['last_tx_hash']}")
            if expected_chk != data["state_checksum"]:
                raise RuntimeError(f"FATAL: Wallet state checksum mismatch! Silent corruption detected on {upi_id}!")
            return data

    def has_nonce(self, nonce: str) -> bool:
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT 1 FROM processed_nonces WHERE nonce = ?", (nonce,))
            return cursor.fetchone() is not None

    def get_idempotent_receipt(self, idempotency_key: str) -> Optional[Dict[str, Any]]:
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT receipt_json FROM idempotency_records WHERE idempotency_key = ?", (idempotency_key,))
            row = cursor.fetchone()
            if row:
                return json.loads(row["receipt_json"])
            return None

    def record_incoming_payment(
        self,
        packet: Dict[str, Any],
        receipt: Dict[str, Any],
        credit_amount: float
    ) -> bool:
        """
        Atomically records incoming payment, credits wallet balance, records nonce,
        and saves idempotency record inside a single ACID transaction with WAL logging.
        """
        with self.get_connection() as conn:
            cursor = conn.cursor()
            tx_id = packet["tx_id"]
            payee_upi = packet["payee_upi_id"]
            nonce = packet["nonce"]
            idem_key = packet["idempotency_key"]
            
            # Step 1: Write-Ahead Journaling (PREPARED)
            w_row = cursor.execute("SELECT * FROM wallet WHERE upi_id = ?", (payee_upi,)).fetchone()
            if not w_row:
                raise ValueError(f"Payee wallet {payee_upi} not found")
            
            snapshot = {
                "wallet": dict(w_row),
                "action": "CREDIT",
                "amount": credit_amount
            }
            snap_str = json.dumps(snapshot)
            chk = self._compute_checksum(snap_str)
            cursor.execute("""
                INSERT INTO wal_journal (tx_id, stage, snapshot_json, checksum, timestamp)
                VALUES (?, 'PREPARED', ?, ?, ?)
            """, (tx_id, snap_str, chk, int(time.time() * 1000)))
            entry_id = cursor.lastrowid

            # Step 2: Update Wallet Balance
            new_bal = w_row["balance"] + credit_amount
            new_chk = self._compute_checksum(f"{new_bal}:{w_row['current_sequence']}:{w_row['last_tx_hash']}")
            cursor.execute("""
                UPDATE wallet 
                SET balance = ?, state_checksum = ? 
                WHERE upi_id = ?
            """, (new_bal, new_chk, payee_upi))

            # Step 3: Record Nonce
            cursor.execute("""
                INSERT INTO processed_nonces (nonce, tx_id, payer_upi_id, timestamp)
                VALUES (?, ?, ?, ?)
            """, (nonce, tx_id, packet["payer_upi_id"], int(time.time() * 1000)))

            # Step 4: Record Transaction
            packet_str = json.dumps(packet)
            receipt_str = json.dumps(receipt)
            rec_chk = self._compute_checksum(packet_str + receipt_str)
            cursor.execute("""
                INSERT INTO transactions 
                (tx_id, direction, peer_upi_id, amount, sequence_number, nonce, idempotency_key, packet_json, receipt_json, status, synced, timestamp, record_checksum)
                VALUES (?, 'INCOMING', ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
            """, (tx_id, packet["payer_upi_id"], credit_amount, packet["sequence_number"], nonce, idem_key, packet_str, receipt_str, receipt["status"], packet["timestamp"], rec_chk))

            # Step 5: Save Idempotency Record
            cursor.execute("""
                INSERT INTO idempotency_records (idempotency_key, tx_id, receipt_json, timestamp)
                VALUES (?, ?, ?, ?)
            """, (idem_key, tx_id, receipt_str, int(time.time() * 1000)))

            # Step 6: Mark Journal COMMITTED
            cursor.execute("UPDATE wal_journal SET stage = 'COMMITTED' WHERE entry_id = ?", (entry_id,))
            
            conn.commit()
            return True

    def record_outgoing_payment(
        self,
        packet: Dict[str, Any],
        receipt: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        Atomically records outgoing payment, debits wallet balance, increments sequence,
        updates hash chain, and logs to WAL journal.
        """
        with self.get_connection() as conn:
            cursor = conn.cursor()
            tx_id = packet["tx_id"]
            payer_upi = packet["payer_upi_id"]
            amount = packet["amount"]
            
            w_row = cursor.execute("SELECT * FROM wallet WHERE upi_id = ?", (payer_upi,)).fetchone()
            if not w_row:
                raise ValueError(f"Payer wallet {payer_upi} not found")

            # Check balance & limit
            if w_row["balance"] < amount:
                raise ValueError("Insufficient offline balance")
            if (w_row["spent_in_cycle"] + amount) > w_row["offline_spending_limit"]:
                raise ValueError("Offline spending cycle limit exceeded")

            # Step 1: Write Ahead Journal (PREPARED)
            snapshot = {
                "wallet": dict(w_row),
                "action": "DEBIT",
                "amount": amount
            }
            snap_str = json.dumps(snapshot)
            chk = self._compute_checksum(snap_str)
            cursor.execute("""
                INSERT INTO wal_journal (tx_id, stage, snapshot_json, checksum, timestamp)
                VALUES (?, 'PREPARED', ?, ?, ?)
            """, (tx_id, snap_str, chk, int(time.time() * 1000)))
            entry_id = cursor.lastrowid

            # Step 2: Update Wallet (Debit & Chain update)
            new_bal = w_row["balance"] - amount
            new_spent = w_row["spent_in_cycle"] + amount
            new_seq = packet["sequence_number"]
            new_tx_hash = packet.get("signature", "0" * 64)[:32]
            new_chk = self._compute_checksum(f"{new_bal}:{new_seq}:{new_tx_hash}")

            cursor.execute("""
                UPDATE wallet 
                SET balance = ?, spent_in_cycle = ?, current_sequence = ?, last_tx_hash = ?, state_checksum = ?
                WHERE upi_id = ?
            """, (new_bal, new_spent, new_seq, new_tx_hash, new_chk, payer_upi))

            # Step 3: Insert Transaction Record
            packet_str = json.dumps(packet)
            receipt_str = json.dumps(receipt) if receipt else ""
            status = receipt.get("status", "SUCCESS") if receipt else "PENDING_ACK"
            rec_chk = self._compute_checksum(packet_str + receipt_str)

            cursor.execute("""
                INSERT OR REPLACE INTO transactions 
                (tx_id, direction, peer_upi_id, amount, sequence_number, nonce, idempotency_key, packet_json, receipt_json, status, synced, timestamp, record_checksum)
                VALUES (?, 'OUTGOING', ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
            """, (tx_id, packet["payee_upi_id"], amount, new_seq, packet["nonce"], packet["idempotency_key"], packet_str, receipt_str, status, packet["timestamp"], rec_chk))

            # Step 4: Record Nonce
            cursor.execute("""
                INSERT OR REPLACE INTO processed_nonces (nonce, tx_id, payer_upi_id, timestamp)
                VALUES (?, ?, ?, ?)
            """, (packet["nonce"], tx_id, payer_upi, int(time.time() * 1000)))

            # Step 5: Mark Journal COMMITTED
            cursor.execute("UPDATE wal_journal SET stage = 'COMMITTED' WHERE entry_id = ?", (entry_id,))

            conn.commit()
            return True

    def get_unsynced_transactions(self) -> List[Dict[str, Any]]:
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM transactions WHERE synced = 0 ORDER BY timestamp ASC")
            rows = cursor.fetchall()
            return [dict(r) for r in rows]

    def mark_transactions_synced(self, tx_ids: List[str]):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            for tx_id in tx_ids:
                cursor.execute("UPDATE transactions SET synced = 1 WHERE tx_id = ?", (tx_id,))
            conn.commit()

    def simulate_power_loss_before_commit(self, packet: Dict[str, Any]):
        """
        Simulates an abrupt power outage / connection drop right after PREPARED stage
        but BEFORE database commit.
        """
        with self.get_connection() as conn:
            cursor = conn.cursor()
            tx_id = packet["tx_id"]
            payer_upi = packet["payer_upi_id"]
            w_row = cursor.execute("SELECT * FROM wallet WHERE upi_id = ?", (payer_upi,)).fetchone()
            
            snapshot = {"wallet": dict(w_row), "action": "DEBIT", "amount": packet["amount"]}
            snap_str = json.dumps(snapshot)
            chk = self._compute_checksum(snap_str)
            cursor.execute("""
                INSERT INTO wal_journal (tx_id, stage, snapshot_json, checksum, timestamp)
                VALUES (?, 'PREPARED', ?, ?, ?)
            """, (tx_id, snap_str, chk, int(time.time() * 1000)))
            
            # Pretend process was killed without committing balance changes!
            conn.commit()
            # Do NOT update balance or mark COMMITTED
