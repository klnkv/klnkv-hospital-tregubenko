import * as T from "three";
import { loadSet, scenes, type SetKey } from "./setScenes";
import { buildMemory } from "./memory";
import { isLive } from "./liveLocations";
import { liveSets } from "./liveSets";
import { liveSites } from "./liveSites";
import { isRiver } from "./riverSets";
import { type Point, disposeSet } from "./setKit";
import { roomsOn, rw, rd } from "./layout";
import { CLEAR_H } from "./constants";

export type Shot = { name: string; eye: Point; target: Point; fov: number };
export type Studio = {
  id: string;
  key: SetKey | "F1-MEMORY";
  title: string;
  town: number;
  room?: string;
  category: string;
  shots: Shot[];
  mono: boolean;
};
const shot = (name: string, eye: Point, target: Point, fov = 58): Shot => ({
  name,
  eye,
  target,
  fov,
});
const presets: Record<string, Shot[]> = {
  "live-room": [
    shot("От окна", [1.92, 1.44, 1.93], [0, 0.93, -0.25], 68),
    shot("Место за пультом", [0.1, 1.49, 1.43], [0, 0.86, 0.78], 50),
  ],
  "live-club": [
    shot("Сбоку", [-2.12, 1.35, 1.12], [0, 1.25, -0.47], 65),
    shot("Правая дека", [0.64, 1.37, 0.47], [0.32, 1.015, 0], 44),
  ],
  "live-balcony": [
    shot("Переход", [-1.1, 18.67, 0.65], [-6, 0, -16], 50),
    shot("Вдоль перил", [1.35, 18.3, 0.62], [-1.7, 18.02, -0.16], 66),
  ],
  "live-tile": [
    shot("Сверху", [-0.32, 2.21, 0.25], [0, 0.85, -0.6], 57),
    shot("Картина", [0.34, 1.46, 0.07], [0, 1.81, -1.1], 37),
  ],
  "live-foil": [
    shot("У раковины", [-0.73, 1.43, 0.18], [0.44, 0.91, -1.25], 67),
    shot("Плёнка и свет", [0.69, 1.22, 0.61], [-0.62, 1.79, -1.35], 52),
  ],
  "live-halo": [
    shot("Диагональ", [2.39, 1.36, 2.45], [0, 1.48, -1], 58),
    shot("За пультом", [-0.49, 1.56, 1.02], [0, 1.04, 0.39], 48),
  ],
  "live-mesh": [
    shot("Вдоль сетки", [-2.28, 1.53, 1.12], [0.54, 1.74, -1.12], 67),
    shot("Четыре деки", [0.84, 2.17, 1.58], [0, 1.03, 0.35], 52),
  ],
  "live-corridor": [
    shot("Вдоль стены", [-1.19, 0.57, -0.36], [0, 1.27, -13], 67),
    shot("Под лампой", [0.39, 1.44, 0.57], [1.3, 2.29, -0.69], 41),
  ],
  "live-pool": [
    shot("С борта", [5.77, 3.9, 12.89], [0, 1.63, -2], 62),
    shot("Под куполом", [-4.46, 0.63, -3.5], [0.7, 8.45, -6.5], 83),
  ],
  service: [
    shot("У рампы", [-3.2, 1.01, 3.7], [0, 0.85, -1.65], 56),
    shot("Ящик", [1.17, 1.66, -0.17], [0.1, 0.86, -1.3], 43),
  ],
  "F1-127": [
    shot("Вдоль скамьи", [-0.88, 1.11, -2.73], [0.21, 0.81, 3.25], 64),
    shot("Телефон", [0.95, 1, 2.19], [1.65, 0.51, 1.67], 34),
  ],
  "F2-TOMA": [
    shot("К стойке", [1.65, 1.4, 1.93], [-1.42, 1.2, -1.06], 57),
    shot("Поднос", [1.17, 1.83, -2], [0.316, 1.16, -1.16], 40),
  ],
  ward: [
    shot("От окна", [3.25, 1.54, -8.7], [3, 1.01, -2], 66),
    shot("Таз у постели", [3.88, 1.53, -2.53], [4.6, 0.89, -3.17], 43),
  ],
  "F1-128": [
    shot("Обратный план", [-2.48, 1.6, -2.19], [0, 1, 0.4], 59),
    shot("На столе", [0.18, 1.32, 0.71], [0.35, 0.81, 0.23], 44),
  ],
  archive: [
    shot("Вдоль стеллажей", [1.27, 1.63, 2.93], [2.55, 1.43, -2.1], 63),
    shot("Дело", [-0.47, 1.46, 2.05], [-1.28, 0.83, 1.38], 36),
  ],
  "F1-DINING": [
    shot("У штор", [-4.22, 1.5, 3.64], [0.25, 1.23, -1], 61),
    shot("Сервировка", [0.86, 1.49, 0.94], [0, 0.92, 0.04], 41),
  ],
  "F5-WW2": [
    shot("От буфета", [3.6, 1.56, -3.8], [0, 1, 0.5], 63),
    shot("За столом", [-1.2, 1.38, 1.1], [0, 0.91, 0], 45),
  ],
  3: [
    shot("Вход", [8.7, 1.58, 5.64], [7, 1.29, 0.86], 56),
    shot("Балконы", [-6.84, 2, 7.18], [-4.2, 8.35, 1.73], 51),
  ],
  4: [
    shot("От скамьи", [-3.4, 1.26, 3.17], [-0.5, 1.41, 1], 57),
    shot("Журнал", [0.08, 1.7, 1.98], [-0.52, 1.2, 1.32], 43),
  ],
  5: [
    shot("Между рядами", [-0.33, 1.46, -1.64], [-3, 1.26, -2.1], 60),
    shot("У стола", [2.49, 1.44, 1.76], [1.52, 0.84, 0.64], 53),
  ],
  6: [
    shot("Кровать", [0.64, 1.32, 1.98], [-2, 0.52, 0.66], 56),
    shot("Рабочий стол", [-1.69, 1.51, -0.34], [-0.78, 0.83, -1.62], 48),
  ],
  11: [
    shot("Под навесом", [-2.18, 1.62, 3.82], [3.45, 1.51, 1.98], 60),
    shot("Прилавок", [0.43, 1.56, 3.42], [0, 1.15, 2.44], 43),
  ],
  30: [
    shot("Над водой", [-0.46, 0.34, -3], [0, 1.68, -16], 76),
    shot("Лестница", [-1.42, 1.57, 7.68], [1.54, 1.87, 10], 55),
  ],
  15: [
    shot("Резервуары", [11, 9, 19], [-4, 0, -3], 52),
    shot("Галерея", [0, 1.48, -12], [0, 0.96, 6], 66),
  ],
  9: [
    shot("Портовый кран", [-0.45, 1.51, 3], [4, 7.3, -4], 67),
    shot("Баржа", [-1.06, 7.26, -16], [-8, 1, -3], 53),
  ],
  26: [
    shot("У парапета", [-0.16, 0.87, 1.38], [-0.68, 2, -12], 58),
    shot("Через реку", [0.38, 1.63, -5], [-30, 4, -2], 44),
  ],
};
const addresses: Record<string, string> = {
  service: "F1-SOUTH",
  ward: "F2-204",
  archive: "F5-508",
};
// Map sketches remain available in the city until their two extra cameras are defined.
export const studios: Studio[] = scenes.filter((s) => presets[s.key]?.length === 2).map((s) => {
  const live = liveSites.find((v) => v.key === s.key),
    city = typeof s.key === "number",
    key = s.key;
  const id =
    live?.code ??
    (city
      ? "T" + String(key).padStart(2, "0")
      : (addresses[key] ?? String(key)));
  return {
    key,
    id,
    title: s.title,
    town:
      live?.townId ??
      (typeof key === "number" ? key : key === "F1-DINING" ? 2 : 1),
    room: !city && !live ? id : undefined,
    category: live ? "Live" : city ? "Город" : "Больница",
    mono: !isLive(key) || !liveSets[key].colour,
    shots: [
      shot("Общий план", s.eye, s.aim, isLive(key) ? liveSets[key].fov : 64),
      ...presets[key],
    ],
  };
});
studios.push({
  id: "F1-MEMORY",
  key: "F1-MEMORY",
  room: "F1-MEMORY",
  town: 1,
  title: "Комната памяти",
  category: "Больница",
  mono: false,
  shots: [
    shot("От двери", [0, 1.59, 2.26], [0, 1.51, -2], 70),
    shot("У стола", [-1.62, 1.43, -0.03], [0.24, 1.1, -1.99], 58),
    shot("Стена записок", [1.25, 1.6, -0.48], [2.25, 1.75, -1.32], 51),
  ],
});
export function studioFor(id: string | null) {
  return studios.find((s) => s.id === id);
}
export async function loadStudio(s: Studio) {
  const key = s.key,
    scene = new T.Scene();
  const river = isRiver(key),
    outside = typeof key === "number" || key === "service";
  scene.background = new T.Color(river && key !== 30 ? 0xbcbcbc : 0x080c10);
  if (river)
    scene.fog = new T.FogExp2(
      key === 30 ? 0x101010 : 0xbcbcbc,
      key === 30 ? 0.065 : 0.023,
    );
  const sky = new T.HemisphereLight(
    0xffffff,
    river ? 0x888888 : 0xb4b5b6,
    isLive(key)
      ? liveSets[key].sky
      : river
        ? key === 30
          ? 0.48
          : 0.87
        : outside
          ? 1.8
          : 1.34,
  );
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffffff, river ? 3.1 : 2.46);
  if (outside && key !== 30) {
    scene.add(sun);
    sun.position.set(...((river ? [-17, 12, -16] : [-7, 16, 9]) as Point));
    sun.castShadow = !river;
    const r = key === 3 ? 21 : 11;
    Object.assign(sun.shadow.camera, {
      left: -r,
      right: r,
      top: r,
      bottom: -r,
      near: 0.1,
      far: 80,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.015;
  }
  let root: T.Group;
  if (key === "F1-MEMORY") {
    const room = roomsOn("F1").find((r) => r.id === key)!,
      w = rw(room),
      d = rd(room),
      h = CLEAR_H.F1;
    const memory = buildMemory(w, d, h, false);
    root = new T.Group();
    root.add(memory.group);
    root.userData.releaseArchive = memory.dispose;
    for (const [x, y, z, a, b, c] of [
      [0, -0.05, 0, w, 0.1, d],
      [0, h + 0.05, 0, w, 0.1, d],
      [-w / 2, h / 2, 0, 0.1, h, d],
      [w / 2, h / 2, 0, 0.1, h, d],
      [0, h / 2, -d / 2, w, h, 0.1],
      [0, h / 2, d / 2, w, h, 0.1],
    ]) {
      const panel = new T.Mesh(
        new T.BoxGeometry(a, b, c),
        new T.MeshStandardMaterial({ color: 0x5a5650 }),
      );
      panel.position.set(x, y, z);
      root.add(panel);
    }
  } else root = await loadSet(key);
  if (root.userData.pending) await root.userData.pending;
  scene.add(root);
  scene.updateMatrixWorld(true);
  return {
    scene,
    root,
    dispose: () => {
      disposeSet(root);
      sun.dispose();
      sky.dispose();
    },
  };
}
export function setCamera(cam: T.PerspectiveCamera, view: Shot) {
  cam.position.set(...view.eye);
  cam.rotation.order = "YXZ";
  cam.lookAt(...view.target);
  cam.fov = view.fov;
  cam.updateProjectionMatrix();
}
export function studioRenderer(canvas: HTMLCanvasElement, capture = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: capture,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  return renderer;
}

import { BRAMA_VIEWS } from "./bramaViews";
export const studioIndex = [
  ...studios,
  {
    id: "BRAMA",
    title: "Львівська брама",
    category: "Метро",
    shots: BRAMA_VIEWS.slice(0, 3),
  },
];
