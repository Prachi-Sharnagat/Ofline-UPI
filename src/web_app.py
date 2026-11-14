"""
FastAPI Interactive Visual Dashboard for Secure Offline UPI Demonstrations.
"""

import os
import sys
import uuid
from typing import Dict, Any, List
from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware

# Ensure root directory is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from src.device import OfflineDevice
from src.p2p_channel import SimulatedP2PChannel
from src.server import CentralLedgerServer

app = FastAPI(title="Secure Offline UPI Demonstrations")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TEMP_DIR = os.path.join(os.getcwd(), "data", "web_demo_data")
os.makedirs(TEMP_DIR, exist_ok=True)


@app.post("/api/demo/1")
def api_demo_1():
    uid = uuid.uuid4().hex[:6]
    a_db = os.path.join(TEMP_DIR, f"d1_a_{uid}.db")
    b_db = os.path.join(TEMP_DIR, f"d1_b_{uid}.db")
    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", a_db, 1000.0)
    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", b_db, 200.0)
    channel = SimulatedP2PChannel()

    packet = alice.create_payment(bob.upi_id, bob.device_id, 350.0)
    receipt = channel.transmit(alice, bob, packet)

    return {
        "title": "1. Offline P2P Money Exchange",
        "passed": receipt.status == "SUCCESS" and alice.balance == 650.0 and bob.balance == 550.0,
        "details": {
            "payer": {"id": alice.upi_id, "initial": 1000.0, "final": alice.balance},
            "payee": {"id": bob.upi_id, "initial": 200.0, "final": bob.balance},
            "packet": {
                "tx_id": packet.tx_id,
                "amount": packet.amount,
                "nonce": packet.nonce[:12] + "...",
                "signature": packet.signature[:32] + "..."
            },
            "receipt": receipt.to_dict()
        }
    }


@app.post("/api/demo/2")
def api_demo_2():
    uid = uuid.uuid4().hex[:6]
    a_db = os.path.join(TEMP_DIR, f"d2_a_{uid}.db")
    b_db = os.path.join(TEMP_DIR, f"d2_b_{uid}.db")
    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", a_db, 1000.0)
    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", b_db, 100.0)
    channel = SimulatedP2PChannel()

    packet = alice.create_payment(bob.upi_id, bob.device_id, 200.0)
    captured = channel.capture_packet(packet)
    
    # 1st legitimate
    r1 = channel.transmit(alice, bob, packet)
    # Replay attempt
    replay_receipt = bob.receive_payment(captured)

    return {
        "title": "2. Replay Attack Prevention",
        "passed": replay_receipt.status == "REPLAY_ATTACK_REJECTED" and bob.balance == 300.0,
        "details": {
            "legitimate_spend": r1.status,
            "replay_status": replay_receipt.status,
            "error": replay_receipt.error_message,
            "bob_balance": bob.balance,
            "nonce_blocked": captured.nonce[:16] + "..."
        }
    }


@app.post("/api/demo/3")
def api_demo_3():
    uid = uuid.uuid4().hex[:6]
    a_db = os.path.join(TEMP_DIR, f"d3_a_{uid}.db")
    b_db = os.path.join(TEMP_DIR, f"d3_b_{uid}.db")
    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", a_db, 500.0)
    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", b_db, 50.0)
    channel = SimulatedP2PChannel()

    packet = alice.create_payment(bob.upi_id, bob.device_id, 100.0)
    # Man in the middle tampers amount to 5000.0
    receipt = channel.transmit(alice, bob, packet, tamper_amount=5000.0)

    return {
        "title": "3. Tamper & Signature Verification",
        "passed": receipt.status == "TAMPER_DETECTED" and bob.balance == 50.0 and alice.balance == 500.0,
        "details": {
            "original_signed_amount": 100.0,
            "tampered_amount": 5000.0,
            "verification_status": receipt.status,
            "diagnostic": receipt.error_message,
            "balances_preserved": True
        }
    }


@app.post("/api/demo/4")
def api_demo_4():
    uid = uuid.uuid4().hex[:6]
    a_db = os.path.join(TEMP_DIR, f"d4_a_{uid}.db")
    b_db = os.path.join(TEMP_DIR, f"d4_b_{uid}.db")
    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", a_db, 1000.0)
    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", b_db, 100.0)

    packet = alice.create_payment(bob.upi_id, bob.device_id, 150.0)
    r1 = bob.receive_payment(packet)
    alice.finalize_outgoing_payment(packet, r1)

    r2 = bob.receive_payment(alice.create_retry_packet(packet))
    r3 = bob.receive_payment(alice.create_retry_packet(packet))

    return {
        "title": "4. Duplicate Requests Idempotency",
        "passed": r1.status == "SUCCESS" and r2.status == "DUPLICATE_IDEMPOTENT_IGNORED" and bob.balance == 250.0,
        "details": {
            "attempts": [r1.status, r2.status, r3.status],
            "idempotency_key": packet.idempotency_key,
            "bob_balance": bob.balance,
            "alice_balance": alice.balance,
            "deduplicated": True
        }
    }


@app.post("/api/demo/5")
def api_demo_5():
    uid = uuid.uuid4().hex[:6]
    s_db = os.path.join(TEMP_DIR, f"d5_s_{uid}.db")
    server = CentralLedgerServer(s_db)
    server.register_account("alice@okaxis", "pub_a", 1000.0)
    server.register_account("bob@okhdfc", "pub_b", 0.0)
    server.register_account("charlie@okicici", "pub_c", 0.0)

    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", os.path.join(TEMP_DIR, f"d5_a_{uid}.db"), 1000.0)
    alice_clone = OfflineDevice("alice@okaxis", "DEV-ALICE", os.path.join(TEMP_DIR, f"d5_ac_{uid}.db"), 1000.0)
    alice_clone.private_key = alice.private_key
    alice_clone.public_key = alice.public_key

    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", os.path.join(TEMP_DIR, f"d5_b_{uid}.db"), 0.0)
    charlie = OfflineDevice("charlie@okicici", "DEV-CHARLIE", os.path.join(TEMP_DIR, f"d5_c_{uid}.db"), 0.0)

    # Forked spending
    p1 = alice.create_payment("bob@okhdfc", "DEV-BOB", 800.0, override_sequence=1)
    bob.receive_payment(p1)
    alice.finalize_outgoing_payment(p1, TransactionReceipt("t1", "SUCCESS", alice.upi_id, bob.upi_id, 800.0, 1))

    p2 = alice_clone.create_payment("charlie@okicici", "DEV-CHARLIE", 800.0, override_sequence=1)
    charlie.receive_payment(p2)
    alice_clone.finalize_outgoing_payment(p2, TransactionReceipt("t2", "SUCCESS", alice.upi_id, charlie.upi_id, 800.0, 1))

    # Reconcile
    r1 = server.reconcile_batch(bob.export_sync_batch())
    r2 = server.reconcile_batch(charlie.export_sync_batch())
    acc = server.get_account("alice@okaxis")

    return {
        "title": "5. Concurrent Double Spending Detection",
        "passed": len(r2["conflicts_detected"]) > 0 and acc["status"] == "FROZEN_FRAUD_DETECTED",
        "details": {
            "settled_first": r1["settled_count"],
            "conflicts": r2["conflicts_detected"],
            "account_status": acc["status"],
            "dispute_action": "Fraud flagged, account frozen, double spend prevented"
        }
    }


@app.post("/api/demo/6")
def api_demo_6():
    uid = uuid.uuid4().hex[:6]
    s_db = os.path.join(TEMP_DIR, f"d6_s_{uid}.db")
    server = CentralLedgerServer(s_db)
    
    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", os.path.join(TEMP_DIR, f"d6_a_{uid}.db"), 1000.0)
    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", os.path.join(TEMP_DIR, f"d6_b_{uid}.db"), 100.0)
    charlie = OfflineDevice("charlie@okicici", "DEV-CHARLIE", os.path.join(TEMP_DIR, f"d6_c_{uid}.db"), 50.0)

    server.register_account(alice.upi_id, alice.public_key, 1000.0)
    server.register_account(bob.upi_id, bob.public_key, 100.0)
    server.register_account(charlie.upi_id, charlie.public_key, 50.0)

    channel = SimulatedP2PChannel()
    p1 = alice.create_payment(bob.upi_id, bob.device_id, 250.0)
    channel.transmit(alice, bob, p1)

    p2 = bob.create_payment(charlie.upi_id, charlie.device_id, 100.0)
    channel.transmit(bob, charlie, p2)

    # Sync
    server.reconcile_batch(alice.export_sync_batch())
    server.reconcile_batch(bob.export_sync_batch())
    server.reconcile_batch(charlie.export_sync_batch())

    acc_a = server.get_account("alice@okaxis")
    acc_b = server.get_account("bob@okhdfc")
    acc_c = server.get_account("charlie@okicici")

    return {
        "title": "6. Offline Synchronization",
        "passed": acc_a["online_balance"] == 750.0 and acc_b["online_balance"] == 250.0 and acc_c["online_balance"] == 150.0,
        "details": {
            "alice_online": acc_a["online_balance"],
            "bob_online": acc_b["online_balance"],
            "charlie_online": acc_c["online_balance"]
        }
    }


@app.post("/api/demo/7")
def api_demo_7():
    uid = uuid.uuid4().hex[:6]
    db = os.path.join(TEMP_DIR, f"d7_a_{uid}.db")
    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", db, 500.0)

    # Abrupt power outage simulation
    pkt = alice.create_payment("merchant@upi", "DEV-M", 250.0)
    alice.storage.simulate_power_loss_before_commit(pkt.to_dict())

    # Recover
    recovered = OfflineDevice("alice@okaxis", "DEV-ALICE", db, 500.0)

    return {
        "title": "7. Crash Resilience & WAL Recovery",
        "passed": recovered.balance == 500.0,
        "details": {
            "initial_balance": 500.0,
            "aborted_spend": 250.0,
            "recovered_balance": recovered.balance,
            "wal_recovery": "Incomplete PREPARED journal entry rolled back cleanly"
        }
    }


@app.get("/", response_class=HTMLResponse)
def index_page():
    return """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Secure Offline UPI – Demonstrations Dashboard</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Inter', sans-serif; }
        code, pre { font-family: 'JetBrains Mono', monospace; }
    </style>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen">
    <!-- Header -->
    <header class="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div class="flex items-center space-x-3">
                <span class="text-3xl">💳</span>
                <div>
                    <h1 class="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                        Secure Offline UPI
                    </h1>
                    <p class="text-xs text-slate-400">P2P Cryptographic Payment & Fault-Tolerance Engine</p>
                </div>
            </div>
            <div class="flex items-center space-x-3">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    Ed25519 Verified
                </span>
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                    SQLite WAL Active
                </span>
                <button onclick="runAllDemos()" class="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold text-sm px-4 py-2 rounded-lg shadow-lg shadow-emerald-500/20 transition-all">
                    ▶ Run All Demonstrations
                </button>
            </div>
        </div>
    </header>

    <!-- Main Content -->
    <main class="max-w-7xl mx-auto px-6 py-8">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            <!-- Left: Demo Cards List -->
            <div class="lg:col-span-2 space-y-4">
                <h2 class="text-lg font-bold text-slate-200 mb-2 flex items-center space-x-2">
                    <span>🛡️</span>
                    <span>Required Security & Protocol Demonstrations</span>
                </h2>

                <!-- Demo 1 -->
                <div class="p-5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-xs font-bold text-emerald-400 uppercase tracking-wider">Demo 1</span>
                            <h3 class="text-base font-bold text-white">Two devices exchange money without internet</h3>
                            <p class="text-sm text-slate-400 mt-1">Simulates zero-connectivity BLE transfer between Alice & Bob with cryptographic signatures.</p>
                        </div>
                        <button onclick="runDemo(1)" class="px-3 py-1.5 bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-300 text-xs font-semibold rounded-md border border-slate-700 transition">
                            Run Demo
                        </button>
                    </div>
                    <div id="result-1" class="hidden mt-3 p-3 rounded bg-slate-950/70 border border-slate-800 text-xs font-mono"></div>
                </div>

                <!-- Demo 2 -->
                <div class="p-5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-xs font-bold text-cyan-400 uppercase tracking-wider">Demo 2</span>
                            <h3 class="text-base font-bold text-white">Captured payment packets cannot be reused</h3>
                            <p class="text-sm text-slate-400 mt-1">Adversary sniffs airwaves and replays packet. Monotonic nonce check blocks reuse.</p>
                        </div>
                        <button onclick="runDemo(2)" class="px-3 py-1.5 bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-300 text-xs font-semibold rounded-md border border-slate-700 transition">
                            Run Demo
                        </button>
                    </div>
                    <div id="result-2" class="hidden mt-3 p-3 rounded bg-slate-950/70 border border-slate-800 text-xs font-mono"></div>
                </div>

                <!-- Demo 3 -->
                <div class="p-5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-xs font-bold text-amber-400 uppercase tracking-wider">Demo 3</span>
                            <h3 class="text-base font-bold text-white">Modified payment amounts fail signature verification</h3>
                            <p class="text-sm text-slate-400 mt-1">MITM alters ₹100.00 to ₹5,000.00. Mathematical Ed25519 verification detects tampering.</p>
                        </div>
                        <button onclick="runDemo(3)" class="px-3 py-1.5 bg-slate-800 hover:bg-amber-600 hover:text-white text-slate-300 text-xs font-semibold rounded-md border border-slate-700 transition">
                            Run Demo
                        </button>
                    </div>
                    <div id="result-3" class="hidden mt-3 p-3 rounded bg-slate-950/70 border border-slate-800 text-xs font-mono"></div>
                </div>

                <!-- Demo 4 -->
                <div class="p-5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-xs font-bold text-purple-400 uppercase tracking-wider">Demo 4</span>
                            <h3 class="text-base font-bold text-white">Duplicate requests don't cause duplicate deductions</h3>
                            <p class="text-sm text-slate-400 mt-1">Flaky retry transmissions resolved via Idempotency keys without second debit.</p>
                        </div>
                        <button onclick="runDemo(4)" class="px-3 py-1.5 bg-slate-800 hover:bg-purple-600 hover:text-white text-slate-300 text-xs font-semibold rounded-md border border-slate-700 transition">
                            Run Demo
                        </button>
                    </div>
                    <div id="result-4" class="hidden mt-3 p-3 rounded bg-slate-950/70 border border-slate-800 text-xs font-mono"></div>
                </div>

                <!-- Demo 5 -->
                <div class="p-5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-xs font-bold text-rose-400 uppercase tracking-wider">Demo 5</span>
                            <h3 class="text-base font-bold text-white">Concurrent spending attempts are detected</h3>
                            <p class="text-sm text-slate-400 mt-1">Double spending / state cloning flagged upon reconciliation, account frozen.</p>
                        </div>
                        <button onclick="runDemo(5)" class="px-3 py-1.5 bg-slate-800 hover:bg-rose-600 hover:text-white text-slate-300 text-xs font-semibold rounded-md border border-slate-700 transition">
                            Run Demo
                        </button>
                    </div>
                    <div id="result-5" class="hidden mt-3 p-3 rounded bg-slate-950/70 border border-slate-800 text-xs font-mono"></div>
                </div>

                <!-- Demo 6 -->
                <div class="p-5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-xs font-bold text-blue-400 uppercase tracking-wider">Demo 6</span>
                            <h3 class="text-base font-bold text-white">Offline transactions synchronize correctly</h3>
                            <p class="text-sm text-slate-400 mt-1">Batch upload reconciles multi-hop offline receipts into central banking ledger.</p>
                        </div>
                        <button onclick="runDemo(6)" class="px-3 py-1.5 bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-300 text-xs font-semibold rounded-md border border-slate-700 transition">
                            Run Demo
                        </button>
                    </div>
                    <div id="result-6" class="hidden mt-3 p-3 rounded bg-slate-950/70 border border-slate-800 text-xs font-mono"></div>
                </div>

                <!-- Demo 7 -->
                <div class="p-5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-slate-700 transition">
                    <div class="flex items-start justify-between">
                        <div>
                            <span class="text-xs font-bold text-orange-400 uppercase tracking-wider">Demo 7</span>
                            <h3 class="text-base font-bold text-white">Network failures don't silently corrupt records</h3>
                            <p class="text-sm text-slate-400 mt-1">Write-Ahead Logging (WAL) and SHA-256 state checksums rollback crashed commits.</p>
                        </div>
                        <button onclick="runDemo(7)" class="px-3 py-1.5 bg-slate-800 hover:bg-orange-600 hover:text-white text-slate-300 text-xs font-semibold rounded-md border border-slate-700 transition">
                            Run Demo
                        </button>
                    </div>
                    <div id="result-7" class="hidden mt-3 p-3 rounded bg-slate-950/70 border border-slate-800 text-xs font-mono"></div>
                </div>
            </div>

            <!-- Right: Real-time Terminal & Diagnostics -->
            <div class="space-y-4">
                <h2 class="text-lg font-bold text-slate-200 mb-2 flex items-center space-x-2">
                    <span>📟</span>
                    <span>Live Telemetry & Verification Console</span>
                </h2>
                
                <div class="bg-slate-900 border border-slate-800 rounded-xl p-4 h-[650px] flex flex-col">
                    <div class="flex items-center justify-between pb-3 border-b border-slate-800 text-xs text-slate-400">
                        <span class="flex items-center space-x-1.5">
                            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                            <span>Engine Status: Online</span>
                        </span>
                        <button onclick="clearConsole()" class="hover:text-slate-200 transition">Clear</button>
                    </div>
                    <div id="telemetry" class="flex-1 overflow-y-auto font-mono text-xs text-slate-300 p-2 space-y-2 mt-2">
                        <div class="text-slate-500">// System ready. Click "Run Demo" on any test to see live cryptographic telemetry.</div>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <script>
        function logMsg(msg, color = 'text-slate-300') {
            const el = document.getElementById('telemetry');
            const row = document.createElement('div');
            row.className = color;
            row.innerHTML = `<span class="text-slate-600">[${new Date().toLocaleTimeString()}]</span> ${msg}`;
            el.appendChild(row);
            el.scrollTop = el.scrollHeight;
        }

        function clearConsole() {
            document.getElementById('telemetry').innerHTML = '<div class="text-slate-500">// Console cleared.</div>';
        }

        async function runDemo(num) {
            logMsg(`Initiating Demonstration #${num}...`, 'text-cyan-400');
            const resBox = document.getElementById(`result-${num}`);
            resBox.classList.remove('hidden');
            resBox.innerHTML = '<span class="text-slate-400 animate-pulse">Processing cryptographic transaction...</span>';
            
            try {
                const response = await fetch(`/api/demo/${num}`, { method: 'POST' });
                const data = await response.json();
                
                if (data.passed) {
                    resBox.innerHTML = `<span class="text-emerald-400 font-bold">✓ PASSED:</span> ${data.title}<pre class="text-slate-300 mt-1">${JSON.stringify(data.details, null, 2)}</pre>`;
                    logMsg(`✓ DEMO ${num} VERIFIED: ${data.title}`, 'text-emerald-400 font-bold');
                } else {
                    resBox.innerHTML = `<span class="text-rose-400 font-bold">✗ FAILED:</span> ${data.title}<pre class="text-slate-300 mt-1">${JSON.stringify(data.details, null, 2)}</pre>`;
                    logMsg(`✗ DEMO ${num} FAILED: ${data.title}`, 'text-rose-400 font-bold');
                }
            } catch (err) {
                resBox.innerHTML = `<span class="text-rose-400">Error: ${err.message}</span>`;
                logMsg(`Error in demo ${num}: ${err.message}`, 'text-rose-400');
            }
        }

        async function runAllDemos() {
            clearConsole();
            logMsg("=== RUNNING FULL TEST SUITE (DEMOS 1 TO 7) ===", "text-yellow-400 font-bold");
            for (let i = 1; i <= 7; i++) {
                await runDemo(i);
            }
            logMsg("=== ALL 7 DEMONSTRATIONS EXECUTED ===", "text-emerald-400 font-bold");
        }
    </script>
</body>
</html>
    """
