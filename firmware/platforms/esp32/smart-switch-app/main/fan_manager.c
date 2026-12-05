#include "fan_manager.h"
#include "board_config.h"
#include "relay_manager.h"
#include <stdio.h>

#ifdef ESP_PLATFORM
#include "esp_log.h"
#include "nvs.h"
#include "nvs_flash.h"
#define TAG "FAN_MGR"
#else
#define TAG "FAN_MGR"
#define ESP_LOGI(tag, fmt, ...) printf("[%s] " fmt "\n", tag, ##__VA_ARGS__)
#endif

#define FAN_NVS_NS "eh_fan"

static uint8_t s_fan_speeds[8] = {0};

void fan_manager_init(void) {
#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(FAN_NVS_NS, NVS_READONLY, &handle) == ESP_OK) {
    for (uint8_t ch = 1; ch <= EH_RELAY_CHANNEL_COUNT && ch <= 8; ch++) {
      char key[12];
      snprintf(key, sizeof(key), "spd_%u", ch);
      uint8_t val = 0;
      if (nvs_get_u8(handle, key, &val) == ESP_OK && val <= EH_FAN_MAX_SPEED) {
        s_fan_speeds[ch - 1] = val;
      }
    }
    nvs_close(handle);
  }
#endif
  ESP_LOGI(TAG, "Fan manager initialized (maxSpeed=%d)", EH_FAN_MAX_SPEED);
}

bool fan_manager_set_speed(uint8_t channel, uint8_t speed) {
  if (channel < 1 || channel > EH_RELAY_CHANNEL_COUNT || channel > 8) return false;
  if (speed > EH_FAN_MAX_SPEED) speed = EH_FAN_MAX_SPEED;

  s_fan_speeds[channel - 1] = speed;
  relay_manager_set_power(channel, speed > 0, "FAN_SPEED");

#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(FAN_NVS_NS, NVS_READWRITE, &handle) == ESP_OK) {
    char key[12];
    snprintf(key, sizeof(key), "spd_%u", channel);
    nvs_set_u8(handle, key, speed);
    nvs_commit(handle);
    nvs_close(handle);
  }
#endif
  ESP_LOGI(TAG, "Fan CH%u speed set to %u/%d", channel, speed, EH_FAN_MAX_SPEED);
  return true;
}

uint8_t fan_manager_get_speed(uint8_t channel) {
  if (channel < 1 || channel > 8) return 0;
  return s_fan_speeds[channel - 1];
}
