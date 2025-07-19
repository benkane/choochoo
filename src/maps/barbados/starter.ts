import { inject, injectState } from "../../engine/framework/execution_context";
import { GameMemory } from "../../engine/game/game_memory";
import { draw, GameStarter } from "../../engine/game/starter";
import { CityGroup } from "../../engine/state/city_group";
import { Good } from "../../engine/state/good";
import { OnRoll } from "../../engine/state/roll";
import { CityData } from "../../engine/state/space";
import { BarbadosVariantConfig } from "../../api/variant_config";
import { ACTIONS_USED_IN_CYCLE } from "./allowed_actions";
import { SHARES_TAKEN_THIS_ROUND } from "./shares";

export class BarbadosStarter extends GameStarter {
  private readonly gameMemory = inject(GameMemory);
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

  protected getPlacedGoodsFor(
    bag: Good[],
    _playerCount: number,
    _location: CityData,
  ): Good[] {
    // Get the variant configuration
    const variant = this.gameMemory.getVariant(BarbadosVariantConfig.parse);
    
    // Determine number of cubes based on variant
    // Easy variant: 2 cubes per city, Hard variant (default): 1 cube per city
    const numCubes = variant.easyVariant ? 2 : 1;
    
    // Use the utility function to draw cubes from the bag
    return draw(numCubes, bag);
  }
}