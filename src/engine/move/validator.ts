import { Coordinates } from "../../utils/coordinates";
import { InvalidInputError } from "../../utils/error";
import { isNotNull, peek } from "../../utils/functions";
import { assert } from "../../utils/validate";
import { inject } from "../framework/execution_context";
import { injectGrid } from "../game/state";
import { City } from "../map/city";
import { Land } from "../map/location";
import { TOWN, Track } from "../map/track";
import { Good, goodToString } from "../state/good";
import { OwnedInterCityConnection } from "../state/inter_city_connection";
import { PlayerColor, playerColorToString, PlayerData } from "../state/player";
import { allDirections } from "../state/tile";
import { MoveHelper } from "./helper";
import { MoveData, Path } from "./move";

export class MoveValidator {
  protected readonly grid = injectGrid();
  protected readonly moveHelper = inject(MoveHelper);

  validate(player: PlayerData, action: MoveData): void {
    this.validatePartial(player, action);
    this.validateEnd(action);
  }

  validateEnd(action: MoveData): void {
    if (action.path.length === 0) {
      throw new InvalidInputError("must move over at least one route");
    }

    const endingLocation = this.grid().get(peek(action.path).endingStop);

    if (!(endingLocation instanceof City)) {
      throw new InvalidInputError(
        `${goodToString(action.good)} good cannot be delivered to non city`,
      );
    }
    assert(this.moveHelper.canDeliverTo(endingLocation, action.good), {
      invalidInput: `${goodToString(action.good)} good cannot be delivered to ${endingLocation.goodColors().map(goodToString).join("/")} city`,
    });
  }

  /** Returns true if the path ends at a valid delivery city for this good. */
  isValidEnd(action: MoveData): boolean {
    if (action.path.length === 0) return false;
    const endingLocation = this.grid().get(peek(action.path).endingStop);
    if (!(endingLocation instanceof City)) return false;
    return this.moveHelper.canDeliverTo(endingLocation, action.good);
  }

  /** Checks if a good exists at the starting city. Call once at start of search. */
  isValidStart(startingCity: Coordinates, good: Good): boolean {
    const location = this.grid().get(startingCity);
    return location != null && location.getGoods().includes(good);
  }

  /**
   * Checks if adding a new step to an existing valid path is allowed.
   * Assumes the path up to (but not including) the new step has already been validated.
   * @param player The player making the move
   * @param good The good being moved
   * @param fromCoordinates Where we're moving from
   * @param newStep The step being added
   * @param newPathLength The length of the path after adding this step
   * @param visitedCities Set of city coordinates already visited (for duplicate detection)
   * @param routeCache Cache of routes from each coordinate
   * @param isFinalStep Whether this is intended to be the final step (must end at delivery city)
   */
  canAddStep(
    player: PlayerData,
    good: Good,
    fromCoordinates: Coordinates,
    newStep: Path,
    newPathLength: number,
    visitedCities: Set<Coordinates>,
    routeCache: Map<Coordinates, RouteInfo[]>,
    isFinalStep: boolean,
  ): boolean {
    // Check locomotive limit
    if (newPathLength > this.moveHelper.getLocomotive(player)) {
      return false;
    }

    // Check for duplicate coordinates
    if (visitedCities.has(newStep.endingStop)) {
      return false;
    }

    // Check if cities are the "same city" (multi-hex cities)
    const newLocation = this.grid().get(newStep.endingStop);
    if (newLocation instanceof City) {
      for (const visited of visitedCities) {
        const visitedLocation = this.grid().get(visited);
        if (
          visitedLocation instanceof City &&
          newLocation.isSameCity(visitedLocation)
        ) {
          return false;
        }
      }
    }

    // Check route exists with correct owner
    const routes =
      routeCache.get(fromCoordinates) ??
      this.findRoutesFromLocation(fromCoordinates);
    if (!routeCache.has(fromCoordinates)) {
      routeCache.set(fromCoordinates, routes);
    }

    const matchingRoute = routes.find((r) => {
      const destMatch =
        newLocation instanceof City
          ? newLocation.isSameCity(this.grid().get(r.destination))
          : newStep.endingStop === r.destination;
      return destMatch && r.owner === newStep.owner;
    });

    if (!matchingRoute) {
      return false;
    }

    // If final step, must deliver to appropriate city
    if (isFinalStep) {
      if (!(newLocation instanceof City)) return false;
      return this.moveHelper.canDeliverTo(newLocation, good);
    }

    // If not final step, must be a passable location (city we can pass through, or town)
    if (newLocation instanceof City) {
      return this.moveHelper.canMoveThrough(newLocation, good);
    }
    if (newLocation instanceof Land && newLocation.hasTown()) {
      return true;
    }
    return false;
  }

  validatePartial(player: PlayerData, action: MoveData): void {
    const grid = this.grid();
    if (!this.moveHelper.isWithinLocomotive(player, action)) {
      throw new InvalidInputError(
        `Your loco only allows ${this.moveHelper.getLocomotiveDisplay(player)} steps`,
      );
    }

    const startingCity = grid.get(action.startingCity);
    assert(startingCity != null);
    assert(
      startingCity.getGoods().includes(action.good),
      `${goodToString(action.good)} good not found at the indicated location`,
    );

    // Cannot visit the same stop twice - use Set for O(n) instead of O(n²)
    const visitedCoordinates = new Set<Coordinates>([action.startingCity]);
    const visitedCities: City[] = [];
    const startingLocation = grid.get(action.startingCity);
    if (startingLocation instanceof City) {
      visitedCities.push(startingLocation);
    }

    for (const step of action.path) {
      assert(!visitedCoordinates.has(step.endingStop), {
        invalidInput: "cannot stop at the same city twice",
      });
      visitedCoordinates.add(step.endingStop);

      const location = grid.get(step.endingStop);
      if (location instanceof City) {
        for (const visited of visitedCities) {
          assert(!location.isSameCity(visited), {
            invalidInput: "Cannot visit the same city twice",
          });
        }
        visitedCities.push(location);
      }
    }

    // Validate that the route passes through cities and towns
    for (let i = 0; i < action.path.length - 1; i++) {
      const location = grid.get(action.path[i].endingStop);
      if (
        !(location instanceof City) &&
        !(location instanceof Land && location.hasTown())
      ) {
        throw new InvalidInputError(
          "Invalid path, must pass through cities and towns",
        );
      }
      if (
        location instanceof City &&
        !this.moveHelper.canMoveThrough(location, action.good)
      ) {
        throw new InvalidInputError(
          `Cannot pass through a ${location.goodColors().map(goodToString).join("/")} city with a ${goodToString(action.good)} good`,
        );
      }
    }

    // Validate that the route is valid
    let fromCity: City | Land = startingCity;
    for (const step of action.path) {
      const routes = this.findRoutesToLocation(
        player,
        fromCity.coordinates,
        step.endingStop,
      );

      assert(routes.length > 0, {
        invalidInput: `no routes found between ${this.grid().displayName(fromCity.coordinates)} and ${this.grid().displayName(step.endingStop)}`,
      });

      assert(
        routes.some((r) => r.owner === step.owner),
        {
          invalidInput: `no routes found between ${this.grid().displayName(fromCity.coordinates)} and ${this.grid().displayName(step.endingStop)} owned by ${playerColorToString(step.owner)}`,
        },
      );

      fromCity = grid.get(step.endingStop)!;
    }
  }

  findRoutesToLocation(
    _: PlayerData,
    fromCoordinates: Coordinates,
    toCoordinates: Coordinates,
  ): RouteInfo[] {
    const space = this.grid().get(fromCoordinates);
    const toSpace = this.grid().get(toCoordinates);
    assert(space != null, "cannot call findRoutes from null location");
    return this.findRoutesFromLocation(fromCoordinates).filter((route) => {
      if (toSpace instanceof City) {
        return toSpace.isSameCity(this.grid().get(route.destination));
      } else {
        return toCoordinates === route.destination;
      }
    });
  }

  findRoutesFromLocation(fromCoordinates: Coordinates): RouteInfo[] {
    const space = this.grid().get(fromCoordinates);
    assert(space != null, "cannot call findRoutes from null location");
    if (space instanceof City) {
      return this.findRoutesFromCity(space);
    }
    return this.findRoutesFromLand(space);
  }

  private findRoutesFromCity(originCity: City): RouteInfo[] {
    const grid = this.grid();
    const allCities = grid.getSameCities(originCity);
    const trackRoutes: RouteInfo[] = allCities.flatMap((originCity) =>
      allDirections
        .map((direction) =>
          grid.getTrackConnection(originCity.coordinates, direction),
        )
        .filter(isNotNull)
        .filter((connection) => this.canMoveGoodsAcrossTrack(connection))
        .flatMap((connection) => {
          return this.findRoutesFromTrack(connection).filter(
            (route) => route.destination !== originCity.coordinates,
          );
        }),
    );
    const interCityRoutes: RouteInfo[] = grid.connections
      .filter((connection) =>
        connection.connects.some((c) => c.equals(originCity.coordinates)),
      )
      .filter((connection) => connection.owner != null)
      .flatMap((connection) => {
        const otherEnd = grid.get(
          connection.connects.find((c) => !originCity.coordinates.equals(c))!,
        );
        if (otherEnd instanceof City) {
          return [
            {
              type: "connection",
              destination: otherEnd.coordinates,
              connection: connection as OwnedInterCityConnection,
              owner: connection.owner!.color,
            },
          ];
        } else {
          return [];
        }
      });
    const additionalRoutes = this.getAdditionalRoutesFromCity(originCity);
    return trackRoutes.concat(interCityRoutes).concat(additionalRoutes);
  }

  private findRoutesFromLand(location: Land): RouteInfo[] {
    const standardRoutes = location
      .getTrack()
      .filter((track) => this.canMoveGoodsAcrossTrack(track))
      .flatMap((track) => this.findRoutesFromTrack(track))
      .filter((route) => route.destination !== location.coordinates);
    const additionalRoutes = this.getAdditionalRoutesFromLand(location);
    return standardRoutes.concat(additionalRoutes);
  }

  protected getAdditionalRoutesFromLand(_: Land): RouteInfo[] {
    return [];
  }

  protected getAdditionalRoutesFromCity(_: City): RouteInfo[] {
    return [];
  }

  private findRoutesFromTrack(startingTrack: Track): RouteInfo[] {
    return startingTrack
      .getExits()
      .map((exit): RouteInfo | undefined => {
        const [end, endExit] = this.grid().getEnd(startingTrack, exit);
        if (endExit === TOWN) {
          return {
            type: "track",
            destination: end,
            startingTrack,
            owner: startingTrack.getOwner(),
          };
        }
        const next = this.grid().get(end.neighbor(endExit));
        if (next instanceof City) {
          return {
            type: "track",
            destination: next.coordinates,
            startingTrack,
            owner: startingTrack.getOwner(),
          };
        }
        return undefined;
      })
      .filter(isNotNull);
  }

  private canMoveGoodsAcrossTrack(track: Track): boolean {
    return this.grid()
      .getRoute(track)
      .every((track) => !track.isClaimable());
  }
}

interface TrackRouteInfo {
  type: "track";
  destination: Coordinates;
  startingTrack: Track;
  owner: PlayerColor | undefined;
}

interface ConnectedCityRouteInfo {
  type: "connection";
  destination: Coordinates;
  connection: OwnedInterCityConnection;
  owner: PlayerColor | undefined;
}

export interface Teleport {
  type: "teleport";
  destination: Coordinates;
  owner: undefined;
}

export type RouteInfo = TrackRouteInfo | ConnectedCityRouteInfo | Teleport;
