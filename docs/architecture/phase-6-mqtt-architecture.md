# EH HOME — Phase 6 Transport-Neutral MQTT Architecture

- **Status:** `ACCEPTED`
- **Date:** 2026-08-25
- **Relevant Components:** `backend/src/services`, `backend/src/shared`, `firmware/common/mqtt_transport`

---

## 1. Transport Neutrality & Outbox Boundary

To prevent vendor lock-in and decouple business domain logic from communication details, all device command operations depend strictly on the `IDeviceTransport` interface.

```
API Request (Authenticated Actor Context)
      │
      ▼
HomeMembership / DeviceAuthorization Check
      │
      ▼
DeviceCommandService
      │
      ▼
DB Transaction (PostgreSQL)
  ├── Insert into device_commands (Idempotency Key Check)
  └── Insert into outbox_events
      │
      ▼
Transaction COMMIT
      │
      ▼
Outbox Processor / Transport Router
      │
      ▼
MqttDeviceTransport (Adapter)
      │
      ▼
EMQX Broker (mTLS Port 8883)
      │
      ▼
ESP32 Device (Hardware HAL)
```

Commands are **NEVER** published to the MQTT broker prior to database transaction commitment.

---

## 2. Command Receipt Correlation & Idempotency

- **Receipt Correlation**: Every `CommandReceipt` envelope contains `commandId`, matching the original `Command.commandId`.
- **Hardware Idempotency**: Devices track `deviceId + idempotencyKey` in volatile RAM / flash ring buffer. Under MQTT QoS 1 redelivery, duplicate commands produce a deterministic receipt without re-actuating hardware relays.
- **Expiration Safety**: Devices check `expiresAt` timestamp upon receipt. Expired commands produce `status: "EXPIRED"` without triggering hardware action.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
