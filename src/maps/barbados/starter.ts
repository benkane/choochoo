import { GameStarter } from "../../engine/game/starter";
import { CityGroup } from "../../engine/state/city_group";
import { Good } from "../../engine/state/good";
import { OnRoll } from "../../engine/state/roll";

export class BarbadosStarter extends GameStarter {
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