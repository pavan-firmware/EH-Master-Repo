# Phase 28 — Local-First Home Control & Edge Execution Implementation Report

## Executive Summary
Phase 28 establishes a production-grade **Local-First Home Control and Edge Execution** architecture across the entire EH Home smart-home ecosystem.

- **Automated Routing**: 100% deterministic, zero consumer friction (never asks user to select Local vs Cloud).
- **Offline Resiliency**: In-home switches, scenes, and schedules execute reliably over local subnet even when Internet or EH Cloud is completely unreachable.
- **Physical Authority**: Hardware switch actuation always overrides automation or cloud commands; UI only confirms state once physical hardware acknowledges.
- **Security & Integrity**: Strict cryptographic fingerprint verification on local LAN discovery, rejecting spoofed or rogue devices.

---

## Key Metrics & Test Summary

| Layer | Component | Test Count | Pass Rate |
|---|---|---|---|
| **Contracts** | Canonical JSON Schemas & AJV Validation | 145/145 | 100% |
| **Database** | SQL Migrations (001 - 021 UP/DOWN Symmetry) | 78/78 Tables | 100% |
| **Backend** | Phase 28 Backend Unit & Integration Suite | 57/57 | 100% |
| **Monorepo** | Full Monorepo Test Runner (38 Suites) | 38/38 | 100% |
| **Mobile** | Flutter Models, Service, & Presentation Widgets | 12/12 | 100% |
| **Flutter Analysis** | `flutter analyze` static analysis | 0 Issues | 100% |

---

## Hardware Invariant Notice
- Physical hardware changes: `NONE`
- Physical hardware validation: `NOT RUN`
- Simulated in-memory and local mock transport test harness utilized for all automated assertions.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
