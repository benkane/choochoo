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
import { BarbadosWinLose } from "./win_lose";
import { BarbadosRules } from "./rules";
import { BarbadosMapSettings } from "./settings";

export class BarbadosViewSettings
  extends BarbadosMapSettings
  implements MapViewSettings
{
  getMapRules = BarbadosRules;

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
