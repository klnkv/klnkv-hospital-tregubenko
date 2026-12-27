import * as T from "three";
import { kit } from "./setKit";
import { roomsOn, rw, rd } from "./layout";
import { CLEAR_H } from "./constants";
export const staffIds = ["F1-127", "F1-128", "F2-TOMA"] as const;
export type StaffId = (typeof staffIds)[number];
export type StoryId = StaffId | "service" | "archive";
const lead = 0x36393a,
  wall = 0xddddda,
  black = 0x191a1b,
  steel = 0xa9acac,
  white = 0xf4f3ec,
  ash = 0x858782;
const pi = Math.PI;
// The archive uses the north wall of the east wing. Preserve the original camera origin.
export function episodeSet(id: StoryId, dressOnly = false) {
  const k = kit(),
    { box: b, tube: c, light, decal, root } = k;
  const room = roomsOn(id === "F2-TOMA" ? "F2" : "F1").find((r) => r.id === id);
  const W = room ? rw(room) : id === "archive" ? 12.8 : 12,
    D = room ? rd(room) : 9,
    H = room ? CLEAR_H[room.floor] : 3.45;
  let seed = 229;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function label(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ry = 0,
  ) {
    decal(
      x,
      y,
      z,
      w,
      h,
      (ctx) => {
        ctx.fillStyle = "#202223";
        ctx.fillRect(0, 0, 768, 512);
        ctx.fillStyle = "#efeee6";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 132px Arial";
        ctx.scale(1, Math.min(2.8, (w / h) * 0.67));
        ctx.fillText(text, 384, 256 / Math.min(2.8, (w / h) * 0.67), 695);
      },
      ry,
    );
  }
  function door(x: number, z: number, ry = 0, industrial = false) {
    const w = industrial ? 2.15 : 1.19,
      h = industrial ? 2.6 : 2.19;
    const panel = (
      f: "iron" | "enamel" | "oak",
      cl: number,
      u: number,
      y: number,
      d: number,
      sx: number,
      sy: number,
      sz: number,
    ) =>
      b(
        f,
        cl,
        x + u * Math.cos(ry) + d * Math.sin(ry),
        y,
        z - u * Math.sin(ry) + d * Math.cos(ry),
        sx,
        sy,
        sz,
        ry,
      );
    panel("iron", black, 0, h / 2, 0, w + 0.18, h + 0.16, 0.095);
    const count = industrial ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = w / count,
        u = industrial ? (i - 0.5) * a : 0;
      panel(
        "iron",
        industrial ? 0x505454 : 0x7f817e,
        u,
        h / 2,
        0.067,
        a - 0.018,
        h - 0.035,
        0.068,
      );
      panel("iron", steel, u, 0.178, 0.107, a - 0.055, 0.32, 0.014);
      for (let j = 0; j < 4; j++)
        panel(
          "iron",
          steel,
          u - a * 0.498 * (i === 0 ? 1 : -1),
          0.32 + j * 0.58,
          0.122,
          0.064,
          0.144,
          0.055,
        );
      if (industrial) {
        for (let j = 0; j < 5; j++)
          panel(
            "iron",
            lead,
            u,
            0.55 + j * 0.43,
            0.109,
            a - 0.026,
            0.034,
            0.021,
          );
        panel(
          "iron",
          wall,
          u + (i === 0 ? 1 : -1) * 0.39,
          1.17,
          0.182,
          0.036,
          0.52,
          0.052,
        );
      } else {
        panel("iron", lead, u, 1.63, 0.115, 0.48, 0.44, 0.04);
        panel("enamel", 0xc7cecc, u, 1.63, 0.14, 0.415, 0.373, 0.02);
        panel("iron", black, 0.415, 1.04, 0.14, 0.082, 0.236, 0.055);
        panel("iron", white, 0.344, 1.057, 0.197, 0.197, 0.029, 0.036);
      }
    }
  }
  function strip(x: number, z: number, w = 1.8) {
    b("iron", ash, x, H - 0.102, z, w, 0.115, 0.34);
    for (let i of [-1, 1])
      c("lamp", white, x, H - 0.176, z + i * 0.078, 0.029, w - 0.09, "x");
  }
  function paper(x: number, y: number, z: number, w = 0.24, d = 0.31) {
    for (let j = 0; j < 4; j++)
      b(
        "paper",
        0xdfdfd9,
        x,
        y + 0.002 + j * 0.004,
        z,
        w,
        0.004,
        d,
        (rand() - 0.5) * 0.15,
      );
    b("form", white, x, y + 0.017, z, w, 0.0015, d);
    b(
      "iron",
      lead,
      x - w * 0.37,
      y + 0.0182,
      z - d * 0.43,
      0.025,
      0.001,
      0.0028,
      -0.33,
    );
  }
  function telephone(x: number, y: number, z: number) {
    b("iron", black, x, y + 0.009, z, 0.087, 0.018, 0.17);
    b("iron", steel, x + 0.044, y + 0.011, z - 0.032, 0.003, 0.005, 0.021);
    b("iron", steel, x - 0.044, y + 0.011, z - 0.023, 0.003, 0.005, 0.036);
    b("iron", ash, x, y + 0.019, z - 0.078, 0.018, 0.002, 0.002);
    c("iron", ash, x, y + 0.019, z + 0.078, 0.004, 0.002);
    b("shine", 0x4e5153, x, y + 0.019, z, 0.078, 0.003, 0.149);
    for (let i = 0; i < 4; i++)
      b("lamp", wall, x, y + 0.022, z - 0.045 + i * 0.013, 0.048, 0.001, 0.003);
  }
  function table(x: number, z: number, w: number, d: number, h = 0.795) {
    b("oak", ash, x, h - 0.032, z, w, 0.064, d);
    for (let s of [-1, 1])
      for (let t of [-1, 1])
        b(
          "iron",
          lead,
          x + s * (w * 0.5 - 0.065),
          h / 2 - 0.03,
          z + t * (d * 0.5 - 0.064),
          0.046,
          h - 0.06,
          0.046,
        );
    b("iron", lead, x, h - 0.113, z - d / 2 + 0.07, w - 0.11, 0.112, 0.038);
  }
  function chair(x: number, z: number) {
    for (let s of [-1, 1])
      for (let j of [-1, 1])
        c(
          "iron",
          lead,
          x + s * 0.2,
          j === 1 ? 0.461 : 0.22,
          z + j * 0.207,
          0.019,
          j === 1 ? 0.922 : 0.44,
        );
    b("cloth", 0x525553, x, 0.45, z, 0.49, 0.076, 0.5);
    b("cloth", 0x4a4b4a, x, 0.82, z + 0.21, 0.49, 0.238, 0.077);
  }
  function radiator(x: number, z: number) {
    for (let j = -7; j <= 7; j++) {
      b("enamel", 0xadafae, x + j * 0.098, 0.49, z, 0.074, 0.69, 0.18);
      b("enamel", 0xecece9, x + j * 0.098, 0.49, z + 0.092, 0.036, 0.61, 0.014);
    }
    for (let y of [0.215, 0.753]) c("iron", ash, x, y, z, 0.045, 1.76, "x");
  }
  function windowAt(x: number, z: number, w: number) {
    b("iron", lead, x, 1.91, z, w + 0.14, 1.91, 0.092);
    b("lamp", 0xe9edf0, x, 1.91, z + 0.055, w, 1.8, 0.024);
    for (let i = -2; i <= 2; i++)
      b("enamel", ash, x + (i * w) / 4, 1.91, z + 0.083, 0.051, 1.86, 0.059);
    for (let i of [-0.88, 0.38, 0.88])
      b("enamel", ash, x, 1.91 + i, z + 0.084, w, 0.056, 0.065);
    for (let j = 0; j < 15; j++)
      b(
        "iron",
        0x898b8b,
        x,
        2.818 - j * 0.055,
        z + 0.148,
        w + 0.07,
        0.014,
        0.067,
        0,
        0,
        0.35,
      );
    b("enamel", wall, x, 0.96, z + 0.11, w + 0.27, 0.08, 0.33);
    radiator(x, z + 0.13);
  }
  function board(x: number, z: number, w: number, count: number) {
    b("oak", 0x4b4844, x, 1.64, z, w, 1.25, 0.075);
    for (let s of [-1, 1])
      b("iron", steel, x, 1.64 + s * 0.639, z, w + 0.03, 0.037, 0.077);
    for (let j = 0; j < count; j++) {
      const u = x + (rand() - 0.5) * (w - 0.32),
        y = 1.64 + (rand() - 0.5) * 0.89,
        a = (rand() - 0.5) * 0.31;
      const dz = z + 0.05 + j * 0.00057;
      b(
        "form",
        j % 2 ? 0xc9c8be : white,
        u,
        y,
        dz,
        0.212,
        0.298,
        0.00045,
        0,
        a,
      );
      c(
        "iron",
        black,
        u - 0.123 * Math.sin(a),
        y + 0.123 * Math.cos(a),
        dz + 0.006,
        0.009,
        0.012,
        "z",
      );
    }
  }
  if (!dressOnly && id !== "service") {
    const extra = id === "archive" ? 1.2 : 0;
    const isPost = id === "F2-TOMA";
    b(
      "stone",
      0x585958,
      0,
      -0.092,
      extra / 2,
      W + 0.26,
      0.18,
      D + extra + 0.28,
    );
    const n = Math.round(W / 0.63),
      m = Math.round((D + extra) / 0.63);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const v = 115 + Math.floor(rand() * 15);
        b(
          "tile",
          v * 0x010101,
          -W / 2 + ((i + 0.5) * W) / n,
          0.002,
          -D / 2 + ((j + 0.5) * (D + extra)) / m,
          W / n - 0.006,
          0.009,
          (D + extra) / m - 0.006,
        );
      }
    for (let s of [-1, 1]) {
      for (const [y, h, col] of [
        [H / 2, H, wall],
        [0.64, 1.28, 0x858a87],
        [0.078, 0.15, lead],
        [1.286, 0.045, lead],
        [H - 0.056, 0.105, steel],
      ]) {
        const th = h === H ? 0.15 : 0.18;
        b(
          "stucco",
          col,
          s * (W / 2 + 0.072),
          y,
          extra / 2,
          th,
          h,
          D + extra + 0.145,
        );
        if (s !== -1 || !isPost)
          b(
            "stucco",
            col,
            0,
            y,
            s * (D / 2 + 0.072) + (s === 1 ? extra : 0),
            W,
            h,
            th,
          );
      }
    }
    b("stucco", 0xb4b5b3, 0, H + 0.074, extra / 2, W, 0.15, D + extra);
    if (isPost) {
      b("tile", ash, 0, -0.042, -D / 2 - 1.5, 22, 0.08, 3);
      b("stucco", wall, 0, H + 0.06, -D / 2 - 1.5, 22, 0.12, 3);
      b("stucco", wall, 0, H / 2, -D / 2 - 3.08, 22, H, 0.15);
      b("enamel", 0x797e7c, 0, 0.65, -D / 2 - 2.984, 22, 1.3, 0.044);
      for (let x of [-5.2, 0.9, 6.1]) {
        door(x, -D / 2 - 2.94);
        strip(x, -D / 2 - 1.5);
      }
      label("12", 0.9, 1.99, -D / 2 - 2.75, 0.27, 0.163);
      for (let s of [-1, 1]) {
        b(
          "stucco",
          wall,
          s * (W / 4 + 0.3),
          H / 2,
          -D / 2,
          (W - 1.2) / 2,
          H,
          0.16,
        );
        b(
          "enamel",
          0x878a88,
          s * (W / 4 + 0.3),
          0.645,
          -D / 2 + 0.086,
          (W - 1.2) / 2,
          1.29,
          0.042,
        );
        b("iron", lead, s * 0.6, 1.12, -D / 2, 0.062, 2.24, 0.245);
      }
      b("stucco", wall, 0, (H + 2.22) / 2, -D / 2, 1.2, H - 2.22, 0.16);
      light(0.9, 2.71, -D / 2 - 1.47, 15);
    } else {
      door(0, D / 2 + extra - 0.03, pi);
      if (id !== "archive") windowAt(0, -D / 2 + 0.025, 2.51);
    }
    for (let x of [-W * 0.23, W * 0.23])
      for (let z of [-D * 0.25, D * 0.25]) strip(x, z);
    light(-W * 0.18, H - 0.55, -D * 0.18, 13, 10, true);
    light(W * 0.24, H - 0.55, D * 0.21, 11, 10);
  }
  if (id === "service") {
    // The platform is level with the truck bed. A shallow slope continues to the yard.
    if (!dressOnly) b("stone", 0x565859, 0, -0.48, 0, 34, 0.21, 27);
    b("stone", 0x848786, 0, -0.174, -1.55, 11, 0.39, 5.16);
    b("stone", 0x8e9090, 0, -0.26, 3.49, 3.4, 0.169, 5.07, 0, 0, 0.079);
    b("stucco", 0x959797, 0, 2.93, -4.26, dressOnly ? 11 : 33, 6.82, 0.51);
    for (let i = dressOnly ? -3 : -9; i <= (dressOnly ? 3 : 9); i++) {
      b("iron", lead, i * 1.82, 2.97, -3.998, 0.026, 6.73, 0.036);
      for (let j = 0; j < 3; j++)
        b(
          "stone",
          0x656869,
          i * 1.82,
          0.17 + j * 0.39,
          -3.95,
          1.802,
          0.384,
          0.105,
        );
    }
    for (let y of [1.16, 3.21, 5.34])
      b("stone", 0x636464, 0, y, -3.932, dressOnly ? 11 : 33, 0.074, 0.142);
    door(0, -3.82, 0, true);
    label("№ 6", 0, 2.916, -3.83, 0.58, 0.245);
    for (let s of [-1, 1]) {
      windowAt(s * 4.17, -3.86, 2.67);
      c("iron", lead, s * 2.22, 2.22, -3.671, 0.079, 4.57);
      for (let j = 0; j < 5; j++)
        c("iron", steel, s * 2.22, 0.21 + j * 0.84, -3.671, 0.096, 0.058);
      for (let j = 0; j < 6; j++)
        c("iron", steel, s * 1.65, 0.51 - j * 0.077, 1 + j, 0.029, 1);
      b("iron", steel, s * 1.65, 0.814, 3.5, 0.072, 0.059, 5.05, 0, 0, 0.078);
      b("iron", lead, s * 1.65, 0.35, 3.5, 0.036, 0.053, 5.05, 0, 0, 0.078);
      for (let j = 0; j < 4; j++)
        c("iron", ash, s * (1.72 + j * 1.22), 0.52, 0.92, 0.03, 1);
      c("iron", steel, s * 3.58, 1, 0.92, 0.036, 3.79, "x");
      b("iron", lead, s * 3.12, 1.83, -0.55, 0.101, 3.69, 0.101);
      b("iron", lead, s * 3.12, 3.55, -2.18, 0.105, 0.18, 3.65);
    }
    b("iron", 0x525253, 0, 3.72, -2.13, 6.81, 0.135, 4.06);
    for (let j = -15; j <= 15; j++)
      b("iron", ash, j * 0.22, 3.8, -2.13, 0.042, 0.058, 4.07);
    for (let j of [-1, 1])
      c("lamp", white, j * 1.42, 3.55, -2.21, 0.038, 1.76, "x");
    light(0.16, 3.01, -1.5, 23, 11, true);
    for (let s of [-1, 1])
      for (let i = 0; i < 22; i++)
        b(
          "shine",
          0x454648,
          0.1 + s * 0.405,
          0.023,
          -3.56 + i * 0.18,
          0.061,
          0.002,
          0.169,
        );
    // Broken, shallow edges for rainwater. Keep the platform grain visible.
    const wet = new T.MeshStandardMaterial({
      color: 0x45494a,
      roughness: 0.12,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
    });
    for (let i = 0; i < 18; i++) {
      const shape = new T.Shape();
      const px = rand() * 8 - 4,
        pz = rand() * 3.45 - 3.06,
        w = 0.095 + rand() * 0.46,
        d = 0.05 + rand() * 0.228;
      const phase = rand() * Math.PI * 2;
      for (let j = 0; j <= 48; j++) {
        const u = (j / 48) * Math.PI * 2;
        const r =
          0.8 +
          0.14 * Math.cos(5 * u + phase) +
          0.12 * Math.sin(3 * u) +
          0.045 * Math.sin(13 * u + phase);
        const a = r * w * Math.cos(u),
          e = d * r * Math.sin(u);
        if (j === 0) shape.moveTo(a, e);
        else shape.lineTo(a, e);
      }
      const patch = new T.Mesh(new T.ShapeGeometry(shape), wet);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(px, 0.0218 + i * 0.000013, pz);
      patch.receiveShadow = true;
      root.add(patch);
    }
    // Drain grate at the foot of the canopy, anchor bolts and expansion joints.
    for (const side of [-1, 1]) {
      const x = side * 3.12;
      b("iron", lead, x, 0.035, -0.55, 0.258, 0.018, 0.258);
      for (const a of [-1, 1])
        for (const d of [-1, 1])
          c(
            "iron",
            steel,
            x + a * 0.096,
            0.047,
            -0.55 + d * 0.096,
            0.013,
            0.017,
          );
      b("iron", black, side * 2.43, 0.022, 0.667, 1.24, 0.005, 0.243);
      for (let i = 0; i < 31; i++)
        b(
          "iron",
          ash,
          side * 2.43 - 0.592 + i * 0.0395,
          0.026,
          0.667,
          0.018,
          0.008,
          0.23,
        );
      for (let j = 0; j < 3; j++)
        b(
          "stone",
          lead,
          side * (0.98 + j * 1.67),
          0.0213,
          -1.4,
          0.006,
          0.0005,
          4.81,
        );
    }
    const truck = kit(),
      q = truck.box,
      t = truck.tube;
    q("iron", lead, 0, 0.319, 0, 1.13, 0.095, 1.94);
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        t("enamel", black, s * 0.407, 0.132, j * 0.712, 0.123, 0.085, "x");
        t("iron", steel, s * 0.407, 0.132, j * 0.712, 0.072, 0.104, "x");
        t("iron", lead, s * 0.407, 0.132, j * 0.712, 0.027, 0.133, "x");
        q("iron", ash, s * 0.407, 0.241, j * 0.714, 0.055, 0.125, 0.069);
      }
      t("iron", steel, s * 0.493, 0.735, 0.924, 0.029, 0.84);
      t("iron", steel, s * 0.493, 0.514, 0, 0.023, 1.73, "z");
    }
    t("iron", steel, 0, 1.135, 0.924, 0.031, 1.021, "x");
    // Sealed crate with battens, steel strapping, nails and corner plates.
    q("oak", 0x574f48, 0, 0.947, -0.066, 1.02, 1.148, 1.688);
    for (let s of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        q(
          "oak",
          j % 2 ? 0xb3a795 : 0x958b7e,
          s * 0.514,
          0.45 + j * 0.14,
          -0.07,
          0.022,
          0.134,
          1.68,
        );
        q(
          "oak",
          j % 2 ? 0x968778 : 0xb3a795,
          0,
          0.45 + j * 0.14,
          s * 0.85 - 0.07,
          1.04,
          0.134,
          0.025,
        );
      }
      for (let y of [0.43, 1.459]) {
        q("oak", 0xc7b8a1, s * 0.545, y, -0.07, 0.048, 0.106, 1.734);
        q("oak", 0xbaa991, 0, y, s * 0.888 - 0.07, 1.132, 0.106, 0.049);
        for (let j of [-0.475, 0.475])
          t("iron", lead, j, y, s * 0.917 - 0.07, 0.012, 0.012, "z");
      }
      for (let j of [-0.48, 0.48]) {
        q("iron", lead, s * 0.579, 0.96, j - 0.07, 0.025, 1.18, 0.056);
        q("iron", steel, s * 0.592, 1.114, j - 0.07, 0.025, 0.081, 0.069);
      }
      q("iron", lead, 0, 1.547, s * 0.48 - 0.07, 1.18, 0.021, 0.056);
      q("iron", black, 0, 1.148, s * 0.884 - 0.07, 0.264, 0.044, 0.067);
    }
    for (let j = 0; j < 7; j++)
      q("oak", 0xb0a28c, -0.45 + j * 0.15, 1.519, -0.07, 0.145, 0.029, 1.71);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 8; j++)
        for (const z of [-0.811, 0.662]) {
          t("iron", lead, side * 0.528, 0.45 + j * 0.14, z, 0.008, 0.008, "x");
          t("iron", steel, side * 0.533, 0.45 + j * 0.14, z, 0.004, 0.003, "x");
        }
      for (const z of [-0.55, 0.41])
        for (const y of [0.442, 1.097, 1.136, 1.451])
          t("iron", wall, side * 0.608, y, z, 0.009, 0.012, "x");
      for (const y of [0.435, 1.457])
        for (const z of [-0.883, 0.743])
          t("iron", lead, side * 0.576, y, z, 0.011, 0.019, "x");
    }
    const cart = truck.finish();
    cart.name = "crate";
    cart.position.set(0.1, 0.021, -1.29);
    root.add(cart);
  } else if (id === "F1-127") {
    for (let s of [-1, 1]) {
      for (let j = 0; j < 14; j++) {
        let z = -4 + j * 0.586;
        b("iron", lead, s * 2.965, 1.066, z, 0.563, 2.01, 0.582);
        b(
          "enamel",
          j % 3 ? 0x737977 : 0x949893,
          s * 2.661,
          1.053,
          z,
          0.05,
          1.942,
          0.564,
        );
        for (let y of [0.21, 1.73])
          for (let i = 0; i < 5; i++)
            b("iron", lead, s * 2.63, y + i * 0.033, z, 0.019, 0.013, 0.294);
        for (const y of [0.363, 1.556]) {
          c("iron", steel, s * 2.617, y, z - 0.244, 0.013, 0.107);
          for (const d of [-1, 1])
            c("iron", lead, s * 2.617, y + d * 0.037, z - 0.244, 0.014, 0.008);
        }
        c("iron", steel, s * 2.584, 1.023, z + 0.152, 0.022, 0.008, "x");
        b("iron", black, s * 2.579, 1.023, z + 0.152, 0.004, 0.021, 0.005);
        for (const d of [-1, 1])
          c("iron", lead, s * 2.608, 1.539, z + d * 0.069, 0.005, 0.012, "x");
        b("iron", black, s * 2.618, 1.018, z + 0.152, 0.065, 0.165, 0.035);
        b("iron", wall, s * 2.624, 1.538, z, 0.023, 0.088, 0.166);
      }
      for (let j of [-2, 1.48]) {
        table(s * 1.72, j, 0.495, 2.8, 0.43);
        for (let i = 0; i < 4; i++)
          b(
            "oak",
            0xafa393,
            s * 1.72 - 0.18 + i * 0.12,
            0.443,
            j,
            0.112,
            0.028,
            2.8,
          );
      }
      for (let j = 0; j < 19; j++)
        b(
          "shine",
          0x515452,
          s * 0.403,
          0.014,
          4.93 - j * 0.29,
          0.068,
          0.007,
          0.27,
        );
    }
    for (let j = 0; j < 4; j++)
      b(
        "cloth",
        j % 2 ? white : steel,
        1.7,
        0.483 + j * 0.052,
        1.17,
        0.371,
        0.05,
        0.523,
        j * 0.035,
      );
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        b(
          "cloth",
          ash,
          1.7,
          0.47 + i * 0.052 + j * 0.004,
          1.436,
          0.366,
          0.0018,
          0.006,
        );
    telephone(1.65, 0.457, 1.666);
  } else if (id === "F1-128") {
    table(0, 0, 2.54, 1.15);
    chair(-0.56, 0.918);
    chair(0.56, 0.918);
    telephone(0.53, 0.795, 0.257);
    paper(-0.68, 0.795, -0.021);
    const cut = new T.LatheGeometry(
      [
        [0.001, 0],
        [0.019, 0.012],
        [0.02, 0.014],
        [0.012, 0.021],
        [0, 0.021],
      ].map(([r, y]) => new T.Vector2(r, y)),
      10,
    ).toNonIndexed();
    const tones: number[] = [];
    for (let i = 0; i < cut.attributes.position.count; i += 3) {
      const v = [0.12, 0.75, 0.42, 0.97, 0.22, 0.6, 0.34][((i / 3) * 5) % 7];
      for (let j = 0; j < 3; j++) tones.push(v * 0.94, v * 0.98, v);
    }
    cut.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
    const jewel = new T.Mesh(
      cut,
      new T.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.045,
        metalness: 0.28,
        emissive: 0x151515,
        flatShading: true,
        side: T.DoubleSide,
      }),
    );
    jewel.position.set(0.037, 0.807, 0.202);
    jewel.rotation.z = 0.69;
    jewel.castShadow = true;
    root.add(jewel);
    b("cloth", 0x282929, 0, 0.797, 0.2, 0.279, 0.004, 0.22);
    c("iron", lead, -0.92, 0.82, -0.314, 0.135, 0.05);
    c("iron", lead, -0.92, 1.116, -0.314, 0.015, 0.568, "y");
    b("iron", lead, -0.639, 1.499, -0.314, 0.613, 0.032, 0.032, 0, 0.34);
    c("iron", ash, -0.35, 1.52, -0.314, 0.125, 0.175);
    c("lamp", white, -0.35, 1.429, -0.314, 0.12, 0.008);
    if (!dressOnly) light(-0.35, 1.396, -0.314, 1.55, 2);
    for (const x of [-2.16, 2.16]) {
      b("enamel", ash, x, 0.56, -4.53, 1.72, 1.02, 0.64);
      b("oak", wall, x, 1.088, -4.53, 1.776, 0.059, 0.741);
      for (let j = -1; j <= 1; j++)
        for (let i = 0; i < 4; i++) {
          b(
            "enamel",
            0xbabcb8,
            x + j * 0.544,
            0.226 + i * 0.231,
            -4.19,
            0.532,
            0.219,
            0.047,
          );
          b(
            "iron",
            lead,
            x + j * 0.544,
            0.226 + i * 0.231,
            -4.141,
            0.226,
            0.028,
            0.052,
          );
        }
    }
    board(2.15, -4.88, 1.86, 14);
  } else if (id === "F2-TOMA") {
    // North doorway remains clear. The desk faces the hall.
    b("oak", 0x535450, -1.35, 0.53, -1.17, 4.34, 1.055, 0.78);
    b("enamel", 0xd2d0ca, -1.35, 1.085, -1.17, 4.48, 0.07, 0.94);
    for (let j = 0; j < 27; j++)
      b("oak", 0x89887f, -3.427 + j * 0.16, 0.557, -1.573, 0.145, 0.932, 0.029);
    b("iron", black, -1.35, 0.096, -1.598, 4.36, 0.115, 0.031);
    b("oak", 0x777874, -3.187, 0.524, 0.106, 0.665, 1.039, 1.826);
    b("enamel", wall, -3.187, 1.085, 0.116, 0.74, 0.07, 1.887);
    chair(-1.58, -0.27);
    for (const j of [-1, 1]) paper(-0.74 + j * 0.124, 1.12, -1.167);
    b("enamel", black, -2.54, 1.18, -1.119, 0.309, 0.121, 0.241);
    c("iron", lead, -2.54, 1.274, -1.134, 0.036, 0.309, "x");
    for (let s of [-1, 1])
      c("iron", lead, -2.54 + s * 0.132, 1.26, -1.134, 0.051, 0.091);
    for (let i = 0; i < 10; i++)
      b(
        "enamel",
        wall,
        -2.639 + (i % 5) * 0.048,
        1.241,
        -1.027 - 0.034 * Math.floor(i / 5),
        0.035,
        0.012,
        0.023,
      );
    b("iron", steel, 0.316, 1.13, -1.161, 0.544, 0.02, 0.38);
    for (let i of [-1, 1])
      b("iron", steel, 0.316, 1.15, -1.161 + i * 0.18, 0.544, 0.04, 0.016);
    const ceramic = new T.MeshStandardMaterial({
      color: 0xe9ebe8,
      roughness: 0.28,
      side: T.DoubleSide,
    });
    function vessel(x: number, z: number, profile: number[][]) {
      const mesh = new T.Mesh(
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          48,
        ),
        ceramic,
      );
      mesh.position.set(x, 1.14, z);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    vessel(0.254, -1.151, [
      [0, 0],
      [0.069, 0],
      [0.071, 0.005],
      [0.089, 0.012],
      [0.118, 0.035],
      [0.121, 0.039],
      [0.118, 0.042],
      [0.111, 0.041],
      [0.079, 0.018],
      [0.062, 0.012],
      [0, 0.012],
    ]);
    vessel(0.482, -1.221, [
      [0, 0],
      [0.04, 0],
      [0.049, 0.123],
      [0.05, 0.131],
      [0.047, 0.134],
      [0.044, 0.131],
      [0.043, 0.119],
      [0.036, 0.008],
      [0, 0.008],
    ]);
    const ear = new T.Mesh(
      new T.TorusGeometry(0.033, 0.005, 8, 36, Math.PI * 1.18),
      ceramic,
    );
    ear.position.set(0.515, 1.214, -1.213);
    ear.rotation.z = -1.82;
    ear.castShadow = true;
    root.add(ear);
    for (const side of [-1, 1]) {
      b("iron", steel, 0.316 + side * 0.265, 1.15, -1.161, 0.014, 0.04, 0.347);
      c("iron", lead, 0.316, 1.17, -1.161 + side * 0.18, 0.005, 0.548, "x");
    }
    for (const x of [0.254, 0.482]) {
      const z = x === 0.254 ? -1.151 : -1.221,
        r = x === 0.254 ? 0.117 : 0.048;
      const rim = new T.Mesh(
        new T.TorusGeometry(r, 0.0016, 6, 52),
        new T.MeshStandardMaterial({ color: 0x454747 }),
      );
      rim.position.set(x, x === 0.254 ? 1.182 : 1.274, z);
      rim.rotation.x = Math.PI / 2;
      root.add(rim);
    }
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const x = s * (2.37 + j * 1.033);
        b("enamel", 0xbdbeb7, x, 1.17, 2.987, 1.02, 2.26, 0.71);
        for (let i = 0; i < 6; i++) {
          b("iron", lead, x, 0.312 + i * 0.347, 2.624, 0.903, 0.322, 0.039);
          for (let m = 0; m < 11; m++)
            b(
              "enamel",
              m % 3 ? steel : wall,
              x - 0.403 + m * 0.08,
              0.312 + i * 0.347,
              2.588,
              0.072,
              0.29,
              0.059,
            );
        }
      }
    // Trolley with two trays and four castors.
    for (let s of [-1, 1])
      for (let j of [-1, 1]) {
        c(
          "iron",
          steel,
          2.36 + s * 0.421,
          0.562,
          -1.255 + j * 0.232,
          0.018,
          0.926,
        );
        c(
          "iron",
          lead,
          2.36 + s * 0.421,
          0.103,
          -1.255 + j * 0.232,
          0.084,
          0.045,
          "x",
        );
      }
    for (const y of [0.28, 0.919])
      b("iron", steel, 2.36, y, -1.255, 0.886, 0.046, 0.514);
    for (let i = 0; i < 6; i++)
      c("enamel", white, 2.08 + i * 0.103, 1.015, -1.243, 0.042, 0.147);
  } else {
    for (let x of [-4.96, -3.13, 3.13, 4.96])
      for (let z of [-3.45, -1.653, 0.144, 1.941]) {
        for (let j = 0; j < 7; j++) {
          const y = 0.11 + j * 0.404;
          b("iron", 0x6a6c6b, x, y, z, 1.773, 0.038, 0.58);
          if (j === 6) break;
          if ((j + Math.round(x)) % 3 === 0) {
            for (let m = 0; m < 17; m++) {
              const u = x - 0.785 + m * 0.098,
                h = 0.259 + rand() * 0.097;
              b(
                "cloth",
                m % 3 ? 0x666966 : 0x988f85,
                u,
                y + h / 2 + 0.02,
                z,
                0.093,
                h,
                0.427,
              );
              b("paper", wall, u, y + 0.223, z + 0.216, 0.061, 0.112, 0.006);
              c("iron", black, u, y + 0.09, z + 0.217, 0.015, 0.008, "z");
            }
          } else {
            for (let m = 0; m < 4; m++) {
              const u = x - 0.654 + m * 0.435;
              b(
                "paper",
                rand() < 0.5 ? 0xb3a899 : 0x938a78,
                u,
                y + 0.168,
                z,
                0.398,
                0.296,
                0.491,
              );
              b("paper", 0xc7bba9, u, y + 0.32, z, 0.415, 0.048, 0.509);
              for (const s of [-1, 1]) {
                b(
                  "paper",
                  wall,
                  u,
                  y + 0.18,
                  z + s * 0.248,
                  0.224,
                  0.116,
                  0.007,
                );
                b(
                  "iron",
                  lead,
                  u,
                  y + 0.18,
                  z + s * 0.254,
                  0.138,
                  0.016,
                  0.005,
                );
              }
            }
          }
        }
        for (let s of [-1, 1])
          for (let j of [-1, 1])
            b(
              "iron",
              lead,
              x + s * 0.874,
              1.31,
              z + j * 0.277,
              0.036,
              2.62,
              0.045,
            );
      }
    board(-0.752, -4.297, 3.51, 116);
    for (const x of [-0.877, -0.627])
      c("iron", lead, x, 2.643, -4.182, 0.005, 0.014, "z");
    decal(-0.752, 2.551, -4.187, 0.297, 0.21, "sets/archive.svg");
    table(-0.374, -2.489, 2.405, 1.121);
    chair(-0.921, -1.582);
    telephone(0.361, 0.795, -2.346);
    paper(-0.453, 0.795, -2.435);
    paper(-1.041, 0.795, -2.618);
    for (let j = 0; j < 5; j++)
      b(
        "paper",
        j % 2 ? 0xd9d0bc : 0x857c6e,
        -1.267,
        0.813 + 0.036 * j,
        -2.33,
        0.273,
        0.036,
        0.328,
        j * 0.025,
      );
    for (const x of [-4.96, -3.13, 3.13, 4.96])
      for (const z of [-3.45, -1.653, 0.144, 1.941]) {
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++)
            c(
              "iron",
              steel,
              x + s * 0.873,
              0.11 + 0.404 * i,
              z + 0.301,
              0.011,
              0.014,
              "z",
            );
        for (let j = 0; j < 6; j++) {
          if ((j + Math.round(x)) % 3 === 0) continue;
          for (let m = 0; m < 4; m++) {
            const u = x - 0.654 + m * 0.435;
            for (let i = 0; i < 3; i++)
              b(
                "paper",
                0x686962,
                u - 0.018,
                0.265 + j * 0.404 + i * 0.013,
                z + 0.254,
                0.099 - 0.013 * i,
                0.003,
                0.002,
              );
            for (const d of [-1, 1])
              c(
                "iron",
                lead,
                u + d * 0.178,
                0.261 + j * 0.404,
                z + 0.249,
                0.007,
                0.009,
                "z",
              );
          }
        }
      }
    const entry = kit();
    entry.box("iron", lead, 1.413, 1.11, -4.016, 1.28, 2.22, 0.119);
    entry.box("oak", 0x737371, 1.413, 1.073, -3.93, 1.119, 2.14, 0.084);
    entry.box("iron", steel, 1.413, 0.172, -3.878, 1.072, 0.286, 0.019);
    entry.box("iron", lead, 1.825, 1.009, -3.86, 0.084, 0.241, 0.048);
    const handle = new T.Group();
    handle.name = "handle";
    handle.position.set(1.825, 1.036, -3.741);
    const grip = new T.Mesh(
      new T.CylinderGeometry(0.019, 0.019, 0.208, 16),
      new T.MeshStandardMaterial({
        color: 0xdddddd,
        metalness: 0.39,
        roughness: 0.36,
      }),
    );
    grip.rotation.z = pi / 2;
    grip.position.x = -0.094;
    handle.add(grip);
    entry.tube("iron", steel, 1.825, 1.036, -3.798, 0.023, 0.115, "z");
    const reveal = entry.finish();
    reveal.add(handle);
    reveal.position.x = 0.215;
    reveal.name = "B1-door";
    reveal.visible = false;
    root.add(reveal);
  }
  if (dressOnly && id === "archive") light(0.4, 2.88, -1.48, 10, 6.4);
  root.name = id;
  return k.finish();
}
