import { writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { TownGeometry } from "../src/components/TownGeometry";
import { liveSites } from "../src/game/liveSites";
import {
  DISTRICT_LABEL,
  TOWN,
  TOWN_MAP_H as H,
  TOWN_MAP_W as W,
  type TownLocation,
  type TownSite,
  type DistrictId,
} from "../src/game/town";

const sea = "#08171c",
  white = "#faf4e7",
  mint = "#9cdbcd",
  muted = "#abc2c0",
  orange = "#ffab62",
  rule = "#38545a";
const columns = Array.from("ABCDEFGHJK");
const rows = 8;
const two = (n: number) => String(n).padStart(2, "0");
const xy = (x: number, y: number) => "translate(" + x + " " + y + ")";
const gridRef = ({ x, y }: TownSite) =>
  columns[Math.floor(x * columns.length)] + (Math.floor(y * rows) + 1);
const points = (t: TownLocation) => [t, ...(t.sites ?? [])];
const hosts = new Map(liveSites.map((s) => [s.townId, s]));
const markCount = TOWN.flatMap(points).length;
// Only label anchors are adjusted for the printed scale. Each pin is at its database position.
const districts: [DistrictId, number, number][] = [
  ["north", 456, 91],
  ["prom", 479, 230],
  ["west", 334, 543],
  ["center", 644, 543],
  ["east", 1163, 481],
  ["old", 824, 686],
  ["south", 558, 823],
];

function IndexGrid() {
  return (
    <g fill={muted} fontWeight="bold" fontSize="15" textAnchor="middle">
      {columns.map((c, i) => (
        <g key={c} transform={xy((i * W) / columns.length, 0)}>
          {i > 0 && (
            <path
              d={"M0 0V" + H}
              stroke="#8fc4c6"
              strokeOpacity=".25"
              strokeDasharray="2 5"
            />
          )}
          <text x={W / columns.length / 2} y={-10}>
            {c}
          </text>
          <text x={W / columns.length / 2} y={H + 21}>
            {c}
          </text>
        </g>
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <g key={i} transform={xy(0, (i * H) / rows)}>
          {i > 0 && (
            <path
              d={"M0 0H" + W}
              stroke="#8fc4c6"
              strokeOpacity=".25"
              strokeDasharray="2 5"
            />
          )}
          <text x={-16} y={H / rows / 2 + 5}>
            {i + 1}
          </text>
          <text x={W + 16} y={H / rows / 2 + 5}>
            {i + 1}
          </text>
        </g>
      ))}
      <rect
        width={W}
        height={H}
        stroke="#526f74"
        fill="none"
        strokeWidth="1.25"
      />
    </g>
  );
}

function Pin({
  t,
  site,
  index,
}: {
  t: TownLocation;
  site: TownSite;
  index: number;
}) {
  const live = index === 0 ? hosts.get(t.id) : undefined;
  const color = live ? orange : white;
  // The two Old Town positions have only 28 drawing units between their centres.
  const r = t.id === 10 || t.id === 13 ? 12.5 : 15.5;
  const left = [1, 3, 20].includes(t.id);
  const offset = left ? -60 : 9;
  return (
    <g
      data-town={t.id}
      data-point={index}
      data-cell={gridRef(site)}
      data-code={live?.code}
      transform={xy(site.x * W, site.y * H)}
      textAnchor="middle"
      fontWeight="bold"
    >
      <title>
        {[
          two(t.id) + " · " + t.name,
          gridRef(site),
          live?.code,
          live?.building,
          live?.level,
          live?.access,
        ]
          .filter(Boolean)
          .join(" / ")}
      </title>
      {live && (
        <g>
          <rect
            x={offset}
            y="-12.5"
            width="51"
            height="25"
            rx="4"
            stroke={orange}
            fill={sea}
            strokeWidth="1.5"
          />
          <text x={left ? -38.5 : 38.5} y="5.5" fontSize="15.5" fill={orange}>
            {live.code}
          </text>
        </g>
      )}
      <circle r={r + 1.4} fill={sea} />
      <circle
        r={r - 1.05}
        fill={t.hidden ? sea : color}
        stroke={color}
        strokeWidth="2.1"
      />
      <text
        y={r < 13 ? 4.75 : 5.55}
        fontSize={r < 13 ? 13.4 : 16.4}
        fill={t.hidden ? color : sea}
      >
        {two(t.id)}
      </text>
      {index > 0 && (
        <circle
          r={r + 4.1}
          fill="none"
          stroke={white}
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
      )}
    </g>
  );
}

function Plan() {
  return (
    <g transform={xy(56, 170)}>
      <defs>
        <clipPath id="atlas-frame">
          <rect width={W} height={H} />
        </clipPath>
      </defs>
      <g clipPath="url(#atlas-frame)">
        <TownGeometry id="atlas" labelsOn={false} />
      </g>
      <IndexGrid />
      <g
        textAnchor="middle"
        fontSize="14"
        fontWeight="bold"
        letterSpacing="2.4"
        fill="#bad9d4"
      >
        {districts.map(([id, x, y]) => (
          <g transform={xy(x, y)} key={id}>
            <text
              fill={sea}
              stroke={sea}
              strokeWidth="5"
              strokeLinejoin="round"
            >
              {DISTRICT_LABEL[id].toUpperCase()}
            </text>
            <text>{DISTRICT_LABEL[id].toUpperCase()}</text>
          </g>
        ))}
      </g>
      {TOWN.flatMap((t) =>
        points(t).map((site, index) => (
          <Pin key={t.id + "-" + index} t={t} site={site} index={index} />
        )),
      )}
      <g transform={xy(1418, 84)} textAnchor="middle">
        <circle r="43" fill={sea} stroke="#587f84" />
        <path d="M0 -29V29M-32 0H32" stroke={rule} />
        <path d="M0-17L10 18L0 11L-10 18Z" fill={white} />
        <path d="M0-17L10 18L0 11Z" fill={orange} />
        <text y="-23" fontSize="15" fontWeight="bold">
          С
        </text>
      </g>
    </g>
  );
}

function Directory() {
  return (
    <g transform={xy(1616, 0)}>
      <text
        y="54"
        fill={mint}
        fontSize="17"
        letterSpacing="3"
        fontWeight="bold"
      >
        УКАЗАТЕЛЬ ОБЪЕКТОВ
      </text>
      <g fill={muted} fontSize="15.5" letterSpacing="1.4">
        <text y="111">№</text>
        <text x="53" y="111">
          НАЗВАНИЕ
        </text>
        <text x="346" y="111">
          РАЙОН
        </text>
        <text x="608" y="111" textAnchor="end">
          КВАДРАТ
        </text>
      </g>
      <path d="M0 128H608" stroke={muted} />
      {TOWN.map((t, i) => {
        const live = hosts.get(t.id);
        return (
          <g key={t.id} transform={xy(0, 130 + i * 34.5)}>
            <path d="M0 34H608" stroke={rule} strokeOpacity=".8" />
            <text
              x="0"
              y="24"
              fontSize="18.5"
              fontWeight="bold"
              fill={live ? orange : mint}
            >
              {two(t.id)}
            </text>
            <text
              x="53"
              y="24"
              fontSize="19.5"
              fontWeight={live ? "bold" : "normal"}
              fill={live ? orange : white}
            >
              {t.name}
            </text>
            <text x="346" y="23.5" fontSize="16" fill={muted}>
              {DISTRICT_LABEL[t.district]}
            </text>
            <text x="608" y="23.5" textAnchor="end" fontSize="17" fill={white}>
              {points(t).map(gridRef).join("  /  ")}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function LiveDirectory() {
  return (
    <g transform={xy(56, 1245)}>
      <text fontSize="29" fontWeight="bold" fill={orange}>
        BOILER ROOM LIVE
      </text>
      <text x="340" fontSize="24">
        Здания, входы и этажи
      </text>
      <text x="2168" textAnchor="end" fontSize="17" fill={muted}>
        Номер объекта и квадрат ведут к точке на карте
      </text>
      {liveSites.map((s, i) => {
        const x = (i % 3) * 734,
          y = 22 + Math.floor(i / 3) * 103;
        return (
          <g key={s.key} transform={xy(x, y)}>
            <path d="M0 0H700" stroke={rule} />
            <rect y="15" width="64" height="32" rx="4" fill={orange} />
            <text
              y="38"
              x="32"
              textAnchor="middle"
              fontSize="21"
              fontWeight="bold"
              fill={sea}
            >
              {s.code}
            </text>
            <text y="70" x="32" textAnchor="middle" fontSize="17" fill={muted}>
              {gridRef(s.town)}
            </text>
            <text x="82" y="32" fontSize="22" fontWeight="bold">
              {s.title}
            </text>
            <text x="82" y="58" fontSize="18.5" fill={muted}>
              №{two(s.townId)} · {s.building}
            </text>
            <text x="82" y="84" fontSize="18.5" fill={orange} fontWeight="bold">
              {s.level}
              <tspan dx="20" fill={white} fontWeight="normal">
                {s.access}
              </tspan>
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function CitySheet() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="4560"
      height="3272"
      viewBox="0 0 2280 1636"
      fontFamily="Arial, sans-serif"
      fill={white}
      shapeRendering="geometricPrecision"
    >
      <title>Черноводдя · Атлас Last Resort Town</title>
      <desc>
        Векторная схема города и указатель площадок Boiler Room Live. Вторая
        точка одного объекта отмечена пунктирным кольцом.
      </desc>
      <rect width="2280" height="1636" fill={sea} />
      <text
        x="56"
        y="49"
        fontSize="17"
        fill={mint}
        fontWeight="bold"
        letterSpacing="3.5"
      >
        LAST RESORT TOWN
      </text>
      <text x="52" y="111" fontSize="61" fontWeight="bold" letterSpacing="-1">
        Черноводдя
      </text>
      <text x="486" y="109" fontSize="22" fill={muted}>
        {TOWN.length} объект · {markCount} точек · {liveSites.length} площадок
      </text>
      <g transform={xy(965, 92)} fontSize="18">
        <circle r="10" fill={orange} />
        <text x="21" y="6">
          Площадка
        </text>
        <circle cx="158" r="9" stroke={white} strokeWidth="2" fill={sea} />
        <text x="178" y="6">
          Скрытый объект
        </text>
        <circle cx="380" r="8" />
        <circle
          cx="380"
          r="13"
          fill="none"
          stroke={white}
          strokeDasharray="3 3"
          strokeWidth="1.7"
        />
        <text x="403" y="6">
          Вторая точка
        </text>
      </g>
      <path d="M1589 36V1199" stroke={rule} />
      <Plan />
      <Directory />
      <LiveDirectory />
      <path d="M56 1580H2224" stroke={rule} />
      <text x="56" y="1612" fontSize="16.5" fill={muted}>
        Карта вымышленного города. Контуры зданий и улиц показаны схематично.
        Номера соответствуют каталогу Last Resort Town.
      </text>
      <text x="2224" y="1612" textAnchor="end" fontSize="17" fill={mint}>
        klnkv.github.io/live/
      </text>
    </svg>
  );
}
writeFileSync("public/maps/atlas.svg", renderToStaticMarkup(<CitySheet />));
