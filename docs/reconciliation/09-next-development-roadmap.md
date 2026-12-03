# Stage H — Next Development Roadmap & Engineering Milestones

**Generated Date:** October 31, 2026  
**Auditor:** Antigravity AI Engine  
**Project:** EH Home Platform  
**Baseline Anchor:** Phase 48 Checkpoint (`9d69a9d103283078590502049c4de1afa9fe809d`)

---

## 1. Ground Truth Assessment of Project Milestones

- **Canonical GitHub Baseline**: **Phase 48** (PR #58 — Home Ownership & Membership RBAC Checkpoint).
- **Phases 1 through 48**: **100% Completed, Verified & Merged**. Under no circumstances should Phases 1–48 be restarted or duplicated.
- **Local Development State**:
  - Locally, development continued through **commit `1e571fb`** (Monorepo enterprise structure, Fastify TypeScript API, Zod contracts, and Tauri desktop flasher).
  - The working directory further implemented **Phase 50 capabilities**: the FreeRTOS Autonomous Edge Routine Engine (`edge_routine_engine.c`), Auto-Mode LAN Switchover (`local_lan_device_service.dart`), local HTTP server on port 80, time sync fallback, and Redis state caching.

To maintain clean Git traceability and avoid unwieldy monolithic pull requests, future development is organized into two sequential, focused milestones:

---

## 2. Milestone: Phase 49 — Monorepo Enterprise Architecture & Manufacturing Workstation

**Goal**: Formally reconcile and merge the enterprise monorepo infrastructure, Zod contract verification, and the Tauri v2 manufacturing flasher into `origin/main`.

### Key Deliverables:
1. **Pnpm Workspaces Monorepo**: Formalize `apps/api`, `apps/desktop`, `packages/contracts`, and `packages/db-schema`.
2. **Database Migrations 030–035**: Hardware BOM specifications, firmware binary management, production inventory packing, telemetry MQTT OTA, and security RBAC audit.
3. **Tauri v2 Manufacturing Workstation**:
   - Native Rust esptool integration in `commands.rs`.
   - Automatic COM port probing and silicon interrogation (ESP32 vs ESP32-C6).
   - Windows Microsoft Print to PDF integration for zero-cost thermal and A4 sticker printing.
4. **Contract Validation**: Zod runtime schema validation across all cross-process boundaries.

### Acceptance Criteria:
- `pnpm install` and `pnpm test` execute cleanly across all packages.
- All 11 desktop test suites pass cleanly (`desktop.test.js`, `bench-provisioner.test.js`, `native-boundary-security.test.js`, `windows-pdf-printer.test.js`, etc.).
- GitHub PR #59 opened against `main` and merged.

---

## 3. Milestone: Phase 50 — Autonomous Edge Routine Engine, Local LAN Routing & Pilot Deployment

**Goal**: Deliver the completed edge-autonomous routine engine, sub-15ms local LAN control, and deploy the free-tier cloud backend for physical review distribution.

### Key Deliverables:
1. **FreeRTOS Edge Routine Engine**:
   - 16 autonomous routines per ESP32 chip stored in wear-leveled NVS flash.
   - Time-of-day schedules and countdown timer execution without internet.
   - Power loss state restoration in `<400ms`.
2. **Flutter Local-First Auto Switchover**:
   - Dynamic promotion to direct LAN HTTP (`POST /api/v1/relays/control`) via UDP port 4210 broadcasts.
   - Cloud HTTPS / MQTT fallback when off local Wi-Fi.
   - Scoped Android `network_security_config.xml`.
3. **Time Sync & Offline Recovery**:
   - Phone-to-ESP32 local time sync (`POST /api/v1/time`) during power cuts without internet.
   - Automatic BLE re-advertising after 10 failed Wi-Fi reconnect attempts.
4. **Free-Tier Cloud Deployment**:
   - Deploy Fastify backend on Render Web Service.
   - Provision free managed PostgreSQL on Supabase (500 MB).
   - Configure HiveMQ Cloud MQTT broker (TLS 8883).
   - UptimeRobot 5-minute health check keep-alive.
5. **Physical Reviewer Batch Assembly**:
   - Flash 5–10 ESP32 prototype boards using `factory_provisioner.py` and `scripts/build_firmware.ps1`.
   - Print A4 QR code sticker sheets (`tools/manufacturing/generate_a4_sticker_sheet.py`).
   - Execute the 4-step YouTuber demonstration protocol (The Zero-Internet Test, The Dead Router Test, The Power Cut Recovery Test, Multi-Space Remote Access).

### Acceptance Criteria:
- `flutter test` reaches **100% pass rate** (verified `9/9` Hub & Account/Timezone widget tests passing, `flutter analyze --no-pub` 0 issues).
- `flutter analyze` reports **0 errors, 0 warnings**.
- Standalone hardware toggles relays via LAN in `<15ms` and executes schedules autonomously with internet cable disconnected.
- Reviewer signed release APK (`v1.0.0+1`) generated.
- GitHub PR #60 opened against `main` and merged.

---

## 4. Milestone: Phase 51 & Stage 1 Hardening — Local Smart Hub & Production OTA (COMPLETED)

**Goal**: Deliver the optional Raspberry Pi Smart Hub (`apps/hub/src/server.js`) and Stage 1 production security & UX hardening.

### Delivered Capabilities (2026-12-03):
1. **Raspberry Pi Smart Hub (`192.168.0.174:4216`)**: `sqlite-wal` persistence, 6-digit PIN auth, ACT LED lifecycle, Cloud-Hub Gateway, systemd reboot, burst UDP mesh reset, local SNTP (`4218`), and local OTA cache (`v1.6.0`).
2. **Firmware `v1.6.0` OTA**: Signed dual-slot OTA binaries for `3X` switch and `2X` socket.
3. **Stage 1 Hardening & Flutter Release APK**: Logout token revocation, RBAC guards, `mailer.js`, partial profile preservation, `showIanaTimezonePicker`, native Gallery photo picker, and Light/Dark Hub UI polish.

---

## 5. Verification Gate Taxonomy

To maintain engineering integrity, all roadmap deliverables must specify their validation boundary:

- **SOFTWARE-SIMULATED**: Unit and widget tests running against in-memory databases, mock MQTT clients, or simulated HTTP servers.
- **HOST-VERIFIED**: Native toolchain checks, static analysis, linting, and compiler verification (e.g. ESP-IDF 5.4.1 drift guard, Flutter Analyzer).
- **PHYSICALLY VALIDATED**: Real ESP32 microcontrollers connected over USB COM ports or running standalone on AC mains power, verified with physical relays, multimeters, and oscilloscopes.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
