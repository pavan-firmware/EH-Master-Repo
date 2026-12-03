#ifndef EH_LAN_SECURITY_H
#define EH_LAN_SECURITY_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/**
 * Initialize LAN security state from NVS ("eh_sec" / "lan_key").
 */
void lan_security_init(void);

/**
 * Returns true if a per-device LAN key is configured in NVS.
 * When false (fresh dev board), LAN endpoints allow legacy unauthenticated calls.
 */
bool lan_security_is_enabled(void);

/**
 * Provision or rotate the 32-byte LAN key (64 hex chars).
 * Pass NULL or empty string to clear/disable LAN auth.
 */
bool lan_security_set_key_hex(const char *hex_64);

/**
 * Verify "Authorization: Bearer <64-hex>" or "X-EH-Token: <64-hex>".
 */
bool lan_security_verify_token(const char *auth_header, const char *eh_token_header);

/**
 * Verify "X-EH-HMAC" over "<METHOD>:<URI>:<TIMESTAMP>:<BODY>".
 */
bool lan_security_verify_http_hmac(const char *method,
                                   const char *uri,
                                   const char *timestamp_str,
                                   const char *body,
                                   size_t body_len,
                                   const char *hmac_hex);

/**
 * Verify UDP P2P_ACTUATE "hmac" field over "P2P_ACTUATE:<targetDeviceId>:<seq>".
 */
bool lan_security_verify_udp_p2p(const char *target_device_id,
                                 const char *seq,
                                 const char *hmac_hex);

#ifdef __cplusplus
}
#endif

#endif /* EH_LAN_SECURITY_H */
