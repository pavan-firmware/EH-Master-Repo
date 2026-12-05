#include "curtain_manager.h"
#include "board_config.h"
#include "relay_manager.h"
#include <stdio.h>

#ifdef ESP_PLATFORM
#include "esp_log.h"
#include "nvs.h"
#include "nvs_flash.h"
#define TAG "CURTAIN_MGR"
#else
#define TAG "CURTAIN_MGR"
#define ESP_LOGI(tag, fmt, ...) printf("[%s] " fmt "\n", tag, ##__VA_ARGS__)
#endif

#define CURTAIN_NVS_NS "eh_curtain"

static uint8_t s_curtain_pos[4] = {0};
static eh_curtain_action_t s_curtain_action[4] = {EH_CURTAIN_STOP};

void curtain_manager_init(void) {
#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(CURTAIN_NVS_NS, NVS_READONLY, &handle) == ESP_OK) {
    for (uint8_t ch = 1; ch <= 4; ch++) {
      char key[12];
      snprintf(key, sizeof(key), "pos_%u", ch);
      uint8_t pos = 0;
      if (nvs_get_u8(handle, key, &pos) == ESP_OK && pos <= 100) {
        s_curtain_pos[ch - 1] = pos;
      }
    }
    nvs_close(handle);
  }
#endif
  ESP_LOGI(TAG, "Dual-interlock curtain motor manager initialized");
}

bool curtain_manager_set_position(uint8_t channel, uint8_t position_pct) {
  if (channel < 1 || channel > 4) return false;
  if (position_pct > 100) position_pct = 100;

  uint8_t prev = s_curtain_pos[channel - 1];
  s_curtain_pos[channel - 1] = position_pct;
  s_curtain_action[channel - 1] =
      (position_pct > prev) ? EH_CURTAIN_OPEN :
      (position_pct < prev) ? EH_CURTAIN_CLOSE : EH_CURTAIN_STOP;

  /* Dual-relay motor interlock when >= 2 relays exist */
  if (EH_RELAY_CHANNEL_COUNT >= 2 && channel == 1) {
    if (s_curtain_action[0] == EH_CURTAIN_OPEN) {
      relay_manager_set_power(2, false, "CURTAIN_INTERLOCK");
      relay_manager_set_power(1, true, "CURTAIN_OPEN");
    } else if (s_curtain_action[0] == EH_CURTAIN_CLOSE) {
      relay_manager_set_power(1, false, "CURTAIN_INTERLOCK");
      relay_manager_set_power(2, true, "CURTAIN_CLOSE");
    } else {
      relay_manager_set_power(1, false, "CURTAIN_STOP");
      relay_manager_set_power(2, false, "CURTAIN_STOP");
    }
  }

#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(CURTAIN_NVS_NS, NVS_READWRITE, &handle) == ESP_OK) {
    char key[12];
    snprintf(key, sizeof(key), "pos_%u", channel);
    nvs_set_u8(handle, key, position_pct);
    nvs_commit(handle);
    nvs_close(handle);
  }
#endif
  ESP_LOGI(TAG, "Curtain CH%u position=%u%% (%s)", channel, position_pct,
           curtain_manager_action_str(s_curtain_action[channel - 1]));
  return true;
}

bool curtain_manager_command(uint8_t channel, eh_curtain_action_t action) {
  if (channel < 1 || channel > 4) return false;
  s_curtain_action[channel - 1] = action;
  if (action == EH_CURTAIN_OPEN) {
    return curtain_manager_set_position(channel, 100);
  } else if (action == EH_CURTAIN_CLOSE) {
    return curtain_manager_set_position(channel, 0);
  }
  if (EH_RELAY_CHANNEL_COUNT >= 2 && channel == 1) {
    relay_manager_set_power(1, false, "CURTAIN_STOP");
    relay_manager_set_power(2, false, "CURTAIN_STOP");
  }
  ESP_LOGI(TAG, "Curtain CH%u STOP at %u%%", channel, s_curtain_pos[channel - 1]);
  return true;
}

uint8_t curtain_manager_get_position(uint8_t channel) {
  if (channel < 1 || channel > 4) return 0;
  return s_curtain_pos[channel - 1];
}

eh_curtain_action_t curtain_manager_get_action(uint8_t channel) {
  if (channel < 1 || channel > 4) return EH_CURTAIN_STOP;
  return s_curtain_action[channel - 1];
}

const char *curtain_manager_action_str(eh_curtain_action_t action) {
  switch (action) {
    case EH_CURTAIN_OPEN: return "open";
    case EH_CURTAIN_CLOSE: return "close";
    default: return "stop";
  }
}
