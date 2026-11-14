# Secure Offline UPI Architecture

## 1. System Overview

**Secure Offline UPI** enables peer-to-peer digital money transfers between smartphones and POS terminals without internet connectivity.

The architecture comprises three major subsystems:
1. **P2P Offline Device Layer**: Secure wallet managing cryptographic keypairs (Ed25519), balance certificates, monotonic counters, and local transaction ledgers with Write-Ahead Logging (WAL).
2. **Adversary-Resistant P2P Transport Layer**: Transport-agnostic communication (Bluetooth Low Energy, Wi-Fi Direct, Sound/Acoustic, or QR codes) hardened against sniffing, replays, packet tampering, and packet loss.
3. **Central Banking & Clearinghouse Ledger**: Authoritative reconciliation server that ingests signed batches, detects double-spending forks, enforces offline limits, and settles accounts.

---

## 2. Threat Models & Defense Mechanisms

| Threat Vector | Attack Scenario | Implemented Defense Mechanism |
|---|---|---|
| **Replay Attack** | Attacker captures a payment packet transmitted over BLE and broadcasts it again. | **Cryptographic Single-Use Nonce & Timestamp TTL**: Receiver records all nonces in local SQLite table. Any duplicate nonce triggers `REPLAY_ATTACK_REJECTED`. |
| **Transaction Tampering** | Attacker alters payment amount (e.g. ₹100 to ₹5,000) or changes recipient UPI ID. | **Ed25519 Digital Signatures**: All fields are deterministically canonicalized into JSON and signed by payer's private key. Receiver verifies mathematically using payer's public key; tampered packets immediately fail with `TAMPER_DETECTED`. |
| **Duplicate Transmission** | Flaky wireless link causes sender to transmit the same packet 3 times. | **Idempotency Keys**: Payee checks `idempotency_key`. Subsequent receipts return cached confirmation (`DUPLICATE_IDEMPOTENT_IGNORED`) without debiting or crediting twice. |
| **Concurrent Double Spending** | Payer clones their device or forked state to spend ₹800 with Bob and ₹800 with Charlie offline (exceeding ₹1,000 limit). | **Sequence Hash-Chaining & Central Reconciler**: Every packet contains a monotonic sequence number and `prev_tx_hash`. When merchants sync with the central server, the server flags `DOUBLE_SPENDING_FORK_DETECTED`, freezes the attacker's account, and handles disputes. |
| **Network & Power Failures** | Sudden phone crash, disconnect, or power loss in the middle of writing a transaction. | **SQLite WAL (Write-Ahead Logging)**: 2-phase state transition (`PREPARED` -> `COMMITTED`). Uncommitted entries automatically roll back on reboot with SHA-256 state checksum validation. |

---

## 3. Transaction State Machine

```text
[IDLE]
  │
  ▼
[GENERATE PACKET] ──► Signs Ed25519 over (payer, payee, amount, nonce, seq, prev_hash)
  │
  ▼
[P2P TRANSMISSION (BLE)]
  │
  ▼
[RECEIVER VERIFICATION]
  ├── Verify Digital Signature? ── No ──► [REJECT: TAMPER_DETECTED]
  ├── Nonce previously spent?  ── Yes ─► [REJECT: REPLAY_ATTACK]
  ├── Idempotency Key cached?  ── Yes ─► [RETURN CACHED RECEIPT]
  └── Valid?
        │
        ▼
[ATOMIC WAL COMMIT] ──► Credit balance + Log Nonce + Commit
  │
  ▼
[COUNTER-SIGNED ACK] ──► Sent to Payer ──► Payer debits local balance
  │
  ▼
[OFFLINE-TO-ONLINE SYNC] ──► Upload Batch ──► Central Server Settlement
```
