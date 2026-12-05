#include "sensor_manager.h"
#include <stdio.h>
#include <string.h>

#ifdef ESP_PLATFORM
#include "esp_log.h"
#define TAG "SENSOR_MGR"
#else
#define TAG "SENSOR_MGR"
#define ESP_LOGI(tag, fmt, ...) printf("[%s] " fmt "\n", tag, ##__VA_ARGS__)
#endif

static eh_sensor_readings_t s_readings = {
    .temperature_mc = 25000,
    .humidity_pct_x10 = 500,
    .lux = 120,
    .motion_detected = false,
    .battery_pct = 100,
};

void sensor_manager_init(void) {
  ESP_LOGI(TAG, "Environmental & occupancy sensor manager initialized");
}

void sensor_manager_update(const eh_sensor_readings_t *readings) {
  if (!readings) return;
  memcpy(&s_readings, readings, sizeof(eh_sensor_readings_t));
}

void sensor_manager_get_readings(eh_sensor_readings_t *out) {
  if (!out) return;
  memcpy(out, &s_readings, sizeof(eh_sensor_readings_t));
}
