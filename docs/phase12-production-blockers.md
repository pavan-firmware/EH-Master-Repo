# EH Home — Phase 12 Production Blockers & Readiness Matrix

**Date**: 2026-08-30
**Baseline Commit**: `342425b`
**Feature Branch**: `feature/phase12-production-readiness`

---

## 1. Blocker Classification Matrix

| Item / Issue | Severity | Classification | Status | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **Physical ESP32 Bench Testing** | HIGH | **BLOCKER** | 🟡 **PENDING HARDWARE ATTACHMENT** | Hardware test harness (`test_esp32_lifecycle.py`) requires a physically attached ESP32 over serial/USB to certify physical relay actuation, BLE advertising, and Wi-Fi throughput. |
| **Host Software & Cloud Services**| N/A | **PASS** | ✅ **COMPLETE** | 23/23 monorepo test suites passing, 28/28 database tables verified, EMQX 5.8 mTLS verified. |
| **Flutter Mobile Application** | N/A | **PASS** | ✅ **COMPLETE** | 115/115 tests passing, `dart analyze` reports 0 issues, formatting clean. |
| **Security & Secret Leakage** | N/A | **PASS** | ✅ **COMPLETE** | Zero tracked secrets, private keys, or passwords across entire repository. |
| **Environment Separation** | N/A | **PASS** | ✅ **COMPLETE** | DEV, STAGING, and PRODUCTION environment configuration schemas separated and validated. |

---

## 2. Production Decision

- **HOST / CLOUD / APP READINESS**: **PASS (100% READY)**
- **PHYSICAL PRODUCTION RELEASE GATE**: **BLOCKED BY PHYSICAL HARDWARE ACCEPTANCE**

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
