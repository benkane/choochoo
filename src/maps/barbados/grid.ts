import { duplicate } from "../../utils/functions";
import { YELLOW } from "../../engine/state/good";
import { grid, MOUNTAIN, PLAIN, city, town, UNPASSABLE, white } from "../factory";

export const map = grid([
  [
    city("North Point", YELLOW, white(1)),
    PLAIN,
    town("Speightstown"),
    PLAIN,
    town("Holetown"),
    ...duplicate(2, PLAIN),
    city("Bridgetown", YELLOW, white(4)),
  ],
  [
    ...duplicate(6, MOUNTAIN),
    ...duplicate(2, PLAIN),
    town("South Coast"),
  ],
  [
    UNPASSABLE,
    ...duplicate(2, PLAIN),
    ...duplicate(4, MOUNTAIN),
    ...duplicate(2, PLAIN),
  ],
  [
    ...duplicate(2, UNPASSABLE),
    town("Lakes Beach"),
    ...duplicate(4, MOUNTAIN),
    ...duplicate(2, PLAIN),
  ],
  [
    ...duplicate(4, UNPASSABLE),
    city("Bathsheba", YELLOW, white(2)),
    ...duplicate(2, MOUNTAIN),
    ...duplicate(2, PLAIN),
    city("Oistias", YELLOW, white(5)),
  ],
  [
    ...duplicate(4, UNPASSABLE),
    PLAIN,
    MOUNTAIN,
    town("Brighton"),
    ...duplicate(2, PLAIN),
  ],
  [
    ...duplicate(5, UNPASSABLE),
    city("Bell Point", YELLOW ,white(3)),
    ...duplicate(3, PLAIN),
  ],
  [
    ...duplicate(5, UNPASSABLE),
    ...duplicate(2, PLAIN),
    city("Crane Beach", YELLOW ,white(6)),
  ],
]);
