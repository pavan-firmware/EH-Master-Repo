# Phase 1 Summary: Canonical Contracts & Foundation Freeze

Phase 1 establishes the canonical contracts, metadata schemas, modular backend skeleton, database migrations, and verification test suites according to Architecture Specification v3.2.

## Artifacts Created
1. `packages/contracts/` - Canonical JSON Schemas & TypeScript interfaces (18 schemas).
2. `packages/contracts/validator.js` - Lightweight Schema validator engine.
3. `packages/contracts/tests/contract-test.js` - Automated schema validation test suite.
4. `product-definitions/smart-switch/3x/` - Metadata and asset mappings for EH Smart Switch 3X.
5. `packages/contracts/capability/capability-registry.json` - Registered capabilities (14 capabilities).
6. `backend/migrations/001_initial_schema.sql` - PostgreSQL migration script.
7. `tools/device-simulator/` - Contract-compliant hardware simulation engine.
8. `docker-compose.yml` - Foundation development services.
9. `smart_home_application_v1` - Preserved existing Flutter application.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
