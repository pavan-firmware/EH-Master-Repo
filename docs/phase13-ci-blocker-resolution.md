# EH Home — Phase 13 EMQX Eval & CI Resolution Report

**Baseline Commit**: `5710c3a`
**Feature Branch**: `feature/phase13-production-deployment`
**Date**: 2026-08-30

---

## 1. Root Cause Analysis & Resolution

### Root Cause
1. **Undefined Erlang Function Call (`emqx_authz:reload`)**:
   - `emqx_authz:reload().` failed with `{error, undef}` because EMQX 5.8 does not export a zero-arity `reload/0` in the `emqx_authz` module.
   - ACL rules in `/opt/emqx/etc/local-certs/acl.conf` are loaded at container startup via boot environment variables and volume mounts.
2. **Clean Runtime Execution**:
   - Removed the undefined `emqx_authz:reload().` call.
   - Retained verified settings updates (`verify_peer`, `fail_if_no_peer_cert = true`, `no_match = deny`, `cache = false`, `ssl:clear_pem_cache().`, and listener restart).

---

## 2. Security Authorization Matrix

| Certificate Identity | Client ID | Target Topic | Operation | Expected | Actual Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Device A** (`0194fe23-7a1b-7890-a123-456789abcdef`) | Device A | `eh/v1/devices/A/commands` | `subscribe` | **ALLOW** | ✅ **ALLOW (PASS)** |
| **Device A** (`0194fe23-7a1b-7890-a123-456789abcdef`) | Device A | `eh/v1/devices/A/state` | `publish` | **ALLOW** | ✅ **ALLOW (PASS)** |
| **Device A** (`0194fe23-7a1b-7890-a123-456789abcdef`) | Device A | `eh/v1/devices/B/state` | `publish` | **DENY** | ✅ **DENY (PASS)** |
| **Device B** (`0194fe23-7a1b-7890-b456-123456fedcba`) | Device B | `eh/v1/devices/A/state` | `publish` | **DENY** | ✅ **DENY (PASS)** |
| **Device A** (`0194fe23-7a1b-7890-a123-456789abcdef`) | Device B (Spoof) | `eh/v1/devices/B/state` | `publish` | **DENY** | ✅ **DENY (PASS)** |
| **Device B** (`0194fe23-7a1b-7890-b456-123456fedcba`) | Device A (Spoof) | `eh/v1/devices/A/state` | `publish` | **DENY** | ✅ **DENY (PASS)** |

---

## 3. Monorepo Validation Results

- **Phase 13 Production Deployment Tests**: 6/6 Passed (`backend/tests/phase13-production-deployment.test.js`)
- **MQTT Authorizer Unit Tests**: 10/10 Passed (`backend/tests/mqtt-http-authorizer.test.js`)
- **Monorepo Suite Runner**: **24/24 Suites Passed (100% Green)** (`scripts/validate-repo.js`)
- **Flutter Analyzer & Tests**: 115/115 Passed, 0 issues

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
