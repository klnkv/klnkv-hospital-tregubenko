import { places, placeAt, rampHeight, type Place } from "./storyPlaces";
import type { FloorId } from "./types";
import type { viewSet } from "./setView";

// Keep the existing WebGL1 controls and movement. Allocate the detailed renderer
// only when a player crosses a set boundary. Input stays with the game canvas.
export function mobilePlaces(canvas: HTMLCanvasElement) {
  let current: Place | undefined,
    generation = 0,
    stage: HTMLDivElement | undefined;
  let view: ReturnType<typeof viewSet> | undefined;
  function clear() {
    generation++;
    current = undefined;
    view?.dispose();
    view = undefined;
    stage?.remove();
    stage = undefined;
  }
  async function mount(key: Place, serial: number) {
    const [{ viewSet }, { scenes }] = await Promise.all([
      import("./setView"),
      import("./setScenes"),
    ]);
    if (generation !== serial) return;
    const el = document.createElement("div");
    stage = el;
    el.style.cssText =
      "position:absolute;inset:0;pointer-events:none;visibility:hidden;background:#1f2224;filter:grayscale(1)";
    canvas.after(el);
    const v = viewSet(
      el,
      scenes.find((s) => s.key === key)!,
    );
    view = v;
    await v.ready;
    if (generation === serial) el.style.visibility = "visible";
  }
  function draw(
    floor: FloorId,
    x: number,
    y: number,
    h: number,
    yaw: number,
    pitch: number,
  ) {
    const key = placeAt(floor, x, y);
    if (key !== current) {
      clear();
      current = key;
      const ticket = generation;
      if (key)
        void mount(key, ticket).catch((err) => {
          if (ticket !== generation) return;
          view?.dispose();
          view = undefined;
          stage?.remove();
          console.warn("Set loading failed", err);
        });
    }
    if (!key || !view || stage?.style.visibility !== "visible") return false;
    const p = places[key];
    view.walk(
      x - p.x,
      h + (key === "service" ? rampHeight(x, y) - 0.375 : 0),
      p.y - y,
      yaw,
      pitch,
    );
    return true;
  }
  return { clear, draw };
}
