import {TownGeometry} from "./TownGeometry";
import { KIND_COLOR, PASSAGES, TOWN, TOWN_MAP_H, TOWN_MAP_W, locById, type TownLocation } from "@/game/town";
import { fullVis, type LayerVis } from "@/components/LayerStrip";

export type TownLayer = "districts" | "river" | "roads" | "rail" | "links" | "sites" | "hidden";

export const TOWN_LAYER_ITEMS: { id: TownLayer; label: string }[] = [
  { id: "districts", label: "Районы" },
  { id: "river", label: "Река" },
  { id: "roads", label: "Дороги" },
  { id: "rail", label: "Ж/Д" },
  { id: "links", label: "Маршруты" },
  { id: "sites", label: "Объекты" },
  { id: "hidden", label: "Скрытые" },
];

export const TOWN_LAYER_VIS: Record<TownLayer, LayerVis> = fullVis(
  TOWN_LAYER_ITEMS.map((l) => l.id),
);

export function TownDrawnMap({ layers = TOWN_LAYER_VIS }: { layers?: Record<TownLayer, LayerVis> }) {
  const hospital = locById(1);

  return (
    <svg
      viewBox={`0 0 ${TOWN_MAP_W} ${TOWN_MAP_H}`}
      width="100%"
      height="100%"
      className="absolute left-0 top-0"
      aria-label="Last Resort Town — карта города"
      shapeRendering="geometricPrecision"
    >
      <TownGeometry id="town" layers={layers} />
      {layers.links.on && (
        <g opacity={layers.links.opacity}>
        {TOWN.filter((l) => !l.hidden).map((l) =>
          l.links.slice(0, 3).map((id) => {
            const o = locById(id);
            if (!o) return null;
            return (
              <line
                key={`${l.id}-${id}`}
                x1={l.x * TOWN_MAP_W}
                y1={l.y * TOWN_MAP_H}
                x2={o.x * TOWN_MAP_W}
                y2={o.y * TOWN_MAP_H}
                stroke="#9aaa90"
                strokeWidth="1.1"
                opacity="0.22"
              />
            );
          }),
        )}
        </g>
      )}

      {layers.sites.on && (
        <g opacity={layers.sites.opacity}>
          {/* 1:10 000 — 0.15 px/m. Корпус 96×72 м, двор 36×28. */}
          <rect x={684.1 - 7.2} y={416.5 - 5.4} width={14.4} height={10.8} fill="#9aaa90" stroke="#e6e2d6" strokeWidth="0.7" />
          <rect x={684.1 - 2.7} y={416.5 - 2.1} width={5.4} height={4.2} fill="#141613" />
          <rect x={684.1 - 9} y={416.5 - 7} width={18} height={16} fill="none" stroke="#9aaa90" strokeWidth="0.6" strokeDasharray="2 1.6" />
          {TOWN.filter(l => !l.hidden || (layers.hidden.on && layers.hidden.opacity > 0)).flatMap((l) => {
            const pts = [{ x: l.x, y: l.y, primary: true }, ...(l.sites ?? []).map((s) => ({ ...s, primary: false }))];
            return pts.map((pt, i) => (
              <SiteMark key={`${l.id}-${i}`} loc={l} x={pt.x * TOWN_MAP_W} y={pt.y * TOWN_MAP_H} primary={pt.primary} />
            ));
          })}
        </g>
      )}

      {layers.hidden.on && hospital && (
        <g opacity={layers.hidden.opacity}>
        {PASSAGES.map((p) => {
          const o = locById(p.townId);
          if (!o || o.id === 1) return null;
          return (
            <line
              key={`${p.townId}-${p.roomId ?? p.door}`}
              x1={hospital.x * TOWN_MAP_W}
              y1={hospital.y * TOWN_MAP_H}
              x2={o.x * TOWN_MAP_W}
              y2={o.y * TOWN_MAP_H}
              stroke="#b07060"
              strokeWidth="1.6"
              strokeDasharray="7 6"
              opacity="0.7"
            />
          );
        })}
        </g>
      )}

      <text x="80" y="56" fill="#9aaa90" fontFamily="IBM Plex Sans, sans-serif" fontSize="13" letterSpacing="4">
        LAST RESORT TOWN
      </text>
      <text
        x="80"
        y="86"
        fill="#e6e2d6"
        fontFamily="IBM Plex Serif, serif"
        fontSize="28"
        paintOrder="stroke"
        stroke="#0b0c0a"
        strokeWidth="4"
      >
        Карта города
      </text>
      <text x="80" y="112" fill="#8b8f84" fontFamily="IBM Plex Sans, sans-serif" fontSize="12">
        1 : 10 000 · север сверху · сетка 500 м · корпус 96×72 м
      </text>

      <g transform="translate(1400,90)">
        <circle r="28" fill="#141613" stroke="#2a2d28" strokeWidth="1.4" />
        <circle r="22" fill="none" stroke="#8b8f84" strokeWidth="0.6" />
        <polygon points="0,-20 6,8 -6,8" fill="#9aaa90" />
        <text y="38" textAnchor="middle" fill="#8b8f84" fontSize="11" fontFamily="IBM Plex Sans, sans-serif">
          С
        </text>
      </g>
      <g transform="translate(80,940)">
        <line x1="0" y1="0" x2="150" y2="0" stroke="#e6e2d6" strokeWidth="2.2" />
        <line x1="0" y1="-7" x2="0" y2="7" stroke="#e6e2d6" />
        <line x1="75" y1="-5" x2="75" y2="5" stroke="#e6e2d6" />
        <line x1="150" y1="-7" x2="150" y2="7" stroke="#e6e2d6" />
        <text y="22" fill="#8b8f84" fontSize="11" fontFamily="IBM Plex Sans, sans-serif">
          0 — 500 м — 1 км
        </text>
      </g>
    </svg>
  );
}

function SiteMark({
  loc,
  x,
  y,
  primary,
}: {
  loc: TownLocation;
  x: number;
  y: number;
  primary: boolean;
}) {
  const r = primary ? 2.4 : 1.7;
  const fill = loc.hidden ? "#141613" : "#e6e2d6";
  const stroke = KIND_COLOR[loc.kind];
  return (
    <g transform={`translate(${x},${y})`}>
      <circle r={r + 2} fill={stroke} opacity="0.35" />
      <circle r={r} fill={fill} stroke={stroke} strokeWidth="1.6" />
    </g>
  );
}
