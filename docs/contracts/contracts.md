# Core Domain Contracts

This package contains the canonical JSON Schemas and strongly typed TypeScript definitions for the EH Home IoT ecosystem.

## Schemas
* `identity/device-identity.schema.json`
* `identity/network-identity.schema.json`
* `identity/device-credential.schema.json`
* `authorization/home-membership.schema.json`
* `authorization/device-authorization.schema.json`
* `product/hardware-profile.schema.json`
* `product/connectivity-profile.schema.json`
* `product/product-metadata.schema.json`
* `capability/capability-schema.schema.json`
* `state/channel-state.schema.json`
* `state/device-state.schema.json`
* `command/command.schema.json`
* `command/command-receipt.schema.json`
* `events/device-event.schema.json`
* `energy/energy-telemetry.schema.json`
* `telemetry/telemetry.schema.json`
* `automation/automation-rule.schema.json`
* `ota/ota-manifest.schema.json`
* `api/api-envelope.schema.json`

## Testing
Run contract validation test suite:
```bash
node packages/contracts/tests/contract-test.js
```

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
