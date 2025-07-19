import { injectState } from "../../engine/framework/execution_context";
import { ROUND } from "../../engine/game/round";
import { injectCurrentPlayer } from "../../engine/game/state";
import { SelectAction, SelectData } from "../../engine/select_action/select";
import { ACTIONS_USED_IN_CYCLE } from "./allowed_actions";

export class BarbadosSelectAction extends SelectAction {
  private readonly round = injectState(ROUND);
  private readonly barbadosCurrentPlayer = injectCurrentPlayer();
  private readonly actionsUsedInCycle = injectState(ACTIONS_USED_IN_CYCLE);

  process(data: SelectData): boolean {
    const result = super.process(data);
    
    if (result) {
      // Track the action as used in this cycle
      const action = data.action;
      const currentRound = this.round();
      const currentPlayerColor = this.barbadosCurrentPlayer().color;
      const cycle = Math.floor((currentRound - 1) / 4);
      
      const records = [...this.actionsUsedInCycle()];
      const existingIndex = records.findIndex(
        record => record.player === currentPlayerColor && record.cycle === cycle
      );
      
      if (existingIndex >= 0) {
        if (!records[existingIndex].actionsUsed.includes(action)) {
          // Create a new record with updated actionsUsed array
          records[existingIndex] = {
            ...records[existingIndex],
            actionsUsed: [...records[existingIndex].actionsUsed, action],
          };
        }
      } else {
        records.push({
          player: currentPlayerColor,
          cycle,
          actionsUsed: [action],
        });
      }
      
      this.actionsUsedInCycle.set(records);
    }
    
    return result;
  }
}