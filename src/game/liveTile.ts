import { kit, type Point } from "./setKit";
import { djDesk } from "./liveGear";

export const tileView = {
  eye: [0.225, 1.27, 0.98],
  aim: [0, 0.95, -0.62],
  marks: [
    ["Пульт", [0, 0.9, -0.49]],
    ["Плитка", [-0.12, 0.05, -0.15]],
    ["Картина", [0, 1.81, -1.15]],
  ],
} satisfies { eye: Point; aim: Point; marks: [string, Point][] };

// Study of the narrow, tiled room from the first live reference.
export function liveTile() {
  const k = kit(),
    { box, tube, ball, decal, light } = k;
  const grout = 0xb5a998,
    enamel = 0xfffdf4,
    w = 0.714,
    d = 1.17;
  box("stone", grout, 0, -0.026, 0, 2 * w, 0.05, 2 * d);
  for (const side of [-1, 1]) {
    box("stone", grout, side * (w + 0.04), 1.34, 0, 0.08, 2.68, 2 * d);
    box("stone", grout, 0, 1.34, side * (d + 0.04), 2 * w, 2.68, 0.08);
    for (let j = 0; j < 23; j++) {
      const y = (j + 0.5) * 0.119;
      for (let i = 0; i < 20; i++) {
        const paint = (i * 11 + j * 13) % 7 === 1 ? 0xfffaee : 0xfbf6ec;
        box("tile", paint, side * w, y, (i - 9.5) * 0.117, 0.013, 0.117, 0.115);
        if (i < 12)
          box(
            "tile",
            paint,
            (i - 5.5) * 0.119,
            y,
            side * d,
            0.117,
            0.117,
            0.013,
          );
      }
    }
  }
  box("stucco", enamel, 0, 2.65, 0, w * 2, 0.04, d * 2);
  for (let i = -3; i <= 3; i++)
    for (let j = -5; j <= 5; j++) {
      const x = 0.232 * i,
        z = 0.232 * j;
      box("tile", 0xfcefdc, x, 0.003, z, 0.229, 0.008, 0.229);
      box(
        "tile",
        0x201e1f,
        x + 0.116,
        0.006,
        z + 0.116,
        0.093,
        0.006,
        0.093,
        Math.PI / 4,
      );
    }
  box("tile", enamel, -0.61, 0.4, -0.83, 0.189, 0.8, 0.65);
  box("enamel", 0x252326, -0.505, 0.91, -0.826, 0.024, 0.44, 0.42);
  box("enamel", 0x141213, -0.486, 0.91, -0.826, 0.008, 0.405, 0.39);

  const x = 0.041;
  tube("enamel", enamel, x, 0.144, -0.684, 0.112, 0.26);
  ball("enamel", enamel, x, 0.046, -0.695, 0.13, 0.05, 0.185);
  ball("enamel", enamel, x, 0.306, -0.76, 0.207, 0.151, 0.29);
  ball("shine", 0x141215, x, 0.429, -0.727, 0.21, 0.029, 0.265);
  box("enamel", enamel, x, 0.573, -1.035, 0.386, 0.432, 0.21);
  box("enamel", enamel, x, 0.796, -1.035, 0.414, 0.026, 0.225);
  tube("shine", 0xcac3b9, x, 0.815, -1.023, 0.027, 0.017);
  box("oak", 0x866445, 0, 0.839, -0.548, 1.33, 0.044, 0.579);
  for (const s of [-1, 1])
    box("iron", 0x353232, 0.616 * s, 0.787, -0.548, 0.037, 0.06, 0.56);
  djDesk(k, 0, 0.861, -0.548, true);

  // Small framed print with poppies above the cistern.
  box("shine", 0xc59d48, 0, 1.81, -1.135, 0.656, 0.47, 0.04);
  decal(0, 1.81, -1.112, 0.62, 0.436, (c) => {
    c.fillStyle = "#f8f2dc";
    c.fillRect(0, 0, 768, 512);
    c.fillStyle = "#363747";
    c.fillRect(69, 62, 630, 388);
    c.save();
    c.beginPath();
    c.rect(69, 62, 630, 388);
    c.clip();
    for (let i = 0; i < 47; i++) {
      const x = 69 + ((i * 137) % 631),
        y = 71 + ((i * 233) % 345);
      c.strokeStyle = i % 2 ? "#91804b" : "#727555";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(x - 21, 452);
      c.quadraticCurveTo(x + 19, 322, x, y);
      c.stroke();
      if (i % 2) continue;
      for (let j = 0; j < 6; j++) {
        c.fillStyle = j % 2 ? "#a73d25" : "#c96439";
        c.beginPath();
        c.arc(
          x + 13 * Math.sin(j),
          y + 13 * Math.cos(j),
          16 + (i % 11),
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      c.fillStyle = "#281d22";
      c.beginPath();
      c.arc(x, y, 13, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  });
  light(0.12, 2.35, -0.18, 5.1, 4, true).color.setHex(0xffeed7);
  light(0.2, 1.48, 0.87, 1.27, 3).color.setHex(0xdeeaff);
  return k.finish();
}
