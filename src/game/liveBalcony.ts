import * as T from "three";
import { kit, type Point } from "./setKit";

export const balconyView = {
  eye: [0.08, 18.73, 0.47],
  aim: [-22, 3.3, -18],
  marks: [
    ["Вдоль улицы", [-50, 6, -18]],
    ["Переход", [-6, 0, -16]],
    ["Вправо", [32, 5, -17]],
  ],
} satisfies { eye: Point; aim: Point; marks: [string, Point][] };

export function liveBalcony(): T.Group {
  const { root, box, tube, light, finish } = kit();
  let seed = 735;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const iron = 0x19181a;
  const sky = new T.Mesh(
    new T.SphereGeometry(180, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      vertexShader: `varying float h;
        void main(){h=normalize(position).y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float h;
        void main(){
          gl_FragColor=vec4(mix(vec3(.008,.021,.056),vec3(.0003,.001,.004),smoothstep(-.08,.27,abs(h))),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.position.y = 17;
  root.add(sky);

  // Wrought iron panels with paired inward scrolls on all three edges.
  const bay = 0.6,
    width = 5 * bay;
  const rail = (x: number, z: number, n: number, side: boolean) => {
    const bar = (u: number, y: number, w: number, h: number, a = 0, d = 0.021) =>
      box("iron", iron, side ? x : x + u, 17 + y, side ? z + u : z, w, h, d, side ? -Math.PI / 2 : 0, a);
    for (const y of [0.12, 0.83, 1.04])
      bar((n * bay) / 2, y, n * bay + 0.03, y === 1.04 ? 0.034 : 0.016, 0, y === 1.04 ? 0.048 : 0.021);
    for (let i = 0; i <= n; i++) bar(i * bay, 0.53, i === 0 || i === n ? 0.045 : 0.021, 1.06, 0, 0.035);
    for (let i = 0; i < n; i++) {
      const mid = (i + 0.5) * bay;
      const stroke = (u: number, v: number, s: number, t: number) =>
        bar((u + s) / 2, (v + t) / 2, Math.hypot(s - u, t - v) + 0.004, 0.016, Math.atan2(t - v, s - u));
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI) / 12,
          b = ((k + 1) * Math.PI) / 12;
        stroke(
          mid + 0.096 * Math.cos(a),
          0.935 + 0.096 * Math.sin(a),
          mid + 0.096 * Math.cos(b),
          0.935 + 0.096 * Math.sin(b),
        );
      }
      for (const sign of [-1, 1]) {
        stroke(mid, 0.68, mid + 0.2 * sign, 0.12);
        let u = mid,
          v = 0.68;
        for (let k = 1; k <= 30; k++) {
          const a = k * 0.29,
            r = 0.153 - k * 0.0045;
          const s = mid + sign * (0.141 - r * Math.cos(a)),
            t = 0.68 + r * Math.sin(a);
          stroke(u, v, s, t);
          u = s;
          v = t;
        }
      }
    }
  };
  rail(-width / 2, 0, 5, false);
  for (const s of [-1, 1]) rail((s * width) / 2, 0, 3, true);
  box("stone", 0x494641, 0, 16.91, 0.9, 3.22, 0.16, 1.96);
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 6; j++)
      box("tile", (i + j) % 2 ? 0x625f57 : 0x343230, (i - 4.5) * 0.3, 16.995, (j + 0.5) * 0.3, 0.298, 0.01, 0.298);
  box("stucco", 0x716354, 0, 11, 5.8, 305, 22, 8);
  for (let i = -10; i <= 10; i++) {
    const x = i * 4.6;
    box("stone", 0x998775, x, 18.4, 1.74, 1.68, 3, 0.14);
    box("iron", 0x15181c, x, 18.4, 1.632, 1.48, 2.86, 0.08);
    box("stone", 0x716658, x, 18.4, 1.56, 0.07, 2.86, 0.07);
    box("stone", 0x716658, x, 19, 1.56, 1.48, 0.07, 0.07);
    if (i) box("stone", 0x514940, x, 16.91, 1, 3.2, 0.18, 1.9);
  }
  // Two carriageways, a tree-lined island and a break at the crossing.
  box("stone", 0x64594d, 0, -0.1, -12, 327, 0.2, 35);
  for (const z of [-0.31, -23.69]) box("stone", 0xa1998e, 0, 0.06, z, 327, 0.12, 5.2);
  for (const s of [-1, 1]) {
    box("stone", 0x968779, s * 78 - 6, 0.08, -12, 150, 0.16, 4.4);
    box("stone", 0x4f482f, s * 78 - 6, 0.16, -12, 149, 0.03, 3.9);
    for (let i = 0; i < 8; i++) box("stone", 0xe7ddc5, -7.95 + i * 0.56, 0.007, -12 + s * 6.5, 0.29, 0.014, 8);
    for (let i = -28; i < 28; i++) box("stone", 0xb6ae9e, i * 4, 0.01, -12 + s * 6.5, 1.8, 0.014, 0.11);
  }

  // Terminate both sightlines beyond the last block.
  for (const sign of [-1, 1]) {
    box("stone", 0x262839, sign * 155, 5.5, -11, 7, 11, 36);
    for (let i = 0; i < 15; i++) {
      const z = rand() * 22 - 23;
      box("lamp", rand() > 0.5 ? 0x9b7951 : 0x625a56, sign * 151.46, 1 + rand() * 9, z, 0.1, 1.5, 1.25);
    }
    for (let i = 0; i < 6; i++) {
      const x = sign * (36 + i * 11);
      box("lamp", i % 2 ? 0xff582d : 0xb0b5c2, x, 3.1, -25.12, 2.2, 0.54, 0.08);
      box("lamp", 0xffcc97, x, 3.1, 1.61, 1.5, 0.54, 0.08);
    }
    tube("iron", iron, sign * 63, 2.6, -21.6, 0.063, 5.2);
    box("iron", iron, sign * 63, 4.9, -20, 0.1, 0.1, 3.4);
    box("iron", iron, sign * 63, 4.5, -18.4, 0.3, 1.1, 0.48);
    box("lamp", 0xff2213, sign * 62.83, 4.79, -18.4, 0.08, 0.27, 0.27);
    light(sign * 64, 4.25, -17, 103, 19).color.setHex(0xff8762);
  }
  // Use repeated meshes for windows, pilasters, sills and balconies.
  const facade = (x: number, columns: number, floors: number, z: number, color: number) => {
    const w = 3 * columns,
      h = 3.56 * floors + 0.25;
    const trim = 0xd2c2a9;
    box("stucco", color, x, h / 2, z - 5, w - 0.02, h, 10);
    box("stone", 0x292830, x, h + 0.62, z - 5, w - 0.1, 1.2, 9.8);
    for (const y of [3.4, h - 0.4, h]) box("stone", trim, x, y, z + 0.15, w + 0.05, 0.22, 0.5);
    for (let col = 0; col < columns; col++) {
      const a = x + 3 * (col - (columns - 1) * 0.5);
      if (col % 3 === 0) box("stone", trim, a - 1.43, h / 2, z + 0.04, 0.31, h, 0.32);
      for (let j = 0; j < floors; j++) {
        const y = j * 3.56 + 1.84;
        box("stone", trim, a, y, z + 0.09, 1.63, 2.42, 0.22);
        const glow = rand() < 0.09 || (!j && rand() < 0.57);
        box(
          glow ? "lamp" : "iron",
          glow ? (rand() < 0.45 ? 0xc9e0fb : 0xfbcc82) : 0x1f2734,
          a,
          y,
          z + 0.213,
          1.39,
          2.22,
          0.048,
        );
        box("stone", color, a, y, z + 0.25, 0.07, 2.23, 0.055);
        box("stone", trim, a, y + 0.48, z + 0.25, 1.4, 0.07, 0.07);
        box("stone", trim, a, y - 1.17, z + 0.21, 1.91, 0.16, 0.48);
        if (j > 0 && col % 4 === 2) {
          box("stone", 0x978674, a, y - 1.36, z + 0.63, 2.47, 0.23, 1.3);
          box("iron", 0x1e2025, a, y - 0.37, z + 1.23, 2.39, 0.09, 0.09);
          for (let k = -6; k <= 6; k++) box("iron", iron, a + k * 0.19, y - 0.8, z + 1.23, 0.035, 0.89, 0.035);
          for (const s of [-1, 1]) box("iron", iron, a + s * 1.15, y - 0.37, z + 0.62, 0.08, 0.08, 1.2);
        }
      }
      if (floors > 5 && col % 3 === 0) {
        box("stone", trim, a, h + 1, z - 0.3, 1.97, 2, 0.95);
        for (const s of [-1, 1]) {
          box("iron", iron, a + 0.34 * s, h + 0.87, z + 0.194, 0.36, 1.39, 0.06);
          box("stone", trim, a + 0.49 * s, h + 2.39, z - 0.32, 1.41, 0.16, 1.19, 0, -s * 0.65);
        }
      }
    }
  };
  facade(-23, 10, 6, -26, 0x968570);
  facade(-2, 4, 3, -26, 0xc6b69d);
  facade(13, 6, 1, -25.85, 0xbba994);
  facade(16, 8, 4, -39, 0x8498ac);
  for (const dir of [-1, 1])
    for (let i = 0; i < 7; i++)
      facade(dir < 0 ? -47 - i * 18 : 31 + i * 18, 6, 3 + Math.floor(rand() * 4), -26 - rand() * 0.8, 0x948777);
  for (let i = 0; i < 29; i++) {
    const x = (i - 14) * 8,
      h = 12 + rand() * 26;
    box("stone", 0x1c2230, x, h / 2, -65 - rand() * 2, 8, h, 12);
    for (let j = 0; j < 10; j++)
      box("lamp", rand() < 0.5 ? 0x768495 : 0x957e60, x + (rand() - 0.5) * 6, rand() * h, -58, 0.68, 0.67, 0.09);
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 14 + 1;
    tube("iron", iron, x, 4.2, -10.3, 0.085, 8.4);
    tube("iron", iron, x, 8.4, -11.4, 0.051, 8.42, "z");
    for (const z of [-7.3, -15.55]) {
      box("iron", iron, x, 8.39, z, 0.62, 0.17, 1.2);
      box("lamp", 0xffe1ae, x, 8.26, z, 0.54, 0.12, 0.97);
    }
    const tx = x + 2;
    tube("stone", 0x39251b, tx, 2.61, -12, 0.18, 5.2);
    for (let j = 0; j < 13; j++) {
      const a = rand() * 6.28,
        b = rand() * 1.08,
        len = 2 + rand() * 4.5,
        y = 2.8 + rand() * 2.35;
      const dx = -Math.sin(b) * Math.cos(a),
        dz = Math.sin(b) * Math.sin(a),
        dy = Math.cos(b);
      box("stone", 0x31241e, tx + dx * len * 0.5, y + dy * len * 0.5, -12 + dz * len * 0.5, 0.067, len, 0.067, a, b);
      for (const s of [-1, 1]) {
        const l = 1 + rand() * 2.2,
          r = b + s * 0.7;
        box(
          "stone",
          0x31241e,
          tx + dx * len * 0.64 - Math.sin(r) * Math.cos(a) * l * 0.5,
          y + dy * len * 0.64 + Math.cos(r) * l * 0.5,
          -12 + dz * len * 0.64 + Math.sin(r) * Math.sin(a) * l * 0.5,
          0.038,
          l,
          0.038,
          a,
          r,
        );
      }
    }
    if (Math.abs(i) < 3) light(x, 7.97, -13.24, 290, 23).color.setHex(0xffad57);
  }
  light(-17, 4, -22, 120, 16).color.setHex(0xffbc72);
  light(8, 5, -29, 135, 22).color.setHex(0x93beff);
  light(-48, 7, -15, 410, 33).color.setHex(0xff9451);
  light(48, 7, -15, 320, 33).color.setHex(0xe99d53);
  return finish();
}
