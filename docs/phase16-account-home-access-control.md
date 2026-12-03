# Phase 16 — Production Account, Home, Membership, Ownership & Access Control Platform

## 1. Overview & Architecture

Phase 16 establishes the production-grade identity, tenancy, membership, role-based capability access control (RBAC), and invitation platform across backend and mobile client surfaces.

```
+-----------------------------------------------------------------------------------+
|                            EH HOME ACCESS CONTROL MATRIX                          |
+-----------------------------------------------------------------------------------+
| Role     | Manage Home | Delete Home | Manage Members | Transfer Ownership | Control |
|----------+-------------+-------------+----------------+--------------------+---------|
| OWNER    |     YES     |     YES     |      YES       |        YES         |   YES   |
| ADMIN    |     YES     |     NO      |      YES       |        NO          |   YES   |
| MEMBER   |     NO      |     NO      |      NO        |        NO          |   YES   |
| VIEWER   |     NO      |     NO      |      NO        |        NO          |   NO    |
+-----------------------------------------------------------------------------------+
```

---

## 2. Key Modules & Implementations

### A. Database Migrations (Migration 009)
- **`user_profiles`**: Tracks user full name, phone number, avatar URL, timezone preference, and email verification status.
- **`home_invitations`**: Manages member invitations with secure 64-character entropy invite codes, role scoping, 7-day TTL expiration, and single-use acceptance state machine (`PENDING` -> `ACCEPTED` / `REJECTED` / `REVOKED` / `EXPIRED`).

### B. Canonical Contracts & Schemas
- **`packages/contracts/authorization/home-invitation.schema.json`**: JSON schema for invitation payloads and statuses.
- **`packages/contracts/authorization/index.ts`**: Canonical TypeScript interfaces for `HomeRole`, `InvitationStatus`, `HomeMembership`, `HomeInvitation`, `UserProfile`, `AccountSession`, and `HomePermissions`.

### C. Capability-Aware Guarding & Authorization
- **`backend/src/shared/home-authorization.js`**:
  - Implements the fine-grained `ROLE_PERMISSIONS` capability matrix.
  - Exposes `canControlDevices(role)`, `canExecuteAutomations(role)`, `canManageMembers(role)`, `canManageHome(role)`, `canDeleteHome(role)`, and `canTransferOwnership(role)`.
  - Integrated into API middleware and route handlers to block unauthorized operations with standard `403 Forbidden`.

### D. Multi-Home & Ownership Lifecycle
- **Ownership Transfer**: Owners can transfer primary ownership to another verified active member in the home. The previous owner is automatically demoted to `ADMIN`.
- **Sole-Owner Protection**: Sole owners cannot abandon a home without either transferring ownership or deleting the home.
- **Deletion Cascade**: Deleting a home cleanly unclaims and resets device authorizations, removes memberships, purges pending invitations, and records an authoritative audit event.

### E. Flutter Mobile Architecture
- **Models**: `UserAccountProfile`, `AccountSessionItem`, `HomeAccessPermissions`, `HomeSummaryItem`, `HomeMemberItem`, `HomeInviteItem` in `smart_home_application_v1/lib/core/models/access_control_models.dart`.
- **Repositories**: `AccountHomeRepository` and `CloudAccountHomeRepository`.
- **Presentation Pages**:
  - `AccountProfilePage`: User profile viewing/editing, session inspection, session revocation, password update dialog, and secure account deletion.
  - `HomeMembersPage`: Dual-tab member roster and pending invitation manager with role chips, invite modal, role adjustment, and member removal flows.

---

## 3. Verification & Compliance

- **Backend Integration Tests**: `backend/tests/phase16-access-control.test.js` (6/6 test groups passed).
- **Flutter Analysis**: `flutter analyze` completed with 0 errors/warnings.
- **Flutter Test Suite**: 132/132 tests passed (including `test/phase16_access_control_test.dart`).
- **Monorepo Validator**: 26/26 test suites passed.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
