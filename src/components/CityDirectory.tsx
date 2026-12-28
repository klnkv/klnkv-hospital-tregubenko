import {studios} from "../game/studio";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePanZoom } from "./usePanZoom";
import { TownGeometry } from "./TownGeometry";
import {
  TOWN,
  DISTRICT_LABEL,
  KIND_LABEL,
  passagesForTown,
  PASSAGES,
} from "../game/town";
import { liveSites } from "../game/liveSites";
import { FLOOR_LABEL, FLOOR_ORDER } from "../game/constants";
import { allRooms } from "../game/layout";
import {
  townPoints,
  indoor,
  numberTag,
  searchable,
  brama,
  type TownPoint,
  type Indoor,
} from "../game/cityIndex";
import type { FloorId } from "../game/types";

// Only crop the poster margins, keeping the airfield and both embankment marks in view.
const crop = { x: 237, y: 4, w: 1190, h: 985 };
function CityMap({
  point,
  onSelect,
  focus,
  match,
}: {
  point: TownPoint;
  onSelect: (p: TownPoint) => void;
  focus: number;
  match: TownPoint[];
}) {
  const zoom = usePanZoom({
    contentW: crop.w,
    contentH: crop.h,
    minZoom: 1,
    maxZoom: 32,
  });
  const { view, pan, scale, centerNorm } = zoom;
  const overview = () => centerNorm(0.5, 0.5, 1);
  useEffect(() => {
    if (focus)
      centerNorm(
        (point.x - crop.x) / crop.w,
        (point.y - crop.y) / crop.h,
        Math.max(zoom.zoom, 3.2),
      );
    else overview();
  }, [focus, point]);
  const size = Math.max(
    18,
    Math.min(40, Math.min(view.w, view.h) * 0.04 + Math.min(zoom.zoom * 3, 15)),
  );
  // Spread only the badges. A leader retains the precise site position when zoomed out.
  const offsets = useMemo(() => {
    const shifts = townPoints.map(() => ({ dx: 0, dy: 0 }));
    for (let k = 0; k < 9; k++) {
      let moved = false;
      for (let i = 0; i < townPoints.length; i++)
        for (let j = 0; j < i; j++) {
          const a = shifts[i],
            b = shifts[j],
            p = townPoints[i],
            q = townPoints[j];
          const x = (p.x - q.x) * scale + a.dx - b.dx,
            y = (p.y - q.y) * scale + a.dy - b.dy;
          const d = Math.hypot(x, y),
            gap = size + 3 - d;
          if (gap < 0.01 || !d) continue;
          const delta = gap / (2 * d);
          a.dx += x * delta;
          a.dy += y * delta;
          b.dx -= x * delta;
          b.dy -= y * delta;
          moved = true;
        }
      if (!moved) break;
    }
    return shifts;
  }, [size, scale]);
  return (
    <div className="ca-map">
      <div
        className="ca-drag"
        ref={zoom.ref}
        onPointerDown={zoom.onPointerDown}
        onPointerMove={zoom.onPointerMove}
        onPointerUp={zoom.onPointerUp}
        onPointerCancel={zoom.onPointerCancel}
      >
        {view.w > 0 && (
          <svg
            width="100%"
            height="100%"
            aria-label="Черноводдя. Карта города"
            viewBox={[
              crop.x - pan.x / scale,
              crop.y - pan.y / scale,
              view.w / scale,
              view.h / scale,
            ].join(" ")}
            preserveAspectRatio="none"
          >
            <TownGeometry id="city-index" />
          </svg>
        )}
      </div>
      {view.w > 0 &&
        townPoints.map((p, index) => {
          const current = point.key === p.key;
          const x = pan.x + (p.x - crop.x) * scale,
            y = pan.y + (p.y - crop.y) * scale;
          const { dx, dy } = offsets[index];
          return (
            <button
              type="button"
              key={p.key}
              data-point={p.key}
              className={
                "ca-mark" +
                (p.venue ? " ca-host" : "") +
                (current ? " ca-current" : "")
              }
              title={p.key + " · " + p.town.name}
              aria-label={p.key + " · " + p.town.name}
              aria-pressed={current}
              style={{
                left: x + dx,
                top: y + dy,
                width: size,
                height: size,
                fontSize: Math.max(9, size * 0.44),
                opacity: match.includes(p) || current ? 1 : 0.4,
              }}
              onClick={() => onSelect(p)}
            >
              {dx || dy ? (
                <svg
                  width="2"
                  height="2"
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    overflow: "visible",
                    pointerEvents: "none",
                    zIndex: -1,
                  }}
                >
                  <path stroke="#e5f6e7" d={"M0 0L" + -dx + " " + -dy} />
                </svg>
              ) : null}
              <span>{p.code}</span>
            </button>
          );
        })}
      <div className="ca-caption">
        <b>{point.key}</b>
        {point.town.name}
      </div>
      <div className="ca-tools">
        <button aria-label="Увеличить" onClick={() => zoom.bump(1.6)}>
          ＋
        </button>
        <button aria-label="Уменьшить" onClick={() => zoom.bump(1 / 1.6)}>
          −
        </button>
        <button onClick={overview}>Весь город</button>
      </div>
    </div>
  );
}

function FloorMap({
  room,
  choose,
  back,
}: {
  room: Indoor;
  choose: (r: Indoor) => void;
  back: () => void;
}) {
  const rooms = indoor.filter((r) => r.floor === room.floor);
  const floor = room.floor;
  const wide = floor === "F1";
  const setFloor = (f: FloorId) => choose(indoor.find((r) => r.floor === f)!);
  return (
    <div className="ca-plan">
      <div className="ca-floor-top">
        <button onClick={back}>← Город</button>
        <span>№01　/　{FLOOR_LABEL[floor]}</span>
      </div>
      <svg
        viewBox={wide ? "-86 -51 172 148" : "-86 -51 172 105"}
        aria-label={room.name + " · " + FLOOR_LABEL[floor]}
      >
        <rect
          x="-48"
          y="-36"
          width="96"
          height="72"
          fill="#12292f"
          stroke="#517478"
          strokeWidth=".3"
        />
        {rooms.map((r) => (
          <rect
            key={r.id}
            fill={r.plate ? "#25434a" : "#18363b"}
            stroke="#87a9a7"
            strokeWidth=".19"
            x={r.x0}
            y={-r.y1}
            width={r.x1 - r.x0}
            height={r.y1 - r.y0}
            onClick={() => choose(r)}
          >
            <title>{r.label}</title>
          </rect>
        ))}
        {rooms
          .filter((r) => r.plate)
          .map((r) => (
            <text
              key={r.id}
              x={(r.x0 + r.x1) / 2}
              y={-(r.y0 + r.y1) / 2 + 0.53}
              textAnchor="middle"
              fontSize={Math.min(1.9, ((r.x1 - r.x0) * 1.4) / r.plate.length)}
              fill="#deede5"
              pointerEvents="none"
            >
              {r.plate}
            </text>
          ))}
        <g pointerEvents="none">
          <rect
            x={room.x0}
            y={-room.y1}
            width={room.x1 - room.x0}
            height={room.y1 - room.y0}
            fill="#e49248"
            fillOpacity=".7"
            stroke="#ffda95"
            strokeWidth=".5"
          />
          <circle
            cx={(room.x0 + room.x1) / 2}
            cy={-(room.y0 + room.y1) / 2}
            r="4.2"
            fill="none"
            stroke="#ffd08b"
            strokeWidth=".48"
          />
          <circle
            cx={(room.x0 + room.x1) / 2}
            cy={-(room.y0 + room.y1) / 2}
            r=".93"
            fill="#fff"
          />
        </g>
      </svg>
      <div className="ca-levels">
        {[...FLOOR_ORDER].reverse().map((f) => (
          <button
            key={f}
            aria-pressed={floor === f}
            onClick={() => setFloor(f)}
          >
            {f}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CityDirectory() {
  const params = new URLSearchParams(location.search);
  const [room, setRoom] = useState(() =>
    indoor.find((r) => r.id === params.get("room")),
  );
  const [point, setPoint] = useState(
    () =>
      (!room &&
        townPoints.find(
          (p) =>
            p.key === params.get("site") ||
            p.town.id === Number(params.get("site")),
        )) ||
      townPoints[0],
  );
  const [focus, setFocus] = useState(+params.has("site"));
  const [term, setTerm] = useState("");
  const [scope, setScope] = useState<"all" | "live" | "rooms" | "links">(
    room ? "rooms" : "all",
  );
  const q = searchable(term);
  const locationList = townPoints.filter(
    (p) =>
      (scope === "all" || (scope === "live" && p.venue)) &&
      p.search.includes(q),
  );
  const roomList =
    scope === "rooms" || (scope === "all" && q)
      ? indoor.filter((r) => r.search.includes(q))
      : [];
  const station = scope === "all" && brama.search.includes(q);
  const links =
    scope === "links"
      ? PASSAGES.filter((p) =>
          searchable(
            [p.roomId, p.door, TOWN.find((t) => t.id === p.townId)?.name].join(
              " ",
            ),
          ).includes(q),
        )
      : [];
  const selected = point.town,
    venue = point.venue;
  const localScene=studios.find(s=>room?s.room===room.id:!point.i && (s.key===selected.id||selected.id===2&&s.id==="F1-DINING"));
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  function choose(p: TownPoint, r?: Indoor) {
    setPoint(p);
    setRoom(r);
    setFocus((n) => n + 1);
    const u = new URL(location.href);
    if (r) {
      u.searchParams.set("room", r.id);
      u.searchParams.delete("site");
    } else {
      u.searchParams.set("site", p.key);
      u.searchParams.delete("room");
    }
    history.replaceState(null, "", u);
    if (document.activeElement instanceof HTMLInputElement)
      document.activeElement.blur();
    panel.current?.scrollTo(0, 0);
    panel.current?.parentElement?.scrollTo(0, 0);
    if (matchMedia("(max-width:800px)").matches) window.scrollTo(0, 0);
  }
  const selectRoom = (r: Indoor) => choose(townPoints[0], r);
  function inside(id: string) {
    const r = indoor.find((r) => r.id === id);
    if (!r) return;
    setScope("rooms");
    setTerm("");
    selectRoom(r);
  }
  useEffect(() => {
    list.current?.scrollTo(0, 0);
  }, [scope, q]);
  const tabs = [
    ["all", "Город " + townPoints.length],
    ["live", "Live " + liveSites.length],
    ["rooms", "Больница"],
    ["links", "Связи " + PASSAGES.length],
  ] as const;
  const passage = PASSAGES.find(
    (p) => room && (p.roomId === room.id || p.floor === room.floor),
  );
  return (
    <div className="ca-layout">
      {room ? (
        <FloorMap
          room={room}
          choose={selectRoom}
          back={() => {
            choose(point);
            setScope("all");
            setTerm("");
          }}
        />
      ) : (
        <CityMap
          point={point}
          onSelect={(p) => choose(p)}
          focus={focus}
          match={locationList}
        />
      )}
      <aside className="ca-aside">
        <div className="ca-detail" ref={panel}>
          {room ? (
            <>
              <small>Больница №6　/　{FLOOR_LABEL[room.floor]}</small>
              <h2>{room.label}</h2>
              <p>
                {room.id}
                {room.scene ? "　·　Декорация «" + room.scene.title + "»" : ""}
              </p>
              {localScene&&<a className="ca-line" href={"?atlas=studio&scene="+localScene.id}>Разрез и три камеры →</a>}
              {room.walkable && (
                <a className="ca-go" href={"/?room=" + room.id}>
                  Войти в 3D　→
                </a>
              )}
              {passage && (
                <button
                  className="ca-line"
                  onClick={() =>
                    choose(
                      townPoints.find((p) => p.town.id === passage.townId)!,
                    )
                  }
                >
                  Связь с №{numberTag(passage.townId)} · {passage.door} →
                </button>
              )}
            </>
          ) : (
            <>
              <small>
                {DISTRICT_LABEL[selected.district]}　/　
                {KIND_LABEL[selected.kind]}
              </small>
              <h2>
                {point.key}　{selected.name}
              </h2>
              {selected.id === brama.hostId && (
                <a className="ca-go" href="?atlas=brama">
                  ↓ {brama.name}　/　3D
                </a>
              )}
              {venue ? (
                <a className="ca-venue" href={"?map=" + venue.code}>
                  <b>
                    {venue.code}　{venue.title} →
                  </b>
                  <span>
                    {venue.building} · {venue.level}
                  </span>
                  <span>{venue.access}</span>
                </a>
              ) : (
                <p>{selected.blurb}</p>
              )}
              <div className="ca-jumps">
                {venue&&<a href={"?atlas=studio&scene="+venue.code}>{venue.code} · Три камеры →</a>}
                {localScene&&<a href={"?atlas=studio&scene="+localScene.id}>Разрез объекта →</a>}
                {selected.id===1&&<a href="?atlas=studio&scene=F1-SOUTH">3D-сцены больницы →</a>}
                {selected.id === 1 && (
                  <button className="ca-go" onClick={() => inside("F1-C0")}>
                    План этажей →
                  </button>
                )}
                <a href={"/?town=" + selected.id}>Досье →</a>
                {passagesForTown(selected.id).map((p) => (
                  <button
                    className="ca-go"
                    key={p.roomId || p.floor}
                    title={p.door}
                    onClick={() => inside(p.roomId || "R-DECK")}
                  >
                    {p.roomId || "Кровля"} →
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="ca-query">
          <input
            type="search"
            placeholder="Адрес, площадка, № двери…"
            value={term}
            aria-label="Поиск адреса"
            onChange={(e) => setTerm(e.target.value)}
          />
          <div>
            {tabs.map(([id, label]) => (
              <button
                key={id}
                aria-pressed={scope === id}
                onClick={() => {
                  setScope(id);
                  setTerm("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="ca-list" ref={list}>
          {station && (
            <a className="ca-entry ca-underground" href="?atlas=section">
              <b>↓</b>
              <span>
                {brama.name}
                <em>Подземный слой · Разрез и 3D</em>
              </span>
              →
            </a>
          )}
          {scope==="all"&&!q&&<a className="ca-entry ca-underground" href="?atlas=studio"><b>3D</b><span>Все разрезы<em>Три точки камеры на сцену</em></span>→</a>}
          {locationList.map((p) => (
            <button
              className="ca-entry"
              key={p.key}
              onClick={() => choose(p)}
              aria-pressed={!room && p === point}
            >
              <b>{p.key}</b>
              <span>
                {p.town.name}
                <em>
                  {p.venue ? p.venue.title : DISTRICT_LABEL[p.town.district]}
                </em>
              </span>
              {p.venue ? <strong>{p.venue.code}</strong> : "›"}
            </button>
          ))}
          {links.map((p) => (
            <button
              key={p.roomId || p.floor}
              className="ca-entry"
              onClick={() =>
                choose(townPoints.find((t) => t.town.id === p.townId)!)
              }
            >
              <b>{numberTag(p.townId)}</b>
              <span>
                {TOWN.find((t) => t.id === p.townId)?.name}
                <em>
                  {p.roomId || "Кровля"} · {p.door}
                </em>
              </span>
              ›
            </button>
          ))}
          {scope === "rooms" && !q && (
            <p>
              {allRooms().length} помещений ·{" "}
              {indoor.length - allRooms().length} зон и проходов
            </p>
          )}
          {roomList.map((r) => (
            <button
              className="ca-entry"
              key={r.id}
              aria-pressed={room === r}
              onClick={() => selectRoom(r)}
            >
              <b>{r.floor}</b>
              <span>
                {r.label}
                <em>
                  {r.id}
                  {r.scene && " · " + r.scene.title}
                </em>
              </span>
              ›
            </button>
          ))}
          {!station &&
            !locationList.length &&
            !links.length &&
            !roomList.length && <p>Совпадений нет</p>}
        </div>
      </aside>
    </div>
  );
}
