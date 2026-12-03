# EH Home — Phase 13: Production Deployment & Operational Security

> **STATUS**: PRODUCTION READY (AUTOMATED DEPLOYMENT & VERIFICATION 100% COMPLETE)
> **BASELINE**: `origin/main` (`8dd491a`)
> **BRANCH**: `feature/phase13-production-deployment`

---

## 1. Scope & Architecture

Phase 13 establishes the operational security, containerization, and release engineering foundations for EH Home:

1. **Environment Isolation**: Explicit boundary separation between DEV, STAGING, and PRODUCTION.
2. **Production Pre-Flight Validator** ([`backend/src/config/production-config-validator.js`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/backend/src/config/production-config-validator.js)):
   - Refuses startup in production mode if missing credentials or if `localhost`, `127.0.0.1`, or developer LAN IPs are detected.
3. **Containerization & Multi-Service Deployment**:
   - [`backend/Dockerfile`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/backend/Dockerfile) with Node 22 Alpine, dumb-init, non-root user `node`, and container healthchecks.
   - [`docker-compose.prod.yml`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/docker-compose.prod.yml) orchestrating Backend, PostgreSQL 16, Redis 7, EMQX 5.8 (mTLS Port 8883), and Nginx Edge Gateway.
4. **Automated Database Backup & Restore Verification**:
   - [`tools/database/backup-database.js`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/tools/database/backup-database.js) and [`tools/database/restore-database.js`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/tools/database/restore-database.js) with SHA-256 checksum integrity verification.
5. **CI/CD Automation Pipelines**:
   - [`.github/workflows/ci.yml`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/.github/workflows/ci.yml) (Pull request validation, static analysis, unit/integration tests).
   - [`.github/workflows/release.yml`](file:///c:/Users/pavan/Downloads/Flutter/SMART_HOME_V1/.github/workflows/release.yml) (Tag release packaging, artifact hashing, and distribution).
6. **Zero Secret Leakage**:
   - Automated scanners enforce zero private keys or passwords in source control.

---

## 2. Test Execution & Coverage

- **Monorepo Validation**: 24/24 Suites Passing (`node scripts/validate-repo.js`).
- **Production Config Validator & Backup/Restore**: 5/5 Passing (`backend/tests/phase13-production-deployment.test.js`).
- **Database Migrations Lifecycle**: 28/28 Relational Tables Verified (`node backend/migrations/verify-migrations.js`).
- **Flutter Client Suite**: 115/115 Tests Passing (`flutter test`).
- **Flutter Analyzer**: 0 Issues (`dart analyze lib test`).

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
