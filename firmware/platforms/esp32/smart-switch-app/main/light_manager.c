#include "light_manager.h"
#include "board_config.h"
#include "relay_manager.h"
#include <stdio.h>

#ifdef ESP_PLATFORM
#include "esp_log.h"
#include "nvs.h"
#include "nvs_flash.h"
#define TAG "LIGHT_MGR"
#else
#define TAG "LIGHT_MGR"
#define ESP_LOGI(tag, fmt, ...) printf("[%s] " fmt "\n", tag, ##__VA_ARGS__)
#endif

#define LIGHT_NVS_NS "eh_light"

static uint8_t s_brightness[8] = {100, 100, 100, 100, 100, 100, 100, 100};
static uint16_t s_cct[8] = {4000, 4000, 4000, 4000, 4000, 4000, 4000, 4000};

void light_manager_init(void) {
#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(LIGHT_NVS_NS, NVS_READONLY, &handle) == ESP_OK) {
    for (uint8_t ch = 1; ch <= EH_RELAY_CHANNEL_COUNT && ch <= 8; ch++) {
      char k_bri[12], k_cct[12];
      snprintf(k_bri, sizeof(k_bri), "bri_%u", ch);
      snprintf(k_cct, sizeof(k_cct), "cct_%u", ch);
      uint8_t bri = 100;
      uint16_t cct = 4000;
      if (nvs_get_u8(handle, k_bri, &bri) == ESP_OK && bri <= 100) {
        s_brightness[ch - 1] = bri;
      }
      if (nvs_get_u16(handle, k_cct, &cct) == ESP_OK &&
          cct >= EH_LIGHT_CCT_MIN && cct <= EH_LIGHT_CCT_MAX) {
        s_cct[ch - 1] = cct;
      }
    }
    nvs_close(handle);
  }
#endif
  ESP_LOGI(TAG, "Light dimmer/CCT manager initialized");
}

bool light_manager_set_brightness(uint8_t channel, uint8_t level_pct) {
  if (channel < 1 || channel > EH_RELAY_CHANNEL_COUNT || channel > 8) return false;
  if (level_pct > 100) level_pct = 100;

  s_brightness[channel - 1] = level_pct;
  relay_manager_set_power(channel, level_pct > 0, "LIGHT_DIM");

#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(LIGHT_NVS_NS, NVS_READWRITE, &handle) == ESP_OK) {
    char key[12];
    snprintf(key, sizeof(key), "bri_%u", channel);
    nvs_set_u8(handle, key, level_pct);
    nvs_commit(handle);
    nvs_close(handle);
  }
#endif
  ESP_LOGI(TAG, "Light CH%u brightness set to %u%%", channel, level_pct);
  return true;
}

uint8_t light_manager_get_brightness(uint8_t channel) {
  if (channel < 1 || channel > 8) return 100;
  return s_brightness[channel - 1];
}

bool light_manager_set_cct(uint8_t channel, uint16_t kelvin) {
  if (channel < 1 || channel > EH_RELAY_CHANNEL_COUNT || channel > 8) return false;
  if (kelvin < EH_LIGHT_CCT_MIN) kelvin = EH_LIGHT_CCT_MIN;
  if (kelvin > EH_LIGHT_CCT_MAX) kelvin = EH_LIGHT_CCT_MAX;

  s_cct[channel - 1] = kelvin;

#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(LIGHT_NVS_NS, NVS_READWRITE, &handle) == ESP_OK) {
    char key[12];
    snprintf(key, sizeof(key), "cct_%u", channel);
    nvs_set_u16(handle, key, kelvin);
    nvs_commit(handle);
    nvs_close(handle);
  }
#endif
  ESP_LOGI(TAG, "Light CH%u CCT set to %uK", channel, kelvin);
  return true;
}

uint16_t light_manager_get_cct(uint8_t channel) {
  if (channel < 1 || channel > 8) return 4000;
  return s_cct[channel - 1];
}
