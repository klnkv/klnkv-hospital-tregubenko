import { liveRoom, roomView } from "./liveRoom";
import { liveClub, clubView } from "./liveClub";
import { liveBalcony, balconyView } from "./liveBalcony";
import { liveTile, tileView } from "./liveTile";
import { liveFoil, foilView } from "./liveFoil";
import {
  liveHalo,
  haloView,
  liveMesh,
  meshView,
  liveCorridor,
  corridorView,
} from "./liveStages";
import { livePool, poolView } from "./livePool";
import type { LiveKey } from "./liveLocations";
import type { LiveView } from "./liveStageKit";
import type { Group } from "three";

export const liveSets: Record<
  LiveKey,
  {
    build: () => Group;
    view: LiveView;
    sky: number;
    fov: number;
    colour: boolean;
  }
> = {
  "live-room": {
    build: liveRoom,
    view: roomView,
    sky: 0.32,
    fov: 64,
    colour: false,
  },
  "live-club": {
    build: liveClub,
    view: clubView,
    sky: 0.32,
    fov: 64,
    colour: false,
  },
  "live-balcony": {
    build: liveBalcony,
    view: balconyView,
    sky: 0.32,
    fov: 64,
    colour: false,
  },
  "live-tile": {
    build: liveTile,
    view: tileView,
    sky: 0.32,
    fov: 64,
    colour: false,
  },
  "live-foil": {
    build: liveFoil,
    view: foilView,
    sky: 0.21,
    fov: 62,
    colour: true,
  },
  "live-halo": {
    build: liveHalo,
    view: haloView,
    sky: 0.1,
    fov: 61,
    colour: true,
  },
  "live-mesh": {
    build: liveMesh,
    view: meshView,
    sky: 0.15,
    fov: 64,
    colour: true,
  },
  "live-corridor": {
    build: liveCorridor,
    view: corridorView,
    sky: 0.045,
    fov: 64,
    colour: true,
  },
  "live-pool": {
    build: livePool,
    view: poolView,
    sky: 0.47,
    fov: 73,
    colour: true,
  },
};
