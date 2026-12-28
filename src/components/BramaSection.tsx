import { memo, useId } from "react";

type Props = { view?: number; onSelect?: (i: number) => void };
type Point = [number, number];
const ink = "#08171c",
  mint = "#90e4d3",
  gold = "#ffd18d",
  dim = "#54858a",
  light = "#b7d9d6";
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const fmt = (x: number) => Number(x.toFixed(2));
// Local assembly coordinates, not a survey. Depth increases along the hall.
const p = (x: number, h: number, d: number): Point => [
  fmt(169 + 17.7 * x + 15.55 * d),
  fmt(610 + 6.45 * x - 21.55 * h - 6.85 * d),
];
const chain = (...pts: Point[]) => "M" + pts.join("L");
const band = (d: number, t: number, from: number, to: number, r: number) => {
  const at = (a: number, z: number) =>
    p(-r * Math.cos(a), 2.8 + r * Math.sin(a), z);
  return chain(at(from, d), at(from, d + t), at(to, d + t), at(to, d)) + "Z";
};
const arc = (d: number, r: number, a = 0, b = Math.PI) =>
  range(31).map((i) => {
    const theta = a + ((b - a) * i) / 30;
    return p(-r * Math.cos(theta), 2.8 + r * Math.sin(theta), d);
  });
function Fixture({ id }: { id: string }) {
  return (
    <g>
      <path
        d="M-53 38V-20L-41-32V33Z"
        fill="#263e42"
        stroke="#91aaac"
        strokeWidth="1"
      />
      <path
        d="M-47-22V-38H10Q20-38 20-31V-21"
        fill="none"
        stroke="#76888a"
        strokeWidth="5"
      />
      <path
        d="M-47-22V-38H10Q20-38 20-31V-21 M-49-23L-21-35"
        fill="none"
        stroke="#d4c0a0"
        strokeWidth=".8"
      />
      <path
        d="M-72-42C-56-45 -47-66 -29-54S3-41 16-43L16-32 M-76-41Q-8-74 15-56V-39"
        fill="none"
        stroke="#56737a"
        strokeWidth="2"
      />
      <path
        d="M-36 24C-24 37 -15 9 -37 11H-45 M-36 24H-44 M-49 24h9"
        fill="none"
        stroke="#b78960"
        strokeWidth="4"
      />
      <circle cx="-36" cy="-24" r="11" stroke="#718c89" fill="#213134" />
      <circle cx="-36" cy="-24" r="8" stroke="#8a7561" fill="#526160" />
      <circle cx="19" cy="10" r="61" fill={"url(#" + id + "glow)"} />
      <path
        d="M1 -4 L4 30 A15 14 0 0 0 34 30 L37 -4Z"
        fill={"url(#" + id + "glass)"}
        stroke="#ffdeb0"
        strokeWidth="1.3"
      />
      <path
        d="M3 -12H7L10-27H27L31-12H35L42-6V-2H-4V-6Z"
        fill="#223233"
        stroke="#daac74"
        strokeWidth="1.2"
      />
      <ellipse cx="19" cy="-2" rx="22" ry="3.4" fill="#ffebc4" />
      <path d="M11 -21H27M10 -17H28M2 -10H35" fill="none" stroke="#7a7468" />
      <path d="M7 2l3 30q1 6 5 7" stroke="white" strokeWidth="2" fill="none" />
    </g>
  );
}
const Theatre = memo(function Theatre({ id }: { id: string }) {
  const url = (s: string) => "url(#" + id + s + ")",
    ref = (s: string) => "#" + id + s;
  const end = 48;
  const cuts = range(40).map((i) =>
    i < 3 || i >= 32 ? 12 : i === 14 || i === 15 ? 12 : 5,
  );
  const panel = Math.PI / 12;
  const piers = range(9).reverse();
  return (
    <>
      <defs>
        <pattern
          id={id + "grid"}
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <path d="M40 0H0V40" fill="none" stroke="#1a2c31" strokeWidth=".6" />
          <path
            d="M0 0H2M0 0V2M38 0H40M0 38V40"
            stroke="#426069"
            strokeWidth=".8"
          />
        </pattern>
        <pattern
          id={id + "hatch"}
          width="5"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-37)"
        >
          <path d="M0 0V6" stroke="#81b8ae" strokeWidth="1.2" />
        </pattern>
        <radialGradient id={id + "glow"}>
          <stop stopColor="#ffdb94" stopOpacity=".94" />
          <stop offset=".33" stopColor="#ffab53" stopOpacity=".5" />
          <stop offset="1" stopColor="#ff8523" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "glass"}>
          <stop stopColor="#ffbd6a" />
          <stop offset=".4" stopColor="#fffbe5" />
          <stop offset=".71" stopColor="#fff6cc" />
          <stop offset="1" stopColor="#ed9645" />
        </linearGradient>
        <linearGradient id={id + "floor"} x1="0" y1="0" x2=".12" y2="1">
          <stop stopColor="#07191f" />
          <stop offset=".42" stopColor="#1c393e" />
          <stop offset="1" stopColor="#102b31" />
        </linearGradient>
        <radialGradient id={id + "wash"}>
          <stop stopColor="#e79b57" stopOpacity=".46" />
          <stop offset="1" stopColor="#c88134" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id + "trim"}>
          <path
            d={
              chain(
                p(-5.25, 0, 0),
                p(-4.5, 0, 0),
                p(-4.5, 0, 48),
                p(-4.5, 3, 48),
                p(-5.25, 3, 48),
                p(-5.25, 3, 0),
              ) + "Z"
            }
          />
        </clipPath>
        <g id={id + "pier"} strokeWidth=".65" stroke="#638084" fill="#172d32">
          <path
            d={
              chain(
                p(-5.18, 0, 1.2),
                p(-4.5, 0, 1.2),
                p(-4.5, 2.8, 1.2),
                p(-5.18, 2.8, 1.2),
              ) + "Z"
            }
          />
          <path
            d={
              chain(
                p(-4.5, 0, -1.2),
                p(-4.5, 0, 1.2),
                p(-4.5, 2.8, 1.2),
                p(-4.5, 2.8, -1.2),
              ) + "Z"
            }
            fill="#365056"
          />
          <path
            d={[-0.83, -0.55, 0.42, 0.75]
              .map((o) => chain(p(-4.5, 0, o), p(-4.5, 2.8, o)))
              .join("")}
            stroke="#091d25"
            strokeWidth="1.45"
          />
          <path
            d={[0.45, 1.4, 2.15]
              .map((y) => chain(p(-4.5, y, -1.2), p(-4.5, y, 1.2)))
              .join("")}
            stroke="#89a2a5"
            strokeWidth=".52"
          />
          {[-0.83, 0.42].map((k) =>
            [0.66, 1.75].map((h) => (
              <path
                key={k + "p" + h}
                d={"M" + p(-4.46, h, k) + "q5 -1 4 -4q-1 -2 -4 0"}
                strokeWidth=".9"
                stroke="#c19c74"
                fill="none"
              />
            )),
          )}
        </g>
        <g id={id + "bulb"}>
          <circle r="38" fill={url("wash")} />
          <circle r="16" fill={url("glow")} />
          <path
            d="M-8 -11L-1 -7V-5 M-4 -4H4"
            fill="none"
            stroke="#060e11"
            strokeWidth="2.7"
          />
          <path
            d="M-3-3L-2.6 2A2.6 2.6 0 0 0 2.6 2L3-3Z"
            fill="#fff8da"
            stroke="#ffce74"
            strokeWidth=".85"
          />
        </g>
        <g id={id + "pond"}>
          <path
            d="M-32 2Q-25-4 -7-4T15-6L29-2L24 1Q15 5-12 4Z"
            fill="#0b2026"
            stroke="#567277"
            strokeWidth=".6"
          />
          <path
            d="M-25 1h12m5 1H2m3-4h11m-30 0h5"
            stroke="#8cb8ba"
            strokeWidth=".56"
          />
        </g>
      </defs>
      <rect width="1100" height="750" fill={ink} />
      <rect width="1100" height="750" fill={url("grid")} />
      <g fill="none" stroke={dim} strokeWidth=".85">
        <path d="M25 45V25H45M1055 25H1075V45M25 705V725H45M1055 725H1075V705" />
        <path
          d={chain(p(-6.6, 0, -1.7), p(7, 0, -1.7), p(7, 0, 49.8))}
          strokeDasharray="6 5"
        />
        {range(9).map((i) => (
          <path
            key={i}
            d={chain(p(6.68, 0, 6 * i + 1.8), p(7.32, 0, 6 * i + 1.8))}
          />
        ))}
      </g>
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d={
            chain(
              p(-5.3, 0, 0),
              p(5.28, 0, 0),
              p(5.28, 0, 48),
              p(5.28, -0.61, 48),
              p(5.28, -0.61, 0),
              p(-5.3, -0.61, 0),
            ) + "Z"
          }
          fill="#122126"
          stroke="#81aca9"
          strokeWidth="1.4"
        />
        <path
          d={
            chain(
              p(-5.3, 0, 0),
              p(5.28, 0, 0),
              p(5.28, -0.61, 0),
              p(-5.3, -0.61, 0),
            ) + "Z"
          }
          fill={url("hatch")}
          stroke={light}
        />
        <path
          d={
            chain(
              p(-5.3, 0, 0),
              p(5.28, 0, 0),
              p(5.28, 0, 48),
              p(-5.3, 0, 48),
            ) + "Z"
          }
          fill={url("floor")}
          stroke={light}
        />
        <path
          d={
            range(19)
              .map((i) =>
                chain(p(i * 0.55 - 4.95, 0, 0), p(i * 0.55 - 4.95, 0, 48)),
              )
              .join("") +
            range(41)
              .map((i) => chain(p(-5.26, 0, i * 1.2), p(5.26, 0, i * 1.2)))
              .join("")
          }
          stroke="#5e787e"
          opacity=".59"
          strokeWidth=".52"
        />
        <path
          d={
            chain(p(4.5, 0, 0), p(4.5, 0, 48)) +
            chain(p(-4.5, 0, 0), p(-4.5, 0, 48))
          }
          stroke="#84a9a8"
          strokeWidth="1"
        />
        {[
          [2, 8],
          [-2.6, 10],
          [2.2, 14],
          [-2, 20],
          [2.5, 24],
          [1.9, 28],
          [-2.4, 29],
          [2.4, 38],
          [2.6, 42],
        ].map(([x, d]) => (
          <use
            key={d}
            xlinkHref={ref("pond")}
            transform={
              "translate(" +
              p(x, 0, d) +
              ") rotate(-23.8) scale(" +
              fmt(0.7 + 0.31 * Math.cos(d + 0.2)) +
              " " +
              fmt(1.2 + 0.6 * Math.sin(d)) +
              ")"
            }
          />
        ))}
        <path
          d={chain(p(-5.19, 0, end), ...arc(end, 5.19), p(5.19, 0, end)) + "Z"}
          stroke={dim}
          fill="#0e2024"
        />
        <g clipPath={url("trim")}>
          {piers.map((i) => (
            <g
              key={i}
              transform={
                "translate(" + fmt(i * 93.3) + " " + fmt(-i * 41.1) + ")"
              }
            >
              <path
                d={
                  chain(
                    p(-5.17, 0, -4.8),
                    p(-5.17, 0, -1.2),
                    p(-5.17, 2.8, -1.2),
                    p(-5.17, 2.8, -4.8),
                  ) + "Z"
                }
                fill="#050f13"
                opacity={i ? 1 : 0}
              />
              <use xlinkHref={ref("pier")} />
            </g>
          ))}
        </g>
        {range(3).map((i) => (
          <path
            key={i}
            d={
              "M" +
              p(-4.29, 2.55 + 0.075 * i, 0) +
              range(8)
                .map(() => "q46 -13 93.3 -41.1")
                .join("")
            }
            fill="none"
            stroke={i === 2 ? "#9a8469" : "#020e12"}
            strokeWidth="1.25"
          />
        ))}
        {piers.map((i) => (
          <g key={i}>
            <use
              xlinkHref={ref("bulb")}
              transform={"translate(" + p(-4.08, 2.12, 6 * i) + ")"}
            />
            <g transform={"translate(" + p(-2.5, 0.01, 6 * i) + ") rotate(20)"}>
              <ellipse rx="37" ry="9" fill={url("wash")} />
              <path
                d="M-21-2h5m3 1h17m-7 2h14m3 0h2m-12-4h6"
                fill="none"
                stroke="#dda865"
                strokeWidth=".8"
              />
            </g>
          </g>
        ))}
        <defs>
          {[5, 12].map((count) => (
            <g key={count} id={id + "rib" + count}>
              {range(count).map((j) => {
                const a = j * panel,
                  b = a + panel,
                  inside = j < 3,
                  r = inside ? 4.5 : 5.02;
                const face = inside
                  ? "#526d74"
                  : j >= 9
                    ? "#1b373d"
                    : "#446267";
                return (
                  <g key={j}>
                    <path
                      d={band(0, 1.2, a, b, r)}
                      fill={face}
                      stroke="#92b3ae"
                      strokeWidth=".58"
                    />
                    <path
                      d={band(0.13, 0.92, a + 0.029, b - 0.029, r)}
                      fill={inside ? "#20383e" : j >= 9 ? "#11272d" : "#2a484e"}
                      stroke="#081b23"
                      strokeWidth=".6"
                    />
                    <path
                      d={band(0.18, 0.78, a + 0.055, b - 0.068, r)}
                      fill={inside ? "#284750" : j >= 9 ? "#173138" : "#314f54"}
                      stroke="#769597"
                      strokeWidth=".45"
                    />
                    {[0.32, 0.87].map((t) => (
                      <circle
                        key={t}
                        cx={
                          p(
                            -r * Math.cos(a + 0.055),
                            2.8 + r * Math.sin(a + 0.055),
                            t,
                          )[0]
                        }
                        cy={
                          p(
                            -r * Math.cos(a + 0.055),
                            2.8 + r * Math.sin(a + 0.055),
                            t,
                          )[1]
                        }
                        r=".78"
                        fill="#cfdbce"
                      />
                    ))}
                  </g>
                );
              })}
              {count < 12 && (
                <path
                  d={
                    chain(
                      ...[4.5, 5.02].flatMap((r, i) =>
                        (i ? [1.2, 0] : [0, 1.2]).map((t) =>
                          p(
                            -r * Math.cos(panel * count),
                            2.8 + r * Math.sin(panel * count),
                            t,
                          ),
                        ),
                      ),
                    ) + "Z"
                  }
                  stroke="#acd4c6"
                  fill="#42726e"
                  strokeWidth=".65"
                />
              )}
              <path
                d={
                  chain(
                    ...arc(0, 5.02, 0, count * panel),
                    ...arc(0, 4.5, count * panel, 0),
                  ) + "Z"
                }
                fill="#19343b"
                stroke="#88b5b0"
                strokeWidth=".75"
              />
              <path
                d={range(count + 1)
                  .map((i) =>
                    chain(
                      ...[4.5, 5.02].map((r) =>
                        p(
                          -r * Math.cos(panel * i),
                          2.8 + r * Math.sin(panel * i),
                          0,
                        ),
                      ),
                    ),
                  )
                  .join("")}
                fill="none"
                stroke="#99b4ac"
                strokeWidth=".55"
              />
            </g>
          ))}
        </defs>
        {cuts.map((_, k) => {
          const i = cuts.length - 1 - k;
          const t =
            "translate(" +
            fmt(15.55 * 1.2 * i) +
            " " +
            fmt(-6.85 * 1.2 * i) +
            ")";
          return <use key={k} xlinkHref={ref("rib" + cuts[i])} transform={t} />;
        })}
        {piers.map((i) => {
          const near = i === 0 || i === 3 || i === 7 || i === 8;
          const low = Math.max(0, i * 6 - 1.2),
            high = Math.min(end, i * 6 + 1.2),
            y = near ? 2.8 : 0.12;
          return (
            <g key={i} strokeWidth=".83" stroke={light}>
              <path
                d={
                  chain(
                    p(5.16, 0, low),
                    p(5.16, y, low),
                    p(5.16, y, high),
                    p(5.16, 0, high),
                  ) + "Z"
                }
                fill="#213a40"
              />
              <path
                d={
                  chain(
                    p(4.5, 0, low),
                    p(4.5, y, low),
                    p(5.16, y, low),
                    p(5.16, 0, low),
                  ) + "Z"
                }
                fill="#5b8e8d"
              />
              <path
                d={
                  chain(
                    p(4.5, y, low),
                    p(5.16, y, low),
                    p(5.16, y, high),
                    p(4.5, y, high),
                  ) + "Z"
                }
                fill={mint}
              />
              {near && (
                <path
                  d={
                    chain(p(5.16, 2.25, low), p(5.16, 2.25, high)) +
                    chain(p(5.16, 0.4, low), p(5.16, 0.4, high))
                  }
                  stroke="#72969a"
                  strokeWidth=".6"
                />
              )}
            </g>
          );
        })}
        {[
          [0, 3.6],
          [16.8, 19.2],
          [38.4, 48],
        ].map(([l, r]) => (
          <g key={l} stroke="#9ac6bf" strokeWidth=".84">
            <path
              d={
                chain(
                  p(4.5, 2.45, l),
                  p(4.5, 2.8, l),
                  p(5.16, 2.8, l),
                  p(5.16, 2.45, l),
                ) + "Z"
              }
              fill={url("hatch")}
            />
            <path
              d={
                chain(
                  p(5.16, 2.45, l),
                  p(5.16, 2.8, l),
                  p(5.16, 2.8, r),
                  p(5.16, 2.45, r),
                ) + "Z"
              }
              fill="#3b6366"
            />
          </g>
        ))}
        <path
          d={
            chain(
              p(-5.16, 0, 0),
              p(-5.16, 2.8, 0),
              p(-4.5, 2.8, 0),
              p(-4.5, 0, 0),
            ) + "Z"
          }
          fill="#19343b"
          stroke={light}
        />
        <path
          d={[4.5, -5.16]
            .map(
              (x) =>
                chain(
                  p(x, 0, 0),
                  p(x, 2.8, 0),
                  p(x + 0.66, 2.8, 0),
                  p(x + 0.66, 0, 0),
                ) + "Z",
            )
            .join("")}
          fill={url("hatch")}
          stroke={light}
          strokeWidth="1.1"
        />
        <path
          d={chain(...arc(0, 5.02), ...arc(0, 4.5, Math.PI, 0)) + "Z"}
          fill={url("hatch")}
          stroke={light}
          strokeWidth="1.28"
        />
        <path
          d={chain(p(4.5, 2.8, 3.6), p(4.5, 2.8, 38.4))}
          stroke="#6c9897"
          strokeWidth=".8"
          strokeDasharray="6 5"
          fill="none"
        />
      </g>
      {/* Cross-section and enlarged fixture. */}
      <g transform="translate(197 236)" stroke={dim} fill="none">
        <path
          d="M-147 0H146 M0 -186V20 M-144 -55H148"
          strokeDasharray="6 4"
          strokeWidth=".85"
        />
        <path
          d="M-105 0V-56A105 105 0 0 1 105 -56V0ZM-90 0V-56A90 90 0 0 1 90 -56V0Z"
          fillRule="evenodd"
          fill={url("hatch")}
          stroke="#a8c5be"
          strokeWidth="1.4"
        />
        {range(13).map((i) => (
          <path
            key={i}
            d={chain([-105, 0], [-90, 0])}
            transform={"translate(0 -56)rotate(" + 15 * i + ")"}
            stroke={light}
          />
        ))}
        <path d="M-110 0H110V12H-110Z" stroke={light} fill="#1c383e" />
        <path d="M-111 0H111 M-124 -6l-6 6 6 6M122 -6l6 6 -6 6" stroke={mint} />
        {[-1, 1].map((i) => (
          <g key={i}>
            <path
              d={"M" + i * 90 + " -56L" + i * 82 + " -52V-45"}
              stroke="#ad8e65"
              strokeWidth="1.5"
            />
            <use
              xlinkHref={ref("bulb")}
              transform={"translate(" + i * 82 + " -42)"}
              stroke="none"
            />
          </g>
        ))}
      </g>
      <g transform="translate(916 552)">
        <circle r="95" stroke="#3f6268" fill="none" strokeDasharray="3 5" />
        <circle r="86" stroke="#709897" fill="#13262b" strokeWidth="1.4" />
        <Fixture id={id} />
      </g>
    </>
  );
});

const notes: { name: string; center: Point; leader: Point[]; end: Point }[] = [
  {
    name: "Зал в разрезе",
    center: [90, 293],
    leader: [
      [198, 318],
      [198, 371],
    ],
    end: p(0, 7.3, 1.9),
  },
  {
    name: "Мокрый пол",
    center: [459, 670],
    leader: [
      [457, 640],
      [457, 576],
    ],
    end: p(2.2, 0, 14),
  },
  {
    name: "Лампа и крепёж",
    center: [798, 677],
    leader: [
      [849, 495],
      [782, 433],
      [707, 433],
    ],
    end: p(-4.08, 2.12, 30),
  },
  {
    name: "Тюбинги свода",
    center: [502, 86],
    leader: [
      [660, 112],
      [716, 112],
    ],
    end: p(0, 7.74, 39),
  },
];
export function BramaSection({ view = 0, onSelect }: Props) {
  const id = "lb" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      width="100%"
      viewBox="0 0 1100 750"
      preserveAspectRatio="xMidYMid meet"
      role={onSelect ? "group" : "img"}
      aria-label="Львівська брама. Аксонометрия зала, разрез свода и лампа на пилоне"
      fontFamily="Arial, sans-serif"
      style={{ display: "block" }}
    >
      <Theatre id={id} />
      {notes.map(({ name, center, leader, end }, i) => {
        const active = view === i,
          color = active ? gold : mint;
        const path = chain(...leader, i === 2 ? [end[0] + 6, end[1] + 4] : end);
        return (
          <g
            key={name}
            style={onSelect ? { cursor: "pointer" } : undefined}
            onClick={() => onSelect?.(i)}
            onKeyDown={(e) => {
              if (onSelect && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                onSelect(i);
              }
            }}
          >
            <path d={path} stroke={ink} strokeWidth="4" fill="none" />
            <path
              d={path}
              stroke={active ? gold : "#89adaf"}
              strokeWidth={active ? 2 : 1.2}
              fill="none"
            />
            <circle
              cx={end[0]}
              cy={end[1]}
              r={active ? 11 : i === 2 ? 8 : 6}
              fill={i === 2 ? "none" : ink}
              stroke={color}
              strokeWidth={active ? 2 : 1.4}
            />
            {i !== 2 && (
              <circle
                cx={end[0]}
                cy={end[1]}
                r={active ? 4.3 : 2.6}
                fill={color}
              />
            )}
            {onSelect && (
              <circle
                cx={end[0]}
                cy={end[1]}
                r="35"
                fill={ink}
                fillOpacity="0"
              />
            )}
            <g
              transform={"translate(" + center + ")"}
              role={onSelect ? "button" : undefined}
              tabIndex={onSelect ? 0 : undefined}
              aria-label={name}
              aria-pressed={onSelect ? active : undefined}
            >
              {onSelect && (
                <rect
                  x="-32"
                  y="-37"
                  width="270"
                  height="74"
                  fill={ink}
                  fillOpacity="0"
                />
              )}
              <circle
                r="22"
                stroke={color}
                strokeWidth="1.4"
                fill={active ? gold : ink}
              />
              <text
                y="7"
                fill={active ? ink : color}
                fontSize="20"
                fontWeight="700"
                textAnchor="middle"
              >
                {"0" + (i + 1)}
              </text>
              <text
                y="8"
                x="35"
                fill={active ? gold : "#e1eae5"}
                fontSize="24"
                fontWeight="600"
              >
                {name}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
