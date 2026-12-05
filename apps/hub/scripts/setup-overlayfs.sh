#!/usr/bin/env bash
# EH Home Smart Hub — OverlayFS & Persistent /data/eh-hub Provisioning Script
# Protects Raspberry Pi SD card from power-cut corruption while keeping SQLite WAL writable.
set -euo pipefail

DATA_DIR="${EH_HUB_DATA_DIR:-/data/eh-hub}"
SERVICE_FILE="/etc/systemd/system/eh-hub.service"

echo "[EH Hub] Ensuring writable persistent data directory at ${DATA_DIR}..."
sudo mkdir -p "${DATA_DIR}"
sudo chown -R ehpavan:ehpavan "${DATA_DIR}"
sudo chmod 750 "${DATA_DIR}"

if [ -f "${SERVICE_FILE}" ]; then
  if ! grep -q "EH_HUB_DATA_DIR=${DATA_DIR}" "${SERVICE_FILE}"; then
    echo "[EH Hub] Configuring EH_HUB_DATA_DIR=${DATA_DIR} in ${SERVICE_FILE}..."
    sudo sed -i "/^\[Service\]/a Environment=EH_HUB_DATA_DIR=${DATA_DIR}" "${SERVICE_FILE}"
    sudo systemctl daemon-reload
  fi
fi

if command -v raspi-config >/dev/null 2>&1; then
  echo "[EH Hub] Enabling Raspberry Pi read-only OverlayFS on root filesystem..."
  sudo raspi-config nonint enable_overlayfs 0
  echo "[EH Hub] OverlayFS enabled! Reboot the Pi for read-only rootfs to take effect."
else
  echo "[EH Hub] raspi-config not found; skipping OverlayFS kernel setup."
fi
