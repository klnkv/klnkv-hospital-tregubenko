import * as T from "three";
import type { Point, kit } from "./setKit";
import { djDesk } from "./liveGear";
export type StageKit = ReturnType<typeof kit>;
export type LiveView = { eye: Point; aim: Point; marks: [string, Point][] };
export function seeded(seed = 207) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export function panel(
  k: StageKit,
  p: Point,
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, n: number) => void,
  add = false,
  n = 512,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  draw(canvas.getContext("2d")!, n);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
      side: T.DoubleSide,
      toneMapped: false,
      forceSinglePass: true,
    }),
  );
  plane.position.set(...p);
  k.root.add(plane);
  return plane;
}
// Light diffusers stay in world space when the camera turns.
export function glow(
  k: StageKit,
  p: Point,
  w: number,
  h: number,
  color: string,
  strength = 0.65,
  haze = false,
) {
  const obj = panel(
    k,
    p,
    w,
    h,
    (c, n) => {
      const a = n / 2;
      const g = c.createRadialGradient(a, a, 0, a, a, a);
      g.addColorStop(0, color);
      g.addColorStop(0.22, color + "b0");
      g.addColorStop(0.55, color + "45");
      g.addColorStop(1, color + "00");
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
      if (!haze) return;
      const rng = seeded(10091 + Math.floor(Math.abs(p[0] * 221 + p[2] * 189)));
      const mask = document.createElement("canvas");
      mask.width = mask.height = n;
      const ctx = mask.getContext("2d")!;
      ctx.globalAlpha = 0.35;
      for (let j = 0; j < 6; j++) {
        const s = 2 ** (j + 2);
        const noise = document.createElement("canvas");
        noise.width = noise.height = s;
        const q = noise.getContext("2d")!;
        for (let x = 0; x < s; x++)
          for (let y = 0; y < s; y++) {
            q.fillStyle = "rgba(255,255,255," + rng() + ")";
            q.fillRect(x, y, 1, 1);
          }
        ctx.drawImage(noise, 0, 0, n, n);
      }
      const m = ctx.getImageData(0, 0, n, n);
      for (let i = 3; i < m.data.length; i += 4)
        m.data[i] = (m.data[i] - 144) * 3.6;
      ctx.putImageData(m, 0, 0);
      c.globalCompositeOperation = "destination-in";
      c.drawImage(mask, 0, 0);
    },
    true,
    haze ? 512 : 128,
  );
  obj.material.opacity = strength;
  return obj;
}
export function pipe(
  k: StageKit,
  points: Point[],
  r: number,
  color: number,
  metalness = 0.35,
) {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
  const m = new T.Mesh(
    new T.TubeGeometry(path, points.length * 6, r, 10, false),
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.28 }),
  );
  k.root.add(m);
  return m;
}
export function rig(k: StageKit, z: number, four = false) {
  const { box, tube } = k;
  const size = four ? 2.26 : 1.28;
  box("iron", 0x15151c, 0, 0.902, z, size, 0.076, 0.648);
  box("cloth", 0x101016, 0, 0.43, z, size - 0.085, 0.86, 0.572);
  box("iron", 0x6e7378, 0, 0.881, z, size + 0.002, 0.012, 0.652);
  for (const x of [-1, 1]) {
    box(
      "iron",
      0x3e434e,
      x * (size / 2 - 0.041),
      0.43,
      z + 0.289,
      0.018,
      0.86,
      0.014,
    );
    for (const y of [0.05, 0.81])
      box(
        "iron",
        0x79757a,
        x * (size / 2 - 0.041),
        y,
        z + 0.29,
        0.066,
        0.053,
        0.018,
      );
    if (four) djDesk(k, x * 0.523, 0.94, z, false);
    pipe(
      k,
      [
        [x * 0.33, 0.98, z - 0.238],
        [x * 0.38, 0.966, z - 0.305],
        [x * 0.59, 0.96, z - 0.33],
        [x * (size / 2 + 0.01), 0.87, z - 0.22],
        [x * (size / 2 + 0.033), 0.36, z + 0.04],
        [x * (size / 2 + 0.18), 0.01, z + 0.16],
        [x * (size / 2 + 0.48), 0.008, z - 0.54],
      ],
      0.006,
      0x111216,
      0,
    );
    for (const dx of four ? [-0.523, 0.523] : [0]) {
      const px = x * 0.342 + dx;
      tube("lamp", 0x8fa2b5, px, 1.044, z - 0.046, 0.114, 0.002);
      tube("iron", 0x13141c, px, 1.045, z - 0.046, 0.111, 0.003);
      tube("iron", 0x353538, px, 1.047, z - 0.046, 0.05, 0.003);
    }
  }
  if (!four) djDesk(k, 0, 0.94, z, false);
  const shadow = glow(k, [0, 0.009, z], size * 1.9, 1.9, "#000000", 1);
  shadow.material.blending = T.NormalBlending;
  shadow.rotation.x = -Math.PI / 2;
}
