# EH Home — Real Values Location Map & Architecture

## 1. Environment Classification

| Value Category | Storage Location | Loading Mechanism | Environment Scope | Secret |
| :--- | :--- | :--- | :--- | :--- |
| **Backend Base URL** | `.env` / `AppConfig` | Environment Variable / BuildConfig | DEV / STAGING / PROD | No |
| **Database URL** | `.env` (`DATABASE_URL`) | Node `process.env` | Backend Runtime | Yes |
| **Redis URL** | `.env` (`REDIS_URL`) | Node `process.env` | Backend Runtime | Yes |
| **MQTT Broker Host/Port**| `.env` (`MQTT_BROKER_URL`) | Node `process.env` / Config | DEV / STAGING / PROD | No |
| **MQTT TLS/mTLS Port** | `.env` (`MQTT_TLS_PORT`) | Node `process.env` | 8883 (mTLS) | No |
| **JWT Keypair (RS256)**| Disk Files (`/etc/eh/jwt/`) | File Path via `process.env` | Backend Runtime | Yes |
| **mTLS Root CA** | Disk Files (`/etc/eh/certs/`) | File Path via `process.env` | Backend / ESP32 | Public Cert |
| **Device Factory Identity** | ESP32 NVS (`fact_v2`) | Non-Volatile Flash partition | Hardware Factory | Secret (HMAC/Cert) |
| **BLE Protocol Constants** | `packages/contracts` | Compile-time constants | Multi-platform | No |

## 2. Security Separation Principles
1. **Source Code**: Contains zero secrets, passwords, or private keys.
2. **Configuration**: Supplied exclusively through environment variables or secure credential files.
3. **Hardware Factory Identity**: Preserved in write-protected NVS `fact_v2` and NEVER wiped during normal operation or remote unclaim.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
