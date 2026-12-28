import * as T from "three";
import type { kit } from "./setKit";

type Kit = ReturnType<typeof kit>;
const ink = 0x15171b,
  graphite = 0x30333b,
  alloy = 0xa4a6aa;
const blue = 0x77bffe,
  amber = 0xff9b32;

/** The supporting table is separate. Local top surface at y, operator on +Z. */
export function djDesk(
  k: Kit,
  x: number,
  y: number,
  z: number,
  laptop: boolean,
) {
  const { box, tube } = k;
  box("iron", ink, x, y + 0.034, z, 1.02, 0.068, 0.49);
  box("iron", graphite, x, y + 0.069, z, 1.015, 0.006, 0.485);
  for (const side of [-1, 1]) {
    const a = x + side * 0.342;
    box("iron", ink, a, y + 0.074, z, 0.327, 0.006, 0.477);
    for (const [r, h, color] of [
      [0.121, 0.012, alloy],
      [0.118, 0.022, ink],
      [0.107, 0.024, graphite],
      [0.099, 0.025, ink],
      [0.043, 0.026, graphite],
      [0.03, 0.027, 0x111219],
    ]) {
      tube("shine", color, a, y + 0.077 + h / 2, z - 0.046, r, h);
    }
    for (let j = 0; j < 52; j++) {
      const t = (j * Math.PI) / 26;
      box(
        "iron",
        0x45474d,
        a + 0.116 * Math.cos(t),
        y + 0.092,
        z - 0.046 + 0.116 * Math.sin(t),
        0.006,
        0.012,
        0.007,
        -t,
      );
    }
    box(
      "lamp",
      side === 1 ? amber : blue,
      a,
      y + 0.103,
      z - 0.12,
      0.002,
      0.001,
      0.041,
    );
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        box(
          "lamp",
          j === 0 ? 0xb8daff : 0x8ba4cf,
          a + (i - 1.5) * 0.039,
          y + 0.079,
          z + 0.145 + 0.037 * j,
          0.034,
          0.006,
          0.032,
        );
      }
    for (let j = 0; j < 2; j++) {
      tube(
        "lamp",
        j ? 0x86ffa1 : amber,
        a + side * 0.126,
        y + 0.079,
        z + 0.139 + j * 0.048,
        0.018,
        0.004,
      );
      tube(
        "iron",
        ink,
        a + side * 0.126,
        y + 0.082,
        z + 0.139 + j * 0.048,
        0.014,
        0.004,
      );
    }
    for (let j = 0; j < 6; j++) {
      box(
        "iron",
        j === 1 ? alloy : graphite,
        a + (j - 2.5) * 0.039,
        y + 0.08,
        z - 0.209,
        0.032,
        0.009,
        0.014,
      );
      box(
        "lamp",
        j === 1 ? amber : 0xb0b4b9,
        a + (j - 2.5) * 0.039,
        y + 0.085,
        z - 0.209,
        0.016,
        0.001,
        0.002,
      );
    }
    for (let j = 0; j < 3; j++) {
      tube(
        "iron",
        alloy,
        a + side * 0.137,
        y + 0.087,
        z - 0.17 + 0.048 * j,
        0.013,
        0.021,
      );
      tube(
        "iron",
        graphite,
        a + side * 0.137,
        y + 0.099,
        z - 0.17 + 0.048 * j,
        0.013,
        0.004,
      );
    }
    box("iron", graphite, x + side * 0.17, y + 0.078, z, 0.004, 0.002, 0.475);
    for (let i = 0; i < 8; i++)
      tube(
        "iron",
        ink,
        x + side * (0.028 + 0.049 * i),
        y + 0.041,
        z + 0.246,
        0.009,
        0.004,
        "z",
      );
    for (let n = 0; n < 3; n++) {
      const u = x + side * (0.027 + 0.054 * n);
      for (let j = 0; j < 5; j++) {
        const v = z - 0.205 + j * 0.045;
        tube("iron", j === 4 ? alloy : ink, u, y + 0.089, v, 0.013, 0.026);
        tube("iron", graphite, u, y + 0.103, v, 0.011, 0.003);
        box(
          "lamp",
          j === 0 ? amber : 0xcfdfef,
          u,
          y + 0.105,
          v - 0.006,
          0.002,
          0.001,
          0.01,
        );
      }
      box("iron", 0x090a0c, u, y + 0.073, z + 0.079, 0.006, 0.002, 0.126);
      const gripper = z + 0.068 + 0.023 * Math.sin(n * 4 + side);
      box("iron", ink, u, y + 0.085, gripper, 0.033, 0.021, 0.015);
      box("lamp", 0xbec6cd, u, y + 0.096, gripper, 0.029, 0.001, 0.002);
      for (let q = 0; q < 11; q++) {
        box(
          "lamp",
          q < 6 + n ? 0x6bbe95 : q < 9 ? amber : 0x333d49,
          u + 0.02,
          y + 0.074,
          z + 0.132 - q * 0.011,
          0.006,
          0.001,
          0.005,
        );
      }
    }
  }
  box("iron", ink, x, y + 0.075, z + 0.194, 0.176, 0.007, 0.009);
  box("iron", alloy, x + 0.017, y + 0.084, z + 0.194, 0.017, 0.021, 0.043);
  if (!laptop) return;
  const p = z - 0.158;
  for (const side of [-1, 1])
    box(
      "iron",
      graphite,
      x + side * 0.122,
      y + 0.114,
      z - 0.223,
      0.016,
      0.1,
      0.016,
    );
  box("iron", alloy, x, y + 0.164, p, 0.318, 0.012, 0.17);
  box("iron", ink, x, y + 0.171, p - 0.012, 0.282, 0.003, 0.081);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 15; i++)
      box(
        "iron",
        graphite,
        x + (i - 7) * 0.0185,
        y + 0.174,
        p - 0.043 + 0.016 * j,
        0.016,
        0.003,
        0.013,
      );
  box("iron", 0x767a80, x, y + 0.171, p + 0.055, 0.105, 0.002, 0.051);
  box("iron", ink, x, y + 0.265, p - 0.088, 0.319, 0.195, 0.009);
  const screen = k.decal(x, y + 0.265, p - 0.082, 0.303, 0.177, (c) => {
    c.fillStyle = "#0c1726";
    c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 2; i++) {
      const l = 14 + 382 * i;
      for (let j = 0; j < 2; j++) {
        const top = 31 + 93 * j;
        c.fillStyle = "#162e44";
        c.fillRect(l, top, 355, 82);
        c.fillStyle = j ? "#eb923e" : "#358dd4";
        for (let a = 0; a < 355; a++) {
          const h =
            4 +
            Math.abs(
              Math.sin(a * 37 + i) *
                Math.cos(a * 0.015 + j) *
                Math.sin(a * 0.127),
            ) *
              61;
          c.fillRect(l + a, top + 41 - h * 0.5, 1, h);
        }
        c.fillStyle = "#f0ece3";
        c.fillRect(l + 148, top, 2, 82);
      }
      for (let j = 0; j < 15; j++) {
        c.fillStyle = j === 4 ? "#226ea5" : "#1e3046";
        c.fillRect(l, 237 + j * 17, 355, 16);
        c.fillStyle = "#94aeca";
        c.fillRect(l + 10, 244 + j * 17, 65 + 47 * Math.sin(j * 4.3 + i), 3);
        c.fillRect(l + 162, 244 + j * 17, 40 + 32 * Math.cos(j + i), 3);
        c.fillRect(l + 310, 244 + j * 17, 24, 3);
      }
    }
  });
  const panel = screen.material;
  panel.emissive.set(0xffffff);
  panel.emissiveMap = panel.map;
  panel.emissiveIntensity = 0.84;
}
