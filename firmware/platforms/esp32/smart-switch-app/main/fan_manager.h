#ifndef EH_FAN_MANAGER_H
#define EH_FAN_MANAGER_H

#include <stdbool.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define EH_FAN_MAX_SPEED 5

void fan_manager_init(void);
bool fan_manager_set_speed(uint8_t channel, uint8_t speed);
uint8_t fan_manager_get_speed(uint8_t channel);

#ifdef __cplusplus
}
#endif

#endif /* EH_FAN_MANAGER_H */
