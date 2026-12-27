import * as T from "three";
import { publicUrl } from "./constants";

// Local +Z is the doorway. Each photograph stays in its original orientation.
// Bake the sheets, curled edges and contact shadows into two shared meshes.
export function buildMemory(width: number, depth: number, height: number, phone: boolean) {
  const group = new T.Group();
  group.name = "F1-MEMORY";
  const hw = width / 2 - 0.135,
    hd = depth / 2 - 0.135;
  let seed = 22491;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const sheets = ["colour", "paper"].map((name) => {
    const map = new T.TextureLoader().load(publicUrl("memory/" + name + ".jpeg"));
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = phone ? 2 : 4;
    const material = new T.MeshLambertMaterial({ map, vertexColors: true });
    return {
      material,
      p: [] as number[],
      uv: [] as number[],
      rgb: [] as number[],
      idx: [] as number[],
    };
  });
  function panel(
    angle: number,
    dist: number,
    left: number,
    right: number,
    low: number,
    high: number,
    mono: boolean,
  ) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    function note(
      paper: boolean,
      x: number,
      y: number,
      w: number,
      h: number,
      a: number,
      u: number,
      v: number,
      du: number,
      dv: number,
      z: number,
      bend: number,
      tone: number,
    ) {
      const batch = sheets[Number(paper)]!;
      const b = batch.p.length / 3,
        rows = bend ? 3 : 1;
      for (let i = 0; i <= rows; i++) {
        const t = i / rows,
          d = -dist + z + bend * t * t * t;
        for (let k = 0; k < 2; k++) {
          const dx = (k - 0.5) * w,
            dy = (0.5 - t) * h;
          const X = x + dx * Math.cos(a) - dy * Math.sin(a),
            Y = y + dx * Math.sin(a) + dy * Math.cos(a);
          batch.p.push(c * X + s * d, Y, -s * X + c * d);
          batch.uv.push(u + k * du, 1 - v - t * dv);
          const l =
            tone * (0.55 + 0.45 * Math.min(1, Y * 1.35, (height - Y) * 2.9)) * (1 - 0.12 * t * t);
          batch.rgb.push(l, l, l);
        }
        if (i < rows) {
          const j = b + i * 2;
          batch.idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
        }
      }
    }
    const nx = Math.ceil((right - left) / 1.66),
      ny = Math.ceil((high - low) / 1.72);
    const w = (right - left) / nx,
      h = (high - low) / ny;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const paper = mono;
        const du = 0.59 + rand() * 0.31,
          dv = ((du * h) / w) * 0.75;
        const vMax = paper ? 0.99 : 0.798;
        const sy = Math.min(vMax, dv);
        note(
          paper,
          left + (i + 0.5) * w,
          low + (j + 0.5) * h,
          w,
          h,
          0,
          rand() * (1 - du),
          rand() * (vMax - sy),
          du,
          sy,
          0,
          0,
          0.86,
        );
      }
    // Sample real fragments of handwriting. UV coordinates start at the top left.
    const crops = [
      [
        [0.198, 0.019],
        [0.319, 0.238],
        [0.358, 0.531],
        [0.532, 0.263],
        [0.465, 0.194],
        [0.742, 0.266],
        [0.155, 0.364],
        [0.058, 0.522],
        [0.384, 0.028],
      ],
      [
        [0.353, 0.129],
        [0.152, 0.132],
        [0.328, 0.488],
        [0.617, 0.403],
        [0.039, 0.457],
        [0.64, 0.249],
        [0.463, 0.338],
        [0.758, 0.548],
      ],
    ] as const;
    for (let j = 0; j < (right - left) * (high - low) * (phone ? 13 : 23); j++) {
      const paper = rand() < (mono ? 0.85 : 0.09);
      const choices = crops[Number(paper)]!,
        [u, v] = choices[Math.floor(rand() * choices.length)]!;
      const w = 0.089 + rand() * 0.087,
        h = w * (0.77 + rand() * 0.31),
        a = (rand() - 0.5) * 0.52;
      const x = left + 0.14 + rand() * (right - left - 0.28),
        y = low + 0.16 + rand() * (high - low - 0.3);
      const z = 0.004 + rand() * 0.016,
        bend = 0.007 + rand() * 0.035;
      const du = paper ? 0.091 : 0.072,
        dv = ((du * h) / w) * 0.75;
      note(
        paper,
        x + 0.007,
        y - 0.012 - bend * 0.5,
        w * 1.03,
        h,
        a,
        u,
        v,
        du,
        dv,
        0.0005 + z * 0.08,
        0,
        0.24,
      );
      note(paper, x, y, w, h, a, u, v, du, dv, z, bend, 0.92 + 0.23 * rand());
    }
  }
  panel(0, hd, -hw, hw, 0.04, height - 0.04, false);
  panel(Math.PI / 2, hw, -hd, hd, 0.04, height - 0.04, true);
  panel(-Math.PI / 2, hw, -hd, hd, 0.04, height - 0.04, false);
  panel(Math.PI, hd, -hw, -0.6, 0.04, height - 0.04, false);
  panel(Math.PI, hd, 0.6, hw, 0.04, height - 0.04, true);
  panel(Math.PI, hd, -0.6, 0.6, 2.21, height - 0.04, false);
  for (const b of sheets) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(b.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(b.rgb, 3));
    g.setIndex(b.idx);
    g.computeVertexNormals();
    group.add(new T.Mesh(g, b.material));
  }

  // One workstation as in the reference. Shared geometry and per-instance colours.
  const furniture = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 256);
  const obj = new T.Object3D();
  let count = 0;
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, rz);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    furniture.setMatrixAt(count, obj.matrix);
    furniture.setColorAt(count++, new T.Color(col));
  }
  const back = -hd + 0.53,
    ink = 0x282728;
  box(0, 0.78, back, 2.65, 0.065, 0.85, 0xb28a63);
  box(-1.06, 0.41, back, 0.45, 0.73, 0.72, 0x90735d);
  for (let i = 0; i < 3; i++) {
    box(-1.06, 0.18 + i * 0.23, back + 0.37, 0.424, 0.209, 0.023, 0xb9a18b);
    box(-1.06, 0.23 + i * 0.23, back + 0.39, 0.18, 0.022, 0.024, ink);
  }
  box(1.19, 0.41, back, 0.055, 0.74, 0.78, 0x877567);
  box(0.26, 0.83, back - 0.18, 0.34, 0.03, 0.21, ink);
  box(0.26, 0.925, back - 0.18, 0.06, 0.164, 0.04, ink);
  box(0.26, 1.21, back - 0.18, 0.7, 0.42, 0.048, ink);
  box(0.23, 0.832, back + 0.23, 0.48, 0.034, 0.145, ink);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 14; j++)
      box(0.023 + j * 0.032, 0.852, back + 0.18 + i * 0.029, 0.028, 0.006, 0.022, 0x636161);
  for (let i = 0; i < 12; i++) {
    const x = -1.17 + i * 0.057,
      h = 0.27 + 0.12 * rand();
    box(
      x,
      0.82 + h / 2,
      back - 0.16,
      0.052,
      h,
      0.235,
      [0xb59267, 0xd6c7ad, 0x776458, 0x5b6b6d][i % 4]!,
      0,
      -0.08,
    );
    box(x + 0.009, 0.94, back - 0.04, 0.038, 0.062, 0.007, 0xeadaaf);
  }
  for (let i = 0; i < 30; i++)
    box(
      0.92,
      0.818 + i * 0.004,
      back + 0.07,
      0.32,
      0.0037,
      0.24,
      i % 4 === 0 ? 0xd3b480 : 0xf4e9d2,
      rand() * 0.24,
    );
  for (let i = 0; i < 32; i++) {
    const x = rand() * 0.92 - 1.2;
    box(
      x,
      0.816 + i * 0.001,
      back + 0.08 + rand() * 0.25,
      0.1 + rand() * 0.09,
      0.001,
      0.098 + rand() * 0.03,
      [0xddab4a, 0xc2bb91, 0xf1d591, 0xc58a78, 0xe7c670][i % 5]!,
      rand() * 0.66 - 0.33,
    );
  }
  for (let i = 0; i < 9; i++) {
    box(-0.13 + i * 0.041, 0.823, back - 0.025, 0.029, 0.016, 0.163, 0x464345);
  }
  const seat = back + 1.06;
  box(-0.18, 0.51, seat, 0.54, 0.11, 0.52, ink, -0.28);
  box(-0.25, 0.86, seat + 0.23, 0.51, 0.68, 0.079, ink, -0.28, 0, 0.14);
  box(-0.18, 0.28, seat, 0.07, 0.38, 0.07, 0x68635b);
  for (const side of [-1, 1]) {
    box(-0.18 + side * 0.3, 0.62, seat + side * 0.08, 0.038, 0.26, 0.049, ink, -0.28);
    box(-0.18 + side * 0.3, 0.76, seat + side * 0.08, 0.067, 0.045, 0.35, ink, -0.28);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    box(-0.18 + 0.16 * Math.sin(a), 0.13, seat + 0.16 * Math.cos(a), 0.052, 0.05, 0.35, ink, a);
    box(-0.18 + 0.31 * Math.sin(a), 0.085, seat + 0.31 * Math.cos(a), 0.069, 0.082, 0.069, ink, a);
  }
  furniture.count = count;
  group.add(furniture);
  function panelLight(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  panelLight(0.26, 1.21, back - 0.153, 0.654, 0.37, 0.005, 0xb0cde4);
  panelLight(0.26, 1.373, back - 0.149, 0.645, 0.038, 0.002, 0x577590);
  panelLight(0.157, 1.192, back - 0.149, 0.004, 0.31, 0.002, 0x6c86a1);
  panelLight(-0.38, height - 0.1, back + 0.36, 1.1, 0.06, 0.24, 0xffe6b8);
  // Soft contact under the chair and the desk, without a real-time shadow map.
  const shade = new T.CircleGeometry(1, 32);
  const pos = shade.getAttribute("position"),
    colors = [];
  for (let i = 0; i < pos.count; i++) colors.push(0, 0, 0, i === 0 ? 0.76 : 0);
  shade.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  for (const [x, z, w, d] of [
    [-0.18, seat, 0.67, 0.66],
    [0, back, 1.78, 0.5],
  ] as const) {
    const m = new T.Mesh(
      shade,
      new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.044, z);
    m.scale.set(w, d, 1);
    group.add(m);
  }
  const bulb = new T.PointLight(0xffe7c1, 12, 5.3, 2),
    monitor = new T.PointLight(0xa4c9ff, 0.58, 1.9, 2);
  bulb.position.set(-0.38, height - 0.38, back + 0.38);
  monitor.position.set(0.27, 1.22, back + 0.16);
  group.add(bulb, monitor);
  function setLook(noir: boolean) {
    bulb.color.setHex(noir ? 0xffa557 : 0xffebd2);
    bulb.intensity = noir ? 8.3 : 14;
    monitor.intensity = noir ? 1.55 : 0.69;
  }
  return {
    group,
    setLook,
    dispose() {
      group.removeFromParent();
      for (const item of group.children)
        if (item instanceof T.Mesh) {
          item.geometry.dispose();
          item.material.map?.dispose();
          item.material.dispose();
        }
      furniture.dispose();
    },
  };
}
