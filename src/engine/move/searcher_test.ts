import { city, plain, town } from "../../testing/factory";
import { InjectionHelper } from "../../testing/injection_helper";
import { resettable } from "../../testing/resettable";
import { Coordinates } from "../../utils/coordinates";
import { GRID, INTER_CITY_CONNECTIONS } from "../game/state";
import { Good } from "../state/good";
import { PlayerColor, PlayerData } from "../state/player";
import { MutableSpaceData } from "../state/space";
import { Direction, SimpleTileType, TownTileType } from "../state/tile";
import { MoveSearcher } from "./searcher";

describe("MoveSearcher", () => {
  const injector = InjectionHelper.install();

  const searcher = resettable(() => new MoveSearcher());

  const defaultPlayer: PlayerData = {
    playerId: 1,
    color: PlayerColor.BLUE,
    money: 10,
    income: 0,
    shares: 1,
    locomotive: 3,
    selectedAction: undefined,
    outOfGame: false,
  };

  function setupGrid(entries: [Coordinates, MutableSpaceData][]) {
    const grid = new Map<Coordinates, MutableSpaceData>(entries);
    injector.state().init(GRID, grid);
    injector.state().init(INTER_CITY_CONNECTIONS, []);
  }

  describe("basic route finding", () => {
    it("finds a simple one-step route", () => {
      // City A (has RED good) -> City B (accepts RED)
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const trackSpace = cityA.neighbor(Direction.TOP);
      const cityB = trackSpace.neighbor(Direction.TOP);

      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [
            trackSpace,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(1);
      expect(routes[0].startingCity).toBe(cityA);
      expect(routes[0].good).toBe(Good.RED);
      expect(routes[0].path.length).toBe(1);
      expect(routes[0].path[0].endingStop).toBe(cityB);
      expect(routes[0].path[0].owner).toBe(PlayerColor.BLUE);
    });

    it("finds no routes when no goods exist", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const trackSpace = cityA.neighbor(Direction.TOP);
      const cityB = trackSpace.neighbor(Direction.TOP);

      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [] })],
          [
            trackSpace,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(0);
    });

    it("finds no routes when destination doesn't accept the good", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const trackSpace = cityA.neighbor(Direction.TOP);
      const cityB = trackSpace.neighbor(Direction.TOP);

      // City A has RED good, City B accepts BLUE (not RED)
      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [
            trackSpace,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.BLUE, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(0);
    });
  });

  describe("locomotive limits", () => {
    it("respects locomotive limit", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const track1 = cityA.neighbor(Direction.TOP);
      const townSpace = track1.neighbor(Direction.TOP);
      const track2 = townSpace.neighbor(Direction.TOP);
      const cityB = track2.neighbor(Direction.TOP);

      // Two-step route: cityA -> town -> cityB
      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [
            track1,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [
            townSpace,
            town({
              tile: {
                tileType: TownTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE, PlayerColor.BLUE],
              },
            }),
          ],
          [
            track2,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      // Player with loco=2 can make the 2-step route
      const playerWithLoco2: PlayerData = { ...defaultPlayer, locomotive: 2 };
      const routes2 = searcher().findAllRoutes(playerWithLoco2);
      expect(routes2.length).toBe(1);
      expect(routes2[0].path.length).toBe(2);

      // Player with loco=1 cannot make the 2-step route
      const playerWithLoco1: PlayerData = { ...defaultPlayer, locomotive: 1 };
      const routes1 = searcher().findAllRoutes(playerWithLoco1);
      expect(routes1.length).toBe(0);
    });
  });

  describe("duplicate stops", () => {
    it("cannot visit the same coordinate twice", () => {
      // Set up a grid where a loop back would be possible
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const track1 = cityA.neighbor(Direction.TOP);
      const townSpace = track1.neighbor(Direction.TOP);
      const cityB = townSpace.neighbor(Direction.TOP);

      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [
            track1,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [
            townSpace,
            town({
              tile: {
                tileType: TownTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE, PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      // Should only find forward routes, no loops
      for (const route of routes) {
        const visitedCoords = new Set<Coordinates>([route.startingCity]);
        for (const step of route.path) {
          expect(visitedCoords.has(step.endingStop)).toBeFalse();
          visitedCoords.add(step.endingStop);
        }
      }
    });
  });

  describe("passing through cities", () => {
    it("can pass through a city that doesn't accept the good", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const track1 = cityA.neighbor(Direction.TOP);
      const cityMiddle = track1.neighbor(Direction.TOP);
      const track2 = cityMiddle.neighbor(Direction.TOP);
      const cityB = track2.neighbor(Direction.TOP);

      // RED good: cityA -> cityMiddle (BLUE, doesn't accept RED) -> cityB (RED, accepts RED)
      setupGrid([
          [cityA, city({ color: Good.PURPLE, goods: [Good.RED] })],
          [
            track1,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityMiddle, city({ color: Good.BLUE, goods: [] })],
          [
            track2,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      // Should find the 2-step route through the middle city
      const twoStepRoute = routes.find((r) => r.path.length === 2);
      expect(twoStepRoute).toBeDefined();
      expect(twoStepRoute!.path[0].endingStop).toBe(cityMiddle);
      expect(twoStepRoute!.path[1].endingStop).toBe(cityB);
    });

    it("cannot pass through a city that accepts the good", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const track1 = cityA.neighbor(Direction.TOP);
      const cityMiddle = track1.neighbor(Direction.TOP);
      const track2 = cityMiddle.neighbor(Direction.TOP);
      const cityB = track2.neighbor(Direction.TOP);

      // RED good: cityMiddle also accepts RED, so it must be a delivery point
      setupGrid([
          [cityA, city({ color: Good.PURPLE, goods: [Good.RED] })],
          [
            track1,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityMiddle, city({ color: Good.RED, goods: [] })], // Accepts RED
          [
            track2,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      // Should only find the 1-step route to cityMiddle, not through it
      expect(routes.length).toBe(1);
      expect(routes[0].path.length).toBe(1);
      expect(routes[0].path[0].endingStop).toBe(cityMiddle);
    });
  });

  describe("passing through towns", () => {
    it("can pass through a town to reach a city", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const track1 = cityA.neighbor(Direction.TOP);
      const townSpace = track1.neighbor(Direction.TOP);
      const track2 = townSpace.neighbor(Direction.TOP);
      const cityB = track2.neighbor(Direction.TOP);

      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [
            track1,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [
            townSpace,
            town({
              tile: {
                tileType: TownTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE, PlayerColor.BLUE],
              },
            }),
          ],
          [
            track2,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(1);
      expect(routes[0].path.length).toBe(2);
      expect(routes[0].path[0].endingStop).toBe(townSpace);
      expect(routes[0].path[1].endingStop).toBe(cityB);
    });
  });

  describe("route ownership", () => {
    it("finds routes on unowned track", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const trackSpace = cityA.neighbor(Direction.TOP);
      const cityB = trackSpace.neighbor(Direction.TOP);

      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [
            trackSpace,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [undefined], // Unowned
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(1);
      expect(routes[0].path[0].owner).toBeUndefined();
    });

    it("finds routes on other players' track", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const trackSpace = cityA.neighbor(Direction.TOP);
      const cityB = trackSpace.neighbor(Direction.TOP);

      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [
            trackSpace,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.GREEN], // Another player's track
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(1);
      expect(routes[0].path[0].owner).toBe(PlayerColor.GREEN);
    });
  });

  describe("multiple goods", () => {
    it("finds routes for each good on a city", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const track1 = cityA.neighbor(Direction.TOP);
      const cityB = track1.neighbor(Direction.TOP);
      const track2 = cityA.neighbor(Direction.BOTTOM);
      const cityC = track2.neighbor(Direction.BOTTOM);

      // CityA has RED and BLUE goods
      // CityB accepts RED, CityC accepts BLUE
      setupGrid([
          [cityA, city({ color: Good.PURPLE, goods: [Good.RED, Good.BLUE] })],
          [
            track1,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityB, city({ color: Good.RED, goods: [] })],
          [
            track2,
            plain({
              tile: {
                tileType: SimpleTileType.STRAIGHT,
                orientation: Direction.TOP,
                owners: [PlayerColor.BLUE],
              },
            }),
          ],
          [cityC, city({ color: Good.BLUE, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(2);

      const redRoute = routes.find((r) => r.good === Good.RED);
      const blueRoute = routes.find((r) => r.good === Good.BLUE);

      expect(redRoute).toBeDefined();
      expect(redRoute!.path[0].endingStop).toBe(cityB);

      expect(blueRoute).toBeDefined();
      expect(blueRoute!.path[0].endingStop).toBe(cityC);
    });
  });

  describe("no track", () => {
    it("finds no routes when there is no track", () => {
      const cityA = Coordinates.from({ q: 0, r: 0 });
      const plainSpace = cityA.neighbor(Direction.TOP);
      const cityB = plainSpace.neighbor(Direction.TOP);

      setupGrid([
          [cityA, city({ color: Good.BLUE, goods: [Good.RED] })],
          [plainSpace, plain()], // No track
          [cityB, city({ color: Good.RED, goods: [] })],
        ]);

      const routes = searcher().findAllRoutes(defaultPlayer);

      expect(routes.length).toBe(0);
    });
  });
});
