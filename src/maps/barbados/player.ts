import { PlayerHelper, Score } from "../../engine/game/player";
import { PlayerData } from "../../engine/state/player";

export class BarbadosPlayerHelper extends PlayerHelper {
  getScore(player: PlayerData): Score {
    // Barbados scoring: money left over after buying back shares at $5 each
    const sharesBuybackCost = player.shares * 5;
    const moneyLeftOver = player.money - sharesBuybackCost;
    
    // If they can't afford to buy back shares, they lose (score = 0)
    if (moneyLeftOver < 0) {
      return [0];
    }
    
    return [moneyLeftOver];
  }

  protected soloGoalScore(): Score {
    // Solo goal: have at least $1 left over after buying back all shares
    // This represents the minimum viable score to "win"
    return [1];
  }

  protected calculateScore(player: PlayerData): number {
    // Calculate the raw score (money left over) for internal use
    const sharesBuybackCost = player.shares * 5;
    const moneyLeftOver = player.money - sharesBuybackCost;
    
    // If they can't afford to buy back shares, they lose (score = 0)
    if (moneyLeftOver < 0) {
      return 0;
    }
    
    return moneyLeftOver;
  }
}