import {
  loadStudio,
  studioRenderer,
  setCamera,
  studios,
} from "../src/game/studio";
import * as T from "three";
const r = studioRenderer(document.createElement("canvas"), true);
const cam = new T.PerspectiveCamera(64, 16 / 9, 0.018, 300);
const jobs = studios.map((s) => s.id);
async function render(id: string, width = 3840, quality = id.startsWith("L") ? 0.92 : 0.84) {
  const studio = studios.find((s) => s.id === id)!;
  const model = await loadStudio(studio);
  await new Promise((res) => setTimeout(res, 200));
  const out = document.createElement("canvas");
  out.width = width;
  out.height = (width * 9) / 16;
  r.setSize(width, out.height, false);
  r.shadowMap.needsUpdate = true;
  const ctx = out.getContext("2d", { alpha: false })!;
  if (studio.mono) ctx.filter = "grayscale(1)";
  try {
    return studio.shots.map((shot) => {
      setCamera(cam, shot);
      r.render(model.scene, cam);
      if (r.getContext().isContextLost()) throw Error("Lost WebGL");
      ctx.drawImage(r.domElement, 0, 0);
      return out.toDataURL("image/webp", quality).split(",")[1];
    });
  } finally {
    model.dispose();
  }
}
Object.assign(window, { jobs, render });
