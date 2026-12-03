# EH Home — Real Value Application Plan

## 1. Value Collection Table

| Key | DEV Requirement | PROD Requirement | Loading Location |
| :--- | :--- | :--- | :--- |
| `BACKEND_BASE_URL` | Explicit Dev Host/LAN | Fully Qualified Domain (HTTPS) | Backend / Flutter AppConfig |
| `PORT` | 3000 | 3000 / 8080 (Reverse Proxy) | `backend/.env` |
| `DATABASE_URL` | PostgreSQL / SQLite test | Managed PostgreSQL | `backend/.env` |
| `REDIS_URL` | Redis 7.x | Cluster Redis with TLS | `backend/.env` |
| `MQTT_BROKER_URL` | EMQX 5.8 | Production EMQX Cluster | `backend/.env` |
| `MQTT_TLS_PORT` | 8883 | 8883 (mTLS Enforced) | `backend/.env` |
| `JWT_PRIVATE_KEY` | Development RSA Key | Cloud HSM / Vault / Mounted Secret | File Path |
| `MQTT_CA_FILE` | Dev Root CA Cert | Production Root CA Cert | File Path |

## 2. Reconciled Boundaries
- Flutter client reads backend base URL dynamically from runtime configuration or build flavor.
- ESP32 hardware connects to MQTT broker via mTLS on port 8883 using provisioned device certificates.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
