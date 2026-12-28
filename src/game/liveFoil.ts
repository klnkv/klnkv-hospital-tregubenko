import * as T from "three";
import { kit, type Point } from "./setKit";
import { rig, pipe, glow, seeded, type LiveView } from "./liveStageKit";

export const foilView: LiveView = {
  eye: [0.012, 1.775, 1.32],
  aim: [0, 1.043, -1.04],
  marks: [
    ["Пульт", [0, 1, 0.303]],
    ["Раковина", [0.513, 0.83, -1.32]],
    ["Плёнка", [-0.85, 1.82, -1.44]],
  ],
};
export function liveFoil() {
  const k = kit(),
    { root, box, tube, light } = k,
    rnd = seeded(557);
  const vinyl = new T.MeshStandardMaterial({
    color: 0xad151c,
    roughness: 0.285,
    metalness: 0.045,
    side: T.DoubleSide,
  });
  // Wrinkled sheets pinned at the centre, heavily gathered at the edges.
  function sheet(p: Point, w: number, h: number, ry = 0, rx = 0, depth = 0.04) {
    const geo = new T.PlaneGeometry(w, h, Math.ceil(74 * w), Math.ceil(74 * h)),
      a = geo.attributes.position;
    const t = rnd() * 40;
    for (let j = 0; j < a.count; j++) {
      const x = a.getX(j),
        y = a.getY(j);
      const u =
        x + 0.081 * Math.sin(y * 4.23 + t) + 0.018 * Math.sin(y * 12 + x * 9);
      const v =
        y + 0.063 * Math.cos(x * 4.13 + t) + 0.025 * Math.sin(x * 12 + y * 8);
      const crease = (z: number) => Math.pow(Math.abs(Math.sin(z)), 0.34) - 0.8;
      const q =
        Math.pow((2 * x) / w, 6) +
        Math.pow((2 * y) / h, 6) +
        0.67 * Math.pow(Math.sin(u * 3.2 + t), 16) +
        0.43 * Math.pow(Math.sin(v * 4.8 + t), 22);
      a.setZ(
        j,
        depth *
          (0.09 * Math.sin(u * 7 + v * 3) +
            0.06 * Math.sin(v * 13) +
            (0.047 + q) *
              (crease(u * 14 + v * 1.5) * 1.55 +
                crease(v * 17 - u * 4) +
                0.32 * crease(v * 39 + u * 21) +
                0.1 * Math.sin(u * 108))),
      );
    }
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, vinyl);
    m.receiveShadow = true;
    m.position.set(...p);
    m.rotation.set(rx, ry, 0, "YXZ");
    root.add(m);
  }
  for (const s of [-1, 1]) {
    sheet([0, 1.26, s * 1.52], 2.78, 2.66, s > 0 ? Math.PI : 0, 0, 0.053);
    sheet([s * 1.276, 1.26, 0], 3.22, 2.67, (-s * Math.PI) / 2, 0, 0.064);
    sheet([0, s > 0 ? 2.52 : 0, 0], 2.77, 3.25, 0, (s * Math.PI) / 2, 0.078);
    for (let j = 0; j < 3; j++) {
      const x = s * (1.14 - j * 0.117);
      tube("shine", 0xbf1622, x, 2.39, 0, 0.048, 3.01, "z");
      for (const z of [-0.75, 0.66])
        tube("shine", 0x921018, x, 2.39, z, 0.058, 0.035, "z");
    }
    pipe(
      k,
      [
        [1.12 * s, 2.51, -1.38],
        [1.02 * s, 2.06, -1.43],
        [1.04 * s, 1.42, -1.41],
        [1.083 * s, 0.72, -1.42],
        [1.11 * s, 0, -1.37],
      ],
      0.05,
      0xc61927,
    );
  }
  const red = 0xc6121c;
  // Shaped porcelain under the red membrane. Profiles run from foot to rolled lip and drain.
  function basin(x: number, z: number, profile: Point[]) {
    const geom = new T.LatheGeometry(
      profile.map(([radius, y]) => new T.Vector2(radius, y)),
      80,
    );
    const a = geom.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const [, , length] = profile[i % profile.length],
        ang = (2 * Math.PI * Math.floor(i / profile.length)) / 80;
      const h = a.getY(i),
        f = 0.006 * Math.sin(ang * 13 + h * 5) * Math.sin(ang * 4.5 + h * 3);
      a.setXYZ(
        i,
        a.getX(i) + Math.sin(ang) * f,
        h + 0.003 * Math.sin(ang * 8 + h),
        Math.cos(ang) * (length + f),
      );
    }
    geom.computeVertexNormals();
    const obj = new T.Mesh(geom, vinyl);
    obj.position.set(x, 0, z);
    root.add(obj);
  }
  basin(-0.485, -1.069, [
    [0.14, 0, 0.2],
    [0.15, 0.025, 0.21],
    [0.101, 0.167, 0.148],
    [0.14, 0.241, 0.194],
    [0.186, 0.323, 0.258],
    [0.192, 0.395, 0.267],
    [0.184, 0.42, 0.262],
    [0.145, 0.416, 0.201],
    [0.131, 0.36, 0.172],
    [0.048, 0.245, 0.056],
    [0, 0.25, 0],
  ]);
  box("shine", red, -0.485, 0.565, -1.372, 0.392, 0.466, 0.21);
  sheet([-0.485, 0.563, -1.259], 0.4, 0.47, 0, 0, 0.012);
  box("shine", 0xe81b2a, -0.485, 0.812, -1.372, 0.411, 0.035, 0.223);
  basin(0.479, -1.234, [
    [0.123, 0, 0.141],
    [0.129, 0.051, 0.15],
    [0.095, 0.24, 0.094],
    [0.102, 0.595, 0.132],
    [0.162, 0.682, 0.151],
    [0.302, 0.729, 0.233],
    [0.377, 0.792, 0.287],
    [0.376, 0.837, 0.293],
    [0.334, 0.844, 0.251],
    [0.303, 0.787, 0.223],
    [0.194, 0.739, 0.169],
    [0, 0.709, 0],
  ]);
  pipe(
    k,
    [
      [0.479, 0.777, -1.414],
      [0.479, 0.955, -1.414],
      [0.479, 0.975, -1.346],
      [0.479, 0.948, -1.29],
    ],
    0.017,
    red,
  );
  for (const s of [-1, 1])
    box("shine", red, s * 0.176, 1.47, -1.353, 0.023, 0.977, 0.22);
  for (let j = 0; j < 5; j++)
    box("shine", 0xe82b25, 0, 0.996 + j * 0.236, -1.353, 0.363, 0.024, 0.22);
  sheet([0, 1.46, -1.442], 0.33, 0.91, 0, 0, 0.014);
  box("lamp", 0xffb191, 0, 2.448, -0.65, 0.58, 0.026, 0.118);
  light(0, 2.261, -0.616, 3.18, 4.2).color.setHex(0xffad76);
  light(-0.972, 1.15, 0.61, 1.63, 3.8).color.setHex(0xff011e);
  light(0.816, 1.53, 0.426, 2.07, 3.85).color.setHex(0xff624b);
  light(0.229, 0.4, -0.61, 1.38, 2.63).color.setHex(0xff523a);
  glow(k, [0, 2.34, -0.706], 2.15, 1.5, "#ff5928", 0.36);
  rig(k, 0.303);
  return k.finish();
}
