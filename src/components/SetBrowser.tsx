import LiveAtlas from "./LiveAtlas";
import { siteFromCode, siteFor } from "@/game/liveSites";
import type { LiveKey } from "@/game/liveLocations";
import { publicUrl } from "@/game/constants";
import { isLive, liveLabel, liveLocations } from "@/game/liveLocations";
import { liveSets } from "@/game/liveSets";
import { isRiver } from "@/game/riverSets";
import { useEffect, useRef, useState } from "react";
import { scenes as townScenes } from "@/game/setScenes";
import { viewSet } from "@/game/setView";
import { townMap } from "@/game/townStudyMap";
import "./sets.css";

const liveScenes = townScenes.filter((s) => isLive(s.key));
const map = townMap(publicUrl("maps/ground.svg"));
const options: Record<string, [string, string]> = {
  service: ["После разгрузки", "Вернуть ящик"],
  ward: ["09 · Операция", "Обычный свет"],
};
type Props = {
  initial: string;
  liveOnly?: boolean;
  fromAtlas?: boolean;
  onExit: () => void;
  onWalk: (room: string) => void;
};
export default function SetBrowser({
  initial,
  onExit,
  onWalk,
  liveOnly = false,
  fromAtlas = false,
}: Props) {
  const scenes = liveOnly ? liveScenes : townScenes;
  const [mapKey, setMapKey] = useState<LiveKey | null>(() =>
    liveOnly && !initial
      ? (siteFromCode(new URLSearchParams(location.search).get("map"))?.key ??
        null)
      : null,
  );
  const [key, setKey] = useState(initial),
    [msg, setMsg] = useState(""),
    [previewKey, setPreviewKey] = useState(""),
    [alt, toggle] = useState(false);
  const stage = useRef<HTMLDivElement>(null),
    engine = useRef<ReturnType<typeof viewSet> | null>(null);
  const index = scenes.findIndex((s) => String(s.key) === key),
    info = scenes[index];
  const preview = isLive(key) && previewKey === key;
  const listing = useRef<HTMLDivElement>(null);
  const viewMode = info ? "scene" : mapKey ? "atlas" : "gallery";
  useEffect(() => {
    if (listing.current) listing.current.scrollTop = 0;
  }, [viewMode]);
  useEffect(() => {
    if (!liveOnly || !location.protocol.startsWith("http")) return;
    const url = new URL(location.href);
    url.searchParams.delete("sets");
    url.searchParams.delete("map");
    if (isLive(key)) url.searchParams.set("sets", key);
    else if (mapKey) url.searchParams.set("map", siteFor(mapKey).code);
    if (url.href !== location.href) history.replaceState(null, "", url);
  }, [liveOnly, key, mapKey]);
  const city = info && typeof info.key === "number";
  const backToAtlas = fromAtlas && !!initial && !isLive(initial) && city && !mapKey;
  const action = isRiver(info?.key)
    ? undefined
    : city
      ? ["Изнутри · 360°", "Общий вид"]
      : options[key];
  const pick = (id: string) => {
    setPreviewKey("");
    toggle(false);
    setKey(id);
  };
  const locate = (id: LiveKey | null) => {
    pick("");
    setMapKey(id);
  };
  const next = (d: number) =>
    pick(String(scenes[(index + d + scenes.length) % scenes.length].key));
  useEffect(() => {
    if (!info || !stage.current) return;
    setMsg("Загрузка…");
    let mounted = true;
    const fail = () => {
      if (!mounted) return;
      if (isLive(info.key)) {
        setMsg("");
        setPreviewKey(info.key);
      } else {
        setMsg("Сцену не удалось открыть. Проверьте поддержку WebGL 2.");
      }
    };
    try {
      const v = viewSet(stage.current, info);
      engine.current = v;
      v.ready
        .then(() => {
          if (mounted) setMsg("");
        })
        .catch(fail);
      return () => {
        mounted = false;
        v.dispose();
        engine.current = null;
      };
    } catch {
      fail();
    }
  }, [info]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        if (backToAtlas) onExit();
        else if (info && mapKey && isLive(key)) locate(key);
        else if (info) pick("");
        else if (mapKey) locate(null);
        else onExit();
      }
      if (info && e.code === "ArrowLeft") next(-1);
      if (info && e.code === "ArrowRight") next(1);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });
  const list = (urban: boolean) =>
    scenes
      .filter((s) => !isLive(s.key) && (typeof s.key === "number") === urban)
      .map((s) => (
        <button
          key={s.key}
          data-set={s.key}
          onClick={() => pick(String(s.key))}
        >
          <i>
            {urban ? String(s.key).padStart(2, "0") : s.area.split("  /")[0]}
          </i>
          <span>{s.title}</span>
          <b>›</b>
        </button>
      ));
  return (
    <div
      className="lr-index"
      ref={listing}
      role="dialog"
      aria-label="Декорации Last Resort"
      aria-modal="true"
    >
      {!info && mapKey ? (
        <LiveAtlas
          selected={mapKey}
          onSelect={locate}
          onOpen={pick}
          onBack={() => locate(null)}
        />
      ) : !info ? (
        <div className="lr-list">
          <header>
            <div>
              <small>LAST RESORT TOWN</small>
              <h1>{liveOnly ? "Boiler Room Live" : "Декорации"}</h1>
            </div>
            {!liveOnly && <button onClick={onExit}>{fromAtlas ? "← Атлас" : "В игру ›"}</button>}
          </header>
          <div style={{display:"flex",flexWrap:"wrap",gap:8,paddingBottom:14}}><button onClick={()=>location.assign("/live/?atlas=city")}>Все адреса →</button><button onClick={()=>location.assign("/live/?atlas=studio")}>Разрезы · 3 камеры</button><button onClick={()=>location.assign("/live/?atlas=brama")}>↓ Львівська брама · 3D</button></div>
          <section className="lr-live" aria-label="Boiler Room Live">
            <div className="lr-live-title">
              <h2>
                {liveOnly ? "Локации" : "Boiler Room Live"}　·　
                {liveScenes.length}　/　360°
              </h2>
              <button
                className="la-map-button"
                onClick={() => locate("live-pool")}
              >
                <svg
                  width="19"
                  height="18"
                  viewBox="0 0 20 18"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M1 4L7 1.5L13 4L19 1.5V14L13 16.5L7 14L1 16.5Z M7 1.5V14 M13 4V16.5" />
                </svg>
                На карте
              </button>
            </div>
            <div className="lr-live-cards">
              {[...liveLocations].reverse().map(({ key, title }) => (
                <button key={key} data-set={key} onClick={() => pick(key)}>
                  <img
                    src={publicUrl("sets/live/" + key + ".webp")}
                    srcSet={
                      key === "live-pool"
                        ? publicUrl("sets/live/" + key + ".webp") +
                          " 1x, " +
                          publicUrl("sets/live/4k/" + key + ".webp") +
                          " 2x"
                        : undefined
                    }
                    alt=""
                  />
                  <span>
                    <small>{liveLabel(key)}</small>
                    {title}
                  </span>
                </button>
              ))}
            </div>
          </section>
          {!liveOnly && (
            <div className="lr-grid">
              <section>
                <h2>01　Больница №6</h2>
                {list(false)}
              </section>
              <section>
                <h2>Город</h2>
                <div
                  className="lr-map"
                  dangerouslySetInnerHTML={{ __html: map }}
                  onClick={(e) => {
                    const n = (e.target as Element).closest("[data-id]");
                    if (n) pick(n.getAttribute("data-id")!);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      const n = (e.target as Element).closest("[data-id]");
                      if (n) pick(n.getAttribute("data-id")!);
                    }
                  }}
                />
                {list(true)}
              </section>
            </div>
          )}
        </div>
      ) : (
        <div className="lr-stage">
          <header>
            <button
              onClick={backToAtlas ? onExit : () => (mapKey && isLive(key) ? locate(key) : pick(""))}
            >
              {backToAtlas ? "← Атлас" : mapKey && isLive(key) ? "← Карта" : "← Все"}
            </button>
            <div>
              <small>{info.area}</small>
              <h1>{info.title}</h1>
            </div>
            <div className="la-route">
              {isLive(key) && !mapKey && (
                <button onClick={() => locate(key)}>Карта</button>
              )}
              {preview ? (
                <small>Кадр</small>
              ) : (
                <button onClick={() => engine.current?.reset()}>Сброс</button>
              )}
            </div>
          </header>
          <div className="lr-field">
            <div
              ref={stage}
              className="lr-camera"
              data-camera={key}
              data-colour={isLive(key) && liveSets[key].colour}
            />
            {msg && <div className="lr-message">{msg}</div>}
            {preview ? (
              <img
                className="lr-still"
                src={publicUrl("sets/live/4k/" + key + ".webp")}
                alt={info.title}
              />
            ) : (
              <div className="lr-controls">
                {info.marks?.map(([name, v]) => (
                  <button
                    key={name}
                    disabled={!!msg}
                    onClick={() => engine.current?.focus(name, v)}
                  >
                    {name}
                  </button>
                ))}
                {action && (
                  <button
                    className="lr-primary"
                    disabled={!!msg}
                    onClick={() => {
                      engine.current?.toggle(!alt);
                      toggle(!alt);
                    }}
                  >
                    {action[alt ? 1 : 0]}
                  </button>
                )}
              </div>
            )}
          </div>
          <footer>
            <button aria-label="Предыдущая" onClick={() => next(-1)}>
              ←
            </button>
            <div>
              <small>
                {index + 1} / {scenes.length}　{" "}
                {preview
                  ? "Превью"
                  : city && !isRiver(info.key) && !alt
                    ? "3D"
                    : "360°"}{" "}
              </small>
              <span>
                {preview ? "Для 360° нужен WebGL 2" : "Потяните для поворота"}
              </span>
            </div>
            {!city && !isLive(key) && (
              <button disabled={!!msg} onClick={() => onWalk(key)}>
                Войти ›
              </button>
            )}
            <button aria-label="Следующая" onClick={() => next(1)}>
              →
            </button>
          </footer>
        </div>
      )}
    </div>
  );
}
