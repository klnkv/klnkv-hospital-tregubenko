import { kit } from "./setKit";
import {
  glow,
  panel,
  pipe,
  rig,
  seeded,
  type LiveView,
  type StageKit,
} from "./liveStageKit";

function hall(k: StageKit, x: number, h: number, z: number) {
  const { box } = k;
  box("stone", 0x343039, 0, -0.06, 0, x * 2, 0.12, z * 2);
  box("stone", 0x26242a, 0, h + 0.06, 0, x * 2, 0.12, z * 2);
  for (const s of [-1, 1]) {
    box("stone", 0x1c1d23, x * s, h / 2, 0, 0.12, h, z * 2);
    box("stone", 0x171820, 0, h / 2, z * s, x * 2, h, 0.12);
    for (let t = -z + 1; t < z; t += 2)
      box("iron", 0x27242a, (x - 0.095) * s, h / 2, t, 0.17, h, 0.19);
  }
}
export const haloView: LiveView = {
  eye: [0, 1.46, 1.53],
  aim: [0, 1.43, -1.1],
  marks: [
    ["Пульт", [0, 1.036, 0.42]],
    ["Кольцо", [0, 1.96, -2.4]],
    ["Дымка", [-1.64, 1.33, -1.5]],
  ],
};
export function liveHalo() {
  const k = kit(),
    { tube, light } = k;
  hall(k, 5, 4.7, 5);
  const z = -2.4,
    y = 1.96;
  tube("iron", 0x242027, 0, y, z - 0.13, 1.484, 0.25, "z");
  for (const x of [-0.61, 0.61])
    tube("iron", 0x37363b, x, 0.36, z - 0.16, 0.047, 0.72);
  const disk = panel(
    k,
    [0, y, z],
    3,
    3,
    (c, n) => {
      const a = n / 2;
      c.translate(a, a);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, a);
      for (const [offset, color] of [
        [0, "#642022"],
        [0.45, "#903224"],
        [0.63, "#b54429"],
        [0.69, "#d85831"],
        [0.72, "#ff9750"],
        [0.755, "#ffb66c"],
        [0.771, "#e7763a"],
        [0.8, "#ffae65"],
        [0.88, "#ffcc8e"],
        [0.963, "#ffad63"],
        [0.983, "#ff8850"],
        [0.99, "#b34b27"],
      ] as const)
        g.addColorStop(offset, color);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, a * 0.989, 0, 2 * Math.PI);
      c.fill();
      c.strokeStyle = "#7015088c";
      c.lineWidth = 5;
      c.filter = "blur(4px)";
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.moveTo(0, -0.705 * a);
        c.lineTo(0, -a * 0.98);
        c.stroke();
        c.rotate(Math.PI * 0.4);
      }
    },
    false,
    1024,
  );
  disk.renderOrder = -1;
  glow(k, [0, y, z + 0.035], 6.6, 6.6, "#ec4522", 0.32);
  glow(k, [0, y, z - 0.35], 9, 9, "#f13916", 0.39);
  for (const s of [-1, 1]) {
    glow(
      k,
      [s * 1.51, 1.17, -1.68],
      3.15,
      3.49,
      s < 0 ? "#5587b3" : "#ed6238",
      0.58,
      true,
    );
    glow(
      k,
      [s * 1.85, 0.72, -1.38],
      4.5,
      3.05,
      s < 0 ? "#547bad" : "#c33e2d",
      0.47,
      true,
    );
    light(s * 1.33, 1.54, -1.36, 6, 5).color.setHex(
      s < 0 ? 0x769ade : 0xff5425,
    );
  }
  light(-1.25, 1.98, 1.18, 3.5, 5).color.setHex(0x93baff);
  light(0.74, 1.52, 0.25, 0.7, 2.4).color.setHex(0xff6933);
  rig(k, 0.42);
  return k.finish();
}
export const meshView: LiveView = {
  eye: [0, 1.56, 1.95],
  aim: [0, 1.69, -1],
  marks: [
    ["Четыре деки", [0, 1.02, 0.35]],
    ["Решётка", [0, 1.65, -1.88]],
    ["Софиты", [0, 3.27, -0.95]],
  ],
};
export function liveMesh() {
  const k = kit(),
    { box, tube, light } = k;
  hall(k, 4.2, 3.75, 6.5);
  const z = -1.89;
  for (let i = -4; i <= 3; i++) {
    box("iron", 0x201922, i * 1.2 + 0.6, 1.365, z, 0.055, 2.73, 0.062);
    for (let j = 0; j < 6; j++)
      box(
        "iron",
        0x191217,
        i * 1.2 + 0.6 + j * 0.2,
        1.35,
        z,
        0.012,
        2.7,
        0.012,
      );
  }
  for (let j = 0; j <= 9; j++)
    box("iron", 0x251618, 0, j * 0.29, z + 0.009, 8.4, 0.014, 0.013);
  for (const y of [0.077, 2.706])
    box("iron", 0x271d23, 0, y, z, 8.4, 0.11, 0.115);
  for (let j = 0; j < 4; j++)
    tube("iron", 0x7c5451, -1.79 - j * 0.22, 3.32, 0, 0.078, 12.7, "z");
  box("iron", 0x3d3336, 0, 3.49, 0, 0.85, 0.35, 12.77);
  for (let j = -6; j < 6; j++)
    box("iron", 0x251b1c, 0, 3.49, j, 0.895, 0.398, 0.044);
  for (const x of [-0.91, 0.91]) {
    tube("iron", 0x15141a, x, 3.48, -1.06, 0.139, 0.4);
    tube("lamp", 0xfff4df, x, 3.265, -1.06, 0.107, 0.035);
    glow(k, [x, 3.2, -0.99], 1.15, 1.15, "#ffe9bf", 0.96);
    const cone = panel(
      k,
      [x, 1.684, -1.035],
      2.69,
      3.16,
      (c, n) => {
        for (let j = 0; j < n; j++) {
          const b = j / n,
            r = n * (0.043 + 0.444 * b);
          const g = c.createLinearGradient(n / 2 - r, 0, n / 2 + r, 0);
          g.addColorStop(0, "#fff1db00");
          g.addColorStop(0.5, "#fff1db");
          g.addColorStop(1, "#fff1db00");
          c.fillStyle = g;
          c.globalAlpha = 0.95 * Math.pow(1 - b, 2.42);
          c.fillRect(0, j, n, 1);
        }
      },
      true,
    );
    cone.renderOrder = 3;
    light(x, 2.88, -0.98, 3.5, 4).color.setHex(0xffc399);
    glow(k, [x, 2.65, -1.24], 3.4, 2.87, "#ffd8ba", 0.35, true);
    for (let j = 0; j < 3; j++)
      pipe(
        k,
        [
          [x, 3.54, -1.06],
          [x + 0.24, 3.62, -1.36],
          [x + 0.38, 3.47, -2.66 - j],
          [x, 3.61, -4],
        ],
        0.012,
        0x201c21,
      );
  }
  box("lamp", 0xffdf74, 0, 2.04, -4.7, 1.01, 0.065, 0.064);
  glow(k, [0, 1.86, -4.52], 11, 8, "#eb001c", 0.95);
  glow(k, [0, 2.04, -4.37], 4.85, 4.58, "#ff5423", 0.95);
  glow(k, [0, 2.04, -4.33], 2.18, 1.18, "#ff9824", 0.85);
  for (let j = -1; j <= 1; j++)
    glow(k, [j * 2, 0.87, -1.58], 5, 4.4, "#ff0028", 0.32, true);
  light(0, 2.03, -4.49, 32, 7).color.setHex(0xff1323);
  light(-2.85, 2.77, 0.59, 14, 6).color.setHex(0xff1224);
  light(1.68, 2.03, 0.83, 6.7, 5).color.setHex(0xff181f);
  light(0, 2.46, 1.99, 1.4, 4).color.setHex(0xb2b9f4);
  rig(k, 0.35, true);
  return k.finish();
}

export const corridorView: LiveView = {
  eye: [-0.18, 1.53, 2.42],
  aim: [0.16, 1.3, -3.5],
  marks: [
    ["Пульт", [0, 1, 1.19]],
    ["Перспектива", [0, 1.34, -34]],
    ["Лампа", [1.335, 2.33, -0.69]],
  ],
};
export function liveCorridor() {
  const k = kit(),
    { box, tube, light } = k;
  const rnd = seeded();
  box("stone", 0x483431, 0, 2.73, -15, 3.4, 0.18, 42);
  box("stone", 0x3d3434, 0, -0.06, -15, 3.4, 0.11, 42);
  for (let j = 0; j < 70; j++)
    for (let i = -2; i <= 2; i++)
      box(
        "stone",
        rnd() < 0.47 ? 0x655951 : 0x514b48,
        i * 0.61,
        -0.018,
        5.4 - 0.6 * j,
        0.606,
        0.036,
        0.596,
      );
  for (const s of [-1, 1]) {
    box("stone", 0x403b39, 1.59 * s, 1.32, -15, 0.16, 2.68, 42);
    box("iron", 0x302221, 0, 1.3, 21 * s - 15, 3.2, 2.6, 0.16);
    tube("iron", 0x53473f, 1.46 * s, 0.13, -15, 0.03, 42, "z");
    for (let i = 0; i < 3; i++)
      tube("iron", 0x46332e, s * (1.33 - i * 0.154), 2.53, -15, 0.064, 42, "z");
  }
  for (let i = -1; i < 8; i++) {
    const z = -0.69 - i * 4.55;
    for (const s of [-1, 1]) {
      box("stone", 0x4e4744, s * 1.435, 1.29, z - 0.48, 0.15, 2.58, 0.24);
      box("iron", 0x312322, s * 1.49, 1.03, z - 2.59, 0.07, 2.06, 0.98);
      for (const dx of [-0.49, 0.49])
        box("iron", 0x533e38, s * 1.45, 1.02, z - 2.59 + dx, 0.04, 2.04, 0.041);
      box("iron", 0x746462, s * 1.43, 0.98, z - 2.29, 0.08, 0.04, 0.148);
    }
    box("stone", 0x453731, 0, 2.485, z - 0.48, 2.74, 0.33, 0.24);
    box("iron", 0x4a3029, 1.36, 2.346, z, 0.22, 0.133, 0.61, 0, 0, -0.22);
    box("lamp", 0xffb68e, 1.294, 2.287, z, 0.145, 0.079, 0.55, 0, 0, -0.22);
    light(1.014, 2.12, z, 18, 4.5).color.setHex(0xff0411);
    glow(k, [1.22, 2.264, z + 0.23], 1, 1, "#ff3f17", 0.81);
    glow(k, [0.34, 1.3, z + 0.31], 4.2, 3.99, "#ff0c06", 0.15, true);
    const bounce = glow(k, [0.78, 0.005, z], 1.1, 3.81, "#ff150d", 0.39);
    bounce.rotation.x = -Math.PI / 2;
  }
  light(-0.53, 1.97, 1.86, 2.42, 3.35).color.setHex(0xde7973);
  light(0.66, 1.67, 1.5, 1.15, 2).color.setHex(0xff1210);
  rig(k, 1.19);
  return k.finish();
}
