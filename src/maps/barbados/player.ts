import { PlayerHelper, Score } from "../../engine/game/player";
import { PlayerData } from "../../engine/state/player";

export class BarbadosPlayerHelper extends PlayerHelper {
  getScore(player: PlayerData): Score {
    return [this.calculateScore(player), 0];
  }

  protected soloGoalScore(): Score {
    // Solo goal: Buy back all shares. A score of zero is still a win
    return [0];
  }

  protected calculateScore(player: PlayerData): number {
    // Calculate the raw score (money left over) for internal use
    const sharesBuybackCost = player.shares * 5;
    const moneyLeftOver = player.money - sharesBuybackCost;

    // May be negative if player can't afford to buy back all shares
    return moneyLeftOver;
  }
}
