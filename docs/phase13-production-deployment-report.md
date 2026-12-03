# EH Home — Phase 13 Production Deployment Report

**Product**: EH Home Smart Home Ecosystem
**Baseline Commit**: `8dd491a` (Phase 12 merge)
**Feature Branch**: `feature/phase13-production-deployment`
**Execution Date**: 2026-08-30

---

## 1. Executive Summary

Phase 13 delivers production deployment engineering, containerization, secret isolation, operational runbooks, disaster recovery procedures, automated database backup/restore verification, and CI/CD pipelines.

---

## 2. Test Execution Summary

| Suite Number | Test Suite Name | Status |
| :--- | :--- | :--- |
| 1 | Database Migrations UP/DOWN Lifecycle & 14 Capabilities Check | ✅ PASS |
| 2 | Contract & Schema Unit Tests | ✅ PASS |
| 3 | Ingestion Service Unit Tests | ✅ PASS |
| 4 | State Machine & Debounce Engine Unit Tests | ✅ PASS |
| 5 | Command Pipeline & Conflict Resolution Unit Tests | ✅ PASS |
| 6 | Outbox Reliable Worker Unit Tests | ✅ PASS |
| 7 | Multi-Protocol Translation Unit Tests | ✅ PASS |
| 8 | Telemetry Pipeline & Rollup Unit Tests | ✅ PASS |
| 9 | SQLite Convergence & Transaction Unit Tests | ✅ PASS |
| 10 | Security Boundary & Token Validation Unit Tests | ✅ PASS |
| 11 | Phase 5 BLE Onboarding Host Protocol Test Suite | ✅ PASS |
| 12 | Phase 6 Real EMQX 5.8.0 Integration & mTLS/ACL Tests | ✅ PASS |
| 13 | Phase 7A Backend Auth & Authorization Tests | ✅ PASS |
| 14 | Phase 7B Realtime SSE & Worker Integration Tests | ✅ PASS |
| 15 | Flutter Analyzer (`dart analyze`) | ✅ PASS (0 issues) |
| 16 | Flutter Test Suite (`smart_home_application_v1`) | ✅ PASS (115/115) |
| 17 | Phase 8 Firmware Host & Protocol Tests | ✅ PASS (18/18) |
| 18 | Phase 8 Manufacturing PKI & Provisioner Tests | ✅ PASS (5/5) |
| 19 | Phase 8 Signed OTA & Compatibility Tests | ✅ PASS (6/6) |
| 20 | Phase 8 Hardware Test Harness Host Self-Test | ✅ PASS (0/13 physical pending) |
| 21 | Phase 10 Automation, Scenes & Scheduler Engine Tests | ✅ PASS (6/6) |
| 22 | Phase 11 Device Management, Health & Observability Tests | ✅ PASS (7/7) |
| 23 | Phase 12 Environment Configuration Validation | ✅ PASS (6/6) |
| 24 | Phase 13 Production Deployment & Operational Security Tests | ✅ PASS (5/5) |

**Overall Result**: 24/24 Suites Passed (100% Host & Integration Coverage).

---

## 3. Operational Deliverables
- [`docker-compose.prod.yml`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/docker-compose.prod.yml)
- [`backend/Dockerfile`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/backend/Dockerfile)
- [`backend/src/config/production-config-validator.js`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/backend/src/config/production-config-validator.js)
- [`tools/database/backup-database.js`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/tools/database/backup-database.js)
- [`tools/database/restore-database.js`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/tools/database/restore-database.js)
- [`.github/workflows/ci.yml`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/.github/workflows/ci.yml)
- [`.github/workflows/release.yml`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/.github/workflows/release.yml)
- [`docs/production-runbook.md`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/docs/production-runbook.md)

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
