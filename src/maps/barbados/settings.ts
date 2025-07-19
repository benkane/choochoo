import { GameKey } from "../../api/game_key";
import {
  KAOSKODY,
  MapSettings,
  ReleaseStage,
} from "../../engine/game/map_settings";
import { BarbadosAllowedActions } from "./allowed_actions";
import { BarbadosGoodsGrowthPhase } from "./goods_growth";
import { map } from "./grid";
import { BarbadosPlayerHelper } from "./player";
import { BarbadosRoundEngine } from "./rounds";
import { BarbadosSelectAction } from "./select_action";
import { BarbadosShareHelper, BarbadosTakeSharesAction } from "./shares";
import { BarbadosStarter } from "./starter";

export class BarbadosMapSettings implements MapSettings {
  readonly key = GameKey.BARBADOS;
  readonly name = "Barbados";
  readonly designer = "Ted Alspach";
  readonly implementerId = KAOSKODY;
  readonly minPlayers = 1;
  readonly maxPlayers = 1;
  readonly startingGrid = map;
  readonly stage = ReleaseStage.ALPHA;

  getOverrides() {
    return [
      BarbadosRoundEngine,
      BarbadosStarter,
      BarbadosAllowedActions,
      BarbadosSelectAction,
      BarbadosGoodsGrowthPhase,
      BarbadosShareHelper,
      BarbadosTakeSharesAction,
      BarbadosPlayerHelper,
    ];
  }
}
