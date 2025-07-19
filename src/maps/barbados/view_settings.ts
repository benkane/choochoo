import { GameKey } from "../../api/game_key";
import { BarbadosVariantConfig, VariantConfig } from "../../api/variant_config";
import {
  getRowList,
  IncomeVps,
  Place,
  RowFactory,
  TrackStat,
  TrackVps,
} from "../../client/game/final_overview_row";
import { insertBefore } from "../../utils/functions";
import { MapViewSettings } from "../view_settings";
import { BarbadosRules } from "./rules";
import { BarbadosMapSettings } from "./settings";
import { BarbadosVariantEditor } from "./variant_editor";
import { BarbadosWinLose } from "./win_lose";

export class BarbadosViewSettings
  extends BarbadosMapSettings
  implements MapViewSettings
{
  getInitialVariantConfig(): VariantConfig {
    // Default to harder variant (1 cube per city)
    return { gameKey: GameKey.BARBADOS, easyVariant: false };
  }
  
  getVariantConfigEditor = BarbadosVariantEditor;
  
  getMapRules = BarbadosRules;

  getVariantString(variant: VariantConfig): string[] | undefined {
    if ((variant as BarbadosVariantConfig).easyVariant) {
      return ["Easy"];
    }
  }

  getFinalOverviewRows(): RowFactory[] {
    const rowList = getRowList();

    // Remove rows not used in Barbados scoring
    const toRemove = new Set([
      IncomeVps,
      TrackVps,
      TrackStat,
    ]);

    // Replace Place with Win/Lose for single player
    const filteredList = insertBefore(rowList, Place, BarbadosWinLose)
      .filter((row) => !toRemove.has(row) && row !== Place);

    return filteredList;
  }
}
