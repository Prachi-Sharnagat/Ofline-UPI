"""
Simulated Peer-to-Peer Bluetooth Low Energy (BLE) / Acoustic Channel.
Supports intentional adversary injection for security demonstrations:
- Packet capture and replay
- Packet payload tampering
- Duplicate packet transmission
- Sudden packet drops / disconnection mid-flight
"""

import copy
from typing import Dict, Any, Optional
from .models import TransactionPacket, TransactionReceipt


class SimulatedP2PChannel:
    def __init__(self, name: str = "BLE-P2P"):
        self.name = name
        self.captured_packets = []
        self.drop_next_packet = False
        self.duplicate_count = 1

    def capture_packet(self, packet: TransactionPacket) -> TransactionPacket:
        """Snoops on the wireless medium and captures a copy of the packet."""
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
        Transmits a packet from sender to receiver across the simulated wireless link.
        Can apply man-in-the-middle attacks if configured.
        """
        packet_to_send = copy.deepcopy(packet)

        # Adversary Tampering Simulation
        if tamper_amount is not None:
            packet_to_send.amount = tamper_amount
        if tamper_payee is not None:
            packet_to_send.payee_upi_id = tamper_payee

        # Sudden link drop simulation
        if self.drop_next_packet:
            self.drop_next_packet = False
            return TransactionReceipt(
                tx_id=packet_to_send.tx_id,
                status="NETWORK_DISCONNECTED",
                payer_upi_id=packet_to_send.payer_upi_id,
                payee_upi_id=packet_to_send.payee_upi_id,
                amount=packet_to_send.amount,
                sequence_number=packet_to_send.sequence_number,
                error_message="BLE Connection dropped during packet transmission!"
            )

        # Receiver processes incoming packet
        receipt = receiver_device.receive_payment(packet_to_send)

        # If transaction succeeded, sender finalizes debit
        if receipt.status == "SUCCESS":
            sender_device.finalize_outgoing_payment(packet, receipt)

        return receipt
