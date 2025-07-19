import { Set as ImmutableSet } from "immutable";
import { Key } from "../../engine/framework/key";
import { injectState } from "../../engine/framework/execution_context";
import { ROUND } from "../../engine/game/round";
import { CURRENT_PLAYER } from "../../engine/game/state";
import { AllowedActions } from "../../engine/select_action/allowed_actions";
import { Action } from "../../engine/state/action";
import { PlayerColorZod } from "../../engine/state/player";
import z from "zod";

// Track which actions have been selected per player in each 4-round cycle
// This is shared with BarbadosSelectAction
export const ACTIONS_USED_IN_CYCLE = new Key("actionsUsedInCycle", {
  parse: z.array(z.object({
    player: PlayerColorZod,
    cycle: z.number(), // Which 4-round cycle (0, 1, 2...)
    actionsUsed: z.array(z.nativeEnum(Action)),
  })).parse,
});

export class BarbadosAllowedActions extends AllowedActions {
  private readonly round = injectState(ROUND);
  private readonly currentPlayer = injectState(CURRENT_PLAYER);
  private readonly actionsUsedInCycle = injectState(ACTIONS_USED_IN_CYCLE);

  getActions(): ImmutableSet<Action> {
    // Barbados only allows these 4 actions
    return ImmutableSet([
      Action.ENGINEER,
      Action.LOCOMOTIVE, 
      Action.URBANIZATION,
      Action.PRODUCTION,
    ]);
  }

  getDisabledActionReason(action: Action): string | undefined {
    const currentRound = this.round();
    const currentPlayerColor = this.currentPlayer();
    const cycle = Math.floor((currentRound - 1) / 4); // 0-based cycle number
    
    // Find actions used by this player in this cycle
    const cycleRecord = this.actionsUsedInCycle().find(
      record => record.player === currentPlayerColor && record.cycle === cycle
    );
    
    const actionsUsed = cycleRecord?.actionsUsed || [];
    
    if (actionsUsed.includes(action)) {
      const cycleStart = cycle * 4 + 1;
      const cycleEnd = cycleStart + 3;
      return `This action was already selected in this cycle (rounds ${cycleStart}-${cycleEnd}). It will be available again in round ${cycleEnd + 1}.`;
    }

    return undefined;
  }
}