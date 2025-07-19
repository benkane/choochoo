import { injectState } from "../../engine/framework/execution_context";
import { GameStarter } from "../../engine/game/starter";
import { CityGroup } from "../../engine/state/city_group";
import { Good } from "../../engine/state/good";
import { OnRoll } from "../../engine/state/roll";
import { ACTIONS_USED_IN_CYCLE } from "./allowed_actions";
import { SHARES_TAKEN_THIS_ROUND } from "./shares";

export class BarbadosStarter extends GameStarter {
  private readonly actionsUsedInCycle = injectState(ACTIONS_USED_IN_CYCLE);
  private readonly sharesTakenThisRound = injectState(SHARES_TAKEN_THIS_ROUND);

  protected onStartGame(): void {
    super.onStartGame();
    
    // Initialize action tracking state
    this.actionsUsedInCycle.initState([]);
    
    // Initialize share tracking state  
    this.sharesTakenThisRound.initState([]);
  }

  protected startingBag(): Good[] {
    return super
      .startingBag()
      .filter((good) => good !== Good.PURPLE);
  }

  getAvailableCities(): Array<[Good | Good[], CityGroup, OnRoll]> {
    return super
      .getAvailableCities()
      .filter(([_, cityGroup]) => cityGroup === CityGroup.WHITE);
  }
}