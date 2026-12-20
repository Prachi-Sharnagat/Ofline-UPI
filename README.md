# Relay · Offline UPI mesh simulator

**[Open the live demo](https://prachi-sharnagat.github.io/Ofline-UPI/)** · [Run the MERN app locally](mesh/README.md) · [Explore the source](mesh/)

What happens when Asha tries to pay Kabir ₹500 without a signal? In Relay, nearby phones pass an encrypted payment to two devices with internet access. Both upload it, but only one transfer appears in the ledger.

[![Relay dashboard showing a ₹500 payment from Asha to Kabir after two rounds, with one copy on each phone and bridge](docs/relay-dashboard.png)](https://prachi-sharnagat.github.io/Ofline-UPI/)

## Try the payment flow

1. Keep **Asha → Kabir** and **₹500** selected. Enter demo PIN **1234** and choose **Encrypt & queue**. The balances stay unchanged.
2. Click **Run gossip round** twice. The first round reaches Kabir and Meera. The second reaches both bridges, as shown above.
3. Click **Upload via bridges**. Asha and Kabir now have **₹2,000 each**. The ledger shows one settled payment and the duplicate counter increases by one.
4. To see how tampering is handled, queue another payment and select **Alter a copy**. The simulator rejects the modified copy and keeps the original queued.

```mermaid
flowchart TD
    A["Asha queues ₹500"] --> B["Encrypt and assign a unique nonce"]
    B --> C["Kabir's phone"]
    B --> D["Meera's phone"]
    C --> E["Bridge A"]
    D --> F["Bridge B"]
    E --> G{"Already processed?"}
    F --> G
    G -->|Yes| H["Count duplicate and skip"]
    G -->|No| I{"Authentic, fresh and funded?"}
    I -->|Yes| J["Debit Asha, credit Kabir and record settlement"]
    I -->|No| K["Reject without moving funds"]
```

## How to run Relay

| Version | Where the simulation runs | What persists |
| --- | --- | --- |
| [GitHub Pages](https://prachi-sharnagat.github.io/Ofline-UPI/) | React and Web Crypto in your browser | Each tab starts fresh. Reloading clears its data. |
| [Local MERN app](mesh/) | React, Express, Node.js and MongoDB | Balances, queued packets and receipts survive restarts. |

For the local version, install Node.js 22.12 or newer, then run these commands from the repository root.

```sh
cd mesh
npm ci
npm start
```

Open [localhost on port 3080](http://127.0.0.1:3080/). The first start downloads MongoDB unless you supply `MONGODB_URI`. See the [setup guide](mesh/README.md) for storage and API details.

Both versions simulate Bluetooth links and use fictional balances. No bank or UPI account is connected. Use only the demo PIN.

The [Pages workflow](.github/workflows/pages.yml) builds and publishes the browser version when changes to `mesh/` reach `main`.

## Original project architecture

The following notes describe the earlier prototype in the other folders. The Relay demo above is self-contained in `mesh/`.

The original design explores Bluetooth payments, double spending, replay protection and synchronization.

---

## 🏗️ System Architecture & Folder Structure

```text
                           SECURE OFFLINE UPI
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                    │
          FRONTEND              BACKEND           OFFLINE ENGINE
              │                    │                    │
            React               Node.js             Bluetooth
              │                 Express           Communication
              │                    │                    │
              │                 MongoDB            Cryptography
              │                    │                    │
              │                 Ledger            Local Storage
              │                    │                    │
              └────────────────────┼────────────────────┘
                                   │
                              SYNC ENGINE
                                   │
                             Reconciliation
```

---

## 🌐 Centralized Route Architecture & Access Control

```text
                              Application Entry
                                      │
                         Is user authenticated?
                               /         \
                             NO           YES
                             │             │
                       Public Pages    Dashboard Pages
                       /               /dashboard
                       /login          /wallet
                       /register       /send
                                       /receive
                                       /nearby-devices
                                       /transactions
                                       /offline-queue
                                       /security
                                       /settings

         • Unauthenticated → Protected Route → Redirects to /login
         • Authenticated → /login or /register → Redirects to /dashboard
         • Unknown Route → 404 (NotFound Page)
```

| Route | Access Guard | Layout | Description |
|---|---|---|---|
| `/` | Public | `PublicLayout` | Landing page explaining P2P offline capabilities |
| `/login` | `PublicRoute` (Redirects auth to `/dashboard`) | `PublicLayout` | PIN & VPA keystore authentication |
| `/register` | `PublicRoute` (Redirects auth to `/dashboard`) | `PublicLayout` | Device keypair provisioning interface |
| `/dashboard` | `ProtectedRoute` | `DashboardLayout` | Wallet balances, activity chart & quick actions |
| `/wallet` | `ProtectedRoute` | `DashboardLayout` | Offline spending reserve & allocation history |
| `/send` | `ProtectedRoute` | `DashboardLayout` | P2P BLE cryptographically signed money transfer |
| `/receive` | `ProtectedRoute` | `DashboardLayout` | Device advertisement beacon & QR placeholder |
| `/nearby-devices` | `ProtectedRoute` | `DashboardLayout` | Bluetooth Low Energy discovery & pairing |
| `/transactions` | `ProtectedRoute` | `DashboardLayout` | Searchable & filterable immutable P2P ledger |
| `/offline-queue` | `ProtectedRoute` | `DashboardLayout` | Batches awaiting central banking reconciliation |
| `/security` | `ProtectedRoute` | `DashboardLayout` | Cryptographic integrity monitors & threat event log |
| `/settings` | `ProtectedRoute` | `DashboardLayout` | Device ID & Ed25519 public key parameters |
| `*` | Any | Standalone | 404 Page Not Found with redirect back to home |

---

## 🔐 Security & Financial Modeling Principles

1. **Strict Integer-Paise Arithmetic**:
   All transactions and wallet reserves are calculated in integer paise (`amountPaise: number`), eliminating floating-point rounding errors.
2. **Centralized 9-Stage Transaction Status Lifecycle**:
   $$\text{CREATED} \to \text{SIGNED} \to \text{SENT} \to \text{RECEIVED} \to \text{VERIFIED} \to \text{PENDING\_SYNC} \to \text{ACCEPTED} \to \text{SETTLED}$$
   - `RECEIVED` $\ne$ `VERIFIED`
   - `VERIFIED` $\ne$ `ACCEPTED`
   - `ACCEPTED` $\ne$ `SETTLED` (Only central bank clearing marks a transaction as `SETTLED`).
3. **No Sensitive Keys in LocalStorage**:
   Client session persistence stores public metadata and token references only. Private cryptographic signing keys remain isolated within the device keystore.

---

## 🎯 7 Verified Core Demonstrations

1. **Two devices exchange money without internet**: Alice transfers ₹350.00 to Bob peer-to-peer over simulated BLE using Ed25519 digital signatures. Both balances update atomically with zero internet access.
2. **Captured payment packets cannot be reused**: An adversary snoops the airwaves and captures a valid payment packet. When replayed to Bob, it is blocked immediately via monotonic single-use nonce tracking (`REPLAY_ATTACK_REJECTED`).
3. **Modified payment amounts fail signature verification**: A Man-in-the-Middle alters the payment amount from ₹100.00 to ₹5,000.00. The cryptographic Ed25519 signature check mathematically fails, rejecting the transaction without altering balances (`TAMPER_DETECTED`).
4. **Duplicate requests don't cause duplicate deductions**: Flaky wireless retries re-transmit identical requests. The receiver recognizes the idempotency key and returns the cached receipt without multiple deductions (`DUPLICATE_IDEMPOTENT_IGNORED`).
5. **Concurrent spending attempts are detected**: Alice clones her device/state to concurrently spend ₹800 with Bob and ₹800 with Charlie offline (exceeding her limit). Upon batch synchronization, the Central Ledger flags `DOUBLE_SPENDING_FORK_DETECTED`, freezes Alice's account, and resolves the conflict.
6. **Offline transactions synchronize correctly**: Multi-party offline transactions (Alice ➔ Bob ➔ Charlie) are packaged into signed sync batches and reconciled with the central banking ledger, updating authoritative online balances.
7. **Network failures don't silently corrupt transaction records**: A crash / power loss is simulated mid-flight during the `PREPARED` stage. The SQLite Write-Ahead Logging (WAL) engine rolls back the aborted transaction cleanly on reboot with zero corruption.

---

## 🚀 Execution Commands

### 1. Run Automated Test Suite
```bash
python -m pytest tests/test_offline_upi.py -v
```

### 2. Run Terminal Demonstrations
```bash
python demo/run_all_demos.py
```

### 3. Run Frontend (React + Vite)
```bash
cd frontend && npm install && npm run dev
```

---

## 👩‍💻 Author

**Prachi Sharnagat**  
B.Tech – Computer Science & Engineering  
[GitHub Profile](https://github.com/Prachi-Sharnagat)
