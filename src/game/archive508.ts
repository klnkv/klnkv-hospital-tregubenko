import { publicUrl } from "./constants";

// Local metres, origin at room centre on slab datum. +x east, +z south.
// Interleaved XYZ, sRGB, UV. U bands select plain, paper, A4, bundles and surfaces.
export const archiveFiles = (small: boolean, atlas: "files" | "bundles" | "surfaces") =>
  publicUrl("f5-508/" + atlas + (small ? "-512.webp" : ".webp"));

// Add only approved, outlined SVGs. No browser-language inference.
const signs = new Map(["ru", "uk", "en", "es", "zh", "ja"].map((code) => [code, code + ".svg"]));
export function watchArchiveSign(set: (url: string) => void) {
  const html = document.documentElement;
  let previous = "";
  function update() {
    const file = signs.get(html.lang.toLowerCase().split("-")[0]) ?? signs.get("ru")!;
    if (previous !== file) set(publicUrl("f5-508/" + file));
    previous = file;
  }
  const observer = new MutationObserver(update);
  observer.observe(html, { attributes: true, attributeFilter: ["lang"] });
  update();
  return () => observer.disconnect();
}

type Point = [number, number, number];
export function archiveVertices(small: boolean) {
  const out: number[] = [];
  let seed = 1984;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const steel = 0x515450,
    dark = 0x2d302e,
    wood = 0x795942,
    paper = 0xe2c894;
  // Four quadrants per image. A4 ink always stays separate.
  const VENEER = 9,
    ENAMEL = 10,
    FLOOR = 11,
    PLASTER = 12;
  // Last UV band is a single local atlas. No names, generated case data or translated ink.
  const YEAR = 13, LEDGER = 14, COVER = 15, EDGES = 16;
  const bell = (v: number) => Math.exp(-v * v);
  function pixel(p: Point, tile: number, u: number, v: number, r: number, g: number, b: number) {
    if (tile === 4) {
      out.push(...p, 1, 1, 1, 2 + u, v);
      return;
    }
    // Static fill around overhead tubes, falloff at corners and a warm reading lamp.
    const [x, y, z] = p;
    const lamp = bell((x + 0.89) / 0.7) * bell((z - 1.34) / 0.59) * bell((y - 0.96) / 0.55);
    const window = bell((z + 4.9) / 1.75) * bell(x / 1.75);
    const pool = (0.5 + 0.5 * Math.cos((z * 2 * Math.PI) / 3)) * bell(x / 2.65);
    const fill = 0.77 + 0.19 * pool + 0.15 * window - 0.09 * bell((Math.abs(z) - 5) / 0.64);
    if (y < 3.1 && !(y > 1.12 && y < 1.2 && lamp > 0.92)) {
      r *= fill + lamp * 0.54;
      g *= fill + lamp * 0.34 + window * 0.03;
      b *= fill + lamp * 0.09 + window * 0.07;
    }
    if (tile >= YEAR) {
      const cell = tile - YEAR;
      const su = (cell % 2) * 0.5 + 0.012 + u * 0.476;
      const sv = (cell < 2 ? 0.5 : 0) + 0.012 + v * 0.476;
      out.push(...p, Math.min(r, 1), Math.min(g, 1), Math.min(b, 1), 16 + su, sv);
      return;
    }
    // Keep the original scans on file fronts. Give paper edges, carton lids,
    // shelf enamel and vinyl individual UVs without cropping the A4 sign.
    const extra = tile === 3 ? 8 : tile === 8 ? 10 : tile === ENAMEL ? 12 : tile === FLOOR ? 14 : 0;
    if (extra) {
      out.push(...p, Math.min(r, 1), Math.min(g, 1), Math.min(b, 1), extra + u, v);
      return;
    }
    const band = tile < 0 ? -1 : tile < 4 ? 0 : tile < 9 ? 4 : 6;
    const sub = tile < 5 ? tile : tile < 9 ? tile - 5 : tile - 9;
    const a = band < 0 ? -1 : band + (sub % 2) * 0.5 + 0.009 + 0.482 * u;
    const h = band < 0 ? 0 : (sub < 2 ? 0.5 : 0) + 0.009 + 0.482 * v;
    out.push(...p, Math.min(r, 1), Math.min(g, 1), Math.min(b, 1), a, h);
  }
  function face(a: Point, b: Point, c: Point, d: Point, rgb: number, tone: number, tile = -1) {
    const red = (rgb >> 16) / 255,
      green = ((rgb >> 8) & 255) / 255,
      blue = (rgb & 255) / 255;
    const span = Math.hypot(b[0] - a[0], b[2] - a[2]),
      height = Math.hypot(d[1] - a[1], d[2] - a[2], d[0] - a[0]);
    const variation = Math.abs(Math.sin(17 * a[0] + 9 * a[2] + 41 * a[1]));
    const put = (p: Point, u: number, v: number) => {
      const paperFace = tile === 0 || tile === 1 || tile === 2 || tile === 5 || tile === 6 || tile === 7;
      // Vary fading by face and darken the narrow recess under each shelf.
      const recessed = paperFace && Math.abs(p[0]) > 2.3;
      const t = tone * (recessed ? (0.94 - 0.19 * v) * (0.91 + variation * 0.17) : 0.87 + 0.13 * v);
      if (tile === ENAMEL || tile === VENEER) {
        const sx = Math.min(1, span / (tile === ENAMEL ? 1.3 : 2)),
          sy = Math.min(1, height / (tile === ENAMEL ? 1.3 : 1.05));
        u = u * sx + variation * (1 - sx);
        v = v * sy + (1 - variation) * (1 - sy);
      } else if (paperFace && variation > 0.6) u = 1 - u;
      pixel(p, tile, u, v, red * t, green * t, blue * t);
    };
    put(a, 0, 0);
    put(b, 1, 0);
    put(c, 1, 1);
    put(a, 0, 0);
    put(c, 1, 1);
    put(d, 0, 1);
  }
  const deskFiles = [
    [-0.744, 1.083],
    [-0.319, 1.083],
    [0.11, 1.083],
    [0.72, 1.083],
    [0.71, 1.585],
    [-0.776, 1.585],
  ];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    tile = -1,
    angle = 0,
    tone = 1,
  ) {
    if (tile < 0) {
      if (rgb === steel || rgb === 0x89867a || rgb === 0x282723) {
        tile = ENAMEL;
        rgb = rgb === steel ? 0xbfc4c3 : rgb === 0x89867a ? 0xffedd1 : 0x514b47;
      } else if (rgb === wood || rgb === 0x544134) {
        tile = VENEER;
        rgb = rgb === wood ? 0xdff8ff : 0xabcee2;
      } else if (rgb === paper || rgb === 0xddc798 || rgb === 0xe6d8b6 || rgb === 0xffefce) {
        tile = 3;
        rgb = 0xfffce9;
      }
    }
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const p = (i: number, j: number, k: number): Point => [
      x + (cos * i * w + sin * k * d) / 2,
      y + (j * h) / 2,
      z + (cos * k * d - sin * i * w) / 2,
    ];
    const a = p(-1, -1, 1),
      b = p(1, -1, 1),
      c = p(1, 1, 1),
      e = p(-1, 1, 1);
    const f = p(-1, -1, -1),
      g = p(1, -1, -1),
      l = p(1, 1, -1),
      m = p(-1, 1, -1);
    const side = tile < 0 ? -1 : tile >= VENEER ? tile : tile === 2 || tile === 7 ? EDGES : 3;
    face(a, b, c, e, rgb, tone, tile);
    face(g, f, m, l, rgb, tone * 0.72, side);
    face(f, a, e, m, rgb, tone * 0.82, side);
    face(b, g, l, c, rgb, tone * 0.76, side);
    if (tile === VENEER && w === 2 && h === 0.07) {
      // Warm reading circle and contact shadows for the six piles.
      const n = small ? 12 : 24;
      const vertex = (i: number, j: number) => {
        const u = i / n,
          v = j / (n / 2),
          pos = p(2 * u - 1, 1, 1 - 2 * v);
        const contact = deskFiles.reduce(
          (sum, [ox, oz]) => sum + bell((pos[0] - x - ox) / 0.167) * bell((pos[2] - oz) / 0.158),
          0,
        );
        const shade = 1 - 0.81 * contact;
        pixel(pos, VENEER, u, v, 0.95 * shade, 0.99 * shade, shade);
      };
      for (let j = 0; j < n / 2; j++)
        for (let i = 0; i < n; i++) {
          vertex(i, j);
          vertex(i + 1, j);
          vertex(i + 1, j + 1);
          vertex(i, j);
          vertex(i + 1, j + 1);
          vertex(i, j + 1);
        }
    } else face(e, c, l, m, rgb, tone, tile < 0 ? -1 : tile >= VENEER ? tile : tile === 7 || tile === 0 || tile === 5 ? 8 : 3);
    face(f, g, b, a, rgb, tone * (rgb === 0xfffce3 ? 1 : 0.49), side);
  }
  // Ring pairs give the seated blocking figure, lamp and chair a soft silhouette.
  function oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rgb: number,
    lean = 0,
  ) {
    const n = small ? 8 : 12;
    function pt(i: number, j: number): Point {
      const t = (i * 2 * Math.PI) / n,
        a = (j / 4 - 0.5) * Math.PI;
      return [
        x + Math.sin(t) * w * Math.cos(a),
        y + h * Math.sin(a),
        z + d * Math.cos(t) * Math.cos(a) + lean * Math.sin(a),
      ];
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++)
        face(
          pt(i, j),
          pt(i + 1, j),
          pt(i + 1, j + 1),
          pt(i, j + 1),
          rgb,
          0.62 + 0.11 * j + 0.08 * Math.sin((i * Math.PI * 2) / n),
        );
  }
  // Retain original dimensions and datum. Walls, door and window stay in world.ts.
  {
    // Original floor slab (6.8 x 10.2 x 0.04). Worn terrazzo with a
    // neutral tint and static contact shading instead of real-time shadow maps.
    const A: Point = [-3.4, 0, 5.1],
      B: Point = [3.4, 0, 5.1],
      C: Point = [3.4, 0, -5.1],
      D: Point = [-3.4, 0, -5.1];
    const edge = [A, B, C, D];
    face(D, C, B, A, dark, 1);
    for (let i = 0; i < 4; i++) {
      const a = edge[i],
        b = edge[(i + 1) % 4];
      face(a, b, [b[0], 0.04, b[2]], [a[0], 0.04, a[2]], dark, 1);
    }
    const n = small ? 16 : 28,
      rows = n * 1.5;
    const falloff = (d: number) => Math.exp(-d * d);
    function floorVertex(i: number, j: number) {
      const x = 6.8 * (i / n - 0.5),
        z = 10.2 * (j / rows - 0.5);
      const edgeLight =
        1 - 0.56 * falloff((Math.abs(x) - 3) / 0.73) - 0.23 * falloff((Math.abs(z) - 5.1) / 0.6);
      const table = falloff((x + 1.28) / 1.16) * falloff((z - 1.38) / 0.71);
      const chair = falloff((x + 1.28) / 0.5) * falloff((z - 2.19) / 0.52);
      const tone =
        edgeLight *
        (0.78 + 0.095 * Math.cos((2 * Math.PI * z) / 3)) *
        (1 - 0.8 * table) *
        (1 - 0.63 * chair);
      const mirror = (k: number) => Math.abs((k % 2) - 1);
      pixel(
        [x, 0.04, z],
        FLOOR,
        mirror((i * 4) / n),
        mirror((j * 6) / rows),
        0.84 * tone,
        0.91 * tone,
        0.98 * tone,
      );
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        floorVertex(i, j + 1);
        floorVertex(i + 1, j + 1);
        floorVertex(i + 1, j);
        floorVertex(i, j + 1);
        floorVertex(i + 1, j);
        floorVertex(i, j);
      }
  }
  // Interior finish only. The original walls, opening, glass and nav bounds remain in world.ts.
  // Subdivide the finish to bake proximity shading, avoiding extra lights or shadow passes.
  function finish(o: Point, a: Point, b: Point, ceiling = false, uN = 8, vN = 7) {
    const at = (i: number, j: number) => {
      const u = i / uN,
        v = j / vN;
      const p = o.map((q, k) => q + u * a[k] + v * b[k]) as Point;
      const [x, y, z] = p;
      const edge = bell((Math.abs(x) - 3.3) / 0.43) + bell((Math.abs(z) - 5) / 0.43);
      const low = y < 1.149;
      const tint = ceiling
        ? 0.3 + 0.45 * bell(x / 1.13) * (0.5 + 0.5 * Math.cos((z * 2 * Math.PI) / 3))
        : (0.84 - 0.35 * bell((y - 0.04) / 0.3) - 0.31 * bell((y - 3.3) / 0.33)) * (1 - 0.13 * edge);
      const flip = (k: number) => Math.abs((k % 2) - 1);
      const s = flip((x + 3.3) / 3.3),
        t = flip((z + 5) / 2.5);
      pixel(
        p,
        PLASTER,
        Math.abs(a[0]) > 0 ? s : t,
        ceiling ? t : y / 3.4,
        tint * (low ? 0.53 : 1),
        tint * (low ? 0.61 : 0.96),
        tint * (low ? 0.61 : 0.92),
      );
    };
    for (let j = 0; j < vN; j++)
      for (let i = 0; i < uN; i++) {
        at(i, j);
        at(i + 1, j);
        at(i + 1, j + 1);
        at(i, j);
        at(i + 1, j + 1);
        at(i, j + 1);
      }
  }
  finish([-3.277, 0.04, -4.977], [6.554, 0, 0], [0, 3.28, 0]);
  finish([-3.277, 3.317, -4.977], [6.554, 0, 0], [0, 0, 9.954], true, 12, 16);
  for (const k of [-1, 1]) {
    finish([3.277 * k, 0.04, -4.977 * k], [0, 0, 9.954 * k], [0, 3.28, 0], false, 16, 7);
    finish([k === 1 ? 3.277 : -0.6, 0.04, 4.977], [-2.677, 0, 0], [0, 3.28, 0], false, 4, 7);
    box(k * 3.268, 0.096, 0, 0.018, 0.109, 9.95, steel);
    box(1.938 * k, 0.096, 4.963, 2.674, 0.109, 0.022, steel);
    box(k * 0.764, 1.45, -4.91, 0.05, 2.16, 0.074, steel);
    box(0, 1.45 + 1.057 * k, -4.91, 1.55, 0.045, 0.074, steel);
  }
  finish([0.6, 2.2, 4.977], [-1.2, 0, 0], [0, 1.12, 0], false, 2, 3);
  box(0, 0.096, -4.965, 6.54, 0.109, 0.018, steel);
  box(0, 1.45, -4.92, 0.033, 2.08, 0.047, steel);
  box(0, 0.37, -4.84, 1.68, 0.047, 0.23, steel);
  // Five bays opposite, two by the desk. A separate deep sorting stand to the NW.
  function rack(side: number, centre: number, span: number, bays: number, stand: boolean) {
    const depth = stand ? 0.78 : 0.55,
      x = side * (3.16 - depth / 2),
      angle = (-side * Math.PI) / 2;
    const levels = stand ? 5 : 6,
      pitch = stand ? 0.39 : 0.42,
      height = stand ? 2.12 : 2.68;
    const width = span / bays,
      start = centre - span / 2;
    box(x + side * (depth / 2 - 0.018), height / 2 + 0.04, centre, 0.035, height, span, 0x282723);
    for (let i = 0; i <= bays; i++) {
      const z = start + width * i;
      box(x - side * (depth / 2 - 0.015), height / 2 + 0.04, z, 0.047, height, 0.045, steel);
      if (!small)
        for (let j = 0; j < levels; j++)
          box(x - side * (depth / 2 + 0.011), 0.145 + j * pitch, z, 0.008, 0.017, 0.017, 0xa29b84);
    }
    for (let j = 0; j < levels; j++) {
      const y = 0.15 + j * pitch;
      box(x, y, centre, depth, 0.045, span, steel);
      for (let i = 0; i < bays; i++) {
        const count = stand ? 3 : 4;
        const unit = (width - 0.068) / count;
        for (let k = 0; k < count; k++) {
          const tile = stand ? (random() < 0.74 ? 2 : 1) : random() < 0.64 ? 0 : 1;
          // Alternate two real face scans without perturbing the placement seed.
          const frontTile = (i * 5 + j * 3 + k * 11 + (stand ? 3 : 0)) % 7 < 4 ? tile + 5 : tile;
          const h = tile === 0 ? 0.31 + 0.011 * ((7 * i + 2 * j + k) % 4) : 0.235 + random() * 0.105;
          const z = start + width * i + 0.034 + (k + 0.5) * unit;
          const d = stand ? 0.54 : 0.425;
          const front =
            x - side * (depth / 2 - (stand ? 0.012 : 0.044) - random() * (stand ? 0.102 : 0.045));
          box(
            front + (side * d) / 2,
            y + 0.023 + h / 2,
            z,
            unit - 0.013,
            h,
            d,
            0xfff8eb,
            frontTile,
            angle + (random() - 0.5) * (stand ? 0.093 : 0.044),
            0.73 + random() * 0.32,
          );
          // The crimped tops and staggered tabs break up coincident folder silhouettes.
          if (tile === 1 && (i + j + k) % 3 !== 0) {
            const tabZ = z + 0.046 * (((i + k * 3) % 5) - 2);
            box(front + side * 0.07, y + h + 0.035, tabZ, 0.134, 0.028, 0.008,
              [0xbba678, 0x998365, 0x88866c][(j + k) % 3]);
          }
          if (tile === 0) {
            // Projecting folded lid and occasional short, coloured index slips.
            const lipX = front - side * 0.003;
            const cover = frontTile === 5 ? 0x969278 : 0x99795b;
            box(lipX, y + 0.022 + h * 0.85, z, 0.019, 0.011, unit - 0.014, cover);
            if ((i * 2 + j + 3 * k) % 5 < 2) {
              const tagColor = [0x90634c, 0x65766d, 0xcdb890][(i + j + k) % 3];
              box(
                lipX - side * 0.009,
                y + 0.015 + h * 0.85,
                z + side * 0.111,
                0.013,
                0.037,
                0.048,
                tagColor,
              );
            }
          }
          if (stand && (i + j + k) % 3 !== 1 && frontTile !== 7) {
            // Cord around loose files and a thin paper index tab on the upper edge.
            const offset = (((i + j + k) % 4) - 1.5) * 0.026;
            box(front + side * 0.018, y + 0.023 + h / 2, z + offset, 0.062, h + 0.003, 0.009, 0xbca97d);
            box(front + side * 0.026, y + 0.019 + h, z + 0.095, 0.098, 0.011, 0.083, 0xdcc89d, -1, 0.03);
          }
          if (stand && h < 0.3)
            box(
              front + side * 0.2,
              y + 0.047 + h,
              z,
              unit - 0.037,
              0.046,
              0.387,
              0xffe4bc,
              2,
              angle + 0.05,
              0.92,
            );
          if (stand && h < 0.282 && !small)
            box(
              front + side * 0.171,
              y + 0.074 + h,
              z + 0.026,
              unit - 0.064,
              0.009,
              0.34,
              0xddc798,
              -1,
              angle - 0.08,
            );
        }
      }
    }
    box(x, 0.15 + levels * pitch, centre, depth, 0.046, span, steel);
    // A short shadow and an exposed steel edge at the front of each shelf.
    const rim = x - side * (depth / 2 + 0.002);
    for (let j = 0; j <= levels; j++) {
      box(rim, 0.133 + j * pitch, centre, 0.007, 0.009, span, 0x252722);
    }
    // Narrow lips catch the light. No extra texture or light pass.
    for (let j = 0; j <= levels; j++) {
      box(x - side * (depth / 2 + 0.003), 0.165 + j * pitch, centre, 0.008, 0.008, span, 0x89867a);
    }
  }
  rack(1, 0, 8.8, 5, false);
  rack(-1, 2.5, 3.8, 2, false);
  rack(-1, -2.6, 4, 3, true);
  // Physical A4, 297 x 210 mm. Paper + ink remain in the source SVG.
  box(-2.47, 2.26, -2.6, 0.048, 0.37, 0.49, wood);
  box(-2.44, 2.26, -2.6, 0.022, 0.306, 0.418, 0x403932);
  face(
    [-2.427, 2.155, -2.4515],
    [-2.427, 2.155, -2.7485],
    [-2.427, 2.365, -2.7485],
    [-2.427, 2.365, -2.4515],
    0xffffff,
    1,
    4,
  );
  // First file year, independent from language. Numeric strokes on an index card.
  box(-2.396, 1.584, -2.6, 0.053, 0.256, 0.032, steel);
  box(-2.373, 1.487, -2.6, 0.02, 0.14, 0.3, paper);
  // Ink and card share a face, so the digits cannot flicker at a distance.
  face([-2.360, 1.417, -2.45], [-2.360, 1.417, -2.75],
       [-2.360, 1.557, -2.75], [-2.360, 1.557, -2.45], 0xffffff, 1.19, YEAR);
  for (const side of [-1, 1]) {
    box(-2.366, 1.487, -2.6 + side * 0.152, 0.026, 0.15, 0.009, steel);
    box(-2.366, 1.487 + side * 0.072, -2.6, 0.026, 0.008, 0.312, steel);
  }
  // One work station, chair and seated stand-in. No character asset or new behaviour.
  const dx = -1.28;
  box(dx, 0.765, 1.38, 2, 0.07, 1.02, wood);
  for (const s of [-1, 1]) {
    box(dx + s * 0.89, 0.385, 1.38, 0.085, 0.69, 0.94, 0x544134);
    box(dx + s * 0.112, 0.5, 1.99, 0.155, 0.14, 0.48, dark);
    box(dx + s * 0.112, 0.305, 1.8, 0.126, 0.43, 0.133, dark);
    box(dx + s * 0.112, 0.09, 1.735, 0.14, 0.1, 0.28, 0x271f1b);
  }
  box(dx, 0.427, 2.19, 0.52, 0.076, 0.51, dark);
  box(dx, 0.74, 2.436, 0.5, 0.61, 0.077, 0x5a5b56, ENAMEL);
  for (const side of [-1, 1]) {
    box(dx + side * 0.204, 0.685, 2.479, 0.017, 0.39, 0.012, steel);
    for (const height of [0.55, 0.822])
      box(dx + side * 0.204, height, 2.489, 0.013, 0.013, 0.009, 0x8f846d);
  }
  box(dx, 0.213, 2.19, 0.085, 0.336, 0.085, steel);
  for (const t of [0, Math.PI / 2]) box(dx, 0.078, 2.19, 0.56, 0.063, 0.064, steel, -1, t);
  const cloth = 0x4b504a,
    skin = 0xbb9074;
  oval(dx, 0.789, 2.123, 0.224, 0.336, 0.151, cloth, -0.083);
  oval(dx, 1.006, 2.044, 0.262, 0.1, 0.139, cloth);
  oval(dx, 1.1, 2.022, 0.076, 0.112, 0.078, skin);
  oval(dx, 1.243, 1.96, 0.108, 0.139, 0.123, skin, -0.024);
  oval(dx, 1.313, 1.979, 0.115, 0.093, 0.125, 0x40362f);
  for (const s of [-1, 1]) {
    oval(dx + s * 0.218, 0.939, 2.004, 0.07, 0.152, 0.07, cloth, 0.035);
    oval(dx + s * 0.215, 0.861, 1.836, 0.061, 0.057, 0.18, cloth);
    oval(dx + s * 0.195, 0.841, 1.634, 0.053, 0.03, 0.082, skin);
    box(dx + s * 0.13, 0.806, 1.589, 0.249, 0.012, 0.317, 0xffefce, -1, s * 0.046);
  }
  for (let i = 0; i < 6; i++) {
    const h = [0.27, 0.16, 0.19, 0.315, 0.072, 0.105][i];
    const x = dx + deskFiles[i][0],
      z = deskFiles[i][1];
    box(x, 0.8 + h / 2, z, 0.358, h, 0.322, 0xfff7ec, i % 2 === 0 ? 7 : 2, (random() - 0.5) * 0.23);
    const a = 0.09 - i * 0.048;
    box(x, 0.804 + h, z, 0.32, 0.007, 0.244, 0xfff4e1, 3, a);
    // The open edge faces the aisle, the spine faces the worker.
    const corners: Point[] = [
      [-0.16, 0, 0.122],
      [0.16, 0, 0.122],
      [0.16, 0, -0.122],
      [-0.16, 0, -0.122],
    ];
    const q = corners.map(
      ([u, _, v]) =>
        [
          x + u * Math.cos(a) + v * Math.sin(a),
          0.809 + h,
          z + v * Math.cos(a) - u * Math.sin(a),
        ] as Point,
    );
    face(
      q[2],
      q[3],
      q[0],
      q[1],
      [0xfff5ef, 0xddd9c0, 0xffecdf, 0xc0cdba, 0xe8e2c3, 0xf6ede2][i],
      1,
      i === 1 || i === 4 ? 3 : COVER,
    );
    if (i === 1 || i === 4) box(x - 0.04, 0.811 + h, z - 0.025, 0.136, 0.003, 0.076, 0xfffcdf, 3, a);
  }
  // Closed and open file covers, worn paper dividers.
  for (let i = 0; i < 2; i++) {
    const cx = dx + (i === 0 ? -0.13 : 0.13);
    box(cx, 0.814, 1.583, 0.234, 0.003, 0.294, 0xe6d8b6, -1, i === 0 ? -0.046 : 0.046);
    const angle = i === 0 ? -0.046 : 0.046;
    const corner = (u: number, v: number): Point => [
      cx + u * Math.cos(angle) + v * Math.sin(angle), 0.8165,
      1.583 + v * Math.cos(angle) - u * Math.sin(angle),
    ];
    face(corner(-0.116, 0.146), corner(0.116, 0.146),
         corner(0.116, -0.146), corner(-0.116, -0.146), 0xfffbec, 1.06, LEDGER);
  }
  box(dx, 0.818, 1.583, 0.008, 0.007, 0.292, 0x806846);
  // Layered edges and a narrow raised lip around the desktop.
  box(dx, 0.751, 0.864, 2.008, 0.034, 0.016, 0x544134);
  for (const k of [-1, 1]) {
    box(dx + k * 0.996, 0.752, 1.38, 0.014, 0.037, 1.026, 0x544134);
    box(dx + k * 0.89, 0.107, 1.38, 0.091, 0.13, 0.95, steel);
    box(dx + k * 0.89, 0.685, 1.38, 0.096, 0.067, 0.951, wood);
  }
  box(dx, 0.649, 0.992, 1.723, 0.163, 0.056, wood);
  box(-0.89, 0.816, 1.34, 0.155, 0.032, 0.138, steel);
  box(-0.89, 1.008, 1.34, 0.017, 0.36, 0.018, steel);
  oval(-0.89, 1.193, 1.34, 0.144, 0.061, 0.114, 0x746444);
  oval(-0.89, 1.157, 1.34, 0.13, 0.023, 0.11, 0xffe2a0);
  // Paper bundles at the foot of the stand, clear of the doorway and centre.
  for (let i = 0; i < 3; i++) {
    const h = [0.29, 0.37, 0.2][i];
    box(-2.78, 0.04 + h / 2, -0.37 + 0.34 * i, 0.318, h, 0.406, 0xede1c7, i === 1 ? 0 : 2, 1.57, 0.82);
    box(-2.78, 0.07 + h, -0.37 + 0.34 * i, 0.266, 0.06, 0.35, 0xffe5be, 2, 1.54, 0.85);
  }
  for (const z of [-3, 0, 3]) {
    box(0, 3.26, z, 0.39, 0.105, 1.52, steel);
    for (const s of [-1, 1]) box(0.09 * s, 3.187, z, 0.066, 0.045, 1.39, 0xfffce3);
  }
  return new Float32Array(out);
}
