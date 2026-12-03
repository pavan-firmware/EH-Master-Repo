# Fixed-Point Energy Protocol Specification

The embedded energy telemetry protocol strictly uses **deterministic fixed-point integers**. No floating-point values (IEEE 754 floats/doubles) are allowed in embedded wire contracts.

## Wire Fields & Scaling
* `v_mv` (uint32): Voltage in millivolts ($1\text{ V} = 1000\text{ mV}$)
* `i_ma` (uint32): Current in milliamperes ($1\text{ A} = 1000\text{ mA}$)
* `p_mw` (uint32): Active power in milliwatts ($1\text{ W} = 1000\text{ mW}$)
* `e_tot_wh` (uint64): Cumulative energy in Watt-hours ($1\text{ Wh} = 1\text{ Wh}$)
* `e_int_mwh` (uint32): Interval delta energy in milliwatt-hours ($1\text{ Wh} = 1000\text{ mWh}$)
* `freq_mhz` (uint32): Line frequency in millihertz ($50\text{ Hz} = 50000\text{ mHz}$)
* `pf_x1000` (uint16): Power factor scaled by 1000 ($0\text{ to }1000$)
* `flags` (uint8): Bitfield (`Bit 0`: Counter Reset, `Bit 1`: Sensor Fault)

## Rollover & Overflow
`e_tot_wh` as `uint64` supports monotonic accumulation up to $1.84\times 10^{19}\text{ Wh}$ ($1.84\times 10^{13}\text{ MWh}$), eliminating overflow concerns.

<!-- EH_CURRENT_STAGE_SYNC_START -->
---

## Current Repository Stage (2026-12-03)

- **Active Branch:** `feat/stage1-hardening-and-ux` (based on `main` `2dada88`)
- **Pi Smart Hub (`apps/hub/src/server.js`):** Deployed on Raspberry Pi (`192.168.0.174:4216`, UDP discovery `4210`, local SNTP `4218`) with `sqlite-wal` storage, PIN pairing & Bearer auth, ACT LED boot/unlinked/linked lifecycle, systemd reboot (`POST /api/v1/hub/reboot`), burst mesh reset (`POST /api/v1/hub/network/reset`), Cloud-Hub Gateway, and local OTA cache (`v1.6.0`).
- **ESP32 Firmware (`firmware/platforms/esp32/smart-switch-app`):** `v1.6.0` signed dual-slot OTA binaries (`eh-smart-switch-3x-v1.6.0.bin`, `eh-smart-socket-2x-v1.6.0.bin`), FreeRTOS on-chip Edge Routine Engine (16 routines + 3 P2P rules), LAN HTTP/UDP control, and mTLS MQTT.
- **Backend (`backend/`):** Stage 1 security hardening (token revocation on logout, RBAC tenant isolation, `mailer.js` SMTP/fallback, partial profile preservation in `UserRepository.upsertProfile`).
- **Flutter App (`smart_home_application_v1`):** Android release APK (`app-release.apk`), Light/Dark themed Hub Management nested screens, searchable `showIanaTimezonePicker`, native Gallery photo upload (`pickProfilePhoto` -> `MemoryImage`), and live `AuthController` greeting sync.
<!-- EH_CURRENT_STAGE_SYNC_END -->
