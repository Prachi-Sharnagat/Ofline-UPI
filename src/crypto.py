"""
Cryptographic module for Secure Offline UPI.
Implements Ed25519 digital signatures, canonical hashing, nonce generation,
and tamper-evident hash chaining.
"""

import json
import os
import hashlib
from typing import Dict, Any, Tuple
from cryptography.hazmat.primitives.asymmetric import ed25519
from cryptography.hazmat.primitives import serialization
from cryptography.exceptions import InvalidSignature


def generate_keypair() -> Tuple[str, str]:
    """
    Generates a new Ed25519 private and public keypair.
    Returns (private_key_hex, public_key_hex).
    """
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
    """
    Serializes a dictionary into canonical deterministic JSON format
    (sorted keys, compact delimiters, UTF-8 encoding).
    """
    return json.dumps(data, sort_keys=True, separators=(',', ':')).encode('utf-8')


def hash_data(data: Any) -> str:
    """
    Computes SHA-256 hash of data (dict, str, or bytes).
    """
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
    """
    Generates a cryptographically secure random nonce (hex string).
    """
    return os.urandom(length).hex()


def sign_payload(private_key_hex: str, payload: Dict[str, Any]) -> str:
    """
    Signs a dictionary payload with an Ed25519 private key.
    Excludes existing 'signature' field if present.
    Returns the signature in hex.
    """
    payload_to_sign = {k: v for k, v in payload.items() if k != 'signature'}
    data_bytes = canonical_json(payload_to_sign)
    
    priv_key = ed25519.Ed25519PrivateKey.from_private_bytes(bytes.fromhex(private_key_hex))
    signature = priv_key.sign(data_bytes)
    return signature.hex()


def verify_signature(public_key_hex: str, payload: Dict[str, Any], signature_hex: str) -> bool:
    """
    Verifies an Ed25519 digital signature against a dictionary payload.
    Excludes 'signature' field from the verification payload.
    Returns True if valid, False otherwise.
    """
    try:
        payload_to_verify = {k: v for k, v in payload.items() if k != 'signature'}
        data_bytes = canonical_json(payload_to_verify)
        
        pub_key = ed25519.Ed25519PublicKey.from_public_bytes(bytes.fromhex(public_key_hex))
        pub_key.verify(bytes.fromhex(signature_hex), data_bytes)
        return True
    except (InvalidSignature, ValueError, Exception):
        return False
