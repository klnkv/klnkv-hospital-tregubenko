import type { RoomDef } from "./types";
import {
  TOWN,
  TOWN_MAP_W,
  TOWN_MAP_H,
  DISTRICT_LABEL,
  KIND_LABEL,
  passagesForTown,
} from "./town";
import { liveSites } from "./liveSites";
import { liveLocations } from "./liveLocations";
import { allRooms, allCorridors } from "./layout";
import { doorNumber } from "./catalog";
import { FLOOR_LABEL } from "./constants";
import { places } from "./storyPlaces";

export const numberTag = (id: number) => String(id).padStart(2, "0");
export function searchable(q: string) {
  return q
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[№.,/\s—–-]+/g, " ")
    .trim();
}
// Extra points keep their own key and cannot inherit an entrance from the principal point.
export const townPoints = TOWN.flatMap((town) =>
  [town, ...(town.sites ?? [])].map((point, i) => {
    const venue =
      i === 0 ? liveSites.find((s) => s.townId === town.id) : undefined;
    const code = numberTag(town.id);
    const key = code + (town.sites?.length ? "." + (i + 1) : "");
    const search = searchable(
      [
        key,
        town.name,
        DISTRICT_LABEL[town.district],
        KIND_LABEL[town.kind],
        ...passagesForTown(town.id).map((p) => [p.door, p.roomId].join(" ")),
        ...(venue
          ? [
              venue.code,
              venue.building,
              venue.level,
              venue.title,
              venue.access,
              liveLocations.find((l) => l.key === venue.key)?.tags,
              "boiler room live",
            ]
          : []),
      ].join(" "),
    );
    return {
      key,
      code,
      town,
      i,
      venue,
      search,
      x: point.x * TOWN_MAP_W,
      y: point.y * TOWN_MAP_H,
    };
  }),
);
export type TownPoint = (typeof townPoints)[number];

// Keep the set title and the room label independent, even at the same floor coordinates.
export const indoor = [...allRooms(), ...allCorridors()].map((r) => {
  const plate =
    "type" in r ? doorNumber(r.id, r.name, r.floor, (r as RoomDef).slot) : "";
  const scene = Object.values(places).find((p) => p.id === r.id);
  const label = (plate ? "№" + plate + " · " : "") + r.name;
  const search = searchable(
    [
      r.id,
      label,
      scene?.title,
      FLOOR_LABEL[r.floor],
      r.floor + " " + plate,
    ].join(" "),
  );
  const walkable =
    r.id === "F1-MEMORY" ||
    r.id === "F5-508" ||
    ("type" in r && r.type === "DINING");
  return { ...r, plate, label, scene, search, walkable };
});
export type Indoor = (typeof indoor)[number];

export const brama = {
  name: "Львівська брама",
  search: searchable(
    "Львівська брама Львовская брама метро подземная станция Lvivska Brama",
  ),
  // No survey, address or street entrance can be inferred from the footage.
  hostId: null as number | null,
  placement: "Подземный слой · Место в городе пока не выбрано",
};
