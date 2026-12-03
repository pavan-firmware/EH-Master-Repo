# EH HOME — Phase 7B Realtime SSE & Worker Architecture Specification

- **Status:** `ACCEPTED`
- **Date:** 2026-08-26
- **Relevant Components:** `backend/src/services/realtime-event-bus.js`, `backend/src/api/realtime-stream.router.js`, `backend/src/workers/`, `packages/contracts`

---

## 1. End-to-End Realtime Event Flow

```
ESP32 / Device Simulator
       │
       ▼ (MQTT over mTLS Port 8883)
  EMQX Broker
       │
       ▼ (QoS 1 State / Event Ingestion)
MqttDeviceTransport (backend)
       │
       ▼
DeviceEventTelemetryIngestionService / DeviceCommandService
       │
       ▼
PostgreSQL / Relational DB Transaction COMMIT (Authoritative State)
       │
       ▼
RealtimeEventBus.publish({ homeId, eventType, payload })
       │
       ▼
SSE Connection Router (GET /api/v1/homes/:homeId/stream)
       │
       ▼ (HTTP text/event-stream)
App Clients / Subscribed Listeners
```

---

## 2. Realtime Event Envelope (`SSEEventEnvelope`)

All SSE events follow canonical contract formatting:

```json
{
  "schemaVersion": 1,
  "eventId": "0194fe23-7a1b-7890-a123-sse000000001",
  "type": "device.state",
  "occurredAt": "2026-08-26T17:00:00.000Z",
  "homeId": "0194fe23-7a1b-7890-a123-home0000000a",
  "deviceId": "0194fe23-7a1b-7890-a123-45678900000a",
  "payload": {
    "connectionState": "ONLINE",
    "channels": [
      { "channelIndex": 1, "reportedState": { "power": true }, "confidence": "CONFIRMED" }
    ]
  }
}
```

### Initial Event Types
- `device.state`: Authoritative device state updates
- `device.event`: Hardware physical switch toggle events
- `device.availability`: LWT and STALE heartbeat connection state changes
- `command.receipt`: Device command ACK / APPLIED / FAILED / TIMEOUT receipts
- `telemetry.update`: Sensor and energy telemetry reports

---

## 3. Background Workers Responsibilities

| Worker | File | Frequency | Responsibility |
|---|---|---|---|
| Device STALE Detector | `device-stale-detector.js` | 15s | Identifies devices where `lastSeenAt` exceeds 45s, sets `OFFLINE`/`STALE`, and emits `device.availability` event |
| Command Timeout Worker | `command-timeout-worker.js` | 10s | Finds `SENT`/`CREATED` commands past `expiresAt`, transitions status to `TIMEOUT`/`EXPIRED`, emits `command.receipt` event |
| Outbox Retry Worker | `outbox-retry-worker.js` | 5s | Retries pending `outbox` records with exponential backoff up to max retry attempts |
| Worker Runner | `worker-runner.js` | — | Lifecycle runner supporting clean start, stop, and graceful shutdown |

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
