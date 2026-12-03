# EH Home — Development Phases & Execution Roadmap

**Status:** COMPLETE & VALIDATED (Phases 1–51 + Stage 1 Hardening & Pi Hub `v1.6.0`)  
**Execution Model:** Sequential Execution with Mandatory Automated Verification Gates  

---

## 1. Roadmap Overview & Execution Status

```text
PART 00: Master Architecture, Invariants & Monorepo Foundation [COMPLETED]
   ↓
PART 01: System Architecture & Shared TypeScript/Zod Contracts [COMPLETED]
   ↓
PART 02: Database / ER Model & Drizzle ORM Schema (37 Migrations) [COMPLETED]
   ↓
PART 03: Central Backend API Core (Fastify + TypeScript + Auth) [COMPLETED]
   ↓
PART 04: Desktop Application Foundation (Tauri v2 + Rust + React + Tailwind) [COMPLETED]
   ↓
PART 05: Product & Design Management Module [COMPLETED]
   ↓
PART 06: Hardware Revisions & BOM Management Module [COMPLETED]
   ↓
PART 07: Firmware & Source Code Management Module [COMPLETED]
   ↓
PART 08: Automated Firmware Build, Host Testing & Release Candidate Pipeline [COMPLETED]
   ↓
PART 09: Device Identity, Serial Allocation & ESP32 Bench Flasher [COMPLETED]
   ↓
PART 10: QR Code Batch Generator & TSPL Thermal Label Printing System [COMPLETED]
   ↓
PART 11: Production Workflows, Dual-Scan Packing Verification & Inventory [COMPLETED]
   ↓
PART 12: Flutter Mobile App Dynamic Catalog & APK Size Optimization [COMPLETED]
   ↓
PART 13: Cloud EMQX MQTT Integration, Shadow Telemetry & Signed OTA [COMPLETED]
   ↓
PART 14: Enterprise RBAC, Security Boundaries & Immutable Audit Ledger [COMPLETED]
   ↓
PART 15: Monorepo End-to-End Testing Suites & GitHub Actions CI/CD [COMPLETED]
   ↓
PART 16: Docker Containerization, MinIO S3 Setup & Automated Backups [COMPLETED]
   ↓
PART 17: End-to-End System Validation & Physical Device Acceptance [COMPLETED]
   ↓
PHASE 50: Offline Resilience, Dark Theme Tokens & Master Flows [COMPLETED]
   ↓
PHASE 51: Optional Raspberry Pi Smart Hub (sqlite-wal, PIN Auth, ACT LED, Cloud-Hub Gateway) [COMPLETED]
   ↓
STAGE 1 HARDENING & UX: Security Hardening, ESP32 v1.6.0 OTA, Profile Photo/Timezone & Hub Theme Polish [COMPLETED]
```

---

## 2. Mandatory Verification Gate Standard

At the end of every part, the following gate criteria must pass before proceeding to the next part:
1. **Compilation & Static Analysis:** Zero TypeScript, Rust, C/C++, or Dart analyzer errors.
2. **Automated Test Suites:** All new and pre-existing regression test suites must pass (100% pass rate).
3. **Database Integrity:** Migrations must apply cleanly and be bidirectional where applicable.
4. **Documentation Sync:** Architecture specifications and state logs updated to reflect exact changes.
5. **No Regression:** Pre-existing Flutter app, firmware, and backend test suites must remain green.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
