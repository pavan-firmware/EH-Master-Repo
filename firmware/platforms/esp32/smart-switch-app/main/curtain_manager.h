#ifndef EH_CURTAIN_MANAGER_H
#define EH_CURTAIN_MANAGER_H

#include <stdbool.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
  EH_CURTAIN_STOP = 0,
  EH_CURTAIN_OPEN = 1,
  EH_CURTAIN_CLOSE = 2,
} eh_curtain_action_t;

void curtain_manager_init(void);
bool curtain_manager_set_position(uint8_t channel, uint8_t position_pct);
bool curtain_manager_command(uint8_t channel, eh_curtain_action_t action);
uint8_t curtain_manager_get_position(uint8_t channel);
eh_curtain_action_t curtain_manager_get_action(uint8_t channel);
const char *curtain_manager_action_str(eh_curtain_action_t action);

#ifdef __cplusplus
}
#endif

#endif /* EH_CURTAIN_MANAGER_H */
