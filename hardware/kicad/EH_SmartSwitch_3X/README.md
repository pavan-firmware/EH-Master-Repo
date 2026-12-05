# EH Smart Switch 3X — KiCad 10 Hardware Project

This directory contains the KiCad 10 hardware schematic and PCB layout for the **EH Smart Switch 3X** (3-gang smart switch with BL0942 energy metering and ESP32-C6 / ESP32-C3 module).

## Files
- `EH_SmartSwitch_3X.kicad_pro`: KiCad 10 project file
- `EH_SmartSwitch_3X.kicad_sch`: Top-level hierarchical schematic
- `relay_ch.kicad_sch`: Relay driver & wall-switch input channel sheet
- `bl0942_module.kicad_sch`: BL0942 mains voltage/current metering sheet
- `EH_SmartSwitch_3X.kicad_pcb`: PCB layout (`89` footprints placed, ready for copper trace routing / FreeRouting)
- `EH_SmartSwitch_3X.dsn` / `EH_SmartSwitch_3X_freerouting.dsn`: Specctra auto-router export
- `Custom_Libs/`: Custom symbols, footprints, and 3D models

## Aligned ESP32-C6 GPIO Mapping (`board_pinout.h` & `product-definitions/smart-switch/3x/metadata.json`)
- Relays 1–3: `GPIO 0, 1, 2`
- Wall Switch Inputs 1–3: `GPIO 18, 19, 20`
- BL0942 UART1 TX/RX: `GPIO 6, 7`
- Factory Reset Button: `GPIO 10`
- Status LED: `GPIO 22`
