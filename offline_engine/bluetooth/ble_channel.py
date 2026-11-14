"""
Offline Engine - Bluetooth Communication Subsystem.
Models Bluetooth Low Energy (BLE) / Acoustic P2P protocol packet transmission,
channel security, and intentional adversary injection (tamper, replay, connection drop).
"""

import copy
from typing import Optional, List
from ..models import TransactionPacket, TransactionReceipt


class BluetoothChannel:
    def __init__(self, channel_id: str = "BLE-P2P-CH01"):
        self.channel_id = channel_id
        self.captured_packets: List[TransactionPacket] = []
        self.drop_next_packet = False

    def capture_packet(self, packet: TransactionPacket) -> TransactionPacket:
        """Adversary sniffs the BLE airwaves and saves a copy of the packet."""
        cloned = copy.deepcopy(packet)
        self.captured_packets.append(cloned)
        return cloned

    def transmit(
        self,
        sender_device,
        receiver_device,
        packet: TransactionPacket,
        tamper_amount: Optional[float] = None,
        tamper_payee: Optional[str] = None
    ) -> TransactionReceipt:
        """
        Transmits a packet across the wireless BLE medium.
        Supports simulating in-flight tampering and connection drops.
        """
        packet_to_send = copy.deepcopy(packet)

        # Adversary Tampering Simulation
        if tamper_amount is not None:
            packet_to_send.amount = tamper_amount
        if tamper_payee is not None:
            packet_to_send.payee_upi_id = tamper_payee

        # Abrupt wireless disconnection simulation
        if self.drop_next_packet:
            self.drop_next_packet = False
            return TransactionReceipt(
                tx_id=packet_to_send.tx_id,
                status="NETWORK_DISCONNECTED",
                payer_upi_id=packet_to_send.payer_upi_id,
                payee_upi_id=packet_to_send.payee_upi_id,
                amount=packet_to_send.amount,
                sequence_number=packet_to_send.sequence_number,
                error_message="BLE Connection dropped during transmission!"
            )

        # Receiver processes incoming packet
        receipt = receiver_device.receive_payment(packet_to_send)

        # If transaction succeeded, sender finalizes debit
        if receipt.status == "SUCCESS":
            sender_device.finalize_outgoing_payment(packet, receipt)

        return receipt
