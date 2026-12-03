# ADR-000: [Short Title of Architectural Decision]

- **Status:** `PROPOSED` | `ACCEPTED` | `DEPRECATED` | `SUPERSEDED`
- **Date:** YYYY-MM-DD
- **Author:** [Author Name / Team]
- **Relevant Components:** `packages/contracts`, `backend`, `smart_home_application_v1`, `firmware`

---

## 1. Context & Problem Statement
Describe the context, requirements, technical limitation, or business driver that requires an architectural change.

---

## 2. Decision
State the architectural decision clearly and concisely. Detail what is being introduced, modified, or retired.

---

## 3. Rationale
Explain why this decision is the optimal technical choice among alternatives. Reference performance, security, maintainability, or hardware compatibility considerations.

---

## 4. Alternatives Considered
1. **Alternative A:** Description and reason for rejection.
2. **Alternative B:** Description and reason for rejection.

---

## 5. Consequences & Migration Impact
- **Positive Impacts:** Benefits gained from this decision.
- **Negative Impacts / Trade-offs:** Known trade-offs or complexities.
- **Breaking Changes:** Schema, contract, or API compatibility implications.
- **Migration Plan:** Steps required to transition existing systems or database records.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
