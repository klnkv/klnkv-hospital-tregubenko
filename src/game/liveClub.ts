import * as T from "three";
import { kit, type Point } from "./setKit";
import { djDesk } from "./liveGear";

export const clubView = {
  eye: [0, 1.45, 1.55],
  aim: [0, 1.35, -0.72],
  marks: [
    ["Пульт", [0, 0.99, 0]],
    ["Свет", [-1.65, 2.37, -2.38]],
    ["Дека", [0.18, 0.99, -0.032]],
  ],
} satisfies { eye: Point; aim: Point; marks: [string, Point][] };

function beam(root: T.Group, source: Point, target: Point) {
  const a = new T.Vector3(...source),
    d = new T.Vector3(...target).sub(a);
  const q = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    d.clone().normalize(),
  );
  const fixture = new T.Group();
  fixture.position.copy(a);
  fixture.quaternion.copy(q);
  root.add(fixture);
  const spot = new T.SpotLight(0xffd2a6, 18, 8, 0.245, 0.88, 2);
  spot.position.copy(a);
  spot.target.position.set(...target);
  root.add(spot, spot.target);
  const barrel = new T.Mesh(
    new T.CylinderGeometry(0.138, 0.11, 0.31, 32),
    new T.MeshStandardMaterial({
      color: 0x292832,
      metalness: 0.6,
      roughness: 0.4,
    }),
  );
  barrel.position.y = -0.15;
  fixture.add(barrel);
  const lens = new T.Mesh(
    new T.CylinderGeometry(0.097, 0.096, 0.02, 28),
    new T.MeshBasicMaterial({ color: 0xfff3d2, toneMapped: false }),
  );
  lens.position.y = 0.015;
  fixture.add(lens);
  // A soft pool around the glass and translucent layers through the light shaft.
  const paper = document.createElement("canvas");
  paper.width = paper.height = 192;
  const c = paper.getContext("2d")!,
    g = c.createRadialGradient(96, 96, 1, 96, 96, 96);
  for (const [p, v] of [
    [0, 1],
    [0.12, 0.9],
    [0.35, 0.21],
    [0.7, 0.048],
    [1, 0],
  ])
    g.addColorStop(p, "rgba(255,255,255," + v + ")");
  c.fillStyle = g;
  c.fillRect(0, 0, 192, 192);
  const tex = new T.CanvasTexture(paper);
  const flare = new T.Mesh(
    new T.PlaneGeometry(1.68, 1.68),
    new T.MeshBasicMaterial({
      map: tex,
      color: 0xff7132,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  flare.rotation.x = Math.PI * 0.5;
  flare.position.y = 0.036;
  fixture.add(flare);
  const n = 26,
    height = d.length();
  const rays = new T.InstancedMesh(
    new T.CylinderGeometry(1, 0.05, height, 28, 1, true),
    new T.MeshBasicMaterial({
      transparent: true,
      color: 0xff5a20,
      opacity: 0.026,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
    n,
  );
  rays.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying float travel;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntravel = uv.y;",
      );
    shader.fragmentShader =
      "varying float travel;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.a *= pow(1.-travel,2.3);",
      );
  };
  for (let j = 0; j < n; j++) {
    const r = 0.47 + (1.2 * j) / n;
    rays.setMatrixAt(
      j,
      new T.Matrix4().makeScale(r, 1, r).setPosition(0, height / 2, 0),
    );
  }
  fixture.add(rays);
  const lamp = new T.SpotLight(0xff6724, 20, 8, 0.56, 0.83, 1.7);
  lamp.position.copy(a);
  lamp.target.position.set(...target);
  root.add(lamp, lamp.target);
}

export function liveClub() {
  const k = kit();
  const { root, box, tube, light } = k;
  const base = 0x27262b,
    steel = 0x39383d;
  for (const s of [-1, 1]) {
    box("stone", 0x302b2a, s * 4, 1.95, 0, 0.15, 3.9, 9);
    box("stone", 0x302b2a, 0, 1.95, s * 4.5, 8, 3.9, 0.15);
    for (let i = -4; i <= 4; i++) {
      box("iron", steel, s * 3.86, 1.85, i, 0.105, 3.7, 0.12);
      box("iron", steel, i * 0.88, 1.84, s * 4.37, 0.062, 3.7, 0.085);
    }
    for (const y of [3.28, 3.51])
      tube("iron", steel, 0, y, s * 2.77, 0.03, 7.8, "x");
    for (let i = -12; i <= 12; i++)
      box(
        "iron",
        steel,
        i * 0.303,
        3.395,
        s * 2.77,
        0.022,
        0.38,
        0.023,
        0,
        i % 2 ? 0.91 : -0.91,
      );
  }
  for (let i = -5; i <= 5; i++)
    for (let j = -6; j <= 6; j++)
      box("stone", 0x4c433b, i * 0.75, -0.06, j * 0.75, 0.748, 0.118, 0.748);
  box("iron", base, 0, 3.89, 0, 8, 0.1, 9);
  box("iron", 0x15151a, 0, 0.46, 0, 1.44, 0.92, 0.7);
  box("iron", steel, 0, 0.912, 0, 1.46, 0.023, 0.72);
  for (const s of [-1, 1]) {
    for (const z of [-0.32, 0.32])
      box("iron", 0x49464a, 0.717 * s, 0.45, z, 0.018, 0.9, 0.027);
    for (const y of [0.08, 0.79])
      box("iron", steel, 0, y, 0.355, 1.44, 0.016, 0.012);
  }
  djDesk(k, 0, 0.925, 0, false);
  beam(root, [-2.65, 2.91, -2.78], [1.5, 0.06, 0.25]);
  beam(root, [-0.86, 3.17, -2.78], [0.88, 0.06, 1.12]);
  light(-1.45, 2.33, -2.2, 8, 5).color.setHex(0xf75217);
  light(1.23, 1.68, 0.22, 1.7, 3).color.setHex(0x6994bc);
  light(-0.7, 1.87, 0.33, 2.5, 3, true).color.setHex(0xff8958);
  return k.finish();
}
