import { liveLocations, liveLabel, type LiveKey } from "./liveLocations";
import { locById, DISTRICT_LABEL } from "./town";
import { doorNumber } from "./catalog";
import { roomsOn } from "./layout";

// Proposals only. No new town IDs, coordinates, hospital passage keys or teleports.
// The level/access directions are proposed. Dimensions refer to each local set.
type Proposal = {
  townId: number;
  building: string;
  level: string;
  access: string;
  direction: string;
  measurement: string;
  landmark: string;
};
export const sanitaryRoom = roomsOn("F1").find((r) => r.slot === "IN04")!;
export const plate = doorNumber(
  sanitaryRoom.id,
  sanitaryRoom.name,
  sanitaryRoom.floor,
  sanitaryRoom.slot,
);
const proposals: Record<LiveKey, Proposal> = {
  "live-room": {
    townId: 3,
    building: "Дом в жилом квартале",
    level: "2-й этаж",
    access: "Подъезд со двора",
    direction: "По лестнице на второй этаж. Комната справа от площадки.",
    measurement: "Комната 4,80 × 5,28 м",
    landmark: "Напротив пульта стоит диван. Окна справа.",
  },
  "live-club": {
    townId: 8,
    building: "Багажный корпус вокзала",
    level: "1-й этаж",
    access: "Вход с привокзальной площади",
    direction: "Через главный вход в багажный зал. Сцена в центре зала.",
    measurement: "Зал 8 × 9 м",
    landmark: "Пульт между двумя группами прожекторов.",
  },
  "live-balcony": {
    townId: 6,
    building: "Дом с квартирой Егора",
    level: "6-й этаж",
    access: "Подъезд со стороны бульвара",
    direction:
      "Основная точка №06 у моста. На шестом этаже пройти через квартиру на балкон.",
    measurement: "Балкон 3 × 1,80 м",
    landmark: "Пол на высоте 17 м над улицей. Под балконом виден переход.",
  },
  "live-tile": {
    townId: 1,
    building: "Больница №6",
    level: "1-й этаж · №" + plate,
    access: "Главный вход с юга",
    direction:
      "Через световой двор к северному коридору. Справа от оси двора — санузел №" +
      plate +
      ".",
    measurement: "План F1 · " + sanitaryRoom.id,
    landmark:
      "Вход и помещение взяты из плана. Размещение пульта предложено для съёмки.",
  },
  "live-foil": {
    townId: 27,
    building: "Корпус старой клиники",
    level: "2-й этаж",
    access: "Главный вход клиники",
    direction:
      "По лестнице на второй этаж, затем налево до санузла в конце коридора.",
    measurement: "Комната ≈ 2,55 × 3,04 м",
    landmark: "Стеллаж между раковиной и бачком. Пульт у входа.",
  },
  "live-halo": {
    townId: 20,
    building: "Башня элеватора",
    level: "1-й этаж",
    access: "Вход со стороны двора",
    direction: "Через ворота в основание башни. Зал на одном уровне со входом.",
    measurement: "Зал 10 × 10 м",
    landmark: "Кольцо диаметром около 3 м на центральной оси за пультом.",
  },
  "live-mesh": {
    townId: 22,
    building: "Северный цех завода",
    level: "1-й этаж",
    access: "Главные ворота цеха",
    direction:
      "От ворот прямо вдоль цеха. Площадка перед металлической перегородкой.",
    measurement: "Цех 8,40 × 13 м",
    landmark: "Четыре деки, два софита и решётка за пультом.",
  },
  "live-corridor": {
    townId: 21,
    building: "Технический корпус ТЭЦ",
    level: "Подвал · B1",
    access: "Вход в технический корпус",
    direction:
      "Из вестибюля на один уровень вниз. Красный коридор начинается у лестницы.",
    measurement: "Длина коридора 42 м",
    landmark: "Пульт в начале прохода. Красные лампы вдоль правой стены.",
  },
  "live-pool": {
    townId: 24,
    building: "Павильон заброшенного комплекса",
    level: "1-й этаж · дно чаши",
    access: "Главный вход с торца",
    direction:
      "Пройти к ближнему борту и спуститься по боковой лестнице на сухое дно. Пульт на средней дорожке.",
    measurement: "Чаша 25 × 12,50 м",
    landmark:
      "Дно на 2,34 м ниже борта. Стены и купол стеклянные, каркас металлический.",
  },
};

export const liveSites = liveLocations.map(({ key, title }) => {
  const site = proposals[key];
  const town = locById(site.townId)!;
  return {
    ...site,
    key,
    title,
    code: liveLabel(key).slice(0, 3),
    town,
    district: DISTRICT_LABEL[town.district],
  };
});
export type LiveSite = (typeof liveSites)[number];
export function siteFor(key: LiveKey) {
  return liveSites.find((s) => s.key === key)!;
}
export function siteFromCode(raw: string | null) {
  return liveSites.find((s) => s.code === raw?.toUpperCase() || s.key === raw);
}
