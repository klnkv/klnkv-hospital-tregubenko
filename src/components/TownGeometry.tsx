import { memo } from "react";
import { TOWN, TOWN_MAP_H as H, TOWN_MAP_W as W } from "../game/town";
import * as plan from "../game/townLines";
import type { LayerVis } from "./LayerStrip";

const labels = [
  [465, 96, "Северный район"],
  [474, 199, "Промзона"],
  [331, 503, "Западный район"],
  [655, 549, "Центр"],
  [1114, 457, "Восточный район"],
  [831, 658, "Старый город"],
  [564, 831, "Южный район"],
] as const;

// This is an indicative outline, digitised on the original poster, not a floor plan.
function BusDepot() {
  return (
    <g
      transform="translate(399.66667 533) scale(.33333333)"
      strokeLinejoin="round"
      strokeWidth="1.8"
      stroke="#9fb5b5"
      fill="#243c42"
    >
      <path
        d="M186 248L197 166L241 154L354 142L363 149L355 267L340 275L338 310L176 276Z"
        fill="#13272c"
      />
      <path d="M187 247L195 185L214 184L208 232L201 247Z M195 184L198 167L216 166L220 184Z M221 164L250 155L289 155L309 152L314 166L226 176Z M318 151L362 146L364 160L320 166Z M225 181L344 167L346 194L224 198Z M320 201L343 201L339 271L311 271Z M207 264L292 283L291 301L204 281Z M310 284L338 284L336 309L306 306Z M179 251L209 259L205 279L178 272Z M120 196L180 201L176 237L161 236L160 217L129 213L125 232L116 231Z" />
      <path
        d="M213 252L221 201L314 201L305 267L264 264Z"
        fill="#122126"
        stroke="#688587"
      />
      <g stroke="#acc3c0" fill="none" strokeWidth="1.1">
        <path d="M225 190L341 178 M327 204L322 266 M216 273L284 289 M181 246L308 275L353 276 M235 119L237 152 M246 116L246 150 M293 113L292 145 M132 134L142 137L148 148 M357 99L363 144 M372 105L387 202L393 296L383 379L371 421 M342 283L354 277L357 247 M289 196L295 176 M250 177L253 197 M202 190L197 235" />
        <path d="M98 202L86 264L159 280L171 239 M98 222L58 217L29 207L24 246L65 260L70 237L92 240 M238 295L330 317L360 312L366 340L354 386 M335 336L352 339L350 356L328 355L304 347L295 336Z M116 161L138 158L163 154L178 169 M280 66L300 15L349 36L331 81L314 76L324 49L296 38L286 70Z M25 78L81 65L90 95L30 107Z M33 93L84 82 M122 8L98 96 M131 14L107 109" />
      </g>
    </g>
  );
}
type Props = {
  id: string;
  layers?: Record<"districts" | "river" | "roads" | "rail", LayerVis>;
  labelsOn?: boolean;
};
export const TownGeometry = memo(function TownGeometry({
  id,
  layers,
  labelsOn = true,
}: Props) {
  const alpha = (k: keyof NonNullable<Props["layers"]>) =>
    layers ? (layers[k].on ? layers[k].opacity : 0) : 1;
  const url = (key: string) => "url(#" + id + "-" + key + ")";
  return (
    <g
      strokeLinejoin="round"
      strokeLinecap="round"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <pattern
          id={id + "-grid"}
          patternUnits="userSpaceOnUse"
          width={75}
          height={75}
        >
          <path d="M75 0H0V75" fill="none" stroke="#254047" strokeWidth=".65" />
          <path
            d="M0 3V0H3 M72 0H75V3 M0 72V75H3 M72 75H75V72"
            stroke="#466267"
            strokeWidth=".56"
            fill="none"
          />
        </pattern>
        <pattern
          id={id + "-trees"}
          patternUnits="userSpaceOnUse"
          width={9}
          height={10}
          patternTransform="rotate(21)"
        >
          <rect width="9" height="10" fill="#102929" />
          <circle cx="2" cy="2" r=".7" fill="#30524d" />
          <circle cx="7" cy="7" r=".62" fill="#45605b" />
        </pattern>
        <pattern
          id={id + "-hatch"}
          patternUnits="userSpaceOnUse"
          width={4}
          height={5}
          patternTransform="rotate(33)"
        >
          <rect width="4" height="5" fill="#193038" />
          <path d="M0 0V5" stroke="#476069" strokeWidth=".7" />
        </pattern>
        <pattern
          id={id + "-sea"}
          patternUnits="userSpaceOnUse"
          width={20}
          height={6}
          patternTransform="rotate(-15)"
        >
          <rect width={20} height={6} fill="#0b323f" />
          <path d="M0 0H20" stroke="#185262" strokeWidth=".6" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="#09191e" />
      <g opacity={alpha("districts")}>
        <path
          d={plan.district}
          fill="#10242b"
          stroke="#5a7473"
          strokeDasharray="4 4"
          strokeWidth=".9"
        />
        <path
          d={plan.woods}
          fill={url("trees")}
          strokeWidth=".7"
          stroke="#335754"
        />
        <path
          d={plan.industrial}
          fill={url("hatch")}
          stroke="#547079"
          strokeWidth=".76"
        />
      </g>
      <rect width={W} height={H} fill={url("grid")} opacity=".7" />
      <g opacity={alpha("river")}>
        <path
          d={plan.water}
          fill={url("sea")}
          stroke="#071a20"
          strokeWidth="6"
        />
        <path d={plan.water} fill="none" stroke="#4f8c99" strokeWidth="1.3" />
        <path d={plan.shore} fill="none" stroke="#82b4bd" strokeWidth=".66" />
      </g>
      <g
        opacity={alpha("districts")}
        stroke="#80979c"
        strokeWidth=".82"
        fill="#2b444b"
      >
        <path d={plan.centre} fillRule="evenodd" fill="#395356" />
        <path d={plan.estates} />
        <path d={plan.buildings} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g
            key={i}
            transform={
              "translate(" +
              (1059 + 31 * (i % 4)) +
              " " +
              (i < 4 ? 745 : 776) +
              ")"
            }
          >
            <circle r="13" />
            <circle r="10.5" fill="#1a3036" strokeWidth=".45" />
            <path d="M-11 0H11M0-4V4" strokeWidth=".65" />
          </g>
        ))}
        <BusDepot />
      </g>
      <g fill="none" opacity={alpha("roads")}>
        <path d={plan.lanes.join(" ")} stroke="#536e72" strokeWidth="2.9" />
        <path d={plan.lanes.join(" ")} stroke="#182b32" strokeWidth="1.7" />
        <path d={plan.roads.join(" ")} stroke="#071317" strokeWidth="8.2" />
        <path d={plan.roads.join(" ")} stroke="#9eb4b4" strokeWidth="6.05" />
        <path d={plan.roads.join(" ")} stroke="#203840" strokeWidth="4.48" />
        <path
          d={plan.roads.join(" ")}
          stroke="#95aaab"
          strokeWidth=".53"
          strokeDasharray="3 3"
        />
        {[
          "M681 105L722 72",
          "M953 326L998 279",
          "M1023 497L1082 507",
          "M760 799L832 803",
        ].map((d) => (
          <g key={d}>
            <path
              d={d}
              stroke="#b7d5d4"
              strokeWidth="7.5"
              strokeLinecap="butt"
            />
            <path d={d} stroke="#26434a" strokeWidth="4.65" />
            <path
              d={d}
              stroke="#bdc7b8"
              strokeWidth=".55"
              strokeDasharray="2.8 2.8"
            />
          </g>
        ))}
      </g>
      <g fill="none" opacity={alpha("rail")} strokeLinecap="butt">
        <path
          d={plan.rails.join(" ")}
          stroke="#536e74"
          strokeWidth="3.8"
          strokeDasharray=".68 2.4"
        />
        <path d={plan.rails.join(" ")} stroke="#bec6ba" strokeWidth="1.85" />
        <path d={plan.rails.join(" ")} stroke="#17272b" strokeWidth=".93" />
      </g>
      {labelsOn && (
        <g
          opacity={alpha("districts")}
          textAnchor="middle"
          fontFamily="Arial,sans-serif"
          fontSize="10"
          fontWeight="600"
          letterSpacing="1.55"
          fill="#a5ccc8"
          stroke="#09191e"
          strokeWidth="3.8"
          paintOrder="stroke"
        >
          {labels.map(([x, y, t]) => (
            <text key={t} x={x} y={y}>
              {t.toUpperCase()}
            </text>
          ))}
        </g>
      )}
    </g>
  );
});
export const TownNumbers = memo(function TownNumbers({
  omit = [],
}: {
  omit?: number[];
}) {
  return (
    <g
      textAnchor="middle"
      fontFamily="Arial,sans-serif"
      fontWeight="700"
      fontSize="8.8"
    >
      {TOWN.filter((l) => !omit.includes(l.id)).flatMap((l) =>
        [l, ...(l.sites ?? [])].map((pt, i) => (
          <g
            key={l.id + "-" + i}
            data-town={l.id}
            transform={"translate(" + pt.x * W + " " + pt.y * H + ")"}
            opacity={i ? 0.78 : 1}
          >
            <title>{l.id + " · " + l.name}</title>
            <circle
              r={l.id === 19 ? 8.4 : 8}
              stroke="#071419"
              strokeWidth="1.3"
              fill={l.hidden ? "#203941" : "#cddeda"}
            />
            <text y="3.03" fill={l.hidden ? "#e4efea" : "#0c2329"}>
              {l.id}
            </text>
          </g>
        )),
      )}
    </g>
  );
});
