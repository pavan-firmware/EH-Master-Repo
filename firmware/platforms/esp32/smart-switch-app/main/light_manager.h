#ifndef EH_LIGHT_MANAGER_H
#define EH_LIGHT_MANAGER_H

#include <stdbool.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define EH_LIGHT_CCT_MIN 2700
#define EH_LIGHT_CCT_MAX 6500

void light_manager_init(void);
bool light_manager_set_brightness(uint8_t channel, uint8_t level_pct);
uint8_t light_manager_get_brightness(uint8_t channel);
bool light_manager_set_cct(uint8_t channel, uint16_t kelvin);
uint16_t light_manager_get_cct(uint8_t channel);

#ifdef __cplusplus
}
#endif

#endif /* EH_LIGHT_MANAGER_H */
