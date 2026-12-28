import * as T from "three";
import { studioIndex, studios, loadStudio } from "../src/game/studio";
import { buildBrama } from "../src/game/bramaModel";
import { liveSites } from "../src/game/liveSites";

// Local cut planes and projection angles, in each set's existing Y-up space.
// No edge is recovered from a photograph. The depth test only decides visibility
// of true mesh segments before the visible intervals are written as SVG paths.
type P = [number, number, number];
type Layout = [number, number, number, number, number, number, number, number];
const dining: Layout = [-6.5, 5.93, -0.1, 3.12, -5.16, 4.69, 32, 27];
const cuts: Record<string, Layout> = {
  BRAMA: [-5, 4.45, -0.4, 8, -36, 12, 62, 25],
  L01: [-2.52, 2.28, -0.12, 2.7, -2.76, 2.45, 37, 29],
  L02: [-4.22, 3.72, -0.21, 3.82, -4.67, 3.8, 33, 26],
  L03: [-3.8, 3.8, 15.25, 20.15, -2, 3, 157, 26],
  L04: [-0.84, 0.6, -0.11, 2.56, -1.28, 1.1, 43, 24],
  L05: [-1.42, 1.16, -0.17, 2.4, -1.7, 1.38, 38, 24],
  L06: [-5.2, 4.8, -0.2, 4.54, -5.2, 4.6, 32, 25],
  L07: [-4.4, 3.96, -0.2, 3.64, -6.67, 4.7, 54, 20],
  L08: [-1.8, 1.39, -0.33, 2.58, -36.2, 5.6, 67, 32],
  L09: [-11, 11, -0.35, 13, -18, 18, 47, 22],
  "F1-127": [-3.6, 3.14, -0.35, 3.2, -5.4, 4.96, 48, 30],
  "F1-128": [-3.6, 3.14, -0.35, 3.2, -5.4, 4.91, 47, 33],
  "F1-SOUTH": [-6, 6, -0.48, 4.5, -4.59, 5.4, 30, 24],
  "F2-204": [-0.2, 6.41, -0.22, 2.87, -10.4, -0.4, 47, 33],
  "F2-TOMA": [-5.8, 5.29, -0.2, 3.21, -4.45, 3.4, 34, 32],
  "F5-508": [-3.55, 3.29, -0.21, 3.14, -5.29, 4.93, 50, 31],
  "F1-DINING": dining,
  "F5-WW2": dining,
  "F1-MEMORY": [-2.55, 2.12, -0.15, 3.2, -2.92, 2.55, 35, 27],
  T03: [-16.5, 16.5, -0.6, 17, -10, 9.5, 31, 21],
  T04: [-5.3, 5.3, -0.6, 4.3, -4.3, 4.3, 35, 21],
  T05: [-4.4, 3.88, -0.6, 3.5, -3.4, 2.8, 38, 33],
  T06: [-3.4, 2.86, -0.58, 3.34, -2.8, 2.38, 35, 33],
  T11: [-7.8, 7.8, -0.56, 3.8, -6.2, 6.2, 31, 24],
  T09: [-15, 11, -2.5, 18, -23, 23, 53, 23],
  T15: [-22, 22, -2.4, 14, -23.5, 23.5, 39, 36],
  T26: [-36, 9, -1.74, 12, -24, 24, -43, 25],
  T30: [-2.8, 2.4, -1, 5, -22, 21.5, 67, 24],
};
const fmt = (x: number) => Math.round(x * 10) / 10;
const pt = (a: P) => fmt(a[0]) + "," + fmt(a[1]);
const W = 2200,
  H = 1560;
function section(id: string, root: T.Group) {
  const [xmin, xmax, ymin, ymax, zmin, zmax, az, el] = cuts[id];
  const A = (az * Math.PI) / 180,
    E = (el * Math.PI) / 180,
    co = Math.cos(A),
    si = Math.sin(A),
    u = Math.cos(E),
    v = Math.sin(E);
  function project(x: number, y: number, z: number): P {
    const t = x * si + z * co;
    return [x * co - z * si, t * v - y * u, t * u + y * v];
  }
  const bounds = new T.Box3();
  for (const x of [xmin, xmax])
    for (const y of [ymin, ymax])
      for (const z of [zmin, zmax])
        bounds.expandByPoint(new T.Vector3(...project(x, y, z)));
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3());
  const scale = Math.min(1025 / size.x, 567 / size.y);
  function screen(x: number, y: number, z: number): P {
    const p = project(x, y, z);
    return [
      550 + (p[0] - center.x) * scale,
      377 + (p[1] - center.y) * scale,
      p[2] * scale,
    ];
  }
  const depth = new Float32Array(W * H).fill(-1e7);
  const fills: { d: string; z: number; shade: number }[] = [];
  const edges: [P, P, number][] = [];
  function face(a: P, b: P, c: P, bright: boolean) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      det = ux * vy - uy * vx;
    if (Math.abs(det) < 0.01) return;
    const x0 = Math.max(0, Math.floor(2 * Math.min(a[0], b[0], c[0]))),
      x1 = Math.min(W - 1, Math.ceil(2 * Math.max(a[0], b[0], c[0]))),
      y0 = Math.max(0, Math.floor(2 * Math.min(a[1], b[1], c[1]))),
      y1 = Math.min(H - 1, Math.ceil(2 * Math.max(a[1], b[1], c[1])));
    for (let j = y0; j <= y1; j++) {
      const y = j / 2 - a[1];
      for (let i = x0; i <= x1; i++) {
        const x = i / 2 - a[0],
          r = (x * vy - y * vx) / det,
          t = (y * ux - x * uy) / det;
        if (r >= 0 && t >= 0 && r + t <= 1) {
          const d = a[2] + r * (b[2] - a[2]) + t * (c[2] - a[2]),
            k = j * W + i;
          if (d > depth[k]) depth[k] = d;
        }
      }
    }
    if (det < -8) {
      const U = b[2] - a[2],
        V = c[2] - a[2];
      const nx = uy * V - vy * U,
        ny = U * vx - V * ux;
      const f = (nx * 0.27 + ny * 0.8 - det * 0.51) / Math.hypot(nx, ny, det);
      fills.push({
        z:
          Math.min(a[2], b[2], c[2]) * 0.72 + (0.28 * (a[2] + b[2] + c[2])) / 3,
        shade: bright ? 5 : Math.round(2 + 2 * f),
        d: "M" + pt(a) + "L" + pt(b) + " " + pt(c) + "Z",
      });
    }
  }
  const matrix = new T.Matrix4(),
    temp = new T.Vector3();
  const clip = (x: number, y: number, z: number) =>
    x >= xmin && x <= xmax && z >= zmin && z <= zmax && y >= ymin && y <= ymax;
  const cache = new Map<
    T.BufferGeometry,
    T.BufferAttribute | T.InterleavedBufferAttribute
  >();
  root.traverseVisible((m) => {
    if (
      !(m instanceof T.Mesh) ||
      m instanceof T.Sprite ||
      ("isReflector" in m && id !== "BRAMA")
    )
      return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    const g = m.geometry as T.BufferGeometry;
    const xyz = g.attributes.position;
    if (
      !xyz ||
      (!mat.depthWrite && g.type === "PlaneGeometry") ||
      g.type === "TorusGeometry" ||
      (mat.isShaderMaterial && id !== "BRAMA") ||
      mat.opacity < 0.25
    )
      return;
    const instances = m instanceof T.InstancedMesh ? m.count : 1;
    const box = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!);
    const kind = g.type;
    const bright =
      mat.isMeshBasicMaterial &&
      !mat.map &&
      !mat.vertexColors &&
      id !== "F5-508";
    for (let it = 0; it < instances; it++) {
      if (m instanceof T.InstancedMesh) {
        m.getMatrixAt(it, matrix);
        matrix.premultiply(m.matrixWorld);
      } else matrix.copy(m.matrixWorld);
      const bound = box.clone().applyMatrix4(matrix);
      if (
        bound.min.x > xmax ||
        bound.max.x < xmin ||
        bound.min.z > zmax ||
        bound.max.z < zmin ||
        bound.min.y > ymax ||
        bound.max.y < ymin
      )
        continue;
      const span = bound.getSize(new T.Vector3()),
        mid = bound.getCenter(new T.Vector3());
      if (
        span.length() * scale < 1.65 ||
        (kind === "SphereGeometry" && span.length() > 120)
      )
        continue;
      if (id === "BRAMA" && mid.x > 0.1 && mid.y > 2.45) continue;
      if (
        id === "L09" &&
        mid.y > 2.35 &&
        mid.z * co + mid.x * si > 0 &&
        kind === "CylinderGeometry"
      )
        continue;
      if (id === "L09" && kind === "BufferGeometry") continue;
      if (
        id === "T30" &&
        kind === "CylinderGeometry" &&
        span.z > 40 &&
        span.x > 4
      )
        continue;
      if (id === "T30" && mid.y > 2.25 && mid.x > 0.05) continue;
      if (id === "L05" && kind === "PlaneGeometry" && xyz.count > 2000) {
        if (!clip(mid.x, mid.y, mid.z)) continue;
        const nx = (g as T.PlaneGeometry).parameters.widthSegments + 1,
          ny = (g as T.PlaneGeometry).parameters.heightSegments + 1;
        for (let j = 0; j < ny - 4; j += 4)
          for (let i = 0; i < nx - 4; i += 4) {
            const ps = [
              j * nx + i,
              j * nx + i + 4,
              (j + 4) * nx + i + 4,
              (j + 4) * nx + i,
            ].map((h) => {
              temp.fromBufferAttribute(xyz, h).applyMatrix4(matrix);
              return screen(temp.x, temp.y, temp.z);
            });
            face(ps[0], ps[1], ps[2], false);
            face(ps[0], ps[2], ps[3], false);
            if (j % 20 === 0) edges.push([ps[0], ps[1], 0]);
            if (i % 16 === 0) edges.push([ps[0], ps[3], 0]);
          }
        continue;
      }
      const coarse = xyz.count < 2000;
      if (
        coarse &&
        !clip(mid.x, mid.y, mid.z) &&
        Math.max(span.x, span.y, span.z) < 2
      )
        continue;
      const local = (b: T.Vector3) => {
        let { x, y, z } = b;
        if (id === "T30" && x > 2.28 && y > 0.2) x = 2.28;
        return screen(
          Math.max(xmin, Math.min(xmax, x)),
          Math.max(ymin, Math.min(ymax, y)),
          Math.max(zmin, Math.min(zmax, z)),
        );
      };
      if (
        coarse &&
        ((mid.x > xmax && span.x < 0.8) ||
          (mid.z > zmax && span.z < 0.8) ||
          (mid.y > ymax && span.y < 0.8))
      )
        continue;
      const points: P[] = [],
        flags: number[] = [];
      const mask = (p: T.Vector3) =>
        (p.x > xmax ? 1 : 0) | (p.z > zmax ? 2 : 0) | (p.y > ymax ? 4 : 0);
      for (let h = 0; h < xyz.count; h++) {
        temp.fromBufferAttribute(xyz, h).applyMatrix4(matrix);
        flags.push(mask(temp));
        points.push(local(temp));
      }
      const idx = g.index?.array;
      for (let j = 0; j < (idx?.length ?? xyz.count); j += 3) {
        if (
          flags[idx ? idx[j] : j] &
          flags[idx ? idx[j + 1] : j + 1] &
          flags[idx ? idx[j + 2] : j + 2]
        )
          continue;
        const a = points[idx ? idx[j] : j],
          b = points[idx ? idx[j + 1] : j + 1],
          c = points[idx ? idx[j + 2] : j + 2];
        face(a, b, c, bright);
      }
      if (!cache.has(g))
        cache.set(g, new T.EdgesGeometry(g, 29).attributes.position);
      const edge = cache.get(g)!;
      for (let j = 0; j < edge.count; j += 2) {
        temp.fromBufferAttribute(edge, j).applyMatrix4(matrix);
        const a = local(temp),
          outside = mask(temp);
        temp.fromBufferAttribute(edge, j + 1).applyMatrix4(matrix);
        if (outside & mask(temp)) continue;
        const b = local(temp);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.83)
          edges.push([a, b, bright ? 2 : span.length() * scale > 54 ? 1 : 0]);
      }
      if (
        kind === "CylinderGeometry" &&
        span.length() * scale > 5 &&
        (g as T.CylinderGeometry).parameters.heightSegments === 1
      ) {
        const n = (g as T.CylinderGeometry).parameters.radialSegments + 1;
        let left = 0,
          right = 0;
        const rel = (p: P) =>
          (p[0] - points[0][0]) * (points[n][1] - points[0][1]) -
          (p[1] - points[0][1]) * (points[n][0] - points[0][0]);
        for (let j = 1; j < n; j++) {
          if (rel(points[j]) < rel(points[left])) left = j;
          if (rel(points[j]) > rel(points[right])) right = j;
        }
        for (const q of [left, right])
          edges.push([points[q], points[q + n], bright ? 2 : 1]);
      }
    }
  });
  if (id === "L06")
    for (const r of [1.1, 1.21, 1.31, 1.44]) {
      const ring = (k: number) =>
        screen(
          r * Math.sin((k * Math.PI) / 48),
          1.96 + r * Math.cos((k * Math.PI) / 48),
          -2.38,
        );
      for (let k = 0; k < 96; k++) edges.push([ring(k), ring(k + 1), 2]);
    }
  const bins = ["", "", ""],
    seen = new Set<string>();
  for (const [a, b, h] of edges) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      len = Math.hypot(dx, dy),
      n = Math.ceil(len * 1.45);
    let start = -1;
    const pos = (j: number): P => [a[0] + (dx * j) / n, a[1] + (dy * j) / n, 0];
    for (let j = 0; j <= n; j++) {
      const x = Math.round(2 * (a[0] + (dx * j) / n)),
        y = Math.round(2 * (a[1] + (dy * j) / n)),
        k = x + W * y;
      const show =
        a[2] + (dz * j) / n + 0.66 >=
        Math.min(
          depth[k],
          depth[k - 1],
          depth[k + 1],
          depth[k - W],
          depth[k + W],
        );
      if (show && start < 0) start = j;
      if ((!show || j === n) && start >= 0) {
        if (j > start) {
          const path = "M" + pt(pos(start)) + "L" + pt(pos(j));
          if (!seen.has(path)) {
            bins[h] += path;
            seen.add(path);
          }
        }
        start = -1;
      }
    }
  }
  let fill = "",
    prev = -1;
  const colors = [
    "#10252a",
    "#132e34",
    "#1c3e44",
    "#234c51",
    "#305d60",
    "#ffcc7e",
  ];
  for (const f of fills.sort((a, b) => a.z - b.z)) {
    if (prev !== f.shade) {
      if (prev !== -1) fill += '" />';
      fill += '<path fill="' + colors[f.shade] + '" d="';
      prev = f.shade;
    }
    fill += f.d;
  }
  if (prev !== -1) fill += '" />';
  const studio = studioIndex.find((s) => s.id === id)!;
  const site =
    "key" in studio ? liveSites.find((l) => l.key === studio.key) : undefined;
  const coords: P[] = [];
  const labels = studio.shots
    .map((s, i) => {
      const p = screen(...s.eye),
        aim = screen(...s.target),
        t = Math.atan2(aim[1] - p[1], aim[0] - p[0]);
      const dist = Math.min(42, Math.hypot(aim[0] - p[0], aim[1] - p[1]));
      const fan = [t - 0.38, t, t + 0.38].map((a) =>
        pt([p[0] + dist * Math.cos(a), p[1] + dist * Math.sin(a), 0]),
      );
      const choices = Array.from({ length: 48 }, (_, q) => {
        const a = ((q % 16) * Math.PI) / 8,
          r = [53, 93, 133][Math.floor(q / 16)];
        return [
          fmt(p[0] + r * Math.cos(a)),
          fmt(p[1] + r * Math.sin(a)),
          0,
        ] as P;
      });
      const cost = (b: P) => {
        let k = Math.hypot(p[0] - b[0], p[1] - b[1]) * 0.12;
        if (b[1] < 118 || b[1] > 653 || b[0] < 37 || b[0] > 1063) k += 400;
        for (const c of coords)
          k += Math.max(0, 104 - Math.hypot(c[0] - b[0], c[1] - b[1])) * 2;
        for (const sh of studio.shots) {
          const e = screen(sh.eye[0],sh.eye[1],sh.eye[2]);
          k += Math.max(0, 48 - Math.hypot(e[0] - b[0], e[1] - b[1])) * 3;
        }
        k += Math.cos(Math.atan2(b[1] - p[1], b[0] - p[0]) - t) * 6;
        if (depth[Math.round(b[1] * 2) * W + Math.round(b[0] * 2)] > -1e6)
          k += 8;
        return k;
      };
      const q = choices.sort((a, b) => cost(a) - cost(b))[0];
      coords.push(q);
      const n = "0" + (i + 1);
      return `<a href="https://klnkv.github.io/live/?atlas=studio&amp;scene=${id}&amp;view=${i + 1}" target="_top" aria-label="${s.name}"><path d="M${pt(p)}L${fan.join(" ")}Z" fill="#ffac46" fill-opacity=".35" stroke="#ffd28f" stroke-width="1.3"/><path d="M${pt(q)}L${pt(p)}" stroke="#061517" stroke-width="4"/><path d="M${pt(q)}L${pt(p)}" stroke="#ffdc9a" stroke-width="1.7"/><circle cx="${fmt(p[0])}" cy="${fmt(p[1])}" r="6" fill="#ffce81" stroke="#0a1519" stroke-width="2"/><circle cx="${q[0]}" cy="${q[1]}" r="23" fill="#102429" stroke="#ffce81" stroke-width="2"/><text x="${q[0]}" y="${q[1] + 7}" text-anchor="middle" font-size="21" fill="#ffce81" font-weight="bold">${n}</text><rect x="${35 + 350 * i}" y="695" width="330" height="58" rx="5" fill="#10272c" stroke="#26444a"/><text x="${54 + i * 350}" y="732" font-size="22" fill="#ffce81">${n}</text><text x="${105 + i * 350}" y="732" font-size="21" fill="#e2efec">${s.name}</text></a>`;
    })
    .join("");
  const area = !("town" in studio)
    ? "Подземный слой"
    : site
      ? site.building + " · " + site.level
      : studio.category + " · №" + String(studio.town).padStart(2, "0");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 780" width="100%" font-family="Arial,sans-serif"><title>${id} · ${studio.title}</title><defs><pattern id="grid" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M42 0H0V42" fill="none" stroke="#18343a" stroke-width=".7"/><path d="M0 4V0H4" stroke="#3a6267" stroke-width="1.3" fill="none"/></pattern></defs><rect width="1100" height="780" fill="#08171c"/><path d="M0 92H1100V674H0Z" fill="url(#grid)"/><text x="34" y="32" font-size="15" fill="#8cdccc" letter-spacing="3">LAST RESORT　/　${id}</text><text x="33" y="73" font-size="32" font-weight="bold" fill="#f3f2e9">${studio.title}</text><text x="1065" y="36" text-anchor="end" font-size="17" fill="#96bfbf">${area}</text><text x="1065" y="71" text-anchor="end" font-size="17" fill="#ffce81">ТОЧКИ КАМЕРЫ　/　03</text><g stroke-linejoin="round" stroke-linecap="round">${fill}${bins.map((b, i) => '<path fill="none" stroke="' + ["#669899", "#96c9c5", "#ffcf89"][i] + '" stroke-width="' + [0.58, 0.9, 1.1][i] + '" d="' + b + '"/>').join("")}</g>${labels}</svg>`;
  return { svg, coords };
}
Object.assign(window, {
  ids: studioIndex.map((s) => s.id),
  async section(id: string) {
    if (id === "BRAMA") return section(id, buildBrama());
    const m = await loadStudio(studios.find((s) => s.id === id)!);
    try {
      return section(id, m.root);
    } finally {
      m.dispose();
    }
  },
});
