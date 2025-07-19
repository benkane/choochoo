import { Key } from "../../engine/framework/key";
import { injectState } from "../../engine/framework/execution_context";
import { ROUND } from "../../engine/game/round";
import { injectCurrentPlayer } from "../../engine/game/state";
import { ShareHelper } from "../../engine/shares/share_helper";
import { TakeSharesAction, TakeSharesData } from "../../engine/shares/take_shares";
import { PlayerColorZod } from "../../engine/state/player";
import z from "zod";

// Track shares taken per player per round
export const SHARES_TAKEN_THIS_ROUND = new Key("sharesTakenThisRound", {
  parse: z.array(z.object({
    player: PlayerColorZod,
    round: z.number(),
    sharesTaken: z.number(),
  })).parse,
});

export class BarbadosShareHelper extends ShareHelper {
  private readonly round = injectState(ROUND);
  private readonly sharesTakenThisRound = injectState(SHARES_TAKEN_THIS_ROUND);

  getSharesTheyCanTake(): number {
    const currentRound = this.round();
    const currentPlayer = this.currentPlayer().color;
    
    // Find shares taken by this player in this round
    const roundRecord = this.sharesTakenThisRound().find(
      record => record.player === currentPlayer && record.round === currentRound
    );
    
    const sharesTakenThisRound = roundRecord?.sharesTaken || 0;
    
    // Barbados rule: only 1 share per round
    const remainingThisRound = Math.max(0, 1 - sharesTakenThisRound);
    
    // Also respect the base game limit (max shares they can take overall)
    const baseLimit = super.getSharesTheyCanTake();
    
    return Math.min(remainingThisRound, baseLimit);
  }
}

export class BarbadosTakeSharesAction extends TakeSharesAction {
  private readonly round = injectState(ROUND);
  private readonly barbadosCurrentPlayer = injectCurrentPlayer();
  private readonly sharesTakenThisRound = injectState(SHARES_TAKEN_THIS_ROUND);

  process(data: TakeSharesData): boolean {
    const result = super.process(data);
    
    if (result && data.numShares > 0) {
      // Track shares taken this round
      const currentRound = this.round();
      const currentPlayerColor = this.barbadosCurrentPlayer().color;
      
      const records = [...this.sharesTakenThisRound()];
      const existingIndex = records.findIndex(
        record => record.player === currentPlayerColor && record.round === currentRound
      );
      
      if (existingIndex >= 0) {
        // Create a new record with updated sharesTaken count
        records[existingIndex] = {
          ...records[existingIndex],
          sharesTaken: records[existingIndex].sharesTaken + data.numShares,
        };
      } else {
        records.push({
          player: currentPlayerColor,
          round: currentRound,
          sharesTaken: data.numShares,
        });
      }
      
      this.sharesTakenThisRound.set(records);
    }
    
    return result;
  }
}