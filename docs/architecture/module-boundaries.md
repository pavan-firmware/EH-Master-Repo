# EH Home — Module Boundaries (Modular Monolith)

**Status:** APPROVED (Part 00 Baseline)  
**Location:** `apps/api/src/modules/`  

---

## 1. Architectural Philosophy

The central backend is implemented as a **Modular Monolith**. It avoids premature microservice overhead while enforcing strict encapsulation between domain boundaries. Each module owns its:
1. `routes.ts`: HTTP and WebSocket route definitions validated strictly via Zod.
2. `service.ts`: Business logic and transaction boundaries.
3. `repository.ts`: Drizzle ORM queries and relational projections.
4. `events.ts`: Internal domain events emitted to BullMQ and the realtime bus.

No module may directly query another module's internal database tables without going through that module's public service contract or shared Drizzle relations.

---

## 2. Core Domain Modules

```text
apps/api/src/modules/
├── auth/           # Identity, JWT lifecycle, RBAC, Operator sessions
├── products/       # Master catalog, product categories, capability metadata
├── variants/       # Commercial SKUs, electrical specs, packaging profiles
├── hardware/       # PCB revisions, schematics, pin maps, gerber metadata
├── bom/            # Bill of Materials, component MPNs, vendor pricing
├── firmware/       # Firmware projects, git commit linkages, binary digests
├── builds/         # Headless compiler orchestration, ELF validation, size bounds
├── testing/        # Automated test jig protocols, bench RSSI and power thresholds
├── devices/        # Physical device records, unique UUID, MAC, serial allocation
├── production/     # Batch planning, staging states, operator work orders
├── qr/             # Cryptographic opaque QR generation, batch exports, verification
├── packing/        # Dual-scan device-to-box verification, tamper seal audits
├── inventory/      # Raw components, finished goods, warehouse bin tracking
├── content/        # Setup guides, troubleshooting, FAQs, media asset CDN
├── ota/            # Firmware compatibility matrix, staged rollout rings, health checks
└── audit/          # Append-only immutable change ledger
```

---

## 3. Module Interaction Boundaries

```mermaid
graph TD
    Products[products & variants] --> Hardware[hardware & bom]
    Hardware --> Firmware[firmware & builds]
    Firmware --> Testing[testing & qc]
    
    Variants[variants] --> Production[production batches]
    Production --> Devices[devices & serials]
    Devices --> QR[qr & label printing]
    QR --> Packing[packing verification]
    Packing --> Inventory[finished goods inventory]

    Devices --> OTA[ota rollout engine]
    Products --> Content[content & setup guides]
    Content --> MobileApp[Flutter App API]
    
    AllModules[All Domain Modules] -.->|Emits Audits| Audit[audit ledger]
```

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
