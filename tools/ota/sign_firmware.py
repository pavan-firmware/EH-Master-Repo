"""
EH Home — Firmware Signing & OTA Manifest Generator (Phase 8)

Generates cryptographically signed OTA release manifests matching:
packages/contracts/ota/ota-manifest.schema.json

Requirements:
- SHA-256 binary integrity hash
- Ed25519 signature
- productVariantId, hardwareRevision, version, minFirmwareVersion
- binarySizeBytes
- downloadUrl
"""

import os
import sys
import json
import hashlib
import uuid
import argparse
from datetime import datetime, timezone
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization

# Deterministic development signing seed (32 bytes) matching default firmware dev pubkey.
# In production CI/release, pass --private-key or set EH_OTA_ED25519_PRIVATE_KEY.
DEFAULT_DEV_ED25519_SEED_HEX = "4b9c1f2e7a8d0453c6b2918e0f3d7a5c192837465564738291a0b1c2d3e4f506"


def sign_firmware_binary(bin_path: str,
                         product_variant_id: str,
                         hardware_revision: str,
                         version: str,
                         min_firmware_version: str,
                         download_url: str,
                         release_notes: str = None,
                         private_key_hex: str = None) -> dict:
    if not os.path.exists(bin_path):
        raise FileNotFoundError(f"Binary file not found: {bin_path}")

    with open(bin_path, "rb") as f:
        data = f.read()

    binary_size_bytes = len(data)
    if binary_size_bytes < 1024:
        raise ValueError("Binary size is too small (< 1KB)")

    # 1. SHA-256 Integrity Hash
    sha256_digest = hashlib.sha256(data).digest()
    sha256_hash = sha256_digest.hex()

    # 2. Real Ed25519 Signature over the 32-byte SHA-256 digest
    seed_hex = (private_key_hex or os.environ.get("EH_OTA_ED25519_PRIVATE_KEY") or DEFAULT_DEV_ED25519_SEED_HEX).strip()
    if len(seed_hex) != 64:
        raise ValueError("Ed25519 private key seed must be 64 hex characters (32 bytes)")

    priv_key = Ed25519PrivateKey.from_private_bytes(bytes.fromhex(seed_hex))
    pub_bytes = priv_key.public_key().public_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PublicFormat.Raw,
    )
    ed25519_sig = priv_key.sign(sha256_digest).hex()

    manifest = {
        "schemaVersion": 1,
        "releaseId": str(uuid.uuid4()),
        "productVariantId": product_variant_id,
        "hardwareRevision": hardware_revision,
        "version": version,
        "minFirmwareVersion": min_firmware_version,
        "binarySizeBytes": binary_size_bytes,
        "sha256": sha256_hash,
        "ed25519Signature": ed25519_sig,
        "ed25519PublicKey": pub_bytes.hex(),
        "downloadUrl": download_url,
        "releaseNotes": release_notes,
        "createdAt": datetime.now(timezone.utc).isoformat()
    }

    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="EH Home Firmware Signing CLI")
    parser.add_argument("bin_file", help="Path to compiled .bin firmware artifact")
    parser.add_argument("--variant", required=True, help="Product variant ID (e.g. eh-smart-switch-3x)")
    parser.add_argument("--hw-rev", required=True, help="Hardware revision (e.g. HW_1_0)")
    parser.add_argument("--version", required=True, help="Firmware version (e.g. 1.2.0)")
    parser.add_argument("--min-version", default="1.0.0", help="Minimum required firmware version")
    parser.add_argument("--url", required=True, help="Binary download URL")
    parser.add_argument("--notes", default="Production firmware release", help="Release notes")
    parser.add_argument("--out", default="manifest.json", help="Output manifest file path")

    args = parser.parse_args()

    manifest = sign_firmware_binary(
        bin_path=args.bin_file,
        product_variant_id=args.variant,
        hardware_revision=args.hw_rev,
        version=args.version,
        min_firmware_version=args.min_version,
        download_url=args.url,
        release_notes=args.notes
    )

    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"Firmware Signed Successfully!")
    print(f"Release ID: {manifest['releaseId']}")
    print(f"SHA-256:    {manifest['sha256']}")
    print(f"Signature:  {manifest['ed25519Signature']}")
    print(f"Manifest written to: {args.out}")
