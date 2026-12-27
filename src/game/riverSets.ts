import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import type { SceneInfo } from "./setScenes";
export const riverScenes: SceneInfo[] = [
  {
    key: 30,
    title: "Канализация / коллектор",
    area: "30 · 20, 36, 49, 55",
    eye: [1.42, 1.62, 6],
    aim: [0, 1.36, -2],
  },
  {
    key: 15,
    title: "Очистные",
    area: "15 · 20, 36, 49",
    eye: [0, 1.67, 8],
    aim: [-2, 0, -1],
  },
  {
    key: 9,
    title: "Порт / причалы",
    area: "09 · 14, 31, 55",
    eye: [1, 1.64, 9],
    aim: [-2, 3, -3],
  },
  {
    key: 26,
    title: "Набережная",
    area: "26 · 14, 31, 53",
    eye: [1, 1.62, 8],
    aim: [-1, 1.5, -3],
  },
];
export const isRiver = (n: unknown) => riverScenes.some((s) => s.key === n);
export function buildRiver(id: number) {
  const root = new T.Group(),
    pi = Math.PI,
    v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  root.name = "LR-" + id;
  let seed = id;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mono = (val: number) => new T.Color(val * 0x010101);
  function texture(brick: boolean) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#505050";
    ctx.fillRect(0, 0, 1024, 1024);
    const w = brick ? 128 : 512,
      h = brick ? 51.2 : 512;
    for (let j = 0; j < 1024 / h; j++)
      for (let i = -1; i < 1024 / w; i++) {
        const x = i * w + (brick && j % 2 ? w / 2 : 0),
          y = j * h;
        ctx.fillStyle = mono(150 + Math.floor(rand() * 65)).getStyle();
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
        ctx.fillStyle = "#fff5";
        ctx.fillRect(x + 3, y + 2, w - 5, 2);
        if (!brick)
          for (const dx of [58, w - 58])
            for (const dy of [58, h - 58]) {
              ctx.fillStyle = "#333";
              ctx.beginPath();
              ctx.arc(x + dx, y + dy, 7, 0, 7);
              ctx.fill();
            }
      }
    for (let i = 0; i < 2800; i++) {
      const x = rand() * 1024,
        y = rand() * 1024;
      ctx.fillStyle = rand() < 0.6 ? "#0001" : "#fff1";
      ctx.fillRect(x, y, rand() * 5, rand() ** 4 * 280);
    }
    const data = ctx.getImageData(0, 0, 1024, 1024);
    for (let i = 0; i < data.data.length; i += 4) {
      const a = data.data[i] + (rand() - 0.5) * 48;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = a;
    }
    ctx.putImageData(data, 0, 0);
    const t = new T.CanvasTexture(canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const concrete = texture(false),
    masonry = id === 30 ? texture(true) : concrete;
  const materials = [concrete, masonry, null, null].map((map, i) =>
    i === 3
      ? new T.MeshBasicMaterial({ color: 0xffffff })
      : new T.MeshStandardMaterial({
          map,
          bumpMap: map,
          bumpScale: 0.065,
          roughness: i === 2 ? 0.36 : 0.79,
          metalness: i === 2 ? 0.42 : 0,
        }),
  );
  const batches = new Map<
    string,
    { geo: T.BufferGeometry; m: number; items: [T.Matrix4, T.Color][] }
  >();
  function piece(
    kind: string,
    m: number,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rot = new T.Quaternion(),
  ) {
    const k = kind + "-" + m;
    if (!batches.has(k))
      batches.set(k, {
        geo:
          kind === "box"
            ? new T.BoxGeometry()
            : kind === "pipe"
              ? new T.CylinderGeometry(1, 1, 1, 32)
              : new T.TorusGeometry(1, 0.044, 10, 72),
        m,
        items: [],
      });
    batches
      .get(k)!
      .items.push([
        new T.Matrix4().compose(v(x, y, z), rot, v(w, h, d)),
        mono(c),
      ]);
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = 145,
    m = 0,
  ) => piece("box", m, c, x, y, z, w, h, d);
  const cyl = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c = 110,
    m = 2,
  ) => piece("pipe", m, c, x, y, z, r, h, r);
  function rod(a: T.Vector3, b: T.Vector3, r = 0.035, c = 140, m = 2) {
    const p = a.clone().lerp(b, 0.5),
      delta = b.clone().sub(a);
    piece(
      "pipe",
      m,
      c,
      p.x,
      p.y,
      p.z,
      r,
      delta.length(),
      r,
      new T.Quaternion().setFromUnitVectors(v(0, 1, 0), delta.normalize()),
    );
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    c = 170,
    flat = true,
  ) {
    piece(
      "ring",
      2,
      c,
      x,
      y,
      z,
      r,
      r,
      r,
      new T.Quaternion().setFromAxisAngle(v(1, 0, 0), flat ? pi / 2 : 0),
    );
  }
  function light(x: number, y: number, z: number, intensity: number) {
    const l = new T.PointLight(0xffffff, intensity, 12);
    l.position.set(x, y, z);
    root.add(l);
  }
  function rail(x: number, z: number, length: number, dense = false) {
    for (const y of [0.3, 0.94, 1.03])
      rod(v(x, y, z), v(x, y, z + length), 0.032, 185);
    for (let i = 0; i <= length; i += dense ? 0.125 : 1)
      cyl(x, 0.5, z + i, i % 1 ? 0.014 : 0.043, 1.04, 115);
  }
  function hatch(x: number, z: number) {
    cyl(x, 0.013, z, 0.53, 0.03, 48);
    ring(x, 0.032, z, 0.49);
    ring(x, 0.032, z, 0.38);
    for (let i = -6; i <= 6; i++)
      box(
        x + i * 0.055,
        0.034,
        z,
        0.023,
        0.015,
        2 * Math.sqrt(0.13 - (i * 0.055) ** 2),
        115,
        2,
      );
  }
  function water(x: number, z: number, w: number, d: number, y: number) {
    const geo = new T.PlaneGeometry(w, d);
    const surface = new Reflector(geo, {
      multisample: 0,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x444444,
      clipBias: 0.001,
    });
    surface.rotation.x = -pi / 2;
    surface.position.set(x, y, z);
    const mat = surface.material as T.ShaderMaterial;
    mat.fragmentShader = mat.fragmentShader.replace(
      "texture2DProj( tDiffuse, vUv )",
      `texture2D( tDiffuse, vUv.xy/vUv.w+vec2(0.002,0.008)*(sin(1520.*vUv.y/vUv.w+sin(vUv.x*39.))+0.6*sin(530.*vUv.y/vUv.w+vUv.x*8.)) )`,
    );
    root.add(surface);
  }
  if (id === 30) {
    water(0, 0, 2, 46, -0.32);
    for (const s of [-1, 1]) {
      box(s * 1.74, -0.4, 0, 1.52, 0.8, 46, 175);
      box(s * 2.55, 1.1, 0, 0.2, 2.2, 46, 158, 1);
      for (let i = 0; i < 3; i++) {
        const y = 0.58 + i * 0.45,
          r = i === 0 ? 0.19 : 0.092;
        rod(v(s * 2.19, y, -23), v(s * 2.19, y, 23), r, 120);
        for (let z = -22; z <= 22; z += 2)
          rod(v(s * 2.19, y, z), v(s * 2.19, y, z + 0.08), r + 0.043, 175);
      }
      for (let z = -20; z < 22; z += 4) {
        box(2.33 * s, 1.1, z, 0.24, 2.2, 0.32, 205);
        box(s * 1.02, 0.07, z, 0.08, 0.14, 3.98, 182);
      }
    }
    const vault = new T.CylinderGeometry(
      2.46,
      2.46,
      46,
      72,
      1,
      true,
      -pi / 2,
      pi,
    );
    vault.rotateX(-pi / 2);
    const uv = vault.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 18);
    const roof = new T.Mesh(
      vault,
      new T.MeshStandardMaterial({
        map: masonry,
        bumpMap: masonry,
        bumpScale: 0.1,
        color: 0x909090,
        side: T.DoubleSide,
      }),
    );
    roof.position.y = 2.2;
    root.add(roof);
    for (let z = -20; z <= 20; z += 4) {
      for (let i = 0; i < 32; i++) {
        const a = ((i + 0.5) * pi) / 32;
        piece(
          "box",
          0,
          165 + Math.floor(rand() * 46),
          2.33 * Math.cos(a),
          2.2 + 2.33 * Math.sin(a),
          z,
          0.3,
          0.226,
          0.32,
          new T.Quaternion().setFromAxisAngle(v(0, 0, 1), a),
        );
      }
      box(0, 3.92, z, 0.86, 0.12, 0.26, 65, 2);
      box(0, 3.84, z, 0.68, 0.055, 0.19, 255, 3);
      if (Math.abs(z) <= 8) light(0, 3.54, z, 22);
    }
    for (const z of [-22, 22]) {
      box(0, 2, z, 5, 6, 0.2, 42);
      for (let i = -9; i <= 9; i++) cyl(i * 0.24, 2, z * 0.99, 0.04, 5, 160);
    }
    for (const z of [2, -10, 13]) {
      ring(-1.78, 1.25, z, 0.33, 214, false);
      for (let i = 0; i < 6; i++)
        rod(
          v(-1.78, 1.25, z),
          v(
            -1.78 + 0.33 * Math.cos((i * pi) / 3),
            1.25 + 0.33 * Math.sin((i * pi) / 3),
            z,
          ),
          0.022,
        );
      rod(v(-1.78, 1.25, z), v(-1.78, 1.25, z - 0.45), 0.075);
      rod(v(-1.78, 1.25, z - 0.45), v(-2.2, 1.04, z - 0.45), 0.09);
    }
    for (const x of [1.23, 1.78]) cyl(x, 2, 10, 0.032, 4);
    for (let i = 0; i < 13; i++)
      rod(v(1.23, i * 0.3, 10), v(1.78, i * 0.3, 10));
  } else {
    for (let i = 0; i < 60; i++) {
      const a = (i * pi) / 30,
        x = Math.sin(a) * 62,
        z = Math.cos(a) * 62,
        h = 4 + rand() * 14;
      box(x, h / 2 - 2, z, 7, h, 7, 68);
      for (let j = 1; j < h - 2; j += 2.8)
        for (let k = -2; k <= 2; k += 1.4)
          if (rand() < 0.4)
            box(x + k, j, z - Math.sign(z) * 3.52, 0.74, 1.25, 0.06, 215, 3);
    }
    if (id === 15) {
      box(0, -1.6, 0, 58, 1.7, 48);
      for (const x of [-7, 7])
        for (const z of [0, -14, 14]) {
          cyl(x, -0.62, z, 6.62, 1.14, 171, 0);
          cyl(x, -0.044, z, 6.34, 0.02, 39);
          if (x === -7 && z === 0) {
            const g = new T.CircleGeometry(6.3, 96),
              mirror = new Reflector(g, {
                multisample: 0,
                textureWidth: 512,
                textureHeight: 512,
                color: 0x525252,
              });
            mirror.rotation.x = -pi / 2;
            mirror.position.set(x, -0.025, z);
            root.add(mirror);
          }
          ring(x, 0.015, z, 6.44);
          for (let j = 0; j < 44; j++) {
            const a = (j * pi) / 22,
              b = a + pi / 22,
              X = x + 6.47 * Math.sin(a),
              Z = z + 6.47 * Math.cos(a);
            cyl(X, 0.53, Z, 0.03, 1.08);
            for (const y of [0.53, 1.04])
              rod(
                v(X, y, Z),
                v(x + 6.47 * Math.sin(b), y, z + 6.47 * Math.cos(b)),
                0.028,
                187,
              );
          }
          cyl(x, 0.42, z, 0.84, 1.1);
          cyl(x, 1.1, z, 0.52, 0.44, 190);
          box(x, 0.28, z, 1.05, 0.15, 13, 107, 2);
          for (const s of [-1, 1]) {
            for (let j = -6; j <= 6; j++)
              cyl(x + s * 0.49, 0.84, z + j, 0.025, 1);
            box(x + s * 0.49, 1.34, z, 0.042, 0.05, 13, 201, 2);
          }
        }
      box(0, -0.18, 0, 1.5, 0.36, 44, 181);
      for (let j = -21; j <= 21; j += 1)
        box(0, 0.003, j, 1.48, 0.012, 0.024, 65, 2);
      for (const x of [-18, 18]) {
        box(x, 2, 0, 5, 6, 36, 152);
        for (let j = -17; j <= 17; j++)
          box(
            x - Math.sign(x) * 2.51,
            3,
            j,
            0.05,
            1.7,
            0.83,
            j % 4 ? 83 : 210,
            j % 4 ? 2 : 3,
          );
        for (const z of [-12, -9, 9, 12]) {
          cyl(x, 6, z, 0.7, 14);
          for (let y = 5; y < 14; y++) ring(x, y, z, 0.71);
        }
      }
    } else {
      water(0, 0, 103, 102, -1.2);
      box(9, -1.1, 0, 21, 2.2, 65, 185);
      for (let j = -31; j <= 31; j += 2) {
        box(-1.32, 0.07, j, 0.39, 0.14, 1.97, 216);
        box(6, 0.005, j, 14, 0.01, 0.022, 80, 2);
      }
      if (id === 9) {
        for (let z = -27; z < 31; z += 4) {
          cyl(-0.85, 0.23, z, 0.22, 0.48, 82);
          cyl(-0.85, 0.47, z, 0.29, 0.08, 128);
          ring(-1.61, -0.64, z, 0.45, 41, false);
        }
        for (const z of [-19, -4, 18]) {
          for (const s of [-1, 1])
            for (const t of [-1, 1])
              rod(
                v(4 + s * 2, 0, z + t * 2),
                v(4 + s * 0.85, 6, z + t * 0.85),
                0.26,
              );
          box(4, 6, z, 4, 0.65, 3, 172, 2);
          cyl(4, 7, z, 1.18, 1.8);
          box(3, 8, z, 3, 2, 2.4, 161, 2);
          box(2.15, 8.3, z, 1.5, 0.87, 2.44, 41, 2);
          for (const s of [-1, 1]) {
            const p = (i: number, y: number) =>
              v(3 - i, 9 + i * 0.44 + y, z + s * 0.54);
            for (let i = 0; i < 15; i++) {
              for (const y of [0, 1]) rod(p(i, y), p(i + 1, y), 0.082, 170);
              rod(p(i, i % 2), p(i + 1, 1 - (i % 2)), 0.061, 162);
              rod(p(i, 0), p(i, 1), 0.045);
            }
            rod(p(0, 0), v(5, 14, z + s * 0.54), 0.12);
            rod(v(5, 14, z + s * 0.54), p(14, 1), 0.035);
            rod(p(15, 0), v(-12, 4, z), 0.027);
          }
          box(-12, 3.78, z, 0.42, 0.63, 0.34, 182, 2);
        }
        box(-8, -0.66, -4, 6, 1.86, 24, 64, 2);
        for (let j = -14; j < 7; j += 3)
          for (let k = 0; k < 2; k++) {
            const x = k ? 8 : -8,
              y = k ? 1.21 : 1.48;
            box(x, y, j, 5.8, 2.38, 2.74, 115 + Math.floor(rand() * 70), 2);
            for (let i = -13; i <= 13; i++)
              for (const s of [-1, 1])
                box(x + i * 0.21, y, j + s * 1.39, 0.064, 2.23, 0.07, 92, 2);
          }
      } else {
        rail(-1.22, -31, 62, true);
        for (let j = -27; j < 32; j += 7) {
          cyl(-0.66, 2.28, j, 0.067, 4.56, 107);
          cyl(-0.66, 0.35, j, 0.16, 0.7);
          cyl(-0.66, 4.44, j, 0.25, 0.54, 255, 3);
          cyl(-0.66, 4.76, j, 0.36, 0.11, 65);
          if (Math.abs(j - 7) < 9) light(-0.49, 4.21, j, 53);
          hatch(1.49, j - 2);
          for (let i = 0; i < 6; i++) {
            box(3.54 + i * 0.096, 0.49, j, 0.087, 0.065, 2.1, 113, 2);
            box(4.08, 0.65 + i * 0.09, j, 0.07, 0.072, 2.1, 147, 2);
          }
          for (const z of [j - 0.77, j + 0.77]) {
            box(3.82, 0.23, z, 0.52, 0.46, 0.07, 75, 2);
            box(4.12, 0.8, z, 0.06, 0.7, 0.07, 75, 2);
          }
        }
        for (let z = -24; z <= 24; z += 11) {
          cyl(-30, 3, z, 5, 9, 166, 0);
          for (let y = 0; y < 9; y++) ring(-30, y, z, 4.98, 113);
          for (let j = 0; j < 32; j++) {
            const a = (j * pi) / 16;
            cyl(-30 + 4.94 * Math.cos(a), 8, z + 4.94 * Math.sin(a), 0.05, 1);
          }
        }
      }
    }
  }
  for (const { geo, m, items } of batches.values()) {
    const material = materials[m];
    if (m < 2) {
      material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 posLR, normLR;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nposLR=(instanceMatrix*vec4(position,1.)).xyz;normLR=mat3(instanceMatrix)*normal;",
          );
        shader.fragmentShader =
          "varying vec3 posLR, normLR;\n" +
          shader.fragmentShader.replace(
            "#include <map_fragment>",
            `vec3 nLR=abs(normalize(normLR)); vec2 uvLR=(nLR.y>max(nLR.x,nLR.z)?posLR.xz:(nLR.x>nLR.z?posLR.zy:posLR.xy))*.35;
diffuseColor*=texture2D(map,uvLR);diffuseColor.rgb*=0.62+0.38*smoothstep(0.,1.4,posLR.y);`,
          );
      };
    }
    const mesh = new T.InstancedMesh(geo, material, items.length);
    items.forEach(([mat, col], i) => {
      mesh.setMatrixAt(i, mat);
      mesh.setColorAt(i, col);
    });
    mesh.receiveShadow = m !== 3;
    mesh.castShadow = m !== 3 && id !== 30;
    root.add(mesh);
  }
  return root;
}
