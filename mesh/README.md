# Relay | Offline UPI mesh simulator

Run from the repository root with Node.js 20.19+ or 22.12+ and npm.

```powershell
cd mesh
npm install
npm start
```

Open http://127.0.0.1:3080. The first start downloads a MongoDB server binary if MONGODB_URI is unset. The launcher binds MongoDB to loopback and stores WiredTiger data in .db. To use an existing MongoDB instance, set $env:MONGODB_URI in PowerShell before starting. The app uses upi_mesh.simulations. PORT changes the HTTP port. Keep .keys/mesh.pem with the database so queued payments can still be decrypted after a restart.

## Walkthrough

1. Leave Asha and Kabir selected, enter ₹500 and demo PIN 1234. Queue the payment.
2. Select Alter a copy to submit a modified envelope. The rejection count increases and the original stays queued.
3. Run two gossip rounds. Each round forwards one hop along the diagram, with a five-hop limit. Both bridges now hold copies.
4. Upload via bridges. Asha should have ₹2,000 and Kabir ₹2,000. Look for one settled row and one duplicate. Refresh to read persisted state. Reset clears the shared demo.

## Design and limits

React uses GET /api/state and JSON POST /api/inject, /api/gossip, /api/upload, /api/tamper and /api/reset. Each POST includes the current version. Inject also takes zero-based from and to account indexes, integer paise in amount and a string pin. Refresh after a 409 conflict.

Express simulates the phones. Node encrypts each instruction with AES-256-GCM and wraps its key with RSA-OAEP SHA-256. The bridge handler checks packet hashes, nonces, authentication tags, age and available balance. Funds are checked again at upload because queued payments do not reserve money. A single version-checked MongoDB document commits the ledger, balances and pending packets atomically. The simulation supports 50 queued payments and 1,000 receipts before reset.

This is a local teaching demo with a shared PIN, simulated connectivity and fictional funds. The browser needs the local server. There is no Bluetooth radio integration, user authentication, device signing or bank connection. Do not enter real payment credentials.
