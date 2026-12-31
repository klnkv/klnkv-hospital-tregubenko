import { citySetKey, modelStage, modelStageLabel } from "@/game/cityCoverage";
import {liveSites} from "@/game/liveSites";
import { liveLabel, matchLive } from "@/game/liveLocations";
import { ChevronDown, ChevronUp, List, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DISTRICT_LABEL,
  KIND_COLOR,
  KIND_LABEL,
  TOWN,
  TOWN_MAP_H,
  TOWN_MAP_W,
  locById,
  passagesForTown,
  type DistrictId,
  type TownLocation,
} from "@/game/town";
import { usePanZoom } from "@/components/usePanZoom";
import { TOWN_LAYER_VIS, TOWN_LAYER_ITEMS, TownDrawnMap } from "@/components/TownDrawnMap";
import { MapControls, useLayerVis } from "@/components/LayerStrip";

type Props = {
  onSet:(key:string)=>void;
  focusId?: number | null;
  fromTitle?: boolean;
  onClose: () => void;
  onEnterHospital: () => void;
  onOpenPassage: (roomId: string) => void;
};

const indexedCount = TOWN.filter(({ id }) => citySetKey(id) !== undefined).length;

const DISTRICTS: Array<DistrictId | "ALL"> = [
  "ALL",
  "center",
  "west",
  "east",
  "north",
  "south",
  "prom",
  "old",
  "wild",
];

function pinFg(kind: TownLocation["kind"]): string {
  return kind === "nature" || kind === "hidden" || kind === "water" ? "#e6e2d6" : "#0b0c0a";
}

export function TownAtlas({
  onSet,
  focusId,
  fromTitle,
  onClose,
  onEnterHospital,
  onOpenPassage,
}: Props) {
  const tapRef = useRef<(x: number, y: number) => void>(() => {});
  const map = usePanZoom({
    contentW: TOWN_MAP_W,
    contentH: TOWN_MAP_H,
    minZoom: 0.85,
    maxZoom: 16,
    initialZoom: 1.2,
    onTap: (x, y) => tapRef.current(x, y),
  });
  const [sel, setSel] = useState<number>(focusId ?? 1);
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState<DistrictId | "ALL">("ALL");
  const [listOpen, setListOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const vis = useLayerVis("h6-layers-town", TOWN_LAYER_VIS);
  const layers = vis.layers;

  const loc = locById(sel) ?? TOWN[0]!;
  const passages = passagesForTown(loc.id);

  const matches=matchLive(query);
  const qLive=query.trim().toLowerCase().replaceAll("ё","е");
  const live=liveSites.filter(s=>(district==="ALL" || s.town.district===district) && (matches.some(m=>m.key===s.key) || [s.town.name,s.building,s.level,s.access].join(" ").toLowerCase().replaceAll("ё","е").includes(qLive)));
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOWN.filter((l) => {
      if (district !== "ALL" && l.district !== district) return false;
      if (!q) return true;
      return (
        String(l.id).includes(q) ||
        l.name.toLowerCase().includes(q) ||
        DISTRICT_LABEL[l.district].toLowerCase().includes(q)
      );
    });
  }, [query, district]);

  function centerOn(id: number, z?: number) {
    const l = locById(id);
    if (!l) return;
    setSel(id);
    map.centerNorm(l.x, l.y, z ?? Math.max(map.zoom, 2));
  }

  const showHidden = layers.hidden.on && layers.hidden.opacity > 0;
  const sites = layers.sites.on && layers.sites.opacity > 0
    ? TOWN.filter(l => showHidden || !l.hidden) : [];
  tapRef.current = (x, y) => {
    const sc = map.scale;
    let best: { id: number; x: number; y: number } | null = null;
    let bestD = 28;
    for (const l of sites) {
      const pts = [{ x: l.x, y: l.y }, ...(l.sites ?? [])];
      for (const pt of pts) {
        const px = map.pan.x + pt.x * TOWN_MAP_W * sc;
        const py = map.pan.y + pt.y * TOWN_MAP_H * sc;
        const d = Math.hypot(px - x, py - y);
        if (d < bestD) {
          bestD = d;
          best = { id: l.id, x: pt.x, y: pt.y };
        }
      }
    }
    if (best) {
      setSel(best.id);
      // Tapping the selected marker again separates closely spaced neighbours.
      const zoom = best.id === sel ? Math.min(map.maxZoom, map.zoom * 1.6) : map.zoom;
      map.centerNorm(best.x, best.y, Math.max(zoom, 2));
    }
  };

  useEffect(() => {
    if (ready || map.view.w < 40) return;
    const id = focusId ?? 1;
    const l = locById(id);
    if (l) map.centerNorm(l.x, l.y, focusId ? (focusId===19 ? Math.min(16,Math.min(map.view.w/148,map.view.h/134)/map.scale) : 2.15) : 1.2);
    setSel(id);
    setReady(true);
  }, [map.view.w, map.view.h, ready, focusId, map]);

  useEffect(() => {
    if (focusId && ready) setSel(focusId);
  }, [focusId, ready]);

  return (
    <div className="map-sheet town-sheet" role="dialog" aria-label="Карта города">
      <header className="map-header">
        <h2>Карта города
          <small className="block text-[11px] text-muted" title="Городские входы в 3D, включая эскизы. Live учитывается отдельно.">
            3D · {indexedCount}/{TOWN.length}
          </small>
        </h2>
        <a className="map-key" href={"/live/?atlas=city&site="+loc.id}>Атлас</a>
        <button type="button" className="map-key list-key"
          aria-expanded={listOpen} aria-controls="town-list" onClick={() => setListOpen(v => !v)}>
          <List size={18} aria-hidden />{listOpen ? "К карте" : "Объекты"}
        </button>
        <button type="button" className="map-key close-map" aria-label="Закрыть" onClick={onClose}>
          <X size={21} aria-hidden />
        </button>
      </header>

      <div className="town-body">
        <aside id="town-list" className={"town-list" + (listOpen ? " is-open" : "")}>
          <div className="flex gap-2 border-b border-border px-3 py-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search" aria-label="Поиск локации" placeholder="Поиск локации"
              className="h-10 flex-1 rounded-md border border-border bg-bg px-3 text-sm text-fg outline-none"
            />
          </div>
          <a href="/live/?atlas=section" className="block px-3 py-2 text-sm text-accent">↓ Львівська брама · Разрез и 3D →</a>
          <div className="flex gap-1 overflow-x-auto px-3 py-2">
            {DISTRICTS.map((d) => (
              <button
                key={d}
                aria-pressed={district === d}
                onClick={() => setDistrict(d)}
                className={
                  "h-10 shrink-0 rounded-sm px-2.5 text-xs " +
                  (district === d ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted")
                }
              >
                {d === "ALL" ? "Все" : DISTRICT_LABEL[d]}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            {!filtered.length && !live.length && (
              <button className="map-key" onClick={() => { setQuery(""); setDistrict("ALL"); }}>
                Ничего не найдено · Сбросить поиск
              </button>
            )}
            {filtered.map((l) => (
              <LocationRow
                key={l.id}
                loc={l}
                active={l.id === sel}
                onPick={() => {
                  centerOn(l.id, Math.max(map.zoom, 2.05));
                  setListOpen(false);
                }}
              />
            ))}
            {live.length > 0 && (
              <section className="mb-2 border-b border-border pb-2">
                <h3 className="px-2 py-2 text-xs font-semibold tracking-wider text-accent">BOILER ROOM LIVE · 360°</h3>
                {live.map(({ key, title, level,building }) => (
                  <button key={key} data-live={key} className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-surface-2"
                    onClick={() => { setListOpen(false); onSet(key); }}>
                    <span className="text-xs text-muted">{liveLabel(key)}</span>
                    <span>{title}<span className="block text-xs text-muted">{building} · {level}</span></span>
                  </button>
                ))}
              </section>
            )}
          </div>
        </aside>

        <div className="town-workspace">
          <div className="map-frame">
            <div
              ref={map.ref}
              className="absolute inset-0 cursor-grab touch-none overflow-hidden overscroll-none active:cursor-grabbing"
              onPointerDown={map.onPointerDown}
              onPointerMove={map.onPointerMove}
              onPointerUp={map.onPointerUp}
              onPointerCancel={map.onPointerCancel}
            >
              <div
                className="absolute left-0 top-0 origin-top-left touch-none"
                style={{left:map.pan.x,top:map.pan.y,width:map.scale*TOWN_MAP_W,height:map.scale*TOWN_MAP_H}}
              >
                <TownDrawnMap layers={layers} />
                {layers.links.on && (
                  <svg
                    className="pointer-events-none absolute inset-0"
                    viewBox={`0 0 ${TOWN_MAP_W} ${TOWN_MAP_H}`}
                    opacity={layers.links.opacity}
                    preserveAspectRatio="none"
                  >
                    {loc.links.map((id) => {
                      const o = locById(id);
                      if (!o || (!showHidden && (loc.hidden || o.hidden))) return null;
                      return (
                        <line
                          key={id}
                          x1={loc.x * TOWN_MAP_W}
                          y1={loc.y * TOWN_MAP_H}
                          x2={o.x * TOWN_MAP_W}
                          y2={o.y * TOWN_MAP_H}
                          stroke="rgba(154,170,144,0.55)"
                          strokeWidth={2}
                          strokeDasharray={loc.hidden || o.hidden ? "6 5" : "0"}
                        />
                      );
                    })}
                  </svg>
                )}
              </div>
              {layers.sites.on && (
                <div className="town-pins pointer-events-none absolute inset-0 touch-none" style={{ opacity: layers.sites.opacity }}>
                  {sites.flatMap((l) => {
                    const pts = [
                      { x: l.x, y: l.y, primary: true },
                      ...(l.sites ?? []).map((site) => ({ ...site, primary: false })),
                    ];
                    return pts.map((pt, i) => {
                      const left = map.pan.x + pt.x * TOWN_MAP_W * map.scale;
                      const top = map.pan.y + pt.y * TOWN_MAP_H * map.scale;
                      return (
                        <Pin
                          key={`${l.id}-${i}`}
                          loc={l}
                          left={left}
                          top={top}
                          opacity={l.hidden ? layers.hidden.opacity : 1}
                          primary={pt.primary}
                          active={l.id === sel}
                        />
                      );
                    });
                  })}
                </div>
              )}
            </div>
            <MapControls map={map} items={TOWN_LAYER_ITEMS} vis={vis} />
          </div>

          <Dossier onSet={onSet}
            key={loc.id}
            loc={loc}
            passages={passages}
            fromTitle={fromTitle}
            onEnterHospital={onEnterHospital}
            onOpenPassage={onOpenPassage}
            onLink={(id) => centerOn(id, Math.max(map.zoom, 2.05))}
          />
        </div>
      </div>
    </div>
  );
}

function LocationRow({
  loc,
  active,
  onPick,
}: {
  loc: TownLocation;
  active: boolean;
  onPick: () => void;
}) {
  return (
    <button
      aria-current={active ? "location" : undefined}
      onClick={onPick}
      className={
        "flex w-full items-center gap-3 rounded-md px-3 py-2 text-left " +
        (active ? "bg-surface-2" : "hover:bg-surface-2")
      }
    >
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-medium"
        style={{ background: KIND_COLOR[loc.kind], color: pinFg(loc.kind) }}
      >
        {loc.id}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{loc.name}</span>
        <span className="block truncate text-[11px] text-subtle">
          {DISTRICT_LABEL[loc.district]}
          {loc.hidden ? " · скрыто" : ""}
          {" · " + modelStageLabel(loc.id)}
        </span>
      </span>
    </button>
  );
}

function Pin({
  loc,
  left,
  top,
  primary,
  opacity,
  active,
}: {
  loc: TownLocation;
  left: number;
  top: number;
  primary: boolean;
  opacity: number;
  active: boolean;
}) {
  const stage = modelStage(loc.id);
  const code=primary?liveSites.find(s=>s.townId===loc.id)?.code:undefined;
  return (
    <div
      data-active={active || undefined}
      title={`${loc.id}. ${loc.name} · ${modelStageLabel(loc.id)}`}
      className="absolute z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
      style={{ left, top, opacity, zIndex: active ? 12 : primary ? 10 : 9 }}
    >
      <span
        className={
          "flex items-center justify-center rounded-full border text-[11px] font-medium " +
          (active ? "h-8 w-8 border-fg bg-fg text-accent-fg" : "h-7 w-7")
        }
        style={
          active
            ? undefined
            : {
                background: loc.hidden ? "#141613" : "#e6e2d6",
                color: loc.hidden ? "#e6e2d6" : "#0b0c0a",
                borderColor: KIND_COLOR[loc.kind],
                boxShadow: stage === "blockout" ? "0 0 0 2px #d4a554"
                  : stage === "existing" ? "0 0 0 2px #76ad94" : undefined,
                opacity: primary ? 1 : 0.72,
              }
        }
      >
        {loc.id}
      </span>
      {code&&<small className="town-live-key">{code}</small>}
    </div>
  );
}

function Dossier({
  onSet,
  loc,
  passages,
  fromTitle,
  onEnterHospital,
  onOpenPassage,
  onLink,
}: {
  loc: TownLocation;
  onSet:(key:string)=>void;
  passages: ReturnType<typeof passagesForTown>;
  fromTitle?: boolean;
  onEnterHospital: () => void;
  onOpenPassage: (roomId: string) => void;
  onLink: (id: number) => void;
}) {
  const setKey = citySetKey(loc.id);
  const scene=liveSites.find(s=>s.townId===loc.id);
  const [expanded, setExpanded] = useState(false);
  const Arrow = expanded ? ChevronDown : ChevronUp;
  return (
    <section className={"town-card" + (expanded ? " is-expanded" : "")}>
      <div className="town-card-bar">
        <span className="site-number" style={{ background: KIND_COLOR[loc.kind], color: pinFg(loc.kind) }}>
          {loc.id}
        </span>
        <div className="site-title" aria-live="polite">
          <h3>{loc.name}</h3>
          <p>{DISTRICT_LABEL[loc.district]} · {KIND_LABEL[loc.kind]}</p>
        </div>
        <button type="button" className="map-key details-key" aria-expanded={expanded}
          aria-controls="site-info" onClick={() => setExpanded(v => !v)}>
          {expanded ? "Свернуть" : "Подробнее"}<Arrow size={17} aria-hidden />
        </button>
      </div>
      {scene && <button className="town-live" data-site={scene.code} onClick={()=>onSet(scene.key)}>
        <strong>{scene.code} · {scene.title} ↗</strong>
        <span>{scene.building} · {scene.level} · {scene.access}</span>
       </button>}
      <div className="site-actions">
        {setKey !== undefined && (
          <button className="h-10 rounded-md border border-accent px-3 text-sm text-accent"
            onClick={() => onSet(setKey)}>
            {loc.id === 1 ? "Декорации" : modelStage(loc.id) === "blockout" ? "Открыть 3D · эскиз" : "Открыть 3D"}
          </button>
        )}
        {loc.id === 1 && (
          <button className="map-key return-key" onClick={onEnterHospital}>
            {fromTitle ? "Войти с юга" : "Вернуться в корпус"}
          </button>
        )}
      </div>
      <div id="site-info">
        <p className="text-xs text-accent">Серии {loc.episodes} · {modelStageLabel(loc.id)}</p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-fg/90">{loc.blurb}</p>
        <p className="mt-2 max-w-3xl text-xs leading-relaxed text-muted">{loc.note}</p>
        {loc.links.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {loc.links.map((id) => {
              const o = locById(id);
              if (!o) return null;
              return (
                <button
                  key={id}
                  onClick={() => onLink(id)}
                  className="h-10 rounded-sm bg-surface-2 px-2.5 text-xs text-fg"
                >
                  {id}. {o.name}
                </button>
              );
            })}
          </div>
        )}
        {passages.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {passages.map((p, i) =>
              p.roomId ? (
                <button
                  key={p.roomId + i}
                  onClick={() => onOpenPassage(p.roomId!)}
                  className="h-10 rounded-sm border border-border px-3 text-xs text-accent"
                >
                  Переход · {p.door}
                </button>
              ) : (
                <span
                  key={i}
                  className="flex h-10 items-center rounded-sm border border-border px-3 text-xs text-muted"
                >
                  {p.door}
                </span>
              ),
            )}
          </div>
        )}
      </div>
    </section>
  );
}
