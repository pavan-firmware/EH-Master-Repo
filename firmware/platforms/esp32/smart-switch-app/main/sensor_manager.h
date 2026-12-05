#ifndef EH_SENSOR_MANAGER_H
#define EH_SENSOR_MANAGER_H

#include <stdbool.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct {
  int32_t temperature_mc; /* milli-Celsius (e.g. 24500 = 24.5 C) */
  uint16_t humidity_pct_x10; /* 0..1000 (e.g. 520 = 52.0%) */
  uint32_t lux;
  bool motion_detected;
  uint8_t battery_pct;
} eh_sensor_readings_t;

void sensor_manager_init(void);
void sensor_manager_update(const eh_sensor_readings_t *readings);
void sensor_manager_get_readings(eh_sensor_readings_t *out);

#ifdef __cplusplus
}
#endif

#endif /* EH_SENSOR_MANAGER_H */
