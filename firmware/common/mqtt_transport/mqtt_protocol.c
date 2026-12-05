/**
 * EH Home — Production MQTT Protocol Engine Implementation (Phase 6)
 *
 * Hardware-independent C module for MQTT message handling.
 *
 * JSON serialization uses snprintf for deterministic stack-only encoding.
 * JSON parsing uses a minimal hand-rolled parser to avoid heap dependencies.
 * For production builds with ESP-IDF, cJSON from IDF components may be used —
 * but all fixed-point telemetry fields MUST be serialized as unsigned integers.
 *
 * IMPORTANT:
 *   - Never log raw command payloads (may contain sensitive params)
 *   - Never write private keys or credential material
 *   - Fixed-point telemetry fields are always unsigned integers on wire
 */

#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
#include "mqtt_protocol.h"
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
#include <ctype.h>
#include <time.h>

#if !defined(ESP_PLATFORM) && defined(_WIN32)
static void *memmem(const void *haystack, size_t haystacklen, const void *needle, size_t needlelen) {
    if (!haystack || !needle || needlelen == 0 || haystacklen < needlelen) return NULL;
    const char *h = (const char *)haystack;
    const char *n = (const char *)needle;
    for (size_t i = 0; i <= haystacklen - needlelen; i++) {
        if (h[i] == n[0] && memcmp(&h[i], n, needlelen) == 0) return (void *)&h[i];
    }
    return NULL;
}
#endif

/* ========================================================================
 * Internal helpers
 * ======================================================================== */

static const char *RECEIPT_STATUS_STRINGS[] = {
    "APPLIED", "FAILED", "EXPIRED", "OVERRIDDEN"
};

/** Simple hex digit check for UUID validation */
static bool _is_hex_char(char c) {
    return (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
}

/* ========================================================================
 * UUID Validation
 * ======================================================================== */

bool eh_mqtt_validate_uuid(const char *uuid) {
    if (!uuid) return false;
    /* Format: 8-4-4-4-12 hex lowercase, total 36 chars including 4 hyphens */
    if (strlen(uuid) != EH_MQTT_UUID_LEN) return false;

    for (int i = 0; i < EH_MQTT_UUID_LEN; i++) {
        bool is_hyphen = (i == 8 || i == 13 || i == 18 || i == 23);
        if (is_hyphen) {
            if (uuid[i] != '-') return false;
        } else {
            if (!_is_hex_char(uuid[i])) return false;
        }
    }
    return true;
}

/* ========================================================================
 * Topic Builder
 * ======================================================================== */

eh_mqtt_err_t eh_mqtt_build_topic(
    const char *device_id,
    const char *category,
    char       *out_topic,
    size_t      out_len
) {
    if (!device_id || !category || !out_topic || out_len == 0) return EH_MQTT_ERR_NULL_ARG;
    if (!eh_mqtt_validate_uuid(device_id)) return EH_MQTT_ERR_INVALID_UUID;

    int n = snprintf(out_topic, out_len, "eh/v1/devices/%s/%s", device_id, category);
    if (n < 0 || (size_t)n >= out_len) return EH_MQTT_ERR_BUFFER_TOO_SMALL;
    return EH_MQTT_OK;
}

/* ========================================================================
 * Idempotency Ring Buffer
 * ======================================================================== */

void eh_mqtt_idem_init(eh_mqtt_idem_ctx_t *ctx) {
    if (!ctx) return;
    memset(ctx, 0, sizeof(eh_mqtt_idem_ctx_t));
}

bool eh_mqtt_idem_check(eh_mqtt_idem_ctx_t *ctx, const char *device_id, const char *idem_key) {
    if (!ctx || !device_id || !idem_key) return false;

    for (int i = 0; i < EH_MQTT_IDEM_RING_SIZE; i++) {
        eh_mqtt_idem_entry_t *e = &ctx->entries[i];
        if (e->active &&
            strncmp(e->device_id, device_id, EH_MQTT_UUID_LEN) == 0 &&
            strncmp(e->idem_key, idem_key, EH_MQTT_IDEM_KEY_MAX_LEN - 1) == 0)
        {
            return true; /* Duplicate found */
        }
    }
    return false;
}

void eh_mqtt_idem_record(eh_mqtt_idem_ctx_t *ctx, const char *device_id, const char *idem_key) {
    if (!ctx || !device_id || !idem_key) return;

    eh_mqtt_idem_entry_t *slot = &ctx->entries[ctx->write_idx];
    strncpy(slot->device_id, device_id, EH_MQTT_UUID_LEN);
    slot->device_id[EH_MQTT_UUID_LEN] = '\0';
    strncpy(slot->idem_key, idem_key, EH_MQTT_IDEM_KEY_MAX_LEN - 1);
    slot->idem_key[EH_MQTT_IDEM_KEY_MAX_LEN - 1] = '\0';
    slot->active = true;

    ctx->write_idx = (ctx->write_idx + 1) % EH_MQTT_IDEM_RING_SIZE;
}

/* ========================================================================
 * Command Parser
 *
 * Minimal hand-rolled JSON field extractor for embedded use.
 * Extracts string, integer, and boolean field values from flat JSON objects.
 * ======================================================================== */

/**
 * Extract a string value for a given JSON key from a flat JSON object.
 * Returns pointer to start of value within json (not null-terminated).
 * Sets *val_len to the length of the unescaped value.
 *
 * Returns NULL if key not found.
 */
static const char *_json_get_string(const char *json, size_t json_len, const char *key, size_t *val_len) {
    char search[128];
    snprintf(search, sizeof(search), "\"%s\"", key);
    const char *pos = (const char *)memmem(json, json_len, search, strlen(search));
    if (!pos) return NULL;

    pos += strlen(search);
    /* Skip whitespace and colon */
    while ((size_t)(pos - json) < json_len && (*pos == ' ' || *pos == ':' || *pos == '\t')) pos++;
    if ((size_t)(pos - json) >= json_len) return NULL;

    if (*pos != '"') return NULL;
    pos++; /* Skip opening quote */
    const char *start = pos;
    while ((size_t)(pos - json) < json_len && *pos != '"') pos++;
    *val_len = (size_t)(pos - start);
    return start;
}

/**
 * Extract a boolean value for a given JSON key.
 * Returns -1 if not found, 0 if false, 1 if true.
 */
static int _json_get_bool(const char *json, size_t json_len, const char *key) {
    char search[128];
    snprintf(search, sizeof(search), "\"%s\"", key);
    const char *pos = (const char *)memmem(json, json_len, search, strlen(search));
    if (!pos) return -1;

    pos += strlen(search);
    while ((size_t)(pos - json) < json_len && (*pos == ' ' || *pos == ':' || *pos == '\t')) pos++;
    if ((size_t)(pos - json) >= json_len) return -1;

    if (strncmp(pos, "true", 4) == 0) return 1;
    if (strncmp(pos, "false", 5) == 0) return 0;
    return -1;
}

/**
 * Extract a 64-bit integer value for a given JSON key.
 * Returns INT64_MIN if not found.
 */
static int64_t _json_get_int64(const char *json, size_t json_len, const char *key) {
    char search[128];
    snprintf(search, sizeof(search), "\"%s\"", key);
    const char *pos = (const char *)memmem(json, json_len, search, strlen(search));
    if (!pos) return INT64_MIN;

    pos += strlen(search);
    while ((size_t)(pos - json) < json_len && (*pos == ' ' || *pos == ':' || *pos == '\t')) pos++;
    if ((size_t)(pos - json) >= json_len) return INT64_MIN;

    /* Skip optional quote for string-encoded integers */
    bool quoted = (*pos == '"');
    if (quoted) pos++;

    if (*pos == '-' || isdigit((unsigned char)*pos)) {
        return (int64_t)strtoll(pos, NULL, 10);
    }
    return INT64_MIN;
}

/**
 * Parse an ISO-8601 datetime string (e.g. 2026-09-17T23:55:00Z) to Unix timestamp in milliseconds.
 */
static int64_t _parse_iso8601_ms(const char *str, size_t len) {
    if (!str || len < 19) return INT64_MIN;
    int year = 0, mon = 0, day = 0, hour = 0, min = 0, sec = 0;
    if (sscanf(str, "%4d-%2d-%2dT%2d:%2d:%2d", &year, &mon, &day, &hour, &min, &sec) == 6) {
        struct tm t;
        memset(&t, 0, sizeof(struct tm));
        t.tm_year = year - 1900;
        t.tm_mon = mon - 1;
        t.tm_mday = day;
        t.tm_hour = hour;
        t.tm_min = min;
        t.tm_sec = sec;
        time_t epoch_sec = mktime(&t);
        if (epoch_sec != (time_t)-1) {
            return (int64_t)epoch_sec * 1000LL;
        }
    }
    return INT64_MIN;
}

/**
 * Extract timestamp in milliseconds from JSON key (supports both ISO string and numeric ms).
 */
static int64_t _json_get_timestamp_ms(const char *json, size_t json_len, const char *key) {
    size_t val_len = 0;
    const char *val = _json_get_string(json, json_len, key, &val_len);
    if (val && val_len >= 19) {
        int64_t iso_ms = _parse_iso8601_ms(val, val_len);
        if (iso_ms != INT64_MIN) return iso_ms;
    }
    int64_t num_ms = _json_get_int64(json, json_len, key);
    if (num_ms > 100000000000LL) {
        return num_ms;
    }
    return INT64_MIN;
}

eh_mqtt_err_t eh_mqtt_parse_command(
    const char        *json_payload,
    size_t             payload_len,
    const char        *this_device_id,
    uint8_t            max_channels,
    int64_t            current_unix_ms,
    eh_mqtt_command_t *out_cmd
) {
    if (!json_payload || !this_device_id || !out_cmd) return EH_MQTT_ERR_NULL_ARG;
    if (!eh_mqtt_validate_uuid(this_device_id)) return EH_MQTT_ERR_INVALID_UUID;

    memset(out_cmd, 0, sizeof(eh_mqtt_command_t));

    size_t val_len = 0;
    const char *val = NULL;

    /* commandId */
    val = _json_get_string(json_payload, payload_len, "commandId", &val_len);
    if (!val || val_len != EH_MQTT_UUID_LEN) return EH_MQTT_ERR_INVALID_CMD;
    memcpy(out_cmd->command_id, val, val_len);
    out_cmd->command_id[EH_MQTT_UUID_LEN] = '\0';
    if (!eh_mqtt_validate_uuid(out_cmd->command_id)) return EH_MQTT_ERR_INVALID_CMD;

    /* deviceId — must match this device */
    val = _json_get_string(json_payload, payload_len, "deviceId", &val_len);
    if (!val || val_len != EH_MQTT_UUID_LEN) return EH_MQTT_ERR_INVALID_CMD;
    memcpy(out_cmd->device_id, val, val_len);
    out_cmd->device_id[EH_MQTT_UUID_LEN] = '\0';
    if (strncmp(out_cmd->device_id, this_device_id, EH_MQTT_UUID_LEN) != 0) {
        return EH_MQTT_ERR_INVALID_CMD;
    }

    /* action */
    val = _json_get_string(json_payload, payload_len, "action", &val_len);
    if (!val || val_len == 0 || val_len >= sizeof(out_cmd->action)) return EH_MQTT_ERR_INVALID_CMD;
    memcpy(out_cmd->action, val, val_len);
    out_cmd->action[val_len] = '\0';

    /* channelIndex (supports 0 for device-level / routine commands) */
    int64_t ch_raw = _json_get_int64(json_payload, payload_len, "channelIndex");
    bool is_device_action = (strcmp(out_cmd->action, "emergencyStop") == 0 ||
                             strcmp(out_cmd->action, "upsertRoutine") == 0 ||
                             strcmp(out_cmd->action, "deleteRoutine") == 0 ||
                             strcmp(out_cmd->action, "syncRoutines") == 0 ||
                             strcmp(out_cmd->action, "otaUpdate") == 0);

    if (is_device_action && ch_raw == INT64_MIN) {
        ch_raw = 0;
    }
    if (ch_raw < (is_device_action ? 0 : 1) || ch_raw > max_channels) return EH_MQTT_ERR_CHANNEL_RANGE;
    out_cmd->channel_index = (uint8_t)ch_raw;

    /* idempotencyKey */
    val = _json_get_string(json_payload, payload_len, "idempotencyKey", &val_len);
    if (!val || val_len == 0 || val_len >= EH_MQTT_IDEM_KEY_MAX_LEN) return EH_MQTT_ERR_INVALID_CMD;
    memcpy(out_cmd->idempotency_key, val, val_len);
    out_cmd->idempotency_key[val_len] = '\0';

    /* expiresAt (Unix milliseconds integer or ISO-8601 string) */
    int64_t expires_at = _json_get_timestamp_ms(json_payload, payload_len, "expiresAtUnixMs");
    if (expires_at == INT64_MIN) {
        expires_at = _json_get_timestamp_ms(json_payload, payload_len, "expiresAt");
    }
    if (expires_at != INT64_MIN) {
        out_cmd->expires_at_unix_ms = expires_at;
        if (expires_at > 0 && current_unix_ms > 100000000000LL && expires_at <= current_unix_ms) {
            return EH_MQTT_ERR_EXPIRED;
        }
    }

    /* source */
    val = _json_get_string(json_payload, payload_len, "source", &val_len);
    if (val && val_len > 0 && val_len < sizeof(out_cmd->source)) {
        memcpy(out_cmd->source, val, val_len);
        out_cmd->source[val_len] = '\0';
    }

    /* params.value (for setPower) — check value, enabled, or power keys */
    if (strcmp(out_cmd->action, "setPower") == 0) {
        int pwr = _json_get_bool(json_payload, payload_len, "value");
        if (pwr < 0) pwr = _json_get_bool(json_payload, payload_len, "enabled");
        if (pwr < 0) pwr = _json_get_bool(json_payload, payload_len, "power");
        out_cmd->params_power = (pwr == 1);
    }

    /* Edge Routine Provisioning fields (upsertRoutine / deleteRoutine) */
    if (strcmp(out_cmd->action, "upsertRoutine") == 0 || strcmp(out_cmd->action, "deleteRoutine") == 0) {
        size_t r_len = 0;
        const char *r_str = _json_get_string(json_payload, payload_len, "routineId", &r_len);
        if (!r_str) r_str = _json_get_string(json_payload, payload_len, "id", &r_len);
        if (r_str && r_len < sizeof(out_cmd->routine_id)) {
            memcpy(out_cmd->routine_id, r_str, r_len);
            out_cmd->routine_id[r_len] = '\0';
        }

        r_str = _json_get_string(json_payload, payload_len, "name", &r_len);
        if (r_str && r_len < sizeof(out_cmd->routine_name)) {
            memcpy(out_cmd->routine_name, r_str, r_len);
            out_cmd->routine_name[r_len] = '\0';
        }

        int64_t trig = _json_get_int64(json_payload, payload_len, "triggerType");
        if (trig >= 0) out_cmd->routine_trigger = (uint8_t)trig;

        int64_t dur = _json_get_int64(json_payload, payload_len, "durationSec");
        if (dur >= 0) out_cmd->routine_duration = (uint32_t)dur;

        int64_t hr = _json_get_int64(json_payload, payload_len, "hour");
        if (hr >= 0) out_cmd->routine_hour = (uint8_t)hr;

        int64_t mn = _json_get_int64(json_payload, payload_len, "minute");
        if (mn >= 0) out_cmd->routine_minute = (uint8_t)mn;

        int64_t days = _json_get_int64(json_payload, payload_len, "daysMask");
        out_cmd->routine_days_mask = (days >= 0) ? (uint8_t)days : 0x7F;

        int tp = _json_get_bool(json_payload, payload_len, "targetPower");
        if (tp < 0) tp = _json_get_bool(json_payload, payload_len, "power");
        out_cmd->routine_target_power = (tp != 0);

        int en = _json_get_bool(json_payload, payload_len, "enabled");
        out_cmd->routine_enabled = (en < 0 || en == 1);
    }

    /* OTA Upgrade fields (otaUpdate) */
    if (strcmp(out_cmd->action, "otaUpdate") == 0) {
        size_t o_len = 0;
        const char *o_str = _json_get_string(json_payload, payload_len, "downloadUrl", &o_len);
        if (o_str && o_len > 0 && o_len < sizeof(out_cmd->ota_download_url)) {
            memcpy(out_cmd->ota_download_url, o_str, o_len);
            out_cmd->ota_download_url[o_len] = '\0';
        }
        o_str = _json_get_string(json_payload, payload_len, "version", &o_len);
        if (o_str && o_len > 0 && o_len < sizeof(out_cmd->ota_version)) {
            memcpy(out_cmd->ota_version, o_str, o_len);
            out_cmd->ota_version[o_len] = '\0';
        }
        o_str = _json_get_string(json_payload, payload_len, "sha256", &o_len);
        if (o_str && o_len > 0 && o_len < sizeof(out_cmd->ota_sha256)) {
            memcpy(out_cmd->ota_sha256, o_str, o_len);
            out_cmd->ota_sha256[o_len] = '\0';
        }
        o_str = _json_get_string(json_payload, payload_len, "ed25519Signature", &o_len);
        if (o_str && o_len > 0 && o_len < sizeof(out_cmd->ota_ed25519_signature)) {
            memcpy(out_cmd->ota_ed25519_signature, o_str, o_len);
            out_cmd->ota_ed25519_signature[o_len] = '\0';
        }
        int64_t bsz = _json_get_int64(json_payload, payload_len, "binarySizeBytes");
        if (bsz > 0) {
            out_cmd->ota_binary_size_bytes = (size_t)bsz;
        }
    }

    return EH_MQTT_OK;
}

/* ========================================================================
 * Serializers
 * ======================================================================== */

eh_mqtt_err_t eh_mqtt_serialize_receipt(
    const char              *command_id,
    const char              *device_id,
    uint8_t                  channel_index,
    eh_mqtt_receipt_status_t status,
    const char              *failure_reason,
    char                    *out_buf,
    size_t                   out_len
) {
    if (!command_id || !device_id || !out_buf) return EH_MQTT_ERR_NULL_ARG;

    const char *status_str = RECEIPT_STATUS_STRINGS[status];

    int n = snprintf(out_buf, out_len,
        "{\"schemaVersion\":1,"
        "\"commandId\":\"%s\","
        "\"deviceId\":\"%s\","
        "\"channelIndex\":%u,"
        "\"status\":\"%s\","
        "\"failureReason\":%s%s%s,"
        "\"timestamp\":\"%s\"}",
        command_id,
        device_id,
        (unsigned)channel_index,
        status_str,
        failure_reason ? "\"" : "null",
        failure_reason ? failure_reason : "",
        failure_reason ? "\"" : "",
        "2026-01-01T00:00:00Z" /* placeholder; replace with real ISO8601 time */
    );

    if (n < 0 || (size_t)n >= out_len) return EH_MQTT_ERR_BUFFER_TOO_SMALL;
    return EH_MQTT_OK;
}

eh_mqtt_err_t eh_mqtt_serialize_state(
    const char *device_id,
    const bool *channels_power,
    uint8_t     num_channels,
    char       *out_buf,
    size_t      out_len
) {
    if (!device_id || !channels_power || !out_buf) return EH_MQTT_ERR_NULL_ARG;

    int pos = snprintf(out_buf, out_len,
        "{\"schemaVersion\":1,\"deviceId\":\"%s\",\"connectionState\":\"ONLINE\",\"channels\":[",
        device_id
    );
    if (pos < 0 || (size_t)pos >= out_len) return EH_MQTT_ERR_BUFFER_TOO_SMALL;

    for (uint8_t i = 0; i < num_channels; i++) {
        int n = snprintf(out_buf + pos, out_len - pos,
            "%s{\"schemaVersion\":1,\"channelIndex\":%u,\"reportedState\":{\"power\":%s},\"confidence\":\"CONFIRMED\"}",
            i > 0 ? "," : "",
            (unsigned)(i + 1),
            channels_power[i] ? "true" : "false"
        );
        if (n < 0 || (size_t)n >= out_len - pos) return EH_MQTT_ERR_BUFFER_TOO_SMALL;
        pos += n;
    }

    int end = snprintf(out_buf + pos, out_len - pos, "]}");
    if (end < 0 || (size_t)end >= out_len - pos) return EH_MQTT_ERR_BUFFER_TOO_SMALL;
    return EH_MQTT_OK;
}

eh_mqtt_err_t eh_mqtt_serialize_event(
    const char *event_id,
    const char *device_id,
    uint8_t     channel_index,
    const char *event_type,
    const char *source,
    bool        power,
    uint32_t    seq_number,
    char       *out_buf,
    size_t      out_len
) {
    if (!event_id || !device_id || !event_type || !source || !out_buf) return EH_MQTT_ERR_NULL_ARG;

    int n = snprintf(out_buf, out_len,
        "{\"schemaVersion\":1,"
        "\"eventId\":\"%s\","
        "\"deviceId\":\"%s\","
        "\"channelIndex\":%u,"
        "\"eventType\":\"%s\","
        "\"source\":\"%s\","
        "\"payload\":{\"power\":%s},"
        "\"sequenceNumber\":%lu}",
        event_id,
        device_id,
        (unsigned)channel_index,
        event_type,
        source,
        power ? "true" : "false",
        (unsigned long)seq_number
    );

    if (n < 0 || (size_t)n >= out_len) return EH_MQTT_ERR_BUFFER_TOO_SMALL;
    return EH_MQTT_OK;
}

eh_mqtt_err_t eh_mqtt_serialize_telemetry(
    const char *device_id,
    uint8_t     channel_index,
    uint32_t    v_mv,
    uint32_t    i_ma,
    uint32_t    p_mw,
    uint32_t    e_tot_wh,
    uint32_t    e_int_mwh,
    uint32_t    freq_mhz,
    uint32_t    pf_x1000,
    uint8_t     flags,
    uint32_t    seq_number,
    char       *out_buf,
    size_t      out_len
) {
    if (!device_id || !out_buf) return EH_MQTT_ERR_NULL_ARG;

    int n = snprintf(out_buf, out_len,
        "{\"schemaVersion\":1,"
        "\"deviceId\":\"%s\","
        "\"channelIndex\":%u,"
        "\"v_mv\":%lu,"
        "\"i_ma\":%lu,"
        "\"p_mw\":%lu,"
        "\"e_tot_wh\":%lu,"
        "\"e_int_mwh\":%lu,"
        "\"freq_mhz\":%lu,"
        "\"pf_x1000\":%lu,"
        "\"flags\":%u,"
        "\"sequenceNumber\":%lu}",
        device_id,
        (unsigned)channel_index,
        (unsigned long)v_mv,
        (unsigned long)i_ma,
        (unsigned long)p_mw,
        (unsigned long)e_tot_wh,
        (unsigned long)e_int_mwh,
        (unsigned long)freq_mhz,
        (unsigned long)pf_x1000,
        (unsigned)flags,
        (unsigned long)seq_number
    );

    if (n < 0 || (size_t)n >= out_len) return EH_MQTT_ERR_BUFFER_TOO_SMALL;
    return EH_MQTT_OK;
}

const char *eh_mqtt_avail_online(void) {
    return EH_MQTT_AVAIL_ONLINE;
}

const char *eh_mqtt_avail_offline(void) {
    return EH_MQTT_AVAIL_OFFLINE;
}
