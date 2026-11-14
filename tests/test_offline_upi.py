"""
Unit and Integration Test Suite for Secure Offline UPI.
Covers all 7 demonstration scenarios with automated assertions
using offline_engine, sync_engine, and backend architectures.
"""

import os
import uuid
import tempfile
import pytest
from offline_engine.device import OfflineDevice
from offline_engine.bluetooth.ble_channel import BluetoothChannel
from sync_engine.reconciliation.reconciler import SyncReconciler
from offline_engine.crypto.crypto_service import generate_keypair, sign_payload, verify_signature


@pytest.fixture
def test_dir():
    d = os.path.join(tempfile.gettempdir(), f"offline_upi_test_{uuid.uuid4().hex}")
    os.makedirs(d, exist_ok=True)
    yield d


def test_1_offline_exchange(test_dir):
    """1. Two devices exchange money without internet."""
    alice = OfflineDevice("alice@upi", "DEV-A", os.path.join(test_dir, "a1.db"), initial_balance=500.0)
    bob = OfflineDevice("bob@upi", "DEV-B", os.path.join(test_dir, "b1.db"), initial_balance=100.0)
    channel = BluetoothChannel()

    packet = alice.create_payment(bob.upi_id, bob.device_id, 200.0)
    receipt = channel.transmit(alice, bob, packet)

    assert receipt.status == "SUCCESS"
    assert alice.balance == 300.0
    assert bob.balance == 300.0


def test_2_replay_attack_prevention(test_dir):
    """2. Captured payment packets cannot be reused."""
    alice = OfflineDevice("alice@upi", "DEV-A", os.path.join(test_dir, "a2.db"), initial_balance=500.0)
    bob = OfflineDevice("bob@upi", "DEV-B", os.path.join(test_dir, "b2.db"), initial_balance=100.0)
    channel = BluetoothChannel()

    packet = alice.create_payment(bob.upi_id, bob.device_id, 150.0)
    captured = channel.capture_packet(packet)

    # Legitimate spend
    r1 = channel.transmit(alice, bob, packet)
    assert r1.status == "SUCCESS"
    assert bob.balance == 250.0

    # Attacker tries to replay captured packet
    replay_receipt = bob.receive_payment(captured)
    assert replay_receipt.status == "REPLAY_ATTACK_REJECTED"
    assert bob.balance == 250.0  # Balance untouched


def test_3_signature_tamper_detection(test_dir):
    """3. Modified payment amounts fail signature verification."""
    alice = OfflineDevice("alice@upi", "DEV-A", os.path.join(test_dir, "a3.db"), initial_balance=500.0)
    bob = OfflineDevice("bob@upi", "DEV-B", os.path.join(test_dir, "b3.db"), initial_balance=100.0)
    channel = BluetoothChannel()

    packet = alice.create_payment(bob.upi_id, bob.device_id, 50.0)
    # MITM tampers amount to 5000.0
    receipt = channel.transmit(alice, bob, packet, tamper_amount=5000.0)

    assert receipt.status == "TAMPER_DETECTED"
    assert bob.balance == 100.0
    assert alice.balance == 500.0


def test_4_duplicate_requests_idempotency(test_dir):
    """4. Duplicate requests don't cause duplicate deductions."""
    alice = OfflineDevice("alice@upi", "DEV-A", os.path.join(test_dir, "a4.db"), initial_balance=600.0)
    bob = OfflineDevice("bob@upi", "DEV-B", os.path.join(test_dir, "b4.db"), initial_balance=50.0)

    packet = alice.create_payment(bob.upi_id, bob.device_id, 100.0)
    
    # 1st delivery
    r1 = bob.receive_payment(packet)
    alice.finalize_outgoing_payment(packet, r1)
    assert r1.status == "SUCCESS"
    assert bob.balance == 150.0
    assert alice.balance == 500.0

    # 2nd & 3rd retries
    retry_packet1 = alice.create_retry_packet(packet)
    r2 = bob.receive_payment(retry_packet1)
    assert r2.status == "DUPLICATE_IDEMPOTENT_IGNORED"

    retry_packet2 = alice.create_retry_packet(packet)
    r3 = bob.receive_payment(retry_packet2)
    assert r3.status == "DUPLICATE_IDEMPOTENT_IGNORED"

    assert bob.balance == 150.0
    assert alice.balance == 500.0


def test_5_concurrent_double_spending_detection(test_dir):
    """5. Concurrent spending attempts are detected."""
    server = SyncReconciler(os.path.join(test_dir, "server5.db"))
    server.register_account("alice@upi", "dummy_pub", initial_balance=1000.0)
    server.register_account("bob@upi", "dummy_pub", initial_balance=0.0)
    server.register_account("charlie@upi", "dummy_pub", initial_balance=0.0)

    alice = OfflineDevice("alice@upi", "DEV-A", os.path.join(test_dir, "a5.db"), initial_balance=1000.0)
    alice_clone = OfflineDevice("alice@upi", "DEV-A", os.path.join(test_dir, "a5_clone.db"), initial_balance=1000.0)
    alice_clone.private_key = alice.private_key
    alice_clone.public_key = alice.public_key

    bob = OfflineDevice("bob@upi", "DEV-B", os.path.join(test_dir, "b5.db"), initial_balance=0.0)
    charlie = OfflineDevice("charlie@upi", "DEV-C", os.path.join(test_dir, "c5.db"), initial_balance=0.0)

    # Alice pays Bob 700 with Seq 1
    p1 = alice.create_payment("bob@upi", "DEV-B", 700.0, override_sequence=1)
    r1 = bob.receive_payment(p1)
    alice.finalize_outgoing_payment(p1, r1)

    # Alice clone concurrently pays Charlie 700 with Seq 1 (Total = 1400 > 1000)
    p2 = alice_clone.create_payment("charlie@upi", "DEV-C", 700.0, override_sequence=1)
    r2 = charlie.receive_payment(p2)
    alice_clone.finalize_outgoing_payment(p2, r2)

    # Sync
    res1 = server.reconcile_batch(bob.export_sync_batch())
    assert res1["settled_count"] == 1

    res2 = server.reconcile_batch(charlie.export_sync_batch())
    assert len(res2["conflicts_detected"]) > 0
    assert res2["conflicts_detected"][0]["type"] == "DOUBLE_SPENDING_FORK_DETECTED"
    
    acc = server.get_account("alice@upi")
    assert acc["status"] == "FROZEN_FRAUD_DETECTED"


def test_6_offline_synchronization(test_dir):
    """6. Offline transactions synchronize correctly."""
    server = SyncReconciler(os.path.join(test_dir, "server6.db"))
    alice = OfflineDevice("alice@upi", "DEV-A", os.path.join(test_dir, "a6.db"), initial_balance=1000.0)
    bob = OfflineDevice("bob@upi", "DEV-B", os.path.join(test_dir, "b6.db"), initial_balance=200.0)
    channel = BluetoothChannel()

    server.register_account(alice.upi_id, alice.public_key, 1000.0)
    server.register_account(bob.upi_id, bob.public_key, 200.0)

    # Alice pays Bob 300 offline
    p = alice.create_payment(bob.upi_id, bob.device_id, 300.0)
    channel.transmit(alice, bob, p)

    # Sync
    server.reconcile_batch(alice.export_sync_batch())
    server.reconcile_batch(bob.export_sync_batch())

    acc_a = server.get_account("alice@upi")
    acc_b = server.get_account("bob@upi")

    assert acc_a["online_balance"] == 700.0
    assert acc_b["online_balance"] == 500.0


def test_7_crash_resilience_wal(test_dir):
    """7. Network failures don't silently corrupt transaction records."""
    db_file = os.path.join(test_dir, "a7.db")
    alice = OfflineDevice("alice@upi", "DEV-A", db_file, initial_balance=800.0)

    # Simulate abrupt abort during write
    pkt = alice.create_payment("merch@upi", "DEV-M", 250.0)
    alice.storage.simulate_power_loss_before_commit(pkt.to_dict())

    # Restart device (crash recovery)
    recovered = OfflineDevice("alice@upi", "DEV-A", db_file, initial_balance=800.0)
    assert recovered.balance == 800.0

    # Verify state checksum is valid
    state = recovered.storage.get_wallet("alice@upi")
    assert state["status"] == "ACTIVE"
