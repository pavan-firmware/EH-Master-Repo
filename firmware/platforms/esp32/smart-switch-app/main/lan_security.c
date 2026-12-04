#include "lan_security.h"
#include "ed25519_verify.h"
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <time.h>

#ifdef ESP_PLATFORM
#include "esp_log.h"
#include "mbedtls/md.h"
#include "nvs.h"
#include "nvs_flash.h"
#define TAG "LAN_SEC"
#else
#define TAG "LAN_SEC"
#define ESP_LOGI(tag, fmt, ...) printf("[%s] " fmt "\n", tag, ##__VA_ARGS__)
#define ESP_LOGW(tag, fmt, ...) printf("[WARN:%s] " fmt "\n", tag, ##__VA_ARGS__)
#endif

#define LAN_SEC_NVS_NS "eh_sec"
#define LAN_SEC_NVS_KEY "lan_key"
#define LAN_SEC_MIN_EPOCH 1700000000ULL
#define LAN_SEC_MAX_SKEW_SEC 300LL

static uint8_t s_lan_key[32];
static char s_lan_key_hex[65];
static bool s_lan_key_enabled = false;

static bool ct_equal(const uint8_t *a, const uint8_t *b, size_t len) {
  uint8_t diff = 0;
  for (size_t i = 0; i < len; i++) diff |= (uint8_t)(a[i] ^ b[i]);
  return diff == 0;
}

static void encode_hex_lower(const uint8_t *in, size_t len, char *out) {
  for (size_t i = 0; i < len; i++) {
    sprintf(out + (i * 2), "%02x", in[i]);
  }
  out[len * 2] = '\0';
}

#ifdef ESP_PLATFORM
static bool compute_hmac_sha256(const uint8_t key[32],
                                const uint8_t *msg,
                                size_t msg_len,
                                uint8_t out[32]) {
  const mbedtls_md_info_t *md = mbedtls_md_info_from_type(MBEDTLS_MD_SHA256);
  if (!md) return false;
  return mbedtls_md_hmac(md, key, 32, msg, msg_len, out) == 0;
}
#else
/* Host fallback using mbedtls if linked or simple stub */
static bool compute_hmac_sha256(const uint8_t key[32],
                                const uint8_t *msg,
                                size_t msg_len,
                                uint8_t out[32]) {
  (void)key; (void)msg; (void)msg_len;
  memset(out, 0, 32);
  return false;
}
#endif

void lan_security_init(void) {
  s_lan_key_enabled = false;
  memset(s_lan_key, 0, sizeof(s_lan_key));
  memset(s_lan_key_hex, 0, sizeof(s_lan_key_hex));

#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(LAN_SEC_NVS_NS, NVS_READONLY, &handle) == ESP_OK) {
    size_t len = sizeof(s_lan_key);
    if (nvs_get_blob(handle, LAN_SEC_NVS_KEY, s_lan_key, &len) == ESP_OK && len == 32) {
      encode_hex_lower(s_lan_key, 32, s_lan_key_hex);
      s_lan_key_enabled = true;
      ESP_LOGI(TAG, "Per-device LAN authentication ENABLED from NVS");
    }
    nvs_close(handle);
  }
#endif
}

bool lan_security_is_enabled(void) {
  return s_lan_key_enabled;
}

bool lan_security_set_key_hex(const char *hex_64) {
  if (!hex_64 || hex_64[0] == '\0') {
    s_lan_key_enabled = false;
    memset(s_lan_key, 0, sizeof(s_lan_key));
    memset(s_lan_key_hex, 0, sizeof(s_lan_key_hex));
#ifdef ESP_PLATFORM
    nvs_handle_t handle;
    if (nvs_open(LAN_SEC_NVS_NS, NVS_READWRITE, &handle) == ESP_OK) {
      nvs_erase_key(handle, LAN_SEC_NVS_KEY);
      nvs_commit(handle);
      nvs_close(handle);
    }
#endif
    ESP_LOGW(TAG, "Per-device LAN authentication DISABLED");
    return true;
  }

  uint8_t decoded[32];
  if (!eh_hex_decode(hex_64, decoded, sizeof(decoded))) {
    return false;
  }

#ifdef ESP_PLATFORM
  nvs_handle_t handle;
  if (nvs_open(LAN_SEC_NVS_NS, NVS_READWRITE, &handle) != ESP_OK) {
    return false;
  }
  esp_err_t err = nvs_set_blob(handle, LAN_SEC_NVS_KEY, decoded, sizeof(decoded));
  if (err == ESP_OK) {
    err = nvs_commit(handle);
  }
  nvs_close(handle);
  if (err != ESP_OK) return false;
#endif

  memcpy(s_lan_key, decoded, sizeof(s_lan_key));
  encode_hex_lower(s_lan_key, 32, s_lan_key_hex);
  s_lan_key_enabled = true;
  ESP_LOGI(TAG, "Per-device LAN key provisioned cleanly");
  return true;
}

bool lan_security_verify_token(const char *auth_header, const char *eh_token_header) {
  if (!s_lan_key_enabled) return true;

  const char *candidate = NULL;
  if (eh_token_header && eh_token_header[0] != '\0') {
    candidate = eh_token_header;
  } else if (auth_header && strncasecmp(auth_header, "Bearer ", 7) == 0) {
    candidate = auth_header + 7;
  }
  if (!candidate) return false;

  uint8_t cand_bytes[32];
  if (!eh_hex_decode(candidate, cand_bytes, sizeof(cand_bytes))) return false;
  return ct_equal(cand_bytes, s_lan_key, 32);
}

bool lan_security_verify_http_hmac(const char *method,
                                   const char *uri,
                                   const char *timestamp_str,
                                   const char *body,
                                   size_t body_len,
                                   const char *hmac_hex) {
  if (!s_lan_key_enabled) return true;
  if (!method || !uri || !timestamp_str || !hmac_hex) return false;

  uint64_t ts = strtoull(timestamp_str, NULL, 10);
  if (ts < LAN_SEC_MIN_EPOCH) return false;

  time_t now = time(NULL);
  if ((uint64_t)now >= LAN_SEC_MIN_EPOCH) {
    int64_t diff = (int64_t)now - (int64_t)ts;
    if (diff < 0) diff = -diff;
    if (diff > LAN_SEC_MAX_SKEW_SEC) return false;
  }

  uint8_t expected_mac[32];
  uint8_t provided_mac[32];
  if (!eh_hex_decode(hmac_hex, provided_mac, sizeof(provided_mac))) return false;

  size_t prefix_len = strlen(method) + 1 + strlen(uri) + 1 + strlen(timestamp_str) + 1;
  size_t total_len = prefix_len + body_len;
  char *msg = (char *)malloc(total_len + 1);
  if (!msg) return false;

  int written = snprintf(msg, prefix_len + 1, "%s:%s:%s:", method, uri, timestamp_str);
  if (written < 0 || (size_t)written != prefix_len) {
    free(msg);
    return false;
  }
  if (body && body_len > 0) {
    memcpy(msg + prefix_len, body, body_len);
  }

  bool ok = compute_hmac_sha256(s_lan_key, (const uint8_t *)msg, total_len, expected_mac);
  free(msg);
  if (!ok) return false;
  return ct_equal(expected_mac, provided_mac, 32);
}

bool lan_security_verify_udp_p2p(const char *target_device_id,
                                 const char *seq,
                                 const char *hmac_hex) {
  if (!s_lan_key_enabled) return true;
  if (!target_device_id || !hmac_hex) return false;

  uint8_t expected_mac[32];
  uint8_t provided_mac[32];
  if (!eh_hex_decode(hmac_hex, provided_mac, sizeof(provided_mac))) return false;

  char msg[192];
  int len = snprintf(msg, sizeof(msg), "P2P_ACTUATE:%s:%s",
                     target_device_id, seq ? seq : "");
  if (len <= 0 || (size_t)len >= sizeof(msg)) return false;

  if (!compute_hmac_sha256(s_lan_key, (const uint8_t *)msg, (size_t)len, expected_mac)) {
    return false;
  }
  return ct_equal(expected_mac, provided_mac, 32);
}
