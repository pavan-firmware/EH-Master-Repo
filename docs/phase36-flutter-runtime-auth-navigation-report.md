# Phase 36 — Verification & Completion Report

## 1. Overview
- **Phase:** Phase 36 — Flutter Runtime, Authentication & Navigation
- **Repository:** `pavan-firmware/EH-Master-Repo`
- **Application:** `smart_home_application_v1`
- **Branch:** `feature/phase36-flutter-runtime-auth-navigation`

---

## 2. Key Achievements & Implemented Changes

1. **Authentication Lifecycle & `HomeController._cloudEnabled` Authority:**
   - Single authority model: `AuthController` manages authentication truth.
   - `HomeController` initializes with `_cloudEnabled = false` and activates cloud operations dynamically upon authenticated login.
   - Actuators cleanly enforce cloud checks and report `ActuatorConfidence.unavailable` when unauthenticated.
   - `HomeController.resetSession()` and `RealtimeEventService.disconnect()` cleanly clear transient runtime state, active home context, and command pending flags on logout.

2. **Dynamic Authenticated Home Resolution:**
   - Eradicated all hardcoded `"default"` home IDs across runtime and controllers.
   - Authoritative home ID resolved on login via `AccountHomeRepository.listHomes()`.
   - Zero-home state handled deterministically without crashes.
   - Multiple homes resolved cleanly with authoritative primary selection.

3. **SSE Home Routing & Realtime Sync:**
   - SSE connection subscribes using resolved user home ID (`/v1/realtime/events?homeId=...`).
   - Clean disconnect on logout and re-subscription on application lifecycle resume.

4. **Production App Configuration:**
   - Removed hardcoded LAN IP `192.168.1.8`.
   - Dynamic environment configuration with `AppConfig.setBaseUrl(url)` runtime overrides and clean fallback to emulator (`10.0.2.2:3000`) and localhost (`127.0.0.1:3000`).

5. **Integrated Feature Navigation Hierarchy (Phase 19–35):**
   - Connected all platform screens into `SettingsPage` with categorized sections (Your System, Home & People, Energy & Efficiency, Intelligence & Context, Devices & Ecosystem, Notifications & Sync, Observability & Ops, Security & Resilience, Help & Privacy, Account Session, Danger Zone).
   - Role-aware RBAC gating: non-admin users see `Admin only` chips and restricted views, while backend endpoints enforce 403 authorization.

---

## 3. Test & Verification Results

| Suite | Status | Details |
|---|---|---|
| **Phase 36 Flutter Tests** | **PASS** | 19/19 test assertions passed (`phase36_flutter_runtime_auth_navigation_test.dart`) |
| **Full Flutter Test Suite** | **PASS** | 320/320 tests passed across entire Flutter application |
| **Flutter Analyzer** | **PASS** | 0 warnings, 0 errors (`flutter analyze`) |
| **Monorepo Validation** | **PASS** | 45/45 suites passed (`validate-repo.js`) |
| **Breaker Static Scan** | **PASS** | 0 hardcoded "default" homes, 0 LAN IPs, 0 unmanaged cloud state |
| **Secret Scan** | **PASS** | 0 plaintext secrets committed |

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
