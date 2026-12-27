import { useEffect, useState, useId, useRef } from "react";
import { Eye, EyeOff, Layers, Minus, Plus, Scan, X } from "lucide-react";
import type { usePanZoom } from "./usePanZoom";
import "./mapControls.css";

export type LayerItem<K extends string> = { id: K; label: string };

export type LayerVis = { on: boolean; opacity: number };

export function fullVis<K extends string>(ids: readonly K[]): Record<K, LayerVis> {
  return Object.fromEntries(ids.map((id) => [id, { on: true, opacity: 1 }])) as Record<K, LayerVis>;
}

export function useLayerVis<K extends string>(storageKey: string, fallback: Record<K, LayerVis>) {
  const [layers, setLayers] = useState<Record<K, LayerVis>>(() => readVis(storageKey, fallback));

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(layers));
    } catch {
      /* private mode */
    }
  }, [storageKey, layers]);

  return {
    layers,
    setOn: (id: K, on: boolean) => setLayers((p) => ({ ...p, [id]: { ...p[id]!, on } })),
    setOpacity: (id: K, opacity: number) =>
      setLayers((p) => ({ ...p, [id]: { ...p[id]!, opacity: clamp01(opacity) } })),
    all: (on: boolean) =>
      setLayers((p) => {
        const next = { ...p };
        for (const k of Object.keys(next) as K[]) next[k] = { ...next[k]!, on };
        return next;
      }),
    reset: () => setLayers(fallback),
  };
}

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

function readVis<K extends string>(key: string, fallback: Record<K, LayerVis>): Record<K, LayerVis> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, Partial<LayerVis>>;
    const next = { ...fallback };
    for (const k of Object.keys(fallback) as K[]) {
      const v = parsed[k];
      if (!v) continue;
      next[k] = {
        on: typeof v.on === "boolean" ? v.on : fallback[k]!.on,
        opacity: typeof v.opacity === "number" ? clamp01(v.opacity) : fallback[k]!.opacity,
      };
    }
    return next;
  } catch {
    return fallback;
  }
}

/** Keep controls outside the element that captures pinch, drag and double tap. */
export function MapControls<K extends string>({
  map, items, vis,
}: {
  map: ReturnType<typeof usePanZoom>;
  items: LayerItem<K>[];
  vis: ReturnType<typeof useLayerVis<K>>;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    const esc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [open]);

  return (
    <>
      <div className="map-tools">
        <button type="button" className="map-key layer-key" ref={trigger}
          aria-controls={panel} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Layers size={18} aria-hidden /> Слои
        </button>
        <div className="map-scale" role="group" aria-label="Масштаб">
          <button type="button" className="map-key" aria-label="Отдалить"
            disabled={map.zoom <= map.minZoom} onClick={() => map.bump(1 / 1.25)}>
            <Minus size={20} aria-hidden />
          </button>
          <button type="button" className="map-key fit-key" aria-label="Показать карту целиком"
            title="Показать карту целиком" onClick={() => map.centerNorm(.5, .5, 1)}>
            <Scan size={17} aria-hidden />{map.zoom.toFixed(1)}×
          </button>
          <button type="button" className="map-key" aria-label="Приблизить"
            disabled={map.zoom >= map.maxZoom} onClick={() => map.bump(1.25)}>
            <Plus size={20} aria-hidden />
          </button>
        </div>
      </div>
      {open && (
        <div className="layers-scrim" onClick={e => { if (e.target === e.currentTarget) close(); }}>
          <section id={panel} aria-label="Видимость слоёв" className="layers-panel">
            <div className="layers-bar">
              <strong>Слои</strong>
              <button type="button" className="map-key" onClick={() => vis.all(true)}>Все</button>
              <button type="button" className="map-key" onClick={vis.reset}>Сброс</button>
              <button type="button" className="map-key" aria-label="Закрыть слои" onClick={close}>
                <X size={19} aria-hidden />
              </button>
            </div>
            <ul>
              {items.map(({ id, label }) => {
                const row = vis.layers[id];
                const Icon = row.on ? Eye : EyeOff;
                const opacity = Math.round(row.opacity * 100);
                return (
                  <li key={id}>
                    <button type="button" className="map-key layer-toggle" aria-pressed={row.on}
                      aria-label={label} onClick={() => vis.setOn(id, !row.on)}>
                      <Icon size={18} aria-hidden />{label}
                    </button>
                    <input type="range" min="0" max="100" value={opacity} disabled={!row.on}
                      aria-label={`Прозрачность: ${label}`} aria-valuetext={opacity + "%"}
                      onChange={e => vis.setOpacity(id, e.target.valueAsNumber / 100)} />
                    <span>{opacity}%</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
