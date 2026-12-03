# EH Home — Phase 24: Smart Home Intelligence + Unified Decision Engine

## Architectural Overview
Phase 24 establishes an explainable, deterministic orchestration and decision layer positioned above all authoritative EH Home subsystems (Device Management, Presence, Context Precedence, Energy Intelligence, Tariffs, Forecasts, Anomalies, Schedules, and Automations).

The unified decision engine synthesizes multi-dimensional telemetry, presence, context, and financial signals into:
1. **Authoritative Summarized Unified Snapshots**: `HomeIntelligenceSnapshot`
2. **Prioritized Explainable Decisions**: `IntelligenceDecision`
3. **Actionable Recommendations**: `IntelligenceRecommendation`
4. **Safety-Gated Auto-Execution**: Automatic dispatch of low-risk, verified actions
5. **Auditable Outcome Tracking**: `DecisionOutcome`

---

## Decision Priority Hierarchy

The decision engine enforces a strict 7-tier precedence hierarchy:

```mermaid
graph TD
    T1["1. SAFETY (Critical equipment/anomaly protection)"] --> T2["2. MANUAL_USER_ACTION (Direct physical/app toggles)"]
    T2 --> T3["3. EXPLICIT_HOME_MODE (Manual context overrides: VACATION/SLEEP/AWAY)"]
    T3 --> T4["4. SCHEDULED_AUTOMATION (Time-window routines & scenes)"]
    T4 --> T5["5. ENERGY_COST_OPTIMIZATION (Peak tariff load curtailment)"]
    T5 --> T6["6. PREDICTIVE_OPTIMIZATION (Forecasted baseline / budget guards)"]
    T6 --> T7["7. CONVENIENCE_RECOMMENDATION (Idle device turn-off)"]
```

A lower-priority decision or automation is strictly prohibited from overriding a higher-priority active state or active user cooldown.

---

## Deterministic Rule Engine & Recommendation Types

| Recommendation Type | Evaluation Triggers | Priority | Risk | Default Auto-Execution |
|---|---|---|---|---|
| `TURN_OFF_UNUSED_DEVICE` | Home/Presence is `AWAY` & active device drawing power | `CONVENIENCE_RECOMMENDATION` (7) | `LOW` | **Eligible** |
| `SHIFT_LOAD_TO_CHEAPER_PERIOD` | Tariff is `PEAK` & load > 500W | `ENERGY_COST_OPTIMIZATION` (5) | `MEDIUM` | User Approval |
| `REDUCE_PEAK_LOAD` | Peak demand forecast exceeds breaker threshold | `ENERGY_COST_OPTIMIZATION` (5) | `HIGH` | User Approval |
| `INVESTIGATE_ANOMALY` | Active power spike or telemetry anomaly detected | `SAFETY` (1) | `HIGH` | User Approval |
| `CHANGE_HOME_MODE` | Presence is `AWAY` but Context is `HOME` | `EXPLICIT_HOME_MODE` (3) | `LOW` | **Eligible** |
| `OPTIMIZE_AUTOMATION` | Predicted budget overrun or schedule conflict | `PREDICTIVE_OPTIMIZATION` (6) | `LOW` | User Approval |
| `REDUCE_STANDBY` | Baseline standby power elevated during vacation | `ENERGY_COST_OPTIMIZATION` (5) | `LOW` | User Approval |

---

## Safe Auto-Execution & Anti-Fighting Guards

Autonomous execution requires satisfying all of the following conditions:
1. **Risk Level**: Must be `LOW`.
2. **Auto-Execution Flag**: `isAutoExecutable: true`.
3. **Priority Precedence**: No active higher-priority override or automation conflict.
4. **Manual Command Priority Cooldown**: Target device must not have received a manual user command in the preceding 5 minutes (300 seconds).
5. **Transport Authorization**: Dispatched exclusively through authoritative `DeviceCommandService` or `ContextService`.

---

## Data Model & REST Endpoints

### Canonical Entities
- `intelligence_decisions`
- `intelligence_recommendations`
- `intelligence_decision_outcomes`

### REST API Surface
- `GET /api/v1/intelligence/homes/:homeId/summary`
- `GET /api/v1/intelligence/homes/:homeId/recommendations`
- `GET /api/v1/intelligence/homes/:homeId/decisions`
- `GET /api/v1/intelligence/homes/:homeId/decisions/:id`
- `POST /api/v1/intelligence/homes/:homeId/recommendations/:id/accept`
- `POST /api/v1/intelligence/homes/:homeId/recommendations/:id/reject`
- `POST /api/v1/intelligence/homes/:homeId/decisions/:id/execute`
- `POST /api/v1/intelligence/homes/:homeId/evaluate`
- `POST /api/v1/intelligence/homes/:homeId/auto-execute`
- `GET /api/v1/intelligence/homes/:homeId/history`

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
