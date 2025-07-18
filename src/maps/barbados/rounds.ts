import { RoundEngine } from "../../engine/game/round";

export class BarbadosRoundEngine extends RoundEngine {
  maxRounds(): number {
    return 10;
  }
}