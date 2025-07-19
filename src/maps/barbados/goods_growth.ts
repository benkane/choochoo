import { GoodsGrowthPhase } from "../../engine/goods_growth/phase";
import { CityGroup } from "../../engine/state/city_group";

export class BarbadosGoodsGrowthPhase extends GoodsGrowthPhase {
  getRollCount(cityGroup: CityGroup): number {
    // Barbados rule: Roll 2 dice each turn, both for white cities only
    return cityGroup === CityGroup.WHITE ? 2 : 0;
  }
}