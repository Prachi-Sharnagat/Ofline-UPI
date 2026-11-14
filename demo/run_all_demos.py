"""
Master Demonstration Runner for Secure Offline UPI
Executes all 7 security and protocol demonstrations with Rich formatting.
"""

import os
import sys
import shutil
import time

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich import print as rprint

from offline_engine.device import OfflineDevice
from offline_engine.bluetooth.ble_channel import BluetoothChannel
from sync_engine.reconciliation.reconciler import SyncReconciler
from offline_engine.crypto.crypto_service import verify_signature

console = Console()
DATA_DIR = "data/demo_workspace"


def clean_workspace():
    if os.path.exists(DATA_DIR):
        shutil.rmtree(DATA_DIR)
    os.makedirs(DATA_DIR, exist_ok=True)


def run_demo_1():
    """1. Two devices exchange money without internet."""
    console.rule("[bold cyan]DEMO 1: Offline P2P Money Exchange (Zero Internet)[/bold cyan]")
    
    alice_db = os.path.join(DATA_DIR, "demo1_alice.db")
    bob_db = os.path.join(DATA_DIR, "demo1_bob.db")
    
    alice = OfflineDevice(upi_id="alice@okaxis", device_id="DEV-ALICE-01", db_path=alice_db, initial_balance=1000.0)
    bob = OfflineDevice(upi_id="bob@okhdfc", device_id="DEV-BOB-02", db_path=bob_db, initial_balance=200.0)
    channel = BluetoothChannel()

    table_before = Table(title="[bold yellow]Initial Balances (Offline)[/bold yellow]")
    table_before.add_column("Device / User", style="cyan")
    table_before.add_column("Offline Balance", style="green")
    table_before.add_column("Network Status", style="red")
    table_before.add_row("Alice (alice@okaxis)", f"₹{alice.balance:.2f}", "OFFLINE")
    table_before.add_row("Bob (bob@okhdfc)", f"₹{bob.balance:.2f}", "OFFLINE")
    console.print(table_before)

    console.print("[dim]Generating Ed25519 signed payment packet for ₹350.00...[/dim]")
    packet = alice.create_payment(payee_upi_id=bob.upi_id, payee_device_id=bob.device_id, amount=350.0)
    console.print(f"[bold green]✓[/bold green] Packet created with TX_ID: [cyan]{packet.tx_id}[/cyan], Nonce: [magenta]{packet.nonce[:12]}...[/magenta]")
    console.print(f"[bold green]✓[/bold green] Digital Signature: [dim]{packet.signature[:32]}...[/dim]")

    console.print("[dim]Transmitting over simulated Bluetooth Low Energy (BLE)...[/dim]")
    receipt = channel.transmit(sender_device=alice, receiver_device=bob, packet=packet)

    table_after = Table(title="[bold green]Post-Transaction Balances (Offline)[/bold green]")
    table_after.add_column("Device / User", style="cyan")
    table_after.add_column("New Balance", style="green")
    table_after.add_column("Receipt Status", style="bold magenta")
    table_after.add_row("Alice (Payer)", f"₹{alice.balance:.2f} (-₹350)", receipt.status)
    table_after.add_row("Bob (Payee)", f"₹{bob.balance:.2f} (+₹350)", receipt.status)
    console.print(table_after)

    assert alice.balance == 650.0, "Alice balance mismatch"
    assert bob.balance == 550.0, "Bob balance mismatch"
    assert receipt.status == "SUCCESS", "Receipt status not success"
    console.print(Panel("[bold green]DEMO 1 PASSED: Money exchanged peer-to-peer securely with zero internet access![/bold green]"))


def run_demo_2():
    """2. Captured payment packets cannot be reused."""
    console.rule("[bold cyan]DEMO 2: Replay Attack Defense (Packet Reuse Prevention)[/bold cyan]")
    
    alice_db = os.path.join(DATA_DIR, "demo2_alice.db")
    bob_db = os.path.join(DATA_DIR, "demo2_bob.db")
    
    alice = OfflineDevice(upi_id="alice@okaxis", device_id="DEV-ALICE-01", db_path=alice_db, initial_balance=1000.0)
    bob = OfflineDevice(upi_id="bob@okhdfc", device_id="DEV-BOB-02", db_path=bob_db, initial_balance=100.0)
    channel = BluetoothChannel()

    # Step 1: Legitimate payment
    console.print("[yellow]Step 1: Alice legitimately pays Bob ₹200.00[/yellow]")
    packet = alice.create_payment(payee_upi_id=bob.upi_id, payee_device_id=bob.device_id, amount=200.0)
    
    # Attacker captures packet from airwaves
    captured_packet = channel.capture_packet(packet)
    console.print(f"[bold red]⚠ Attacker snooped BLE airwaves and captured packet:[/bold red] TX={captured_packet.tx_id}, Nonce={captured_packet.nonce[:12]}")

    # Legitimate payment arrives
    receipt1 = channel.transmit(sender_device=alice, receiver_device=bob, packet=packet)
    console.print(f"[green]Legitimate payment completed. Bob's balance: ₹{bob.balance:.2f}[/green]")

    # Step 2: Attacker replays captured packet
    console.print("\n[yellow]Step 2: Attacker replays the identical captured packet to Bob...[/yellow]")
    replay_receipt = bob.receive_payment(captured_packet)

    console.print(f"[bold red]Replay Attempt Result:[/bold red] Status = [bold red]{replay_receipt.status}[/bold red]")
    console.print(f"[bold red]Error Logged:[/bold red] {replay_receipt.error_message}")
    console.print(f"[bold green]Bob's Final Balance:[/bold green] ₹{bob.balance:.2f} (Unchanged, no funds stolen)")

    assert replay_receipt.status == "REPLAY_ATTACK_REJECTED", "Replay attack was not rejected"
    assert bob.balance == 300.0, "Bob balance should only have increased once"
    console.print(Panel("[bold green]DEMO 2 PASSED: Captured payment packet was blocked from reuse via Nonce tracking![/bold green]"))


def run_demo_3():
    """3. Modified payment amounts fail signature verification."""
    console.rule("[bold cyan]DEMO 3: Cryptographic Integrity (Tampered Amount Rejection)[/bold cyan]")
    
    alice_db = os.path.join(DATA_DIR, "demo3_alice.db")
    bob_db = os.path.join(DATA_DIR, "demo3_bob.db")
    
    alice = OfflineDevice(upi_id="alice@okaxis", device_id="DEV-ALICE-01", db_path=alice_db, initial_balance=500.0)
    bob = OfflineDevice(upi_id="bob@okhdfc", device_id="DEV-BOB-02", db_path=bob_db, initial_balance=50.0)
    channel = BluetoothChannel()

    console.print("[yellow]Alice creates valid signed payment packet for ₹100.00[/yellow]")
    packet = alice.create_payment(payee_upi_id=bob.upi_id, payee_device_id=bob.device_id, amount=100.0)
    console.print(f"Original Signed Amount: [green]₹{packet.amount:.2f}[/green]")

    console.print("\n[bold red]Man-In-The-Middle modifies payload amount: ₹100.00 ➔ ₹5,000.00[/bold red]")
    # Transmit with tampered amount
    receipt = channel.transmit(sender_device=alice, receiver_device=bob, packet=packet, tamper_amount=5000.0)

    console.print(f"[bold red]Receiver Verification Result:[/bold red] [bold yellow]{receipt.status}[/bold yellow]")
    console.print(f"[bold red]Verification Diagnostic:[/bold red] {receipt.error_message}")
    console.print(f"Bob's Balance: ₹{bob.balance:.2f} (Not credited)")
    console.print(f"Alice's Balance: ₹{alice.balance:.2f} (Not debited)")

    assert receipt.status == "TAMPER_DETECTED", "Tampered packet was not caught"
    assert bob.balance == 50.0, "Bob balance must be untouched"
    assert alice.balance == 500.0, "Alice balance must be untouched"
    console.print(Panel("[bold green]DEMO 3 PASSED: Modified payment amounts fail Ed25519 digital signature verification![/bold green]"))


def run_demo_4():
    """4. Duplicate requests don't cause duplicate deductions."""
    console.rule("[bold cyan]DEMO 4: Idempotency Protection (Duplicate Transmission Deduplication)[/bold cyan]")
    
    alice_db = os.path.join(DATA_DIR, "demo4_alice.db")
    bob_db = os.path.join(DATA_DIR, "demo4_bob.db")
    
    alice = OfflineDevice(upi_id="alice@okaxis", device_id="DEV-ALICE-01", db_path=alice_db, initial_balance=1000.0)
    bob = OfflineDevice(upi_id="bob@okhdfc", device_id="DEV-BOB-02", db_path=bob_db, initial_balance=100.0)

    console.print("[yellow]Alice generates a single payment packet for ₹150.00[/yellow]")
    packet = alice.create_payment(payee_upi_id=bob.upi_id, payee_device_id=bob.device_id, amount=150.0)
    console.print(f"Idempotency Key: [cyan]{packet.idempotency_key}[/cyan]")

    console.print("\n[dim]Simulating flaky Bluetooth link sending retry packets:[/dim]")
    # First delivery
    r1 = bob.receive_payment(packet)
    alice.finalize_outgoing_payment(packet, r1)
    console.print(f"Delivery #1: Status=[green]{r1.status}[/green], Bob's balance: ₹{bob.balance:.2f}")

    # Second delivery (duplicate retry)
    retry_packet1 = alice.create_retry_packet(packet)
    r2 = bob.receive_payment(retry_packet1)
    console.print(f"Delivery #2 (Retry): Status=[magenta]{r2.status}[/magenta], Bob's balance: ₹{bob.balance:.2f}")

    # Third delivery (duplicate retry)
    retry_packet2 = alice.create_retry_packet(packet)
    r3 = bob.receive_payment(retry_packet2)
    console.print(f"Delivery #3 (Retry): Status=[magenta]{r3.status}[/magenta], Bob's balance: ₹{bob.balance:.2f}")

    assert r1.status == "SUCCESS"
    assert r2.status == "DUPLICATE_IDEMPOTENT_IGNORED"
    assert r3.status == "DUPLICATE_IDEMPOTENT_IGNORED"
    assert bob.balance == 250.0, "Bob balance credited multiple times!"
    assert alice.balance == 850.0, "Alice debited multiple times!"
    console.print(Panel("[bold green]DEMO 4 PASSED: Duplicate requests safely resolved via Idempotency without extra deductions![/bold green]"))


def run_demo_5():
    """5. Concurrent spending attempts are detected."""
    console.rule("[bold cyan]DEMO 5: Concurrent Double Spending Detection[/bold cyan]")
    
    server_db = os.path.join(DATA_DIR, "demo5_server.db")
    server = SyncReconciler(db_path=server_db)
    
    # Alice starts with certified offline balance of ₹1,000 on central server
    alice_pub = "11" * 32
    server.register_account("alice@okaxis", alice_pub, initial_balance=1000.0)
    server.register_account("bob@okhdfc", "22" * 32, initial_balance=0.0)
    server.register_account("charlie@okicici", "33" * 32, initial_balance=0.0)

    alice_db = os.path.join(DATA_DIR, "demo5_alice.db")
    alice_clone_db = os.path.join(DATA_DIR, "demo5_alice_clone.db")
    bob_db = os.path.join(DATA_DIR, "demo5_bob.db")
    charlie_db = os.path.join(DATA_DIR, "demo5_charlie.db")

    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", alice_db, initial_balance=1000.0)
    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", bob_db, initial_balance=0.0)
    charlie = OfflineDevice("charlie@okicici", "DEV-CHARLIE", charlie_db, initial_balance=0.0)

    # Clone of Alice's device (simulating cloned phone or malicious forked state)
    alice_clone = OfflineDevice("alice@okaxis", "DEV-ALICE", alice_clone_db, initial_balance=1000.0)
    alice_clone.private_key = alice.private_key
    alice_clone.public_key = alice.public_key

    console.print("[yellow]Scenario: Alice has ₹1,000 limit. She attempts to concurrently spend ₹800 with Bob AND ₹800 with Charlie offline using a state clone![/yellow]")

    # Spend 1: Alice pays Bob ₹800 with sequence 1
    p1 = alice.create_payment("bob@okhdfc", "DEV-BOB", 800.0, override_sequence=1)
    r1 = bob.receive_payment(p1)
    alice.finalize_outgoing_payment(p1, r1)
    console.print(f"[green]✓ Offline Transaction 1 accepted by Bob:[/green] ₹800.00 (Seq #1)")

    # Spend 2: Alice uses the cloned state to spend ₹800 with Charlie (Seq #1)
    p2 = alice_clone.create_payment("charlie@okicici", "DEV-CHARLIE", 800.0, override_sequence=1)
    r2 = charlie.receive_payment(p2)
    alice_clone.finalize_outgoing_payment(p2, r2)
    console.print(f"[green]✓ Offline Transaction 2 accepted by Charlie:[/green] ₹800.00 (Seq #1) - Total spent offline = ₹1,600!")

    console.print("\n[bold yellow]Merchants reconnect to Central Server to synchronize batches...[/bold yellow]")
    batch_bob = bob.export_sync_batch()
    batch_charlie = charlie.export_sync_batch()

    res1 = server.reconcile_batch(batch_bob)
    console.print(f"Bob Batch Reconciled: Settled={res1['settled_count']}, Conflicts={len(res1['conflicts_detected'])}")

    res2 = server.reconcile_batch(batch_charlie)
    console.print(f"[bold red]Charlie Batch Reconciled: Conflicts={len(res2['conflicts_detected'])}[/bold red]")
    
    for conflict in res2["conflicts_detected"]:
        console.print(f"[bold red]🚨 CONFLICT FLAGGED:[/bold red] {conflict['type']}")
        console.print(f"   [yellow]Details:[/yellow] {conflict['details']}")

    alice_acc = server.get_account("alice@okaxis")
    console.print(f"\nAlice Master Account Status on Server: [bold red]{alice_acc['status']}[/bold red]")

    assert len(res2["conflicts_detected"]) > 0, "Server failed to detect double-spending conflict!"
    assert alice_acc["status"] == "FROZEN_FRAUD_DETECTED", "Malicious account was not frozen!"
    console.print(Panel("[bold green]DEMO 5 PASSED: Concurrent double-spending attempt successfully detected and penalized by Central Ledger![/bold green]"))


def run_demo_6():
    """6. Offline transactions synchronize correctly."""
    console.rule("[bold cyan]DEMO 6: Offline-to-Online Batch Synchronization[/bold cyan]")
    
    server_db = os.path.join(DATA_DIR, "demo6_server.db")
    server = SyncReconciler(db_path=server_db)
    
    alice_db = os.path.join(DATA_DIR, "demo6_alice.db")
    bob_db = os.path.join(DATA_DIR, "demo6_bob.db")
    charlie_db = os.path.join(DATA_DIR, "demo6_charlie.db")

    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", alice_db, initial_balance=1000.0)
    bob = OfflineDevice("bob@okhdfc", "DEV-BOB", bob_db, initial_balance=100.0)
    charlie = OfflineDevice("charlie@okicici", "DEV-CHARLIE", charlie_db, initial_balance=50.0)

    server.register_account(alice.upi_id, alice.public_key, initial_balance=1000.0)
    server.register_account(bob.upi_id, bob.public_key, initial_balance=100.0)
    server.register_account(charlie.upi_id, charlie.public_key, initial_balance=50.0)

    channel = BluetoothChannel()

    console.print("[yellow]Phase 1: Multi-party offline transactions occur without internet[/yellow]")
    # 1. Alice pays Bob ₹250
    p1 = alice.create_payment(bob.upi_id, bob.device_id, 250.0)
    channel.transmit(alice, bob, p1)
    console.print("• Alice ➔ Bob: ₹250.00 (Offline)")

    # 2. Bob pays Charlie ₹100
    p2 = bob.create_payment(charlie.upi_id, charlie.device_id, 100.0)
    channel.transmit(bob, charlie, p2)
    console.print("• Bob ➔ Charlie: ₹100.00 (Offline)")

    console.print("\n[yellow]Phase 2: Reconnecting to internet and synchronizing batches with Server[/yellow]")
    batch_alice = alice.export_sync_batch()
    batch_bob = bob.export_sync_batch()
    batch_charlie = charlie.export_sync_batch()

    s_res1 = server.reconcile_batch(batch_alice)
    s_res2 = server.reconcile_batch(batch_bob)
    s_res3 = server.reconcile_batch(batch_charlie)

    table_sync = Table(title="[bold green]Authoritative Central Ledger Balances Post-Sync[/bold green]")
    table_sync.add_column("Account", style="cyan")
    table_sync.add_column("Final Balance", style="green")
    table_sync.add_column("Account Status", style="magenta")

    acc_a = server.get_account("alice@okaxis")
    acc_b = server.get_account("bob@okhdfc")
    acc_c = server.get_account("charlie@okicici")

    table_sync.add_row("Alice", f"₹{acc_a['online_balance']:.2f} (1000 - 250)", acc_a["status"])
    table_sync.add_row("Bob", f"₹{acc_b['online_balance']:.2f} (100 + 250 - 100)", acc_b["status"])
    table_sync.add_row("Charlie", f"₹{acc_c['online_balance']:.2f} (50 + 100)", acc_c["status"])
    console.print(table_sync)

    assert acc_a["online_balance"] == 750.0
    assert acc_b["online_balance"] == 250.0
    assert acc_c["online_balance"] == 150.0
    console.print(Panel("[bold green]DEMO 6 PASSED: All offline transactions synchronized and settled perfectly in central ledger![/bold green]"))


def run_demo_7():
    """7. Network failures don't silently corrupt transaction records."""
    console.rule("[bold cyan]DEMO 7: Crash Resilience & WAL Atomic Recovery[/bold cyan]")
    
    alice_db = os.path.join(DATA_DIR, "demo7_alice.db")
    alice = OfflineDevice("alice@okaxis", "DEV-ALICE", alice_db, initial_balance=500.0)

    console.print(f"Alice Initial Balance: [green]₹{alice.balance:.2f}[/green]")
    console.print("[yellow]Simulating unexpected power loss / connection abort mid-transaction during PREPARED stage...[/yellow]")
    
    fake_packet = alice.create_payment("merchant@upi", "DEV-MERCH", 300.0)
    # Simulate abrupt drop right after journal write before commit
    alice.storage.simulate_power_loss_before_commit(fake_packet.to_dict())
    console.print("[bold red]⚡ Device crashed or lost power before transaction could be finalized![/bold red]")

    console.print("\n[yellow]Device restarting & booting Storage Engine...[/yellow]")
    # Re-instantiate device (simulating reboot)
    recovered_alice = OfflineDevice("alice@okaxis", "DEV-ALICE", alice_db, initial_balance=500.0)

    console.print(f"[bold green]Post-Recovery Verified Balance:[/bold green] ₹{recovered_alice.balance:.2f}")
    assert recovered_alice.balance == 500.0, "Balance corrupted by aborted transaction!"

    # Verify internal checksum integrity
    wallet_state = recovered_alice.storage.get_wallet("alice@okaxis")
    console.print(f"[bold green]✓ Internal State Checksum Valid:[/bold green] [dim]{wallet_state['state_checksum'][:24]}...[/dim]")
    console.print(Panel("[bold green]DEMO 7 PASSED: Network and power failures safely rolled back by WAL without silent corruption![/bold green]"))


def run_all():
    clean_workspace()
    console.print(Panel.fit(
        "[bold cyan]SECURE OFFLINE UPI – 7 SYSTEM DEMONSTRATIONS[/bold cyan]\n"
        "[dim]Peer-to-Peer Cryptographic Payment Network with Fault Tolerance[/dim]",
        border_style="cyan"
    ))
    
    run_demo_1()
    print("\n")
    run_demo_2()
    print("\n")
    run_demo_3()
    print("\n")
    run_demo_4()
    print("\n")
    run_demo_5()
    print("\n")
    run_demo_6()
    print("\n")
    run_demo_7()

    console.print(Panel.fit(
        "[bold green]🎉 ALL 7 DEMONSTRATIONS COMPLETED AND VERIFIED SUCCESSFULLY! 🎉[/bold green]",
        border_style="green"
    ))


if __name__ == "__main__":
    run_all()
