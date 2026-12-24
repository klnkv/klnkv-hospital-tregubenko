import * as T from "three";
import { publicUrl } from "./constants";

export type Point = [number, number, number];
type Part = { matrix: T.Matrix4; col: T.Color };
type Finish =
  | "oak"
  | "enamel"
  | "iron"
  | "stone"
  | "stucco"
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
      const rough = noise(x, y, 3) + noise(x, y, 5) * 0.55 + rnd() - 0.5;
      let c = 233 + broad * 27 + rough * 14;
      if (name === "stone" || name === "stucco")
        c = 214 + broad * 72 + rough * 31 + 16 * noise(x, y, 2);
      if (name === "oak")
        c =
          213 +
          32 * broad +
          17 * Math.sin(y * 0.53 + noise(x, y, 1) * 5) +
          14 * Math.cos(y * 1.5 + 3 * broad) +
          rough * 18;
      if (name === "iron")
        c = 214 + 24 * broad + 16 * rough + 9 * Math.sin(y * 2);
      if (name === "cloth")
        c += 10 * Math.sin(x * 1.57) + 10 * Math.cos(y * 1.57);
      if (name === "tile" && (x % 128 < 2 || y % 128 < 2)) c = 127;
      img.data.set([c, c, c, 255], i);
    }
  ctx.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  cache.set(name, t);
  return t;
}
export function disposeSet(g: T.Object3D) {
  g.traverse((o) => {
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
