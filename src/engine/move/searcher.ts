import { Coordinates } from "../../utils/coordinates";
import { inject } from "../framework/execution_context";
import { injectGrid } from "../game/state";
import { Good } from "../state/good";
import { PlayerData } from "../state/player";
import { MoveData, Path } from "./move";
import { MoveValidator, RouteInfo } from "./validator";

export class MoveSearcher {
  private readonly grid = injectGrid();
  private readonly validator = inject(MoveValidator);

  findAllRoutes(player: PlayerData): MoveData[] {
    const allRoutes: MoveData[] = [];
    const routeCache = new Map<Coordinates, RouteInfo[]>();
    for (const [coordinates, space] of this.grid().entries()) {
      for (const good of space.getGoods()) {
        if (!this.validator.isValidStart(coordinates, good)) {
          continue;
        }
        const visitedCities = new Set<Coordinates>([coordinates]);
        this.findRoutesRecursive(
          player,
          good,
          coordinates,
          coordinates,
          [],
          visitedCities,
          routeCache,
          allRoutes,
        );
      }
    }
    return allRoutes;
  }

  private findRoutesRecursive(
    player: PlayerData,
    good: Good,
    startingCity: Coordinates,
    fromCoordinates: Coordinates,
    currentPath: Path[],
    visitedCities: Set<Coordinates>,
    routeCache: Map<Coordinates, RouteInfo[]>,
    results: MoveData[],
  ): void {
    // Get all routes from current location
    let routes = routeCache.get(fromCoordinates);
    if (routes == null) {
      routes = this.validator.findRoutesFromLocation(fromCoordinates);
      routeCache.set(fromCoordinates, routes);
    }

    for (const route of routes) {
      const newStep: Path = {
        endingStop: route.destination,
        owner: route.owner,
      };
      const newPathLength = currentPath.length + 1;

      // Check if this could be a valid final step (delivery)
      const canDeliver = this.validator.canAddStep(
        player,
        good,
        fromCoordinates,
        newStep,
        newPathLength,
        visitedCities,
        routeCache,
        true,
      );

      if (canDeliver) {
        // Found a valid complete route
        results.push({
          path: [...currentPath, newStep],
          startingCity,
          good,
        });
        // Don't continue searching from delivery cities
        continue;
      }

      // Check if we can pass through this location
      const canPassThrough = this.validator.canAddStep(
        player,
        good,
        fromCoordinates,
        newStep,
        newPathLength,
        visitedCities,
        routeCache,
        false,
      );

      if (canPassThrough) {
        // Add to visited and recurse
        visitedCities.add(route.destination);
        const newPath = [...currentPath, newStep];
        this.findRoutesRecursive(
          player,
          good,
          startingCity,
          route.destination,
          newPath,
          visitedCities,
          routeCache,
          results,
        );
        // Remove from visited for other branches
        visitedCities.delete(route.destination);
      }
    }
  }
}
