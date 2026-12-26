import * as T from "three";
import { kit } from "./setKit";

// Trim follows the three original settings. No changes to the table or seat positions.
export function tableTrim() {
  const k = kit(),
    { root, box, tube } = k;
  const silver = new T.MeshStandardMaterial({
    color: 0xcacac6,
    metalness: 0.58,
    roughness: 0.2,
  });
  const rim = new T.TorusGeometry(0.154, 0.002, 8, 64);
  const lip = new T.TorusGeometry(0.128, 0.003, 8, 64);
  const glass = new T.MeshStandardMaterial({
    color: 0xedf2f5,
    transparent: true,
    opacity: 0.26,
    roughness: 0.12,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const bowl = new T.LatheGeometry(
    [
      [0.002, 0.829],
      [0.035, 0.83],
      [0.032, 0.833],
      [0.005, 0.838],
      [0.003, 0.916],
      [0.004, 0.93],
      [0.024, 0.94],
      [0.038, 0.955],
      [0.043, 0.977],
      [0.039, 1.021],
      [0.032, 1.041],
      [0.03, 1.041],
      [0.037, 1.021],
      [0.041, 0.977],
      [0.036, 0.956],
      [0.023, 0.943],
      [0.001, 0.937],
    ].map(([r, y]) => new T.Vector2(r, y)),
    40,
  );
  const glassRim = new T.TorusGeometry(0.031, 0.00085, 6, 40);
  const cap = new T.LatheGeometry(
    [
      [0.005, 1.063],
      [0.036, 1.057],
      [0.067, 1.043],
      [0.094, 1.021],
      [0.115, 0.985],
      [0.124, 0.943],
      [0.126, 0.889],
      [0.13, 0.87],
      [0.129, 0.865],
    ].map(([r, y]) => new T.Vector2(r, y)),
    56,
  );
  silver.side = T.DoubleSide;
  for (const x of [-0.92, 0, 0.92]) {
    const shell = new T.Mesh(cap, silver);
    shell.position.set(x, 0, 0.02);
    shell.castShadow = true;
    root.add(shell);
    for (const [g, y] of [
      [rim, 0.849],
      [lip, 0.87],
      [lip, 0.886],
    ] as const) {
      const loop = new T.Mesh(g, silver);
      loop.rotation.x = Math.PI / 2;
      loop.position.set(x, y, 0.02);
      root.add(loop);
    }
    tube("iron", 0x84888b, x, 1.058, 0.02, 0.035, 0.012);
    for (let i = -1; i <= 1; i++)
      box(
        "cloth",
        0xe4e2d8,
        x - 0.2,
        0.834 + i * 0.005,
        0.137,
        0.139,
        0.004,
        0.14,
        i * 0.028,
      );
    for (let i = 0; i < 4; i++)
      box(
        "iron",
        0xc8c9c8,
        x - 0.2075 + i * 0.005,
        0.856,
        -0.041,
        0.002,
        0.0025,
        0.041,
      );
    box("iron", 0xd9dbdf, x - 0.2, 0.855, -0.013, 0.018, 0.003, 0.026);
    box("iron", 0xb7bbbd, x + 0.2, 0.85, -0.013, 0.015, 0.004, 0.103);
    const goblet = new T.Mesh(bowl, glass);
    goblet.position.set(x + 0.16, 0, 0.16);
    root.add(goblet);
    const highlight = new T.Mesh(glassRim, glass);
    highlight.rotation.x = Math.PI / 2;
    highlight.position.set(x + 0.16, 1.041, 0.16);
    root.add(highlight);
  }
  for (const s of [-1, 1])
    for (const i of [0, 1]) {
      box(
        "cloth",
        0xe1ddd2,
        0,
        0.8258,
        0.28 + s * (0.647 - i * 0.009),
        2.969,
        0.0012,
        0.002,
      );
      box(
        "cloth",
        0xe1ddd2,
        s * (1.478 - i * 0.009),
        0.8258,
        0.28,
        0.002,
        0.0012,
        1.301,
      );
    }
  return k.finish();
}
