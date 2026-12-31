import { liveDetails } from "./liveDetails";
import {liveLook} from "./liveLook";
import { isLive, liveLabel, liveLocations, type LiveKey } from "./liveLocations";
import { liveSets } from "./liveSets";
import { roomMaterials } from "./roomMaterials";
import {buildArchive508} from "./archive508World";
import { buildRiver, riverScenes } from "./riverSets";
import { tableTrim } from "./tableTrim";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { publicUrl } from "./constants";
import { furniture } from "./phoneDiningLayout";
import { buildTownSet } from "./townSets";
import { ids, titles, type SiteId } from "./townStudyMap";
import { episodeSet, type StoryId } from "./episodeSets";
import { surface, finishMaterial, type Point } from "./setKit";
import { expansionCameras, expansionIds, isExpansionId, type ExpansionId } from "./cityCoverage";
import { locById } from "./town";

export type SetKey = LiveKey | StoryId | "ward" | "F1-DINING" | "F5-WW2" | SiteId | ExpansionId | 30 | 15 | 9 | 26;
export type SceneInfo = {
  key: SetKey;
  title: string;
  area: string;
  eye: Point;
  aim: Point;
  marks?: [string, Point][];
};
export const scenes: SceneInfo[] = [
  {
    key: "service",
    title: "Служебный вход",
    area: "02  /  F1-SOUTH",
    eye: [2.46, 1.58, 0.81],
    aim: [0, 1.28, -1.68],
    marks: [
      ["Ящик", [0.1, 0.86, -1.3]],
      ["Рампа", [0.1, 0.18, 3.53]],
      ["Дверь", [0, 1.77, -3.71]],
    ],
  },
  {
    key: "F1-127",
    title: "Раздевалка",
    area: "03  /  F1-127",
    eye: [0.2, 1.56, 3.79],
    aim: [0.15, 1.07, 0],
    marks: [
      ["Телефон", [1.65, 0.46, 1.65]],
      ["Следы", [0, 0.04, 2.31]],
      ["Окно", [0, 1.82, -5]],
    ],
  },
  {
    key: "F2-TOMA",
    title: "Пост Томы",
    area: "04  /  F2-TOMA · 218",
    eye: [0.43, 1.57, -2.91],
    aim: [-1.33, 1.17, -0.997],
    marks: [
      ["Поднос", [0.316, 1.16, -1.16]],
      ["Коридор", [0.9, 1.65, -6.56]],
      ["Тележка", [2.36, 0.98, -1.25]],
    ],
  },
  {
    key: "ward",
    title: "Палата №12",
    area: "05 · 06 · 09  /  F2-204",
    eye: [3.36, 1.53, -2.11],
    aim: [3.3, 1.26, -7.14],
    marks: [
      ["Таз", [4.6, 0.88, -3.17]],
      ["Раковина", [6.41, 0.69, -2.2]],
      ["Окна", [3.4, 1.71, -10]],
      ["Дверь", [3.4, 1.6, 0]],
    ],
  },
  {
    key: "F1-128",
    title: "Комната персонала",
    area: "07  /  F1-128",
    eye: [1.05, 1.47, 1.39],
    aim: [0, 0.91, 0],
    marks: [
      ["Камень", [0.03, 0.81, 0.2]],
      ["Телефон", [0.53, 0.798, 0.26]],
      ["Дверь", [0, 1.43, 5]],
    ],
  },
  {
    key: "archive",
    title: "Архив дел",
    area: "08 · 10  /  F5-508",
    eye: [0.45, 1.54, 3.65],
    aim: [-0.5, 1.28, -2.6],
    marks: [
      ["Дело", [-1.28, 0.82, 1.38]],
      ["Стенд", [-2.427, 2.05, -2.6]],
      ["Стеллажи", [2.7, 1.61, -1.6]],
    ],
  },
  ...(["F1-DINING", "F5-WW2"] as const).map((key, i): SceneInfo => ({
    key,
    title: i ? "Столовая персонала" : "Элитная столовая",
    area: key,
    eye: [0.02, 1.55, 3.14],
    aim: [0, 1.2, 0.03],
    marks: [
      ["Стол", [0, 0.93, 0]],
      ["Колпак", [0, 0.94, 0.02]],
      ["Буфет", [4, 1.34, -4.69]],
      ["Шторы", [-6, 1.5, 0]],
    ],
  })),
  ...riverScenes,
  ...ids.map((id): SceneInfo => ({
    key: id,
    title: titles[id],
    area: "Город  /  " + String(id).padStart(2, "0"),
    eye: (
      {
        3: [3, 1.61, 6.81],
        4: [2.41, 1.6, 3.37],
        5: [0.02, 1.57, 2.75],
        6: [1.11, 1.55, 0.81],
        11: [1.78, 1.54, 5.61],
      } as Record<number, Point>
    )[id],
    aim: (
      {
        3: [-7, 3.62, 1],
        4: [-0.58, 1.54, 1],
        5: [-0.3, 1.33, -1.33],
        6: [-1.18, 1.21, -1.43],
        11: [0, 1.34, 1.6],
      } as Record<number, Point>
    )[id],
  })),
  ...expansionIds.map((id): SceneInfo => ({
    key: id,
    title: locById(id)!.name,
    area: "Город  /  " + String(id).padStart(2, "0") + " · эскиз",
    ...expansionCameras[id],
  })),
  ...liveLocations.map(({ key, title }): SceneInfo => ({
    key,
    title,
    area: liveLabel(key) + "  /  Boiler Room Live",
    ...liveSets[key].view,
  })),
];

async function dining(staff: boolean) {
  const model = new T.Group(),
    loader = new T.TextureLoader(),
    dark = 0x292b2e;
  const look = roomMaterials(staff ? "personnel" : "breakfast", matchMedia("(pointer: coarse)").matches);
  const images = staff ? ["china", "napkin"] : ["rug", "china"];
  const tex: Record<string, T.Texture> = {};
  await Promise.all(
    images.map(async (key) => {
      const t = await loader.loadAsync(publicUrl("dining/" + key + ".webp"));
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      tex[key] = t;
    }),
  );
  const box = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(1, 1, 1, 24),
    sphere = new T.SphereGeometry(1, 24, 16);
  const colors: Record<string, number> = {
    plaster: 0xeae6d9,

    crystal: 0xdfeff8,
    dark,
  };
  const layers = {
    ...furniture,
    cloth: furniture.cloth.filter(([, y]) => y < 2),
    wall: furniture.cloth.filter(([, y]) => y >= 2),
    walnut: furniture.walnut.filter(([, y]) => y !== .94),
    stone: furniture.walnut.filter(([, y]) => y === .94),
  };
  for (const [key, base] of Object.entries(layers)) {
    if (staff && key === "rug") continue;
    // The detailed cloche and goblet replace their low-poly proxies.
    if (key === "cylCrystal") continue;
    const list = base.filter(
      ([, y]) =>
        !(key === "sphereCrystal" && y === 1) &&
        !(key === "sphereSilver" && y === 0.98),
    );
    const kind = key.replace(/^(cyl|sphere)/, "").toLowerCase();
    const finish = look.get(kind);
    const mat = finish ?? (
      kind === "light"
        ? new T.MeshBasicMaterial({ color: 0xfff8de })
        : new T.MeshStandardMaterial({
            map: tex[kind] ?? null,
            color: colors[kind] ?? 0xffffff,
            roughness: kind === "silver" ? 0.18 : 0.69,
            metalness: kind === "silver" || kind === "brass" ? 0.31 : 0,
            transparent: kind === "crystal",
            opacity: kind === "crystal" ? 0.53 : 1,
          }));
    if (
      !finish && mat instanceof T.MeshStandardMaterial &&
      ["napkin", "rug", "cloth", "velvet", "walnut"].includes(kind)
    ) {
      mat.bumpMap = surface(kind === "walnut" ? "oak" : "cloth").clone();
      mat.bumpMap.repeat.set(
        kind === "cloth" ? 10 : 3,
        kind === "cloth" ? 5 : 3,
      );
      mat.bumpScale = kind === "walnut" ? 0.002 : 0.0027;
      mat.roughnessMap = mat.bumpMap;
      mat.roughness = 0.92;
    }
    const g = new T.InstancedMesh(
      key.startsWith("cyl") ? cyl : key.startsWith("sphere") ? sphere : box,
      mat,
      list.length,
    );
    list.forEach(([x, y, z, w, h, d], i) =>
      g.setMatrixAt(i, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z)),
    );
    g.castShadow = kind !== "light" && kind !== "crystal";
    g.receiveShadow = true;
    model.add(g);
  }
  const floor = new T.InstancedMesh(
    new T.BoxGeometry(),
    look.get("parquet")!, 1,
  );
  floor.setMatrixAt(0,new T.Matrix4().makeScale(12.8,0.04,10.2).setPosition(0,-0.005,0));
  floor.receiveShadow = true;
  model.add(floor);
  const l = new T.PointLight(staff ? 0xe3f3ff : 0xffefd5, 8, 13, 2);
  l.position.set(0.02, 2.31, 0.31);
  l.castShadow = true;
  l.shadow.mapSize.set(512, 512);
  l.shadow.bias = -0.00025;
  l.shadow.normalBias = 0.007;
  const silver = look.get("silver")!.clone();
  model.add(tableTrim(silver));
  await look.ready;
  model.add(l);
  const r = new T.PointLight(0xffffff, 6, 11, 2);
  r.position.set(-2.57, 2.38, 2.9);
  model.add(r);
  for (const s of [-1, 1]) {
    const accent = new T.PointLight(0xfff5e9, 5.5, 5.2);
    accent.position.set(3.7 * s, 2.37, -3.34);
    model.add(accent);
  }
  return model;
}
export async function loadSet(key: SetKey) {
  if (isLive(key)) {
    const set = liveSets[key].build();
    const mounts: T.Group[] = set.userData.deckMounts ?? [];
    delete set.userData.deckMounts;
    if (mounts.length) {
      const { scene } = await new GLTFLoader().loadAsync(
        publicUrl("sets/live/twin-deck.glb"),
      );
      const bounds = new T.Box3().setFromObject(scene);
      scene.position.y -= bounds.min.y;
      scene.traverse((node) => {
        if (node instanceof T.Mesh) node.castShadow = node.receiveShadow = true;
      });
      mounts.forEach((mount, i) => mount.add(i ? scene.clone() : scene));
    }
    liveDetails(set,key,mounts);
    await liveLook(set,key,mounts);
    return set;
  }
  if (typeof key === "number") {
    if (key === 30 || key === 15 || key === 9 || key === 26) return buildRiver(key);
    if (isExpansionId(key)) {
      const { buildExpansion } = await import("./cityExpansion");
      return buildExpansion(key);
    }
    const set = buildTownSet(key);
    set.traverse((obj) => {
      if (
        obj instanceof T.InstancedMesh &&
        obj.material instanceof T.MeshStandardMaterial
      )
        finishMaterial(
          obj.material,
          obj.geometry.type === "CylinderGeometry"
            ? "iron"
            : key === 3 || key === 4
              ? "stone"
              : key === 11
                ? "cloth"
                : "oak",
          obj.geometry.type === "BoxGeometry",
        );
    });
    return set;
  }
  if (key === "ward") {
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(publicUrl("sets/room12.glb"));
    const finishes = roomMaterials("ward", matchMedia("(pointer: coarse)").matches);
    const replaced = new Set<T.MeshStandardMaterial>();
    scene.traverse((m) => {
      if (m instanceof T.Mesh) {
        const material = m.material;
        if (
          material instanceof T.MeshStandardMaterial &&
          !material.normalMap &&
          !material.bumpMap
        ) {
          const name = material.name;

          const weave = /Wool|Ticking|Percale|piping/.test(name);
          if (weave || /Veneer|Lime|Enamel|steel/.test(name)) {
            const t = surface(
              weave
                ? "cloth"
                : /Veneer/.test(name)
                  ? "oak"
                  : /Lime/.test(name)
                    ? "stucco"
                    : "iron",
            ).clone();
            t.repeat.set(weave ? 6 : 3, weave ? 6 : 3);
            material.bumpMap = t;
            material.bumpScale = weave ? 0.0018 : 0.0024;
          }
        }
        m.castShadow = true;
        if (
          m.material instanceof T.MeshStandardMaterial &&
          /Brushed steel|Chrome|Gunmetal/.test(m.material.name)
        ) {
          m.material.metalness = 0.48;
          m.material.roughness = 0.32;
        }
        if (material instanceof T.MeshStandardMaterial) {
          const slot = /Old vinyl/.test(material.name) ? "floor"
            : /Sage/.test(material.name) ? "wall"
            : /Brushed steel/.test(material.name) ? "steel" : null;
          if (slot) {
            replaced.add(material);
            m.material = finishes.get(slot)!;
          }
        }
        m.receiveShadow = true;
      }
    });
    if (replaced.size) await finishes.ready;
    for (const material of replaced) material.dispose();
    const a = new T.PointLight(0xedf6ff, 26, 12, 2);
    a.position.set(3.36, 2.81, -6.08);
    a.castShadow = true;
    a.shadow.mapSize.set(512, 512);
    a.shadow.normalBias = 0.014;
    a.shadow.bias = -0.0005;
    scene.add(a);
    const e = new T.PointLight(0xffffff, 15, 8, 2);
    e.position.set(4.62, 2.56, -2.36);
    scene.add(e);
    const basinLight = new T.PointLight(0xe6f5ff, 1.72, 1.92, 2);
    basinLight.position.set(5.98, 1.6, -2.13);
    scene.add(basinLight);
    return scene;
  }
  if (key === "F1-DINING" || key === "F5-WW2") return dining(key === "F5-WW2");
  if (key === "archive") {
    const room = new T.Group();
    const archive = buildArchive508(matchMedia("(pointer: coarse)").matches);
    await archive.ready;
    room.add(archive.group);
    room.userData.releaseArchive = archive.dispose;
    // Standalone viewer only: frame the existing south entrance.
    const wall = (x:number,y:number,z:number,w:number,h:number,d:number) => {
      const mesh = new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:0x625f54}));
      mesh.position.set(x,y,z);
      room.add(mesh);
    };
    for (const side of [-1,1]) {
      wall(side*3.45,1.66,0,.1,3.32,10.2);
      wall(side*2,1.66,5.15,2.8,3.32,.1);
    }
    wall(0,2.76,5.15,1.2,1.12,.1);
    wall(0,1.66,-5.15,6.8,3.32,.1);
    wall(0,3.37,0,6.8,.1,10.2);
    return room;
  }
  const group = episodeSet(key);
  if (group.userData.pending) {
    await group.userData.pending;
    delete group.userData.pending;
  }
  return group;
}
