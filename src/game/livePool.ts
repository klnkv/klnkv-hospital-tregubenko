import * as T from "three";
import { kit, type Point } from "./setKit";
import {
  glow,
  rig,
  pipe,
  seeded,
  type LiveView,
  type StageKit,
} from "./liveStageKit";

export const poolView: LiveView = {
  eye: [0, 1.58, 5.88],
  aim: [0, 3.16, -4.6],
  marks: [
    ["Пульт", [0, 1, 4.04]],
    ["Чаша", [-4.6, 1.2, -5.7]],
    ["Купол", [0, 11, -5.1]],
  ],
};
const rim = 2.34,
  spring = 6.25,
  rx = 10.8,
  rz = 17.75;
const tau = Math.PI * 2;
// A single instanced steel lattice following the elliptical glass envelope.
function dome(k: StageKit) {
  const V = T.Vector3;
  const at = (i: number, j: number) =>
    new V(
      rx * Math.cos((i * tau) / 48) * Math.cos(j * 0.151),
      spring + 6.45 * Math.sin(j * 0.151),
      rz * Math.sin((i * tau) / 48) * Math.cos(j * 0.151),
    );
  const members: T.Matrix4[] = [];
  const span = (a: T.Vector3, b: T.Vector3, r: number) => {
    const dir = b.clone().sub(a);
    const q = new T.Quaternion().setFromUnitVectors(
      new V(0, 1, 0),
      dir.clone().normalize(),
    );
    members.push(
      new T.Matrix4().compose(
        a.clone().lerp(b, 0.5),
        q,
        new V(r, dir.length() + 0.028, r),
      ),
    );
  };
  const pane: number[] = [],
    colors: number[] = [],
    edges: number[] = [],
    rng = seeded(534);
  function glass(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) {
    const seed = [rng(), 0.42 + 0.58 * rng(), 0.26 + 0.74 * rng()];
    edges.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    for (const v of [a, b, c, a, c, d]) {
      pane.push(...v.toArray());
      colors.push(...seed);
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = at(i, 0),
      b = at(i + 1, 0);
    const low = a.clone().setY(rim),
      lowB = b.clone().setY(rim);
    glass(low, lowB, b, a);
    span(low, a, 0.053);
    for (const y of [rim + 0.04, rim + 1.18, spring - 0.13, spring])
      span(a.clone().setY(y), b.clone().setY(y), 0.042);
    for (let j = 0; j < 10; j++) {
      const p = at(i, j),
        q = at(i + 1, j),
        s = at(i, j + 1),
        t = at(i + 1, j + 1);
      glass(p, q, t, s);
      span(p, q, 0.028);
      span(p, s, i % 4 === 0 ? 0.067 : 0.033);
      if (i % 4 === 0) {
        const u = p.clone().add(new V(0, -0.42, 0)),
          v = s.clone().add(new V(0, -0.42, 0));
        span(u, v, 0.042);
        span(j % 2 ? p : u, j % 2 ? v : s, 0.024);
        span(p, u, 0.018);
        if (j === 0)
          span(low.clone().multiply(new V(0.958, 1, 0.958)), u, 0.081);
      }
    }
    span(at(i, 10), at(i + 1, 10), 0.072);
    glass(at(i, 10), at(i + 1, 10), new V(0, 12.7, 0), new V(0, 12.7, 0));
  }
  const m = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 8),
    new T.MeshStandardMaterial({
      color: 0x384553,
      metalness: 0.55,
      roughness: 0.39,
    }),
    members.length,
  );
  members.forEach((matrix, i) => m.setMatrixAt(i, matrix));
  m.castShadow = true;
  k.root.add(m);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pane, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(edges, 2));
  geo.computeVertexNormals();
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  k.root.add(
    Object.assign(
      new T.Mesh(
        geo,
        new T.MeshStandardMaterial({
          roughness: 0.18,
          metalness: 0.22,
          transparent: true,
          vertexColors: true,
          opacity: 0.16,
          side: T.DoubleSide,
          depthWrite: false,
          forceSinglePass: true,
          toneMapped: false,
        }),
      ),
      { name: "L09 • glass" },
    ),
  );
}
function skyline(k: StageKit) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext("2d")!,
    rnd = seeded(421);
  const g = c.createLinearGradient(0, 150, 0, 527);
  g.addColorStop(0, "#063563");
  g.addColorStop(0.52, "#285c90");
  g.addColorStop(0.8, "#597aa3");
  g.addColorStop(0.95, "#d19893");
  g.addColorStop(1, "#435278");
  c.fillStyle = g;
  c.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 2650; i++) {
    const x = rnd() * 2048,
      y = 85 + rnd() * 395;
    c.fillStyle = "rgba(215,172,189," + rnd() * 0.025 + ")";
    c.beginPath();
    c.ellipse(x, y, 6 + rnd() * 76, rnd() * 4, 0, 0, tau);
    c.fill();
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 0; x < 2048;) {
      const w = 8 + Math.floor(rnd() * 34),
        y = 483 + layer * 10 - Math.floor(rnd() ** 3 * 50);
      c.fillStyle = ["#545d77", "#29334b", "#162134"][layer];
      c.fillRect(x, y, w, 603 - y);
      c.fillRect(x + 3, y - 3, w / 3, 4);
      for (let a = x + 2; a < x + w - 2; a += 4)
        for (let b = y + 3; b < 520; b += 4)
          if (rnd() < 0.179) {
            c.fillStyle = rnd() < 0.6 ? "#ebbc8d" : "#87aacc";
            c.fillRect(a, b, 1.48, 1.27);
          }
      x += w;
    }
  }
  // Large-scale cloud structure, seeded in the panorama so it stays fixed when panning.
  const cloud = document.createElement("canvas");
  c.save();
  for (const n of [28, 56, 112, 224, 448]) {
    cloud.width = n;
    cloud.height = n / 2;
    const q = cloud.getContext("2d")!;
    const field = q.createImageData(n, n / 2);
    for (let i = 0; i < field.data.length; i += 4) {
      const l = rnd() ** 2;
      field.data.set([l * 218, l * 219, 70 + l * 175, 255], i);
    }
    q.putImageData(field, 0, 0);
    c.globalAlpha = 0.085 / (1 + n / 220);
    c.drawImage(cloud, 0, 0, 2048, 500);
  }
  c.restore();
  // Atmospheric diffusion affects only the exterior, never the controller or structure.
  const matte = document.createElement("canvas");
  matte.width = canvas.width;
  matte.height = canvas.height;
  const skyCtx = matte.getContext("2d")!;
  skyCtx.filter = "blur(0.35px)";
  skyCtx.drawImage(canvas, 0, 0);
  const map = new T.CanvasTexture(matte);
  map.colorSpace = T.SRGBColorSpace;
  const sky = new T.Mesh(
    new T.SphereGeometry(115, 64, 48),
    new T.MeshBasicMaterial({ map, side: T.BackSide, toneMapped: false }),
  );
  k.root.add(sky);
}
function ladder(k: StageKit, x: number, z: number) {
  const s = Math.sign(x);
  for (const a of [z - 0.28, z + 0.28]) {
    pipe(
      k,
      [
        [x - s * 0.22, 0.29, a],
        [x - s * 0.22, rim - 0.21, a],
        [x - s * 0.22, rim + 0.48, a],
        [x - s * 0.14, rim + 0.72, a],
        [x + s * 0.07, rim + 0.79, a],
        [x + s * 0.26, rim + 0.71, a],
        [x + s * 0.32, rim + 0.52, a],
        [x + s * 0.32, rim, a],
      ],
      0.032,
      0xd1dde2,
      0.83,
    );
    k.tube("shine", 0x919aa0, x + s * 0.32, rim + 0.01, a, 0.084, 0.03);
  }
  for (let j = 0; j < 7; j++)
    k.box(
      "shine",
      0x9eacaf,
      x - s * 0.22,
      0.42 + j * 0.285,
      z,
      0.124,
      0.044,
      0.56,
    );
}
export function livePool() {
  const k = kit(),
    { box, light } = k;
  skyline(k);
  dome(k);
  // 25 m basin. Individual lane ends, overflow channels and starting blocks.
  box("tile", 0xb4d3d9, 0, -0.065, 0, 12.5, 0.13, 25);
  for (let j = -24; j <= 24; j++)
    box("enamel", 0x728a96, j * 0.25, 0.001, 0, 0.008, 0.002, 25);
  for (let j = -49; j <= 49; j++)
    box("enamel", 0x728a96, 0, 0.001, j * 0.25, 12.5, 0.002, 0.008);
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.5;
    box("enamel", 0x0b2740, x, 0.003, 0, 0.231, 0.005, 21);
    for (const s of [-1, 1])
      box("enamel", 0x0b2740, x, 0.004, s * 10.5, 1.18, 0.006, 0.24);
  }
  for (const s of [-1, 1]) {
    box("tile", 0x9dbcc7, s * 6.35, rim / 2, 0, 0.2, rim, 25.2);
    box("tile", 0xb3c7cc, 0, rim / 2, s * 12.6, 12.5, rim, 0.2);
    box("tile", 0x75898f, s * 9.3, rim - 0.12, 0, 5.91, 0.24, 25.1);
    box("tile", 0x75898f, 0, rim - 0.12, s * 15.8, 24.51, 0.24, 6.6);
    box("enamel", 0xcadadc, s * 6.25, rim, 0, 0.26, 0.103, 25.3);
    box("enamel", 0xcadadc, 0, rim, s * 12.51, 12.33, 0.103, 0.26);
    box("iron", 0x283741, s * 6.54, rim, 0, 0.21, 0.025, 24.9);
    box("iron", 0x28404d, s * 6.237, rim - 0.28, 0, 0.03, 0.13, 25);
    for (let j = -24; j <= 24; j++)
      box("enamel", 0x6b8289, s * 6.241, rim / 2, j * 0.5, 0.018, rim, 0.011);
    for (let j = 1; j < 9; j++) {
      box("enamel", 0x6b8289, s * 6.241, j * 0.25, 0, 0.018, 0.008, 25);
      box("enamel", 0x6b8289, 0, j * 0.25, s * 12.498, 12.5, 0.008, 0.013);
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 2.5;
      box("enamel", 0x142e40, x, 1.1, s * 12.48, 0.195, 2.2, 0.026);
      box("enamel", 0x142e40, x, 1.64, s * 12.47, 0.84, 0.17, 0.03);
      if (!i && s < 0) continue;
      box("iron", 0xb2bfc2, x, rim + 0.27, s * 12.88, 0.32, 0.56, 0.44);
      box(
        "enamel",
        0xbccbd0,
        x,
        rim + 0.59,
        s * 12.78,
        0.68,
        0.104,
        0.71,
        0,
        0,
        -s * 0.09,
      );
      box(
        "iron",
        0x244054,
        x,
        rim + 0.647,
        s * 12.78,
        0.66,
        0.016,
        0.686,
        0,
        0,
        -s * 0.09,
      );
    }
    for (let i = -2; i <= 2; i++) {
      const z = i * 4.56;
      box("iron", 0x2c3c46, s * 6.215, 1.74, z, 0.04, 0.145, 0.86);
      box("lamp", 0xc4f6ff, s * 6.184, 1.74, z, 0.022, 0.058, 0.787);
      const power = 0.92 + 0.08 * Math.sin(i * 3.1 + s * 2.3 + 0.4);
      for (const [width, height, alpha] of [
        [2.25, 1.53, 0.59],
        [1.94, 0.4, 0.98],
      ]) {
        const soft = glow(
          k,
          [s * 6.11, 1.74, z],
          width,
          height,
          "#c1efff",
          alpha * power,
        );
        soft.rotation.y = Math.PI / 2;
      }
    }
    for (const z of [-8.4, 1.12, 9.24]) ladder(k, s * 6.25, z);
  }
  // The reflected image of this opening is evaluated separately on each material.
  for (const s of [-1, 1])
    box("iron", 0x101319, s * 1.76, 5.17, -13.49, 2.92, 5.67, 0.23);
  box("lamp", 0xff5443, 0, 5.17, -13.574, 0.64, 5.66, 0.028);
  glow(k, [0, 5.15, -13.32], 2.48, 9.1, "#ff0613", 0.94);
  glow(k, [0, 5.17, -13.38], 0.86, 9.55, "#ff8470", 0.86);
  glow(k, [0, 5.19, -13.26], 8.6, 8.2, "#ff0510", 0.31, true);
  glow(k, [0, 1.13, -12.42], 5.4, 4.45, "#ff0918", 0.24);
  const sun = new T.DirectionalLight(0xaacbff, 0.48);
  sun.position.set(-6, 12, 2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    near: 0.1,
    far: 54,
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
  });
  sun.position.multiplyScalar(2);
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 2.7;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.02;
  k.root.add(sun);
  light(0, 3.2, -11.82, 10, 9).color.setHex(0xff0921);
  for (const s of [-1, 1]) {
    light(5.86 * s, 1.72, 0.28, 3.2, 7.8).color.setHex(0x55cdff);
    light(5.86 * s, 1.72, -8.56, 3.5, 7.8).color.setHex(0x4bbcff);
  }
  light(-0.65, 1.88, 4.78, 1.55, 3.4).color.setHex(0x93cbff);
  light(0, 1.56, 3, 1.3, 4).color.setHex(0xff1629);
  rig(k, 4.04);
  for (const x of [-0.265, 0.265]) {
    const pin = glow(k, [x, 1.01, 4.16], 0.106, 0.089, "#93ddff", 0.82);
    pin.rotation.x = -0.42;
  }
  return k.finish();
}
