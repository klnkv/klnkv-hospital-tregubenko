import * as T from "three";
import { publicUrl } from "./constants";

export type Point = [number, number, number];
type Part = { matrix: T.Matrix4; col: T.Color };
export type Finish =
  | "oak"
  | "enamel"
  | "iron"
  | "stone"
  | "stucco"
  | "form"
  | "paper"
  | "shine"
  | "lamp"
  | "cloth"
  | "tile";
const cache = new Map<string, T.Texture>();
// Small tileable material library. All noise is seeded to stay put between episodes.
export function surface(name: Finish) {
  if (cache.has(name)) return cache.get(name)!;
  const el = document.createElement("canvas");
  el.width = el.height = 512;
  const ctx = el.getContext("2d")!,
    img = ctx.createImageData(512, 512);
  let seed = 24413;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fields = Array.from({ length: 6 }, (_, k) =>
    Float32Array.from({ length: 4 ** (k + 2) }, () => rnd() - 0.5),
  );
  function noise(x: number, y: number, k: number) {
    const n = 2 ** (k + 2),
      i = (x * n) / 512,
      j = (y * n) / 512,
      a = Math.floor(i),
      b = Math.floor(j);
    const v = (u: number, w: number) => fields[k][(w % n) * n + (u % n)];
    return T.MathUtils.lerp(
      T.MathUtils.lerp(v(a, b), v(a + 1, b), i - a),
      T.MathUtils.lerp(v(a, b + 1), v(a + 1, b + 1), i - a),
      j - b,
    );
  }
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4,
        broad = noise(x, y, 0) * 0.6 + noise(x, y, 1) * 0.4;
      const grit = rnd(),
        rough = noise(x, y, 3) + noise(x, y, 5) * 0.55 + grit - 0.5;
      let c = 233 + broad * 27 + rough * 14;
      if (name === "stone" || name === "stucco")
        c =
          219 +
          broad * 76 +
          rough * 43 +
          31 * noise(x, y, 2) -
          (grit < 0.013 ? 44 : 0);
      if (name === "enamel")
        c = 238 + rough * 12 + broad * 39 - (noise(x, y, 4) < -0.39 ? 38 : 0);
      if (name === "form" || name === "paper")
        c = 239 + rough * 18 + broad * 24;
      if (name === "shine") c = 211 + rough * 18 + 47 * noise(x, y, 1);
      if (name === "oak")
        c =
          213 +
          32 * broad +
          16 * Math.sin((y * Math.PI) / 8 + noise(x, y, 1) * 7 + broad * 4) +
          8 * Math.cos(y * Math.PI * 0.66 + 3 * broad) +
          rough * 28;
      if (name === "iron")
        c =
          215 +
          33 * broad +
          18 * rough +
          13 * Math.sin(y * 2) -
          (grit < 0.004 ? 38 : 0);
      if (name === "cloth")
        c =
          215 +
          19 * Math.sin((x * Math.PI) / 2) +
          18 * Math.cos((y * Math.PI) / 2) +
          15 * rough +
          (x % 4 < 2 === y % 4 < 2 ? 7 : -7);
      if (name === "tile") c = 224 + 16 * rough + 39 * broad;
      img.data.set([c, c, c, 255], i);
    }
  ctx.putImageData(img, 0, 0);
  // Seeded surface details stay registered when the same set returns.
  if (name === "form") {
    ctx.fillStyle = "#605e59";
    ctx.fillRect(65, 37, 239, 12);
    for (let j = 0; j < 14; j++) {
      const y = 88 + j * 27;
      if (j % 5 === 0) {
        ctx.fillRect(66, y, 340, 2);
        continue;
      }
      for (let x = 66; x < 395 - rnd() * 26;) {
        const w = 5 + rnd() * 52;
        ctx.fillStyle = rnd() > 0.48 ? "#747674" : "#555957";
        ctx.fillRect(x, y, w, 2 + rnd() * 3);
        x += w + 5 + rnd() * 10;
      }
    }
    ctx.strokeStyle = "#676865";
    ctx.lineWidth = 2;
    ctx.strokeRect(340, 29, 100, 40);
    for (const r of [24, 31]) {
      ctx.beginPath();
      ctx.arc(372, 436, r, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = "#404343";
    for (let j = 0; j < 2; j++) {
      ctx.beginPath();
      ctx.arc(20, 120 + j * 272, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (
    name === "oak" ||
    name === "iron" ||
    name === "enamel" ||
    name === "stone" ||
    name === "tile"
  ) {
    for (let i = 0; i < (name === "oak" ? 890 : 310); i++) {
      const x = rnd() * 512,
        y = rnd() * 512,
        len = rnd() ** 3 * (name === "oak" ? 144 : 62);
      ctx.strokeStyle =
        rnd() < 0.5 ? "rgba(47,44,39,.29)" : "rgba(255,255,254,.48)";
      ctx.lineWidth = 0.44 + rnd() * 0.85;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + len,
        y +
          (rnd() - 0.5) *
            len *
            (name === "iron" || name === "oak" ? 0.045 : 1.8),
      );
      ctx.stroke();
    }
    if (name === "oak")
      for (let i = 0; i < 4; i++) {
        const x = 64 + rnd() * 384,
          y = 28 + rnd() * 460;
        for (let j = 0; j < 8; j++) {
          ctx.beginPath();
          ctx.strokeStyle = "rgba(62,48,39,.27)";
          ctx.ellipse(x, y, 3 + j * 3.9, 1 + j * 0.86, 0.045, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
  }
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  cache.set(name, t);
  return t;
}
// Keep grain and scratches in metre units on differently sized instanced boxes.
export function finishMaterial(
  m: T.MeshStandardMaterial,
  f: Finish,
  box: boolean,
) {
  const scale =
    f === "iron"
      ? 0.61
      : f === "cloth"
        ? 0.34
        : f === "paper"
          ? 0.46
          : f === "oak"
            ? 1.42
            : f === "stucco"
              ? 2.12
              : 1.15;
  m.map = surface(f);
  if (f === "form") return;
  m.bumpMap = m.map;
  m.bumpScale =
    f === "stone"
      ? 0.012
      : f === "stucco"
        ? 0.007
        : f === "oak"
          ? 0.004
          : f === "iron"
            ? 0.0014
            : 0.001;
  m.roughnessMap = m.map;
  m.roughness =
    f === "shine"
      ? 0.2
      : f === "iron"
        ? 0.49
        : f === "enamel"
          ? 0.52
          : f === "tile"
            ? 0.64
            : 0.98;
  if (!box) return;
  m.customProgramCacheKey = () => "lr-grain-" + f;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 lrEdge;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
  vec3 lrSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec2 lrFace=abs(normal.x)>.5?lrSize.zy:(abs(normal.y)>.5?lrSize.xz:lrSize.xy);
  lrEdge=min(uv,1.-uv)*lrFace;
  vec2 lrST=uv*lrFace;
  ${f === "oak" ? "if(lrFace.y>lrFace.x)lrST=lrST.yx;" : ""}
  vMapUv=lrST/${scale.toFixed(3)}+fract(instanceMatrix[3].xz*vec2(.573,.738)+instanceMatrix[3].y*.34);
  vBumpMapUv=vMapUv;
  vRoughnessMapUv=vMapUv;`,
      );
    shader.fragmentShader =
      "varying vec2 lrEdge;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
   float lrDist=min(lrEdge.x,lrEdge.y);
   float lrFade=1.-smoothstep(.0004,.0038,lrDist);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*${f === "tile" || f === "stone" ? ".63" : "1.34"}+vec3(.008),lrFade);`,
      );
  };
}
export function disposeSet(g: T.Object3D) {
  g.userData.releaseArchive?.();
  g.traverse((o) => {
    if ("isReflector" in o && "dispose" in o && typeof o.dispose === "function") o.dispose();
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        for (const t of Object.values(m))
          if (t instanceof T.Texture && ![...cache.values()].includes(t)) {
            t.dispose();
          }
        m.dispose();
      }
      if (o instanceof T.InstancedMesh) o.dispose();
    }
    if (o instanceof T.Light) o.dispose();
  });
  g.removeFromParent();
}
export function kit() {
  const root = new T.Group(),
    bins = new Map<string, Part[]>(),
    obj = new T.Object3D();
  function part(
    type: string,
    f: Finish,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz, "YXZ");
    obj.updateMatrix();
    const k = type + ":" + f;
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k)!.push({ matrix: obj.matrix.clone(), col: new T.Color(c) });
  }
  function box(
    f: Finish,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    part("b", f, c, x, y, z, w, h, d, ry, rz, rx);
  }
  function tube(
    f: Finish,
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    axis = "y",
  ) {
    part(
      "c",
      f,
      c,
      x,
      y,
      z,
      r,
      h,
      r,
      0,
      axis === "x" ? Math.PI / 2 : 0,
      axis === "z" ? Math.PI / 2 : 0,
    );
  }
  function ball(
    f: Finish,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    part("s", f, c, x, y, z, w, h, d);
  }
  function light(
    x: number,
    y: number,
    z: number,
    power: number,
    range = 8,
    shadow = false,
  ) {
    const l = new T.PointLight(0xffffff, power, range, 2);
    l.position.set(x, y, z);
    l.castShadow = shadow;
    l.shadow.mapSize.set(512, 512);
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.012;
    root.add(l);
    return l;
  }
  function decal(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    draw: ((ctx: CanvasRenderingContext2D) => void) | string,
    ry = 0,
    rx = 0,
  ) {
    let tex: T.Texture;
    if (typeof draw === "string") {
      tex = new T.Texture();
      const target = tex;
      root.userData.pending = new T.TextureLoader()
        .loadAsync(publicUrl(draw))
        .then((t) => {
          target.image = t.image;
          target.needsUpdate = true;
          t.dispose();
        });
    } else {
      const el = document.createElement("canvas");
      el.width = 768;
      el.height = 512;
      draw(el.getContext("2d")!);
      tex = new T.CanvasTexture(el);
    }
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.8 }),
    );
    m.rotation.set(rx, ry, 0, "YXZ");
    m.position.set(x, y, z);
    m.receiveShadow = true;
    root.add(m);
    return m;
  }
  function finish() {
    for (const [k, items] of bins) {
      const [kind, f] = k.split(":") as [string, Finish];
      const geo =
        kind === "b"
          ? new T.BoxGeometry()
          : kind === "s"
            ? new T.SphereGeometry(1, 20, 14)
            : new T.CylinderGeometry(1, 1, 1, 20);
      const mat =
        f === "lamp"
          ? new T.MeshBasicMaterial()
          : new T.MeshStandardMaterial({
              map: surface(f),
              roughness: f === "shine" ? 0.19 : f === "iron" ? 0.4 : 0.83,
              metalness: f === "iron" || f === "shine" ? 0.35 : 0.02,
            });
      if (mat instanceof T.MeshStandardMaterial)
        finishMaterial(mat, f, kind === "b");
      const inst = new T.InstancedMesh(geo, mat, items.length);
      inst.name = k;
      items.forEach(({ matrix, col }, i) => {
        inst.setMatrixAt(i, matrix);
        inst.setColorAt(i, col);
      });
      inst.castShadow = inst.receiveShadow = f !== "lamp";
      root.add(inst);
    }
    return root;
  }
  return { root, box, tube, ball, light, decal, finish };
}
