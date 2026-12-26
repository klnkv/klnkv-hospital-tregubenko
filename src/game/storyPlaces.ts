import type { FloorId, Rect } from "./types";

// Reversible set placements. Keep the room catalogue and town passage keys intact.
// x/y denote the bible coordinates of the model's local origin (z points south).
export const places = {
  service: {
    floor: "F1",
    id: "F1-SOUTH",
    title: "Служебный вход",
    x: -30,
    y: -40.35,
    eye: [2.46, 0.41],
    yaw: 0.91,
    pitch: -0.09,
    exit: [-30, -47.12],
  },
  ward: {
    floor: "F2",
    id: "F2-204",
    title: "Палата №12",
    x: -26.4,
    y: 25,
    eye: [3.36, -2.11],
    yaw: 0.01,
    pitch: -0.05,
    exit: [-23, 23.45],
  },
  archive: {
    floor: "F5",
    id: "F5-508",
    title: "Архив Жеки",
    x: 29.6,
    y: 30.1,
    eye: [0.45, 3.65],
    yaw: 0.15,
    pitch: 0,
    exit: [29.6, 23.5],
  },
} as const;
export type Place = keyof typeof places;
export const keys = Object.keys(places) as Place[];
export function placeAt(f: FloorId, x: number, y: number): Place | undefined {
  if (f === "F1" && Math.abs(x + 30) < 6.35 && y < -36.5 && y > -46.8)
    return "service";
  if (f === "F2" && x > -26.4 && x < -19.6 && y > 25 && y < 35.2) return "ward";
  if (f === "F5" && x > 26.2 && x < 33 && y > 25 && y < 35.2) return "archive";
}
export function startFor(f: FloorId, x: number, y: number) {
  for (const key of keys) {
    const d = places[key];
    if (f === d.floor && x === d.exit[0] && y === d.exit[1])
      return { x, y, yaw: 0, pitch: -0.065 };
  }
  const k = placeAt(f, x, y);
  if (!k) return;
  const p = places[k];
  const [dx, dz] = p.eye;
  if (
    Math.hypot(x - (p.x + dx), y - (p.y - dz)) < 0.001 ||
    (k === "ward" && Math.hypot(x + 23, y - 30.1) < 0.001) ||
    (k === "archive" && Math.hypot(x - p.x, y - p.y) < 0.001)
  )
    return { x: p.x + dx, y: p.y - dz, yaw: p.yaw, pitch: p.pitch };
}
export function rampHeight(x: number, y: number) {
  const dx = Math.abs(x - places.service.x),
    z = places.service.y - y;
  if (dx > 5.5 || z < -4 || z > 6 || (dx > 1.7 && z > 1)) return 0;
  return 0.396 * Math.min(1, (6 - z) / 5);
}
const blocks: Record<Place, Rect[]> = { service: [], archive: [], ward: [] };
function obstacle(key: Place, x: number, z: number, w: number, d: number) {
  const p = places[key];
  blocks[key].push({
    x0: p.x + x - w / 2,
    x1: p.x + x + w / 2,
    y0: p.y - z - d / 2,
    y1: p.y - z + d / 2,
  });
}
obstacle("service", 0.1, -1.29, 1.19, 1.94);
obstacle("service", 0, -3.97, 12.4, 0.62);
for (const s of [-1, 1]) {
  obstacle("service", s * 1.65, 3.53, 0.064, 5);
  obstacle("service", s * 3.58, 0.946, 3.78, 0.074);
  obstacle("service", s * 5.5, -1.53, 0.06, 4.94);
  obstacle("service", s * 3.12, -0.55, 0.108, 0.108);
  for (const z of [-4.11, -7.46])
    obstacle("ward", 3.4 + s * 2.015, z, 2.27, 1.08);
}
obstacle("archive", 2.98, 0, 0.6, 8.8);
obstacle("archive", -2.98, 2.5, 0.6, 3.8);
obstacle("archive", -2.87, -2.6, 0.84, 4);
obstacle("archive", -1.28, 1.38, 2, 1.02);
obstacle("archive", -1.28, 2.19, 0.52, 0.6);
obstacle("ward", 5.91, -9.27, 1.08, 0.99);
obstacle("ward", 6.43, -2.2, 0.74, 0.67);
obstacle("ward", 4.6, -3.03, 0.54, 0.58);
for (const x of [0.61, 6.19]) obstacle("ward", x, -5.58, 0.64, 0.7);
export function storyBlocks(f: FloorId) {
  return f === "F1"
    ? blocks.service
    : f === "F2"
      ? blocks.ward
      : f === "F5"
        ? blocks.archive
        : [];
}
