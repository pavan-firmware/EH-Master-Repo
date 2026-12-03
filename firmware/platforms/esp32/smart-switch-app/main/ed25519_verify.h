#ifndef EH_ED25519_VERIFY_H
#define EH_ED25519_VERIFY_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/**
 * Verify a 64-byte Ed25519 detached signature against a message and 32-byte public key.
 * Pure C / constant-time field arithmetic (TweetNaCl-compatible) using SHA-512.
 */
bool eh_ed25519_verify(const uint8_t sig[64],
                       const uint8_t *msg,
                       size_t msg_len,
                       const uint8_t pk[32]);

/**
 * Decode a fixed-length hex string into raw bytes.
 */
bool eh_hex_decode(const char *hex, uint8_t *out, size_t out_len);

#ifdef __cplusplus
}
#endif

#endif /* EH_ED25519_VERIFY_H */
