import * as T from "three";
import { kit } from "./setKit";
import type { LiveKey } from "./liveLocations";

// Faceplate graphics in metres, registered to the original Innerscene mesh.
function legends() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1080;
  const g = c.getContext("2d")!;
  g.translate(1024, 540);
  g.scale(3500, 3500);
  g.fillStyle = g.strokeStyle = "#ced4d6";
  g.lineWidth = 0.00046;
  const line = (x: number, z: number, X: number, Z: number) => {
    g.beginPath();
    g.moveTo(x, z);
    g.lineTo(X, Z);
    g.stroke();
  };
  const label = (s: string, x: number, z: number, size = 0.0036) => {
    g.save();
    g.translate(x, z);
    g.scale(0.0001, 0.0001);
    g.textAlign = "center";
    g.font = "bold " + size * 10000 + "px Arial";
    g.fillText(s, 0, 0);
    g.restore();
  };
  for (const x of [-0.047, 0, 0.047]) {
    for (const [j, z] of [-0.106, -0.069, -0.032].entries()) {
      label(["HIGH", "MID", "LOW"][j], x, z - 0.016);
      for (let i = -10; i <= 10; i++) {
        const a = i * 0.236,
          r = i % 5 ? 0.012 : 0.0137;
        line(
          x + Math.sin(a) * 0.0103,
          z - Math.cos(a) * 0.0103,
          x + Math.sin(a) * r,
          z - Math.cos(a) * r,
        );
      }
    }
    for (let i = 0; i <= 20; i++) {
      const w = i % 5 ? 0.003 : 0.007;
      for (const d of [-1, 1])
        line(x + d * 0.004, 0.017 + i * 0.004, x + d * (0.004 + w), 0.017 + i * 0.004);
    }
    label(x === 0 ? "MASTER" : x < 0 ? "CH  1" : "CH  2", x, 0.008);
  }
  for (const d of [-1, 1]) {
    const x = 0.18 * d;
    label(d < 0 ? "DECK  01" : "DECK  02", x, -0.131, 0.005);
    label("HOT CUE       LOOP       ROLL       SYNC", x, 0.075);
    for (let i = 0; i < 4; i++) label(String(i + 1), x + (i - 1.5) * 0.026, 0.128);
    for (let i = 0; i < 120; i++) {
      const a = (i * Math.PI) / 60,
        r = i % 10 ? 0.081 : 0.084;
      line(
        x + Math.sin(a) * 0.0795,
        -0.032 + Math.cos(a) * 0.0795,
        x + Math.sin(a) * r,
        -0.032 + Math.cos(a) * r,
      );
    }
    for (let j = 0; j < 21; j++)
      line(0.27 * d, -0.087 + j * 0.005, (j % 5 ? 0.273 : 0.277) * d, -0.087 + j * 0.005);
    label("TEMPO", 0.265 * d, -0.101);
    label("CUE", 0.26 * d, 0.075);
    for (const z of [-0.14, 0.14])
      for (const a of [0.08, 0.28]) {
        g.beginPath();
        g.arc(a * d, z, 0.0034, 0, Math.PI * 2);
        g.stroke();
      }
    line(0.085 * d, -0.126, 0.085 * d, 0.103);
  }
  label("TWIN    DECK", 0, -0.138, 0.006);
  for (let i = -10; i <= 10; i++) line(i * 0.005, 0.118, i * 0.005, i % 5 ? 0.115 : 0.112);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const face = new T.Mesh(
    new T.PlaneGeometry(2048 / 3500, 1080 / 3500),
    new T.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.58,
      depthWrite: false,
      emissiveMap: tex,
      emissive: 0x383638,
    }),
  );
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.0462;
  return face;
}
export function liveDetails(root: T.Group, key: LiveKey, mounts: T.Group[]) {
  const k = kit(),
    { box, tube } = k;
  const dark = 0x15171a,
    edge = 0x787d82,
    steel = 0xa4a9aa;
  const screw = (x: number, y: number, z: number, r = 0.004) => {
    tube("shine", edge, x, y, z, r, r * 0.42);
    box("iron", dark, x, y + r * 0.23, z, r * 1.42, 0.00045, r * 0.25, x * 9 + z * 18);
  };
  const mark = mounts.length ? legends() : null;
  for (const mount of mounts) {
    const { x, y, z } = mount.position;
    mount.add(mark!.clone());
    for (const d of [-1, 1]) {
      const a = x + d * 0.18;
      for (const r of [0.022, 0.024, 0.058, 0.061]) {
        const ring = new T.Mesh(
          new T.TorusGeometry(r, 0.00048, 5, 96),
          new T.MeshStandardMaterial({
            color: r < 0.023 ? 0xffb467 : edge,
            metalness: 0.65,
            roughness: 0.35,
            emissive: r < 0.023 ? 0x984118 : 0x080808,
          }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(a, y + 0.07015, z - 0.032);
        k.root.add(ring);
      }
      tube("iron", 0x1c232a, a, y + 0.0704, z - 0.032, 0.021, 0.0006);
      box("lamp", d < 0 ? 0xa7d9ee : 0xffb06e, a, y + 0.0706, z - 0.081, 0.0016, 0.0006, 0.014);
      for (let j = 0; j < 64; j++) {
        const t = (j * Math.PI) / 32;
        box(
          "iron",
          0x373a3e,
          a + 0.072 * Math.sin(t),
          y + 0.0651,
          z - 0.032 + 0.072 * Math.cos(t),
          0.0014,
          0.00065,
          0.004,
          t,
        );
      }
      for (const v of [-0.14, 0.14])
        for (const r of [0.08, 0.28]) screw(x + r * d, y + 0.0466, z + v, 0.0027);
      const p = x + d * 0.26;
      box("iron", dark, p, y + 0.0468, z - 0.037, 0.0036, 0.0016, 0.104);
      box("shine", edge, p, y + 0.051, z - 0.037 + d * 0.008, 0.018, 0.008, 0.009);
      for (const v of [0.095, 0.125]) {
        tube("lamp", v === 0.095 ? 0xeb9737 : 0x72d6ae, p, y + 0.048, z + v, 0.0108, 0.0025);
        tube("iron", dark, p, y + 0.05, z + v, 0.009, 0.004);
      }
      for (let j = 0; j < 13; j++)
        box(
          "lamp",
          j > 9 ? 0x263137 : j > 7 ? 0xe99731 : 0x65c4a5,
          x + d * 0.022,
          y + 0.0467,
          z + 0.087 - j * 0.005,
          0.004,
          0.0006,
          0.0023,
        );
      for (let i = 0; i < 2; i++)
        for (const v of [-0.106, -0.069, -0.032]) {
          if (d === 1 && i === 1) continue;
          tube("shine", edge, x + d * (i === 1 ? 0 : 0.047), y + 0.047, z + v, 0.01, 0.0015);
        }
      for (let j = 0; j < 11; j++)
        box(
          "iron",
          0x06070a,
          x + d * (0.095 + j * 0.009),
          y + 0.022,
          z + 0.1551,
          0.004,
          0.016,
          0.0006,
        );
      const jack = x + d * 0.221;
      tube("shine", steel, jack, y + 0.023, z + 0.155, 0.009, 0.004, "z");
      tube("iron", dark, jack, y + 0.023, z + 0.157, 0.005, 0.004, "z");
    }
    box("iron", dark, x, y + 0.047, z + 0.126, 0.108, 0.0016, 0.004);
    box("iron", 0x42474f, x + 0.008, y + 0.052, z + 0.126, 0.011, 0.01, 0.021);
    box("shine", 0xd7d9d9, x + 0.008, y + 0.0572, z + 0.126, 0.001, 0.0005, 0.019);
  }
  if (key === "live-room" || key === "live-tile") {
    const { x, y, z } = mounts[0].position;
    for (const s of [-1, 1]) {
      tube("iron", edge, x + s * 0.123, y + 0.176, z - 0.239, 0.006, 0.054, "x");
      box("iron", dark, x + s * 0.122, y + 0.006, z - 0.223, 0.048, 0.012, 0.075);
      for (const v of [-0.028, 0.028]) screw(x + s * 0.122, y + 0.012, z - 0.223 + v);
    }
    box("iron", dark, x, y + 0.171, z - 0.106, 0.098, 0.001, 0.049);
    box("shine", edge, x, y + 0.1717, z - 0.106, 0.096, 0.0006, 0.047);
    tube("iron", dark, x, y + 0.358, z - 0.083, 0.0024, 0.002, "z");
  }
  if (key === "live-room") {
    for (let j = 0; j < 60; j++)
      if (j % 5)
        box(
          "iron",
          dark,
          0.137 * Math.sin((j * Math.PI) / 30),
          2.04 + 0.137 * Math.cos((j * Math.PI) / 30),
          -2.541,
          0.0016,
          0.008,
          0.001,
          0,
          (-j * Math.PI) / 30,
        );
    for (const d of [-1, 1])
      for (const z of [-0.48, -1.08]) tube("shine", edge, d * 0.95, 0.626, z, 0.023, 0.006);
    for (let j = 0; j < 12; j++)
      box("iron", dark, 2.117 + (j - 5.5) * 0.024, 0.087, -1.829, 0.012, 0.043, 0.003);
  }
  if (key === "live-tile") {
    for (const d of [-1, 1]) {
      const x = d * 0.516;
      box("iron", edge, x, 0.75, -0.948, 0.035, 0.176, 0.012);
      box("iron", edge, x, 0.808, -0.703, 0.035, 0.012, 0.5);
      box("iron", edge, x, 0.722, -0.794, 0.024, 0.018, 0.34, 0, 0, -0.54);
      for (const z of [-0.35, -0.76]) screw(x, 0.862, z, 0.005);
    }
    for (const d of [-1, 1]) tube("shine", steel, 0.041 + d * 0.117, 0.434, -0.931, 0.015, 0.016);
  }
  if (key === "live-foil") {
    tube("shine", 0x79272a, 0.479, 0.714, -1.234, 0.038, 0.009);
    for (let j = -2; j <= 2; j++)
      box("iron", 0x39080b, 0.479, 0.719, -1.234 + 0.009 * j, 0.047, 0.001, 0.004);
    for (const s of [-1, 1]) {
      tube("shine", 0x9b1925, 0.479 + s * 0.099, 0.854, -1.471, 0.029, 0.05);
      box("shine", 0xb61c26, 0.479 + s * 0.099, 0.883, -1.471, 0.073, 0.011, 0.015);
      for (let i = 0; i < 4; i++)
        tube("shine", 0x621118, s * 0.176, 1.0 + 0.236 * i, -1.24, 0.009, 0.012, "z");
    }
  }
  if (key === "live-balcony") {
    for (const s of [-1, 1])
      for (let i = 0; i <= 3; i++) {
        const x = s * 1.5,
          z = 0.6 * i;
        box("iron", dark, x, 17.013, z, 0.098, 0.024, 0.106);
        for (const dx of [-0.032, 0.032])
          for (const dz of [-0.034, 0.034]) screw(x + dx, 17.027, z + dz, 0.007);
      }
    for (let i = -2; i <= 2; i++)
      for (const y of [17.12, 17.83, 18.04]) {
        box("iron", 0x333238, i * 0.6, y, 0, 0.045, 0.052, 0.049);
        tube("iron", edge, i * 0.6, y, 0.028, 0.007, 0.008, "z");
      }
  }
  if (key === "live-halo") {
    for (const r of [1.488, 1.525]) {
      const trim = new T.Mesh(
        new T.TorusGeometry(r, 0.016, 8, 160),
        new T.MeshStandardMaterial({ color: edge, metalness: 0.76, roughness: 0.35 }),
      );
      trim.position.set(0, 1.96, -2.41);
      k.root.add(trim);
    }
    for (let j = 0; j < 30; j++) {
      const t = (j * Math.PI) / 15;
      tube("iron", steel, 1.506 * Math.sin(t), 1.96 + 1.506 * Math.cos(t), -2.4, 0.009, 0.018, "z");
    }
  }
  if (key === "live-mesh") {
    for (let j = -3; j <= 3; j++)
      for (const y of [0.077, 2.706]) {
        const x = j * 1.2 + 0.6;
        box("iron", edge, x, y, -1.824, 0.112, 0.134, 0.016);
        for (const d of [-1, 1]) tube("shine", dark, x + d * 0.035, y, -1.812, 0.012, 0.014, "z");
      }
  }
  if (key === "live-corridor") {
    for (let i = -1; i < 8; i++) {
      const z = -0.69 - i * 4.55;
      for (let j = -3; j <= 3; j++)
        box("iron", dark, 1.288, 2.237, z + j * 0.078, 0.176, 0.012, 0.009, 0, -0.22);
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          tube("iron", edge, s * (1.33 - j * 0.154), 2.53, z + 0.52, 0.078, 0.045, "z");
        for (const y of [0.34, 1.69]) tube("iron", edge, s * 1.434, y, z - 3.04, 0.025, 0.148);
      }
    }
  }
  if (key === "live-club" || key === "live-mesh") {
    for (const x of key === "live-club" ? [-0.717, 0.717] : [-1.09, 1.09]) {
      for (const y of [0.08, 0.79])
        for (const dy of [-0.018, 0.018])
          tube(
            "shine",
            edge,
            x * 0.986,
            y + dy,
            key === "live-club" ? 0.365 : 0.65,
            0.005,
            0.006,
            "z",
          );
    }
  }
  if (key === "live-pool") {
    for (const s of [-1, 1]) {
      for (const z of [-8.4, 1.12, 9.24]) {
        for (const a of [z - 0.28, z + 0.28]) {
          for (let i = 0; i < 4; i++)
            screw(
              s * 6.57 + 0.061 * Math.cos((i * Math.PI) / 2),
              2.368,
              a + 0.061 * Math.sin((i * Math.PI) / 2),
              0.009,
            );
          for (const h of [0.32, 1.72]) tube("shine", edge, s * 6.14, h, a, 0.022, 0.22, "x");
        }
        for (let i = 0; i < 7; i++)
          for (const dx of [-0.036, -0.012, 0.012, 0.036])
            box("iron", dark, s * 6.03 + dx, 0.443 + i * 0.285, z, 0.009, 0.004, 0.47);
      }
      for (let j = -2; j <= 2; j++)
        for (let i = -5; i <= 5; i++)
          box("iron", edge, s * 6.17, 1.74, j * 4.56 + i * 0.065, 0.014, 0.156, 0.009);
      for (let j = -30; j <= 30; j++)
        box("iron", 0x667880, s * 6.54, 2.354, j * 0.406, 0.21, 0.006, 0.014);
    }
  }
  root.add(k.finish());
}
