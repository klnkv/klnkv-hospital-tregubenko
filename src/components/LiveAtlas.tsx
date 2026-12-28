import { useEffect, useState } from "react";
import { usePanZoom } from "./usePanZoom";
import { publicUrl } from "@/game/constants";
import { TownGeometry, TownNumbers } from "./TownGeometry";
import { TOWN_MAP_H, TOWN_MAP_W } from "@/game/town";
import { liveSites, siteFor, type LiveSite } from "@/game/liveSites";
import type { LiveKey } from "@/game/liveLocations";
import { LivePlan } from "./LivePlans";
import "./liveAtlas.css";

// The crop excludes the printed legend. Positions stay in the town poster's reference frame.
const crop = { x: 241, y: 98, w: 1024, h: 748 };
const hostIds = liveSites.map((s) => s.townId);
function point(site: LiveSite) {
  return {
    x: site.town.x * TOWN_MAP_W - crop.x,
    y: site.town.y * TOWN_MAP_H - crop.y,
  };
}
type Props = {
  selected: LiveKey;
  onSelect: (key: LiveKey) => void;
  onOpen: (key: LiveKey) => void;
  onBack: () => void;
};
export default function LiveAtlas({
  selected,
  onSelect,
  onOpen,
  onBack,
}: Props) {
  const active = siteFor(selected),
    position = liveSites.indexOf(active);
  const [plan, setPlan] = useState(false);
  const zoom = usePanZoom({
    contentW: crop.w,
    contentH: crop.h,
    minZoom: 1,
    maxZoom: 30,
    initialZoom: 1,
  });
  const { view, pan, scale } = zoom;
  const overview = () => zoom.centerNorm(0.5, 0.5, 1);
  const focus = (site: LiveSite, z: number) => {
    const p = point(site);
    zoom.centerNorm(p.x / crop.w, p.y / crop.h, z);
  };
  const choose = (site: LiveSite) => {
    onSelect(site.key);
    if (zoom.zoom > 1.02) focus(site, zoom.zoom);
    else overview();
  };
  const cycle = (n: number) =>
    choose(liveSites[(position + n + liveSites.length) % liveSites.length]);
  useEffect(() => {
    zoom.centerNorm(0.5, 0.5, 1);
  }, [zoom.centerNorm]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.code === "ArrowLeft") cycle(-1);
      if (e.code === "ArrowRight") cycle(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const pinSize = Math.min(55, Math.max(34, 54 * scale));
  const img = publicUrl("sets/live/" + selected + ".webp");
  const full = publicUrl("sets/live/4k/" + selected + ".webp");
  return (
    <section className="la" aria-label="Карта Boiler Room Live">
      <header className="la-head">
        <div>
          <small>LAST RESORT TOWN　/　BOILER ROOM LIVE</small>
          <h1>Карта площадок</h1>
        </div>
        <button onClick={()=>location.assign("/live/?atlas=city")}>Атлас</button>
        <button onClick={onBack}>← Галерея</button>
      </header>
      <div className="la-work">
        <div className="la-map">
          <div
            className="la-window"
            ref={zoom.ref}
            onPointerDown={zoom.onPointerDown}
            onPointerMove={zoom.onPointerMove}
            onPointerUp={zoom.onPointerUp}
            onPointerCancel={zoom.onPointerCancel}
          >
            {view.w > 0 && (
              <svg
                className="la-town"
                width="100%"
                height="100%"
                role="img"
                aria-label="Векторная карта Черноводдя"
                viewBox={[
                  crop.x - pan.x / scale,
                  crop.y - pan.y / scale,
                  view.w / scale,
                  view.h / scale,
                ].join(" ")}
                preserveAspectRatio="none"
              >
                <TownGeometry id="live" />
                <TownNumbers omit={hostIds} />
              </svg>
            )}
          </div>
          {view.w > 0 &&
            liveSites.map((s) => {
              const p = point(s),
                x = pan.x + p.x * scale,
                y = pan.y + p.y * scale;
              if (x < 0 || y < 0 || x > view.w || y > view.h) return null;
              return (
                <button
                  className="la-pin"
                  key={s.code}
                  data-site={s.code}
                  aria-pressed={s === active}
                  aria-label={s.code + " · " + s.title}
                  style={{ left: x, top: y, width: pinSize, height: pinSize }}
                  onClick={() => choose(s)}
                >
                  {s.code}
                </button>
              );
            })}
          <a
            href={publicUrl("maps/live.svg")}
            target="_blank"
            rel="noopener"
            className="la-mapkey"
          >
            Карта SVG ↗
          </a>
          <div className="la-zoom">
            <button
              aria-label="Увеличить"
              disabled={zoom.zoom >= zoom.maxZoom}
              onClick={() =>
                focus(active, Math.min(zoom.zoom * 1.65, zoom.maxZoom))
              }
            >
              +
            </button>
            <button
              aria-label="Уменьшить"
              disabled={zoom.zoom <= 1}
              onClick={() =>
                zoom.zoom / 1.65 <= 1
                  ? overview()
                  : focus(active, zoom.zoom / 1.65)
              }
            >
              −
            </button>
            <button onClick={overview}>Весь город</button>
          </div>
          <span className="la-north" aria-hidden="true">
            С<br />↑
          </span>
        </div>
        <article className="la-side" aria-live="polite">
          <div className="la-title">
            <span className="la-id">{active.code}</span>
            <div>
              <small>
                {active.district}　·　№{String(active.town.id).padStart(2, "0")}
              </small>
              <h2>{active.title}</h2>
            </div>
          </div>
          <div className="la-building">
            <strong>{active.building}</strong>
            <span>{active.level}</span>
          </div>
          <div className="la-body">
            <div className="la-steps">
              <b>{active.access}</b>
              <p>{active.direction}</p>
            </div>
            <div className="la-tabs" role="group" aria-label="Вид площадки">
              <button aria-pressed={!plan} onClick={() => setPlan(false)}>
                Кадр
              </button>
              <button aria-pressed={plan} onClick={() => setPlan(true)}>
                {active.key === "live-tile"
                  ? "План этажа"
                  : active.key === "live-balcony"
                    ? "Фасад"
                    : "Схема"}
              </button>
            </div>
            <div className="la-picture">
              {plan ? (
                <LivePlan site={active} />
              ) : (
                <a
                  className="la-still"
                  aria-label="Открыть кадр 4K"
                  href={full}
                  target="_blank"
                  rel="noopener"
                >
                  <img
                    src={img}
                    srcSet={img + " 1x, " + full + " 2x"}
                    alt={active.title}
                  />
                  <span>4K ↗</span>
                </a>
              )}
            </div>
            <div className="la-model">
              <a style={{display:"block",color:"#9ee3cd",padding:"5px 0 10px",fontWeight:600}} href={"/live/?atlas=studio&scene="+active.code}>Разрез и три камеры →</a>
              <b>{active.measurement}</b>
              <p>{active.landmark}</p>
            </div>
          </div>
          <div className="la-actions">
            <button aria-label="Предыдущая площадка" onClick={() => cycle(-1)}>
              ←
            </button>
            <button className="la-open" onClick={() => onOpen(selected)}>
              Открыть {active.code}　↗
            </button>
            <button aria-label="Следующая площадка" onClick={() => cycle(1)}>
              →
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
