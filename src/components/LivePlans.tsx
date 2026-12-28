import { roomsOn, corridorsOn } from "@/game/layout";
import { plate, sanitaryRoom, type LiveSite } from "@/game/liveSites";

const mint = "#86e2d1",
  gold = "#ffcb76",
  edge = "#87a6a9";
function HospitalPlan() {
  const r = sanitaryRoom,
    cx = (r.x0 + r.x1) / 2,
    cy = -(r.y0 + r.y1) / 2;
  const rects = [
    ...corridorsOn("F1").filter((c) => c.y0 >= -45),
    ...roomsOn("F1"),
  ];
  return (
    <>
      <g
        transform="translate(114 74) scale(1.58)"
        strokeWidth=".45"
        stroke={edge}
        fill="#1c3338"
      >
        {rects.map((a) => (
          <rect
            key={a.id}
            x={a.x0}
            y={-a.y1}
            width={a.x1 - a.x0}
            height={a.y1 - a.y0}
            fill={a.id === r.id ? gold : "slot" in a ? "#244145" : "#0d2026"}
          />
        ))}
        <path
          d={`M0 44.4 V-23.5 H${cx} V${cy}`}
          fill="none"
          strokeWidth="1.5"
          stroke={mint}
          strokeDasharray="2.4 1.3"
        />
        <circle cx={cx} cy={cy} r={1.8} fill="#101819" stroke="none" />
        <path d="M-3 49 L0 44 L3 49Z" fill={mint} stroke="none" />
      </g>
      <path
        d="M143 45H215L232 29H251 M124 145H215L234 128H251"
        stroke={edge}
        fill="none"
      />
      <text x="256" y="32" fill={gold}>
        №{plate}
      </text>
      <text x="256" y="49">
        Санузел
      </text>
      <text x="256" y="120" fill={mint}>
        Главный
      </text>
      <text x="256" y="136" fill={mint}>
        вход
      </text>
    </>
  );
}

function PoolPlan() {
  return (
    <>
      <g transform="translate(108 78)" fill="#162c32" stroke={edge}>
        <ellipse rx="45.36" ry="74.55" />
        <rect
          x="-26.25"
          y="-52.5"
          width="52.5"
          height="105"
          stroke={mint}
          fill="#23484e"
        />
        {[-2, -1, 0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M${i * 10.5} -44V44 M${i * 10.5 - 2.4} -44h4.8 M${i * 10.5 - 2.4} 44h4.8`}
            stroke="#789ca3"
            strokeWidth=".9"
          />
        ))}
        {[-1, 1].map((s) =>
          [-8.4, 1.12, 9.24].map((z) => (
            <rect
              key={s + "-" + z}
              x={s * 25.5 - 2}
              y={4.2 * z - 2}
              width="4"
              height="4"
              fill={mint}
              stroke="none"
            />
          )),
        )}
        <rect
          x="-1.4"
          y="-59"
          width="2.8"
          height="6"
          fill="#ff5648"
          stroke="none"
        />
        <path
          d="M0 74V59H34V39H21L0 17"
          stroke={gold}
          strokeDasharray="3 2"
          fill="none"
          strokeWidth="1.7"
        />
        <rect
          x="-4"
          y="14.8"
          width="8"
          height="4.4"
          fill={gold}
          stroke="#0c2026"
        />
      </g>
      <g stroke={edge} strokeWidth=".85" fill="none">
        <path d="M116 19H184L198 14H207 M137 45H177L198 49H207 M114 95H180L198 85H207 M144 117H207 M115 151H175L200 145H207" />
      </g>
      <text x="213" y="18" fill="#ff958d">
        Красный свет
      </text>
      <text x="213" y="53">
        5 дорожек
      </text>
      <text x="213" y="89" fill={gold}>
        Пульт · −2,34 м
      </text>
      <text x="213" y="121" fill={mint}>
        Лестница
      </text>
      <text x="213" y="149" fill={gold}>
        Вход · ±0,00
      </text>
    </>
  );
}

const plans = {
  "live-room": [4.8, 5.28, 0.84, -0.78, "Диван", 1.98, 0.82],
  "live-club": [8, 9, 0, -2.38, "Софиты", 3.3, 0.34],
  "live-foil": [2.552, 3.04, 0.303, -1.23, "Раковина", 0.74, 0.54],
  "live-halo": [10, 10, 0.42, -2.4, "Кольцо", 2.97, 0.25],
  "live-mesh": [8.4, 13, 0.35, -1.89, "Решётка", 8.38, 0.06],
} as const;

function LocalPlan({ site }: { site: LiveSite }) {
  const id = site.key;
  if (id === "live-pool") return <PoolPlan />;
  if (id === "live-tile") return <HospitalPlan />;
  if (id === "live-balcony")
    return (
      <>
        <g fill="#1c343a" stroke={edge}>
          <path d="M18 145H170 M34 145V13H119V145Z M119 35H149V38H119 M119 28H147V35" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <path d={`M34 ${35 + i * 22}h85`} />
              <rect
                x="46"
                y={21 + i * 22}
                width="14"
                height="10"
                fill={i === 0 ? gold : "#40636a"}
              />
              <rect
                x="74"
                y={21 + i * 22}
                width="14"
                height="10"
                fill={i === 0 ? gold : "#40636a"}
              />
            </g>
          ))}
          <path d="M119 35H149" strokeWidth="3" stroke={gold} />
          <path
            d="M150 35H185M150 145H185M171 35V145"
            fill="none"
            strokeDasharray="3 2"
          />
          <rect x="95" y="127" width="14" height="18" fill={mint} />
        </g>
        <text x="198" y="32" fill={gold}>
          6-й этаж
        </text>
        <text x="198" y="50">
          Балкон · +17 м
        </text>
        <text x="198" y="123" fill={mint}>
          Подъезд
        </text>
        <text x="198" y="141">
          Бульвар
        </text>
      </>
    );
  if (id === "live-corridor")
    return (
      <>
        <g
          transform="translate(19 85)"
          fill="none"
          stroke={edge}
          strokeWidth="1.2"
        >
          <path d="M278 0h42V-39H299L278 0 M294 0l21 -39 M278 -7h42M286 -16h34M293 -25h27" />
          <rect x="0" y="0" width="314" height="23" fill="#254049" />
          {Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={5 + i * 34}
              y={-1}
              width="6"
              height="3"
              fill="#ff6552"
              stroke="none"
            />
          ))}
          <rect x="274" y="6" width="6" height="11" fill={gold} stroke="none" />
          <path
            d="M315 -53V-44H300L276 -6V10"
            stroke={gold}
            strokeDasharray="3 3"
          />
          <path d="M0 32v8m0 -4H314m0 -4v8" />
        </g>
        <text x="18" y="28">
          B1 · Технический коридор
        </text>
        <text x="335" textAnchor="end" y="23" fill={mint}>
          Вход
        </text>
        <text x="295" y="72" textAnchor="end" fill={gold}>
          Пульт
        </text>
        <text x="173" textAnchor="middle" y="141">
          42 м
        </text>
      </>
    );
  const [w, d, z, back, label, length, depth] = plans[id];
  const scale = 116 / d,
    x = 104,
    y = 68,
    top = y + back * scale,
    desk = y + z * scale;
  const mark = x + (id === "live-foil" ? 0.479 : 0) * scale;
  const tableWidth =
    (id === "live-mesh"
      ? 2.26
      : id === "live-club"
        ? 1.46
        : id === "live-room"
          ? 1.13
          : 1.28) * scale;
  return (
    <>
      <g stroke={edge} fill="#1b3439">
        <rect
          x={x - (w * scale) / 2}
          y="10"
          width={w * scale}
          height="116"
          strokeWidth="1.45"
        />
        {id === "live-club" ? (
          [-1, 1].map((sign) => (
            <circle
              key={sign}
              cx={x + (sign * length * scale) / 2}
              cy={top}
              r="4"
              fill={mint}
            />
          ))
        ) : (
          <rect
            x={mark - (scale * length) / 2}
            y={top - (scale * depth) / 2}
            width={scale * length}
            height={Math.max(2.5, depth * scale)}
            rx={id === "live-foil" ? 7 : 1}
            fill="#4d827e"
            stroke={mint}
          />
        )}
        {id === "live-foil" && (
          <ellipse
            cx={x - 0.485 * scale}
            cy={y - 1.069 * scale}
            rx={0.186 * scale}
            ry={0.258 * scale}
            strokeWidth="1"
          />
        )}
        <rect
          x={x - tableWidth / 2}
          y={desk - 0.29 * scale}
          width={tableWidth}
          height={0.58 * scale}
          fill={gold}
          stroke="none"
        />
        <path
          d={`M${x - tableWidth * 0.2} 126h${tableWidth * 0.4}`}
          stroke="#102125"
          strokeWidth="4"
        />
        <path
          d="M104 145V125L100 131M104 125L108 131"
          strokeWidth="2"
          stroke={mint}
          fill="none"
        />
        <path
          d={`M${mark + (length * scale) / 2 + 2} ${top}H180L204 30H222 M${x + tableWidth / 2 + 2} ${desk}H180L204 79H222 M114 135H222`}
          fill="none"
          strokeDasharray="3 2"
        />
      </g>
      <text x="230" y="34" fill={mint}>
        {label}
      </text>
      <text x="230" y="83" fill={gold}>
        Пульт
      </text>
      <text x="230" y="139" fill={mint}>
        Вход
      </text>
    </>
  );
}

export function LivePlan({ site }: { site: LiveSite }) {
  return (
    <svg
      viewBox="0 0 350 156"
      className="la-plan"
      role="img"
      aria-label={"Схема · " + site.title}
      fill="#e4edec"
      fontFamily="Arial, sans-serif"
      fontSize="12.5"
    >
      <LocalPlan site={site} />
    </svg>
  );
}
