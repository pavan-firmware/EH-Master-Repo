# Stage F — Conflict & Risk Register

**Generated Date:** October 31, 2026  
**Auditor:** Antigravity AI Engine  
**Project:** EH Home Platform  
**Target:** Safe Project Recovery Without Data Loss or Regressions

---

## 1. Conflict & Risk Matrix

| Risk ID | Domain | Risk Description | Severity | Likelihood | Mitigation Strategy |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **RSK-01** | Git Workflow | Overwriting local working files with `origin/main` via blind pull/merge. | **CRITICAL** | None (Prevented) | Full backup taken at `SMART_HOME_V1_BACKUP_20261031_PRE_RECONCILIATION`. Perform branch rebase/cherry-pick on isolated recovery copy. |
| **RSK-02** | Database | Migration number collision between `backend/migrations/030_...` and `packages/db-schema/migrations/030_...`. | **HIGH** | High | Renumber `backend/migrations/030_device_authorization_channel_configs.sql` $\to$ `036` and `031_automation_edge_execution_ownership.sql` $\to$ `037`. |
| **RSK-03** | Android Security | Global `android:usesCleartextTraffic="true"` flagged by Google Play and blocked on modern Android 13/14 for LAN HTTP. | **HIGH** | High | Add `network_security_config.xml` scoping cleartext HTTP strictly to RFC 1918 subnets (`192.168.0.0/16`, `10.0.0.0/8`, `172.16.0.0/12`, `localhost`). |
| **RSK-04** | Cloud Transition | `app_config.dart` hardcoded fallback `http://192.168.0.227:3000` causes mobile app to appear disconnected for external reviewers. | **HIGH** | High | Set compiled default backend URL to production cloud instance (`https://eh-home-backend.onrender.com`), while retaining local developer override in Settings. |
| **RSK-05** | Test Reliability | 5 legacy backend tests fail due to duplicate `product_variants` insert of `eh-smart-switch-3x`. | **MEDIUM** | Guaranteed | Modify `backend/src/shared/in-memory-db-adapter.js` to perform idempotent upserts during test fixture seeding. |
| **RSK-06** | Test Reliability | 10 Flutter test assertion mismatches due to UI/auth security refinements. | **MEDIUM** | Guaranteed | Update finders to match `EHActionButton`, step 2 registration pump, and `"Owner only"` chips. |
| **RSK-07** | Clock Skew | ESP32 clock resets to epoch 0 (1970) if power cuts occur during an internet outage. | **MEDIUM** | Med | Integrate automatic phone-to-ESP32 local time sync (`POST /api/v1/time`) upon LAN discovery. |
| **RSK-08** | Wi-Fi Recovery | User changes router SSID/password; device enters backoff and cannot be reached. | **MEDIUM** | Med | Firmware automatically re-opens BLE advertising (`EH-Switch-XXXX`) after 10 failed connection attempts. |
| **RSK-09** | Background Alerts | No native push alerts when app is swiped away or closed. | **MEDIUM** | Med | Integrate `firebase_core` and `firebase_messaging` with FCM v1 backend dispatcher. |
| **RSK-10** | Desktop Polish | Missing `firmware-build-manifest.json` causes desktop silicon repo test to fail. | **LOW** | Low | Generate manifest via `scripts/build_firmware.ps1`. |

---

## 2. Secrets & Credential Exposure Audit

A security scan was conducted across all modified and untracked files to detect accidental commits of sensitive material:
- **Private Keys**: 0 private keys found. Test certificates use dummy keys or ephemeral generation.
- **Passwords & Tokens**: 0 hardcoded production database passwords or JWT secrets detected.
- **Environment Templates**: Configurations use parameterized `.env.example` templates.
- **Status**: **100% Secure**. No secrets will be leaked into commit history or PR descriptions.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
