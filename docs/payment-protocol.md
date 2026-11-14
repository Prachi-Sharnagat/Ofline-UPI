# Secure Offline UPI Payment Protocol Specification

## 1. Packet Structure

Each offline transaction packet is exchanged as a canonical deterministic JSON payload:

```json
{
  "tx_id": "TXN-7BEE2613759C",
  "payer_upi_id": "alice@okaxis",
  "payer_device_id": "DEV-ALICE-01",
  "payer_public_key": "c0c106480ca2822bceb35018b6878ad4...",
  "payee_upi_id": "bob@okhdfc",
  "payee_device_id": "DEV-BOB-02",
  "amount": 350.0,
  "currency": "INR",
  "timestamp": 1731574800000,
  "expires_at": 1731575100000,
  "nonce": "a2fe0ee684838d7d7d7b45c879763981",
  "sequence_number": 1,
  "prev_tx_hash": "00000000000000000000000000000000...",
  "idempotency_key": "IDEM-alice@okaxis-1-a2fe0ee6",
  "is_retry": false,
  "signature": "22f39dbf026306836566726605f33947..."
}
```

## 2. Signature Calculation & Verification

1. Exclude the `"signature"` field.
2. Sort dictionary keys alphabetically and remove all whitespace between key-value pairs (Canonical JSON, RFC 8785).
3. Encode as UTF-8 bytes.
4. Sign using Ed25519 private key:
   $$\text{Signature} = \text{Ed25519}_{\text{sign}}(K_{\text{private}}, \text{CanonicalBytes})$$
5. Verification using payer's public key:
   $$\text{Valid} = \text{Ed25519}_{\text{verify}}(K_{\text{public}}, \text{CanonicalBytes}, \text{Signature})$$

## 3. Crash Recovery and Write-Ahead Logging (WAL)

To prevent silent corruption:
- Stage 1: `wal_journal` records an entry with state snapshot and status `PREPARED`.
- Stage 2: SQLite atomic execution updates `wallet`, `processed_nonces`, and `transactions`.
- Stage 3: `wal_journal` entry is updated to `COMMITTED`.
- If system abruptly reboots while an entry is `PREPARED`, the storage engine reads the snapshot, rolls back the wallet balance, and writes `ABORTED`.
- SHA-256 state checksums on wallet state ensure undetected bit-flips or manual database tampering trigger immediate alarms.
