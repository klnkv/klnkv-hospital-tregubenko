import { renderToStaticMarkup } from "react-dom/server";
import { TownGeometry, TownNumbers } from "../src/components/TownGeometry";
import { liveSites } from "../src/game/liveSites";
import { TOWN_MAP_H as H, TOWN_MAP_W as W } from "../src/game/town";
import { writeFileSync } from "node:fs";
const gold = "#ffce80",
  mint = "#97dfce",
  white = "#f4f8f2",
  sea = "#09191e";
const hosts = liveSites.map((s) => s.townId);
const tags = [
  "Жилой дом",
  "Ж/Д вокзал",
  "Балкон",
  "Больница №6",
  "Клиника",
  "Элеватор",
  "Завод",
  "ТЭЦ",
  "Бассейн",
];
export function LiveSheet() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="3840"
      height="2160"
      viewBox="0 0 1920 1080"
      fontFamily="Arial, sans-serif"
      fill={white}
      shapeRendering="geometricPrecision"
    >
      <title>Черноводдя · Девять площадок Boiler Room Live</title>
      <desc>
        Векторная схема. Точки из каталога Last Resort Town. Контуры обобщены по
        плану города.
      </desc>
      <rect width={1920} height={1080} fill="#08171c" />
      <text
        x="40"
        y="40"
        fontSize="18"
        fontWeight="bold"
        fill={mint}
        letterSpacing="3.2"
      >
        LAST RESORT TOWN / ЧЕРНОВОДДЯ
      </text>
      <text x="37" y="105" fontSize="59" fontWeight="bold" letterSpacing="-1.8">
        BOILER ROOM LIVE
      </text>
      <text x="745" y="99" fontSize="34" fill="#d0e5df">
        Карта площадок
      </text>
      <text
        x="1290"
        y="99"
        textAnchor="end"
        fontSize="20"
        fill={gold}
        letterSpacing="2"
      >
        L01 — L09
      </text>
      <path d="M1324 28V1040" stroke="#39565b" />
      <defs>
        <clipPath id="area">
          <rect x="36" y="138" width="1256" height="882" />
        </clipPath>
      </defs>
      <g clipPath="url(#area)">
        <svg
          x="36"
          y="138"
          width="1256"
          height="882"
          viewBox="212 32 1162 816"
          overflow="hidden"
        >
          <TownGeometry id="sheet" />
          <TownNumbers omit={hosts} />
          {liveSites.map((s, i) => {
            const right = [2, 5, 8].includes(i),
              len = [110, 107, 85, 139, 88, 101, 69, 55, 95][i];
            const dx = i === 1 ? -len / 2 : right ? -len - 21 : 21;
            return (
              <g
                key={s.key}
                data-code={s.code}
                transform={
                  "translate(" + s.town.x * W + " " + s.town.y * H + ")"
                }
              >
                <rect
                  x={dx}
                  y={i === 1 ? -50 : -14}
                  width={len}
                  height={28}
                  fill="#071518"
                  stroke="#6c9192"
                  rx="5"
                />
                <text
                  y={i === 1 ? -30.4 : 5.6}
                  x={dx + len / 2}
                  textAnchor="middle"
                  fill={white}
                  fontSize="16.8"
                  fontWeight="bold"
                >
                  {tags[i]}
                </text>
                <circle r="21" fill={gold} stroke="#071419" strokeWidth="3" />
                <text
                  textAnchor="middle"
                  fontSize="15.2"
                  fontWeight="bold"
                  y="5.1"
                  fill={sea}
                >
                  {s.code}
                </text>
              </g>
            );
          })}
          <g transform="translate(1310 109)" textAnchor="middle">
            <circle r="35" fill={sea} stroke="#587f84" />
            <text y="-13" fontSize="15">
              С
            </text>
            <path
              d="M0 22V-6L-9 10L0-6L9 10"
              fill="none"
              stroke={mint}
              strokeWidth="2.2"
            />
          </g>
        </svg>
      </g>
      <rect
        x="36"
        y="138"
        width="1256"
        height="882"
        stroke="#446068"
        fill="none"
        strokeWidth="1.3"
      />
      <text
        x="1360"
        y="46"
        fontSize="18"
        fontWeight="bold"
        fill={mint}
        letterSpacing="3.2"
      >
        09 / ЗДАНИЯ И ВХОДЫ
      </text>
      <text x="1358" y="105" fontSize="37" fontWeight="bold">
        Как попасть на площадку
      </text>
      {liveSites.map((s, i) => (
        <g key={s.key} transform={"translate(1360 " + (138 + i * 98) + ")"}>
          <path d="M0 0H522" stroke="#37535a" />
          <rect x="0" y="12" width="57" height="31" rx="4" fill={gold} />
          <text
            x="28.5"
            y="34.5"
            textAnchor="middle"
            fontWeight="bold"
            fontSize="20"
            fill={sea}
          >
            {s.code}
          </text>
          <text x="73" y="35" fontSize="23" fontWeight="bold">
            {s.title}
          </text>
          <text y="60" fontSize="19" fill="#c8d9d7">
            №{String(s.townId).padStart(2, "0")} · {s.building}
          </text>
          <text y="84" fontSize="18" fill={gold} fontWeight="bold">
            {i === 8 ? "1-й этаж · чаша −2,34 м" : s.level}
            <tspan fill={mint} dx="15" fontWeight="normal">
              {s.access}
            </tspan>
          </text>
        </g>
      ))}
      <text x="36" y="1053" fontSize="17" fill="#9db5b7">
        Городская схема / Номера взяты из каталога Last Resort Town. Контуры
        кварталов и зданий показаны схематично.
      </text>
      <text x="1882" y="1053" textAnchor="end" fill={gold} fontSize="18">
        klnkv.github.io/live/
      </text>
    </svg>
  );
}
writeFileSync("public/maps/live.svg", renderToStaticMarkup(<LiveSheet />));
writeFileSync(
  "public/maps/ground.svg",
  renderToStaticMarkup(
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={W}
      height={H}
      viewBox={"0 0 " + W + " " + H}
    >
      <TownGeometry id="ground" />
      <TownNumbers omit={[3, 4, 5, 6, 11, 30, 15, 9, 26]} />
    </svg>,
  ),
);
