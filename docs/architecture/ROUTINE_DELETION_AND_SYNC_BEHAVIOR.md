# EH Home — Routine & On-Chip Task Deletion & Sync Behavior

**Last Updated:** December 3, 2026 (`feat/stage1-hardening-and-ux`)

This document describes the exact multi-layer behavior when a user deletes a routine or on-chip task from the EH Home mobile app across all combinations of **ESP32 Device**, **Smart Hub**, and **Cloud Backend** availability.

---

## 1. Deletion Execution Pipeline

When a user deletes a routine in the app (`AutomationsPage._deleteRoutineDirectly` $\to$ `CloudRoutineRepository.deleteRoutine` $\to$ `PreviewRoutineRepository.deleteRoutine` $\to$ `EdgeRoutineSyncService.deleteRoutineFromEdge`):

1. **Local App Storage + Tombstone (Always Immediate):**
   - `PreviewRoutineRepository.deleteRoutine(id)` removes the routine from local app storage.
   - `DeviceStorageService.markRoutineDeleted(r.id, routineName: r.name)` records a persistent **deleted tombstone** so future cloud or edge syncs know the routine was deleted by the user.
2. **Direct LAN ESP32 Purge:**
   - `EdgeRoutineSyncService.deleteRoutineFromEdge(routine)` resolves target device IPs and calls `LocalLanDeviceService.sendLocalRoutineDelete(...)` to erase matching routines from ESP32 NVS flash over LAN.
3. **Active Smart Hub Purge:**
   - If `LiveHubRepository.isLinked && LiveHubRepository.isHubActive`, `deleteRoutineFromEdge` queries Hub routines and deletes matching entries (`DELETE /api/v1/routines/:id`) from the Hub's `sqlite-wal` store and RAM scheduler.
4. **Cloud Backend Purge:**
   - `CloudRoutineRepository.deleteRoutine(id)` calls `DELETE /api/v1/homes/:homeId/automations/:id` (plus name-matched cleanup) on the Cloud backend.

---

## 2. Case Matrix — ESP32 Devices OFFLINE

| Case | Connectivity State | What Gets Deleted Immediately | What Remains & Later Convergence |
| :--- | :--- | :--- | :--- |
| **1** | **No devices online, no Hub, no Cloud** | **App local storage only** (+ deleted tombstone saved). | ESP32 NVS flash keeps its on-chip task until the ESP32 reconnects on LAN, when `upsertRoutineFromEdge` checks `isRoutineDeleted(...)` and purges it from the board. *(Cloud retains its copy if previously synced.)* |
| **2** | **No devices online, no Hub, Cloud reachable** | **App local storage** (+ tombstone) **+ Cloud backend** (`DELETE /api/v1/homes/:homeId/automations/:id`). | ESP32 NVS flash keeps its on-chip task until the ESP32 reconnects on LAN and `upsertRoutineFromEdge` purges it via the tombstone. |
| **3** | **No devices online, Hub active, no Cloud** | **App local storage** (+ tombstone) **+ Pi Hub** (`DELETE /api/v1/routines/:id`). | Hub stops executing it immediately. Any offline ESP32 NVS copy (for critical/standalone on-chip routines) stays until the ESP32 reconnects on LAN. On this phone, `CloudRoutineRepository.getRoutines()` filters out tombstoned routines when Cloud returns. |
| **4** | **No devices online, Hub active, Cloud reachable** | **App local storage** (+ tombstone) **+ Pi Hub + Cloud backend**. | Clean across App, Hub, and Cloud; only an offline ESP32's NVS copy (if critical/standalone) remains until the ESP32 reconnects on LAN. |

> **Offline Tombstone Caveat:** Because `DeviceStorageService.markRoutineDeleted(...)` is stored in local app storage, if a routine is deleted while the ESP32 is offline and the user **uninstalls or clears app data** before the ESP32 ever reconnects on LAN, the ESP32 NVS copy will still exist and re-sync back when discovered.

---

## 3. Case Matrix — ESP32 Devices ONLINE (on LAN)

| Case | Connectivity State | What Gets Deleted Immediately | What Remains & Later Convergence |
| :--- | :--- | :--- | :--- |
| **5** | **Devices online, no Hub, no Cloud** | **App local storage** (+ tombstone) **+ ESP32 NVS flash** (via LAN `sendLocalRoutineDelete`). | ESP32 stops immediately. Cloud keeps its old copy while unreachable, though this phone hides it via `isRoutineDeleted(...)`. |
| **6** | **Devices online, no Hub, Cloud reachable** | **App local storage + ESP32 NVS flash + Cloud backend**. | **Fully deleted everywhere.** |
| **7** | **Devices online, Hub active, no Cloud** | **App local storage + ESP32 NVS flash + Pi Hub**. | ESP32 and Hub both stop immediately. Only Cloud retains a stale copy until deleted or filtered by tombstone on this device. |
| **8** | **Devices online, Hub active, Cloud reachable** | **App local storage + ESP32 NVS flash + Pi Hub + Cloud backend**. | **Fully deleted across all 4 layers.** |

---

## 4. Key Source References

- `smart_home_application_v1/lib/features/automations/presentation/automations_page.dart` (`_deleteRoutineDirectly`)
- `smart_home_application_v1/lib/core/repositories/cloud_routine_repository.dart` (`deleteRoutine`, `getRoutines`)
- `smart_home_application_v1/lib/core/models/routine_models.dart` (`PreviewRoutineRepository.deleteRoutine`, `upsertRoutineFromEdge`)
- `smart_home_application_v1/lib/core/services/edge_routine_sync_service.dart` (`deleteRoutineFromEdge`, `reconcileAllRoutinesToEdge`)
- `smart_home_application_v1/lib/core/services/device_storage_service.dart` (`markRoutineDeleted`, `isRoutineDeleted`)
- `apps/hub/src/server.js` (`DELETE /api/v1/routines/:id`, `DELETE /api/v1/routines`)

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
