import { GameKey } from "../../api/game_key";
import {
  KAOSKODY,
  MapSettings,
  ReleaseStage,
} from "../../engine/game/map_settings";
import { map } from "./grid";
import { BarbadosRoundEngine } from "./rounds";
import { BarbadosStarter } from "./starter";

export class BarbadosMapSettings implements MapSettings {
  readonly key = GameKey.BARBADOS;
  readonly name = "Barbados";
  readonly designer = "Ted Alspach";
  readonly implementerId = KAOSKODY;
  readonly minPlayers = 1;
  readonly maxPlayers = 1;
  readonly startingGrid = map;
  readonly stage = ReleaseStage.BETA;

  getOverrides() {
    return [BarbadosRoundEngine, BarbadosStarter];
  }
}