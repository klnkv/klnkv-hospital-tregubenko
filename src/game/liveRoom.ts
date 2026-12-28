import * as T from "three";
import { kit, surface, type Point } from "./setKit";
import { djDesk } from "./liveGear";

export const roomView: { eye: Point; aim: Point; marks: [string, Point][] } = {
  eye: [0, 1.43, 1.75],
  aim: [0, 0.54, -0.85],
  marks: [
    ["Пульт", [0, 0.88, 0.84]],
    ["Диван", [0, 0.62, -0.78]],
    ["Часы", [0, 2.04, -2.56]],
  ],
};

// The domed centre and the folds near the top seam catch the two side lights.
function cushion(back: boolean, side: number) {
  const half = new T.Vector3(0.468, back ? 0.231 : 0.098, back ? 0.122 : 0.355);
  const r = 0.082,
    limit = half.clone().addScalar(-r);
  const geo = new T.BoxGeometry(
    2 * half.x,
    2 * half.y,
    2 * half.z,
    40,
    back ? 18 : 8,
    back ? 8 : 24,
  );
  const p = geo.attributes.position,
    v = new T.Vector3(),
    q = new T.Vector3();
  const low = limit.clone().negate();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const u = v.x / half.x,
      w = back ? v.y / half.y : v.z / half.z;
    q.copy(v).clamp(low, limit);
    if (!q.equals(v)) v.sub(q).setLength(r).add(q);
    const puff = 0.024 * (1 - u * u) * (1 - w * w);
    const tuck = Math.exp(-18 * (Math.abs(u) - 0.33) ** 2 - 30 * w * w);
    const seam = Math.sin(u * 47 + side * 3 + w * 1.6) * Math.pow(w, 6) * 0.004;
    if (back) v.z += ((puff - 0.029 * tuck + seam) * v.z) / half.z;
    else v.y += ((puff + seam) * v.y) / half.y;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const fabric = surface("cloth");
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: back ? 0x328671 : 0x2d7963,
      map: fabric,
      bumpMap: fabric,
      bumpScale: 0.001,
      roughness: 0.91,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.rotation.x = back ? -0.16 : -0.04;
  mesh.rotation.z = back ? 0.021 * side : 0;
  mesh.position.set(0.47 * side, back ? 0.676 : 0.336, back ? -1.045 : -0.724);
  return mesh;
}

export function liveRoom(): T.Group {
  const k = kit();
  const { root, box, tube, light } = k;
  const wood = 0xb7824c,
    steel = 0x28262a;
  const panels = [0x9d6547, 0xa36b4c, 0x976046, 0x995f43, 0xaa7554];
  const w = 2.4,
    d = 2.64;
  for (const s of [-1, 1]) {
    box("oak", 0x391f15, 0, 1.39, s * (d + 0.024), 4.9, 2.78, 0.048);
    box("oak", 0x391f15, s * (w + 0.024), 1.39, 0, 0.048, 2.78, 5.28);
    for (let i = 0; i < 22; i++) {
      if (i < 20)
        box(
          "oak",
          panels[i % 5],
          (i - 9.5) * 0.24,
          1.39,
          s * (d - 0.01),
          0.238,
          2.78,
          0.02,
        );
      box(
        "oak",
        panels[(i * 3) % 5],
        s * (w - 0.01),
        1.39,
        (i - 10.5) * 0.24,
        0.02,
        2.78,
        0.238,
      );
    }
    box("oak", 0x4e3427, 0, 0.035, s * (d - 0.04), 4.78, 0.07, 0.04);
    box("oak", 0x4e3427, s * (w - 0.04), 0.035, 0, 0.04, 0.07, 5.2);
  }
  for (const z of [-1.31, -0.22]) {
    box("oak", 0x4b3020, w - 0.075, 1.74, z, 0.16, 1.62, 1.04);
    box("enamel", 0x1e2533, w - 0.16, 1.74, z, 0.015, 1.5, 0.91);
    box("oak", wood, w - 0.19, 0.935, z, 0.38, 0.046, 1.08);
  }
  // Parquet, joints offset between rows.
  box("oak", 0x1a1211, 0, -0.038, 0, 4.8, 0.04, 5.28);
  for (let i = 0; i < 32; i++) {
    for (let j = -1; j < 4; j++) {
      const start = -w + j * 1.2 + (i % 3) * 0.4;
      const a = Math.max(-w, start),
        b = Math.min(w, start + 1.2);
      if (b - a > 0.01)
        box(
          "oak",
          [0x543933, 0x654538, 0x5d4038, 0x664237][(i * 3 + j + 1) % 4],
          (a + b) / 2,
          -0.01,
          (i - 15.5) * 0.165,
          b - a - 0.003,
          0.02,
          0.163,
        );
    }
  }
  box("stucco", 0x595858, 0, 2.81, 0, 4.8, 0.06, 5.28);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 9; j++)
      box(
        "stucco",
        0xc2bcb2,
        (i - 3.5) * 0.6,
        2.77,
        (j - 4) * 0.585,
        0.591,
        0.02,
        0.576,
      );

  // Sofa frame with mortised arms and two pairs of upholstered cushions.
  box("oak", 0x895930, 0, 0.206, -0.78, 1.93, 0.08, 0.755);
  box("cloth", 0x14453d, 0, 0.555, -1.195, 1.9, 0.53, 0.087);
  for (const s of [-1, 1]) {
    root.add(cushion(true, s), cushion(false, s));
    for (const z of [-1.14, -0.46]) {
      box("oak", wood, s * 0.966, 0.322, z, 0.054, 0.646, 0.056, 0, 0.05 * s);
      tube("iron", 0x85837a, s * 0.999, 0.207, z, 0.007, 0.008, "x");
    }
    box("oak", wood, s * 0.95, 0.653, -0.797, 0.085, 0.054, 0.816);
  }

  // Low, open shelves and the clock on the original rear wall.
  for (const s of [-1, 1])
    for (const z of [-2.54, -2.22])
      box("iron", steel, s * 0.981, 0.488, z, 0.035, 0.976, 0.035);
  for (const y of [0.142, 0.56, 0.975]) {
    box("oak", 0x754631, 0, y, -2.384, 2.04, 0.045, 0.42);
    for (let n = 0; n < 6; n++) {
      const x = -0.836 + n * 0.326;
      if (n === 2 && y < 0.7) continue;
      for (let j = 0; j <= n % 3; j++)
        box(
          "paper",
          [0x5c423a, 0x35444d, 0x8a3832, 0xcdac87][(n + j) % 4],
          x,
          y + 0.038 + j * 0.031,
          -2.36,
          0.204 + j * 0.018,
          0.03,
          0.163,
          Math.sin(n + j) * 0.19,
        );
    }
  }
  tube("iron", steel, 0, 2.04, -2.583, 0.172, 0.065, "z");
  tube("paper", 0xe6d4b5, 0, 2.04, -2.548, 0.152, 0.009, "z");
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    box(
      "iron",
      steel,
      0.134 * Math.sin(a),
      2.04 + 0.134 * Math.cos(a),
      -2.541,
      0.004,
      i % 5 ? 0.008 : 0.024,
      0.005,
      0,
      -a,
    );
  }
  for (const [a, len] of [
    [-1.07, 0.083],
    [0.72, 0.115],
  ]) {
    box(
      "iron",
      steel,
      len * 0.5 * Math.sin(a),
      2.04 + len * 0.5 * Math.cos(a),
      -2.534,
      0.008,
      len,
      0.005,
      0,
      -a,
    );
  }
  tube("iron", steel, 0, 2.04, -2.53, 0.011, 0.015, "z");

  // The sill holds a monitor speaker and a small warm practical.
  box("enamel", 0xe3ded4, 2.117, 0.447, -2.007, 0.396, 0.894, 0.353);
  box("iron", 0x595553, 2.117, 0.736, -1.828, 0.173, 0.061, 0.016);
  box("iron", 0x222126, 2.168, 1.111, -0.814, 0.213, 0.317, 0.229, -0.6);
  for (const [y, r] of [
    [1.067, 0.066],
    [1.212, 0.03],
  ]) {
    const speaker = new T.Mesh(
      new T.CylinderGeometry(r, r * 1.2, 0.022, 24),
      new T.MeshStandardMaterial({ color: 0x111111 }),
    );
    speaker.position.set(2.098, y, -0.71);
    speaker.rotation.set(Math.PI / 2, -0.6, 0, "YXZ");
    root.add(speaker);
  }
  tube("lamp", 0xffe2a0, 2.176, 1.069, -1.355, 0.064, 0.18);
  for (const y of [0.969, 1.164])
    tube("iron", wood, 2.176, y, -1.355, 0.073, 0.018);
  light(2, 1.11, -1.35, 1.75, 1.76).color.setHex(0xff9c32);

  box("iron", steel, 0, 0.735, 0.84, 1.131, 0.05, 0.575);
  for (const x of [-0.506, 0.506])
    for (const z of [0.623, 1.056])
      box("iron", steel, x, 0.355, z, 0.039, 0.71, 0.039);
  djDesk(k, 0, 0.76, 0.84, true);
  light(-1.76, 2.19, -1.82, 6.0, 5).color.setHex(0x418cff);
  light(1.574, 2.126, -1.95, 6.5, 5, true).color.setHex(0xff782f);
  light(-0.86, 1.72, 0.93, 4.8, 4.8).color.setHex(0x88bbff);
  light(0.38, 1.89, 1.46, 4.7, 4.9).color.setHex(0xffdeb8);
  return k.finish();
}
