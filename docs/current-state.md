# EH Home Current State

**Snapshot Date:** December 3, 2026  
**Repository:** `EH-Master-Repo` (`SMART_HOME_V1`)  
**Status:** Stage 1 Hardening, Pi Hub Production (`sqlite-wal`) & Firmware `v1.6.0` Complete  

---

## 1. Current Branch & Git Metadata

- **Active Branch:** `feat/stage1-hardening-and-ux` (branched from `main` `2dada88`)
- **Target Base:** `origin/main`
- **Working Tree State:** Reconciled across Backend (Node.js/Fastify + Stage 1 security hardening), ESP32 FreeRTOS Firmware (`v1.6.0` OTA binaries), Flutter Application (`smart_home_application_v1` release APK), Desktop Manufacturing Suite (Tauri v2 + Rust), and Physical Smart Hub Daemon (`apps/hub/src/server.js` on Raspberry Pi `192.168.0.174`).
- **Verification Gates:** Hub Core suite (`36/36` tests), Backend Phase 16 (`6/6`) & Stage 1 Security (`6/6`), `flutter analyze --no-pub` (0 issues), and Flutter widget/integration suites passing.

---

## 2. Platform Progression (Phases 1 — 51)

- **Phases 1–36:** Canonical contracts (19 schemas), PostgreSQL persistence, product catalog engine, BLE commissioning (`EH-PROV/1`), MQTT mTLS (`EMQX 5.8.0`), RS256 JWT auth, realtime SSE streams, firmware signed OTA, dynamic tariffs, and Flutter runtime integration.
- **Phases 37–46:** 37 symmetric database migrations, remote backup storage, product catalog expansion, manufacturing flasher, fleet safe OTA rollout, and final production acceptance.
- **Phases 47–48:** Hardware ESP32 target verification, multi-switch pinouts, home ownership & membership RBAC (`OWNER`, `ADMIN`, `MEMBER`, `GUEST`), and profile timezone management.
- **Phase 49:** FreeRTOS edge routine engine, zero-touch UDP LAN switchover, migrations 036–037, desktop manufacturing suite (Tauri bench provisioner, thermal label printer, dual-scan packing station), and Windows PDF printing subsystem.
- **Phase 50:** Cross-layer master flows, backend resilience, truthful standby telemetry, dark-theme contrast tokens, routine notification filtering, offline stale-while-revalidate UX, and home owner administrative access alignment.
- **Phase 51 (Hub Ecosystem Addon & Physical Pi 3B+ Deployment):**
  - **Zero-Touch 10+ Device Adoption:** Codified and built zero-touch migration where existing standalone switches are absorbed via UDP port 4210 in $<2$ seconds without user reset button presses.
  - **The 4 Production Hardening Rules:** Implemented Token Claim Handshake, Read-Only Initial State Sync, Jittered Query Stagger, and 3-Second Heartbeat Watchdog.
  - **Physical Pi 3B+ Live Deployment:** Built zero-dependency Node.js Hub daemon (`apps/hub/src/server.js`) consuming only 3.7MB of RAM, installed on physical Raspberry Pi 3B+ (`eh-hub.local`), and auto-supervised by `systemd` (`eh-hub.service`).
  - **Flutter UX & Settings Integration:** Added highlighted `Smart Home Hub` tile in `SettingsPage`, Onboarding View, real-time Adoption Progress modal, and live telemetry Dashboard in `smart_home_application_v1`.
  - **ESP32 Firmware Clock Synchronization:** Upgraded UDP discovery broadcast with passive NTP epoch time injection matching `local_server.c`.
- **Stage 1 Hardening, Production Pi Hub & Firmware `v1.6.0` (December 3, 2026):**
  - **Firmware `v1.6.0` OTA Binaries:** Built and staged `eh-smart-switch-3x-v1.6.0.bin` and `eh-smart-socket-2x-v1.6.0.bin` in `backend/var/firmware/` with Cloud & Pi Hub local OTA delivery.
  - **Pi Hub Hardening (`apps/hub/src/server.js`):** Switched Hub persistence to `sqlite-wal`, added 6-digit PIN claim auth (`842109`) + Bearer token protection, ACT LED boot/unlinked/linked lifecycle, real systemd daemon reboot (`POST /api/v1/hub/reboot`), burst UDP mesh reset (`POST /api/v1/hub/network/reset`), and Cloud-Hub Gateway bridging.
  - **Backend Stage 1 Security & Profile Preservation:** Enforced logout token revocation, cross-home RBAC guards, `backend/src/shared/mailer.js` transactional SMTP/fallback, and partial profile preservation in `UserRepository.upsertProfile` (`avatar_url`, `full_name`, `phone_number`, `timezone`).
  - **Flutter App Release (`app-release.apk`):** Fixed Light/Dark `SwitchThemeData` & `FilledButtonThemeData` across all Hub screens, added searchable `showIanaTimezonePicker` and native Android Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`) in `AccountProfilePage`, wired `AuthController.syncLocalUserProfile` for live Home greeting updates, and built `app-release.apk`.
- **Truthful App State (Prompt 1 of 5 Implementation):**
  - **Live Home Screen Truth:** Dynamic derivation of overview pills, subtitles, and device counts. Eliminated hardcoded "All systems normal" and "Everything looks good at home" when devices are offline or unconfirmed.
  - **Accessible Switch Toggle UI:** Restored standard high-contrast circular white thumb and themed track outlines for the Activity Notifications switch in both light and dark themes.
  - **Authoritative Unified Home Connection State:** Implemented `AuthoritativeHomeConnectionState` model providing single source of truth across Cloud and LAN. Eliminated false "Online" inference in `HomeDetailsPage` and reconciled it with `_HomeConnectionDiagnosticsSheet`.
  - **Persistent & Dynamic Timestamps:** Built `CheckTimestampService` persisting UTC check times via `SharedPreferences` with dynamic relative tickers, tap debouncing, and failure preservation in `DeviceHealthPage` and `SystemUpdatePage`.
  - **Centralized OS Permissions:** Built `AppPermissionService` covering Android 11/12/13+ (`POST_NOTIFICATIONS`, BLE scan/connect, Fine/Coarse location), auto-refresh on lifecycle resume, and responsive layout across narrow screens (320px) and extreme 1.5x/2.0x font scaling without RenderFlex overflow.

---

## 3. Subsystem Status Summary

### 3.1 Backend Services & Database
- **Migrations:** 37 bidirectional, 100% symmetric UP/DOWN PostgreSQL migrations managing 121 relational tables.
- **API Routers:** Fastify & Node.js HTTP/SSE routers covering Auth, Account, Homes, Devices, Commands, Energy, Context, Intelligence, Operations, Trust, Recovery, Fleet, and Observability.
- **RBAC Engine:** Canonical home authorization engine (`checkHomeAccess`, `requireRole`, `requireCapability`) enforcing tenant isolation. Home owners (`OWNER`) possess full administrative privileges over their households.
- **Realtime Event Stream:** SSE endpoint (`/api/v1/realtime/stream`) with per-home monotonic sequence numbers (`_seq`), heartbeat keep-alive, and stale connection detection.

### 3.2 Flutter Mobile Application (`smart_home_application_v1`)
- **Stale-While-Revalidate UX:** Settings, home profiles, and routines render instantly from local cache during cold starts, app resumes, and screenshot transitions without blanking or endless spinning.
- **Role-Aware Views:** Home owners (`OWNER`) and Home Admins access full administrative tools (Disaster Recovery, Device Trust, Fleet Operations). Invited members (`MEMBER`/`GUEST`) are cleanly presented with `AdminAccessRequiredView`.
- **Theme Engine:** Full high-contrast semantic palette (`context.ehColors`) in both light and dark themes with zero illegible dark-on-dark text regressions.
- **Notification De-Duplication:** Socket and routine toggles are filtered from the alert center via `event_classification.dart` while preserving hardware safety alerts and the Activity audit trail.
- **Zero-Touch LAN Control:** High-speed UDP broadcast listener (`port 4210`) and local HTTP actuator commands achieve `<15ms` execution without internet access.

### 3.3 ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`)
- **Edge Routine Engine:** Hardware FreeRTOS timer-driven task executing weekly multi-action schedules autonomously from on-chip NVS storage.
- **Transports:** Dual-mode communication supporting direct LAN HTTP (:80) / UDP (:4210) and secure cloud MQTT (:8883) with mTLS client certificate verification.
- **Energy Telemetry:** Fixed-point BL0942 integration reporting voltage, current, active power, total energy, and power factor.

### 3.4 Desktop Suite (`apps/desktop/`)
- **Bench Provisioner:** Tauri v2 + Rust desktop application injecting unique device credentials and cryptographic certificates.
- **Label Printer:** TSPL thermal label generation for product barcodes and packaging serials.
- **Dual-Scan Packing Station:** Hardware verification and pairing validation prior to commercial boxing.

---

## 4. Verification & Quality Gates

| Check | Tool / Command | Result |
|:---|:---|:---:|
| **Hub Core Daemon & Auth Suite** | `node apps/hub/test/hub.test.js` | **36/36 PASSED (100%)** |
| **Backend Access Control (Phase 16)** | `node backend/tests/phase16-access-control.test.js` | **6/6 PASSED (100%)** |
| **Backend Stage 1 Security Regression** | `node backend/tests/stage1-security.test.js` | **6/6 PASSED (100%)** |
| **Flutter Static Analysis** | `flutter analyze --no-pub` | **0 issues found** |
| **Flutter Hub & Account/Timezone Tests** | `flutter test --no-pub test/hub_management_page_test.dart test/phase48_account_profile_timezone_test.dart` | **9/9 PASSED (100%)** |
| **Release Android APK** | `flutter build apk --release --no-pub` | **Built (`app-release.apk`)** |

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
