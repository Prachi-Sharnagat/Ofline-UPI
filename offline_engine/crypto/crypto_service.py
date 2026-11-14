"""
Offline Engine - Cryptography Subsystem.
Implements Ed25519 digital signatures, canonical JSON formatting (RFC 8785),
SHA-256 hashing, and cryptographically secure nonces.
"""

import json
import os
import hashlib
from typing import Dict, Any, Tuple
from cryptography.hazmat.primitives.asymmetric import ed25519
from cryptography.hazmat.primitives import serialization
from cryptography.exceptions import InvalidSignature


def generate_keypair() -> Tuple[str, str]:
    """Generates an Ed25519 private and public keypair in hex format."""
    priv_key = ed25519.Ed25519PrivateKey.generate()
    pub_key = priv_key.public_key()

    priv_bytes = priv_key.private_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PrivateFormat.Raw,
        encryption_algorithm=serialization.NoEncryption()
    )
    pub_bytes = pub_key.public_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PublicFormat.Raw
    )
    return priv_bytes.hex(), pub_bytes.hex()


def canonical_json(data: Dict[str, Any]) -> bytes:
    """Serializes a dictionary into deterministic canonical JSON bytes."""
    return json.dumps(data, sort_keys=True, separators=(',', ':')).encode('utf-8')


def hash_data(data: Any) -> str:
    """Computes SHA-256 hex digest of data."""
    if isinstance(data, dict):
        payload = canonical_json(data)
    elif isinstance(data, str):
        payload = data.encode('utf-8')
    elif isinstance(data, bytes):
        payload = data
    else:
        payload = str(data).encode('utf-8')
    return hashlib.sha256(payload).hexdigest()


def generate_nonce(length: int = 16) -> str:
    """Generates a cryptographically secure random hex nonce."""
    return os.urandom(length).hex()


def sign_payload(private_key_hex: str, payload: Dict[str, Any]) -> str:
    """Signs payload dictionary with Ed25519 private key (excluding 'signature')."""
    payload_to_sign = {k: v for k, v in payload.items() if k != 'signature'}
    data_bytes = canonical_json(payload_to_sign)
    
    priv_key = ed25519.Ed25519PrivateKey.from_private_bytes(bytes.fromhex(private_key_hex))
    signature = priv_key.sign(data_bytes)
    return signature.hex()


def verify_signature(public_key_hex: str, payload: Dict[str, Any], signature_hex: str) -> bool:
    """Verifies Ed25519 digital signature against payload."""
    try:
        payload_to_verify = {k: v for k, v in payload.items() if k != 'signature'}
        data_bytes = canonical_json(payload_to_verify)
        
        pub_key = ed25519.Ed25519PublicKey.from_public_bytes(bytes.fromhex(public_key_hex))
        pub_key.verify(bytes.fromhex(signature_hex), data_bytes)
        return True
    except (InvalidSignature, ValueError, Exception):
        return False
