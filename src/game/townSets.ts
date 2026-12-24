import * as T from "three";
import type { SiteId } from "./townStudyMap";

// Local metres, Y up. Each set is a separate study, without a world transform.
export function buildTownSet(id: SiteId) {
  const group = new T.Group();
  group.name = "town-study-" + id;
  group.userData = { townId: id, stage: "concept" };
  let seed = 131 * id;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bins: { matrix: T.Matrix4; color: T.Color }[][] = [[], [], [], []];
  const dummy = new T.Object3D();
  function part(
    g: number,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tilt = 0,
    pitch = 0,
  ) {
    dummy.rotation.set(pitch, yaw, tilt, "YXZ");
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    bins[g].push({
      matrix: dummy.matrix.clone(),
      color: new T.Color().setScalar(c / 255).convertSRGBToLinear(),
    });
  }
  function b(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tilt = 0,
    pitch = 0,
  ) {
    part(0, c, x, y, z, w, h, d, yaw, tilt, pitch);
  }
  function cy(
    c: number,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) {
    part(1, c, x, y, z, r, h, r);
  }
  function glow(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    part(2, 255, x, y, z, w, h, d);
  }
  function lamp(x: number, y: number, z: number, intensity: number) {
    const l = new T.PointLight(0xffffff, intensity, 5, 2);
    l.position.set(x, y, z);
    group.add(l);
  }
  function base(w: number, d: number, c: number) {
    b(42, 0, -0.23, 0, w, 0.4, d);
    b(c, 0, -0.04, 0, w, 0.08, d);
    b(25, 0, -0.46, 0, w - 0.2, 0.08, d - 0.2);
  }
  function table(x: number, z: number, w: number, d: number, h = 0.78) {
    b(125, x, h - 0.04, z, w, 0.08, d);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        b(
          47,
          x + i * (w / 2 - 0.07),
          h / 2 - 0.04,
          z + j * (d / 2 - 0.07),
          0.055,
          h - 0.08,
          0.055,
        );
    b(72, x, h - 0.16, z - d / 2 + 0.1, w - 0.1, 0.18, 0.08);
  }
  function chair(x: number, z: number) {
    b(90, x, 0.46, z, 0.48, 0.06, 0.46);
    b(95, x, 0.84, z + 0.2, 0.47, 0.22, 0.055);
    for (const i of [-1, 1]) {
      b(47, x + i * 0.2, 0.46, z + 0.19, 0.034, 0.92, 0.034);
      b(47, x + i * 0.2, 0.22, z - 0.18, 0.034, 0.44, 0.034);
    }
  }
  function folder(x: number, y: number, z: number) {
    for (let i = 0; i < 5; i++)
      b(
        170 + rand() * 70,
        x,
        y + 0.005 + i * 0.009,
        z,
        0.23,
        0.009,
        0.31,
        (rand() - 0.5) * 0.32,
      );
    for (let i = 0; i < 5; i++)
      b(76, x, y + 0.0455, z - 0.09 + i * 0.022, 0.135, 0.001, 0.005);
  }
  function desk(x: number, z: number) {
    table(x, z, 2, 0.83);
    chair(x, z + 0.82);
    folder(x + 0.38, 0.78, z + 0.03);
    cy(45, x - 0.65, 0.804, z - 0.13, 0.12, 0.048);
    cy(60, x - 0.65, 1.02, z - 0.13, 0.018, 0.42);
    b(48, x - 0.54, 1.27, z - 0.13, 0.285, 0.035, 0.03, 0, 0.38);
    cy(40, x - 0.4, 1.29, z - 0.13, 0.125, 0.12);
    glow(x - 0.4, 1.225, z - 0.13, 0.18, 0.012, 0.18);
    lamp(x - 0.4, 1.165, z - 0.13, 0.55);
    cy(211, x + 0.8, 0.84, z - 0.15, 0.053, 0.12);
    cy(40, x + 0.8, 0.899, z - 0.15, 0.046, 0.01);
  }
  function shelf(x: number, z: number, boxes: boolean) {
    for (let k = 0; k <= 5; k++) b(72, x, 0.1 + k * 0.43, z, 1.64, 0.042, 0.5);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        b(50, x + i * 0.797, 1.17, z + j * 0.23, 0.036, 2.34, 0.036);
    for (let k = 0; k < 5; k++) {
      const y = 0.121 + k * 0.43;
      if (boxes && k % 3 !== 1) {
        for (let j = 0; j < 3; j++) {
          if (rand() < 0.09) continue;
          const u = x - 0.49 + j * 0.49;
          b(105 + rand() * 50, u, y + 0.15, z, 0.445, 0.3, 0.4);
          b(171, u, y + 0.297, z, 0.46, 0.052, 0.419);
          b(212, u, y + 0.15, z + 0.202, 0.2, 0.085, 0.008);
          b(62, u, y + 0.15, z + 0.207, 0.14, 0.016, 0.004);
        }
      } else {
        for (let j = 0; j < 16; j++) {
          if (rand() < 0.08) continue;
          const u = x - 0.71 + j * 0.093,
            h = 0.265 + rand() * 0.09;
          b(49 + rand() * 125, u, y + h / 2, z, 0.086, h, 0.322);
          b(196, u, y + h * 0.69, z + 0.163, 0.054, 0.095, 0.005);
        }
      }
    }
  }
  function windowPane(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    on: boolean,
  ) {
    b(52, x, y, z, w + 0.12, h + 0.12, 0.095);
    if (on) glow(x, y, z + 0.05, w, h, 0.026);
    else b(31, x, y, z + 0.05, w, h, 0.026);
    for (let i = -1; i <= 1; i++)
      b(154, x + (i * w) / 2, y, z + 0.094, 0.045, h + 0.1, 0.062);
    for (let i of [-0.5, 0.21, 0.5])
      b(155, x, y + i * h, z + 0.1, w + 0.07, 0.042, 0.06);
    b(153, x, y - h / 2 - 0.055, z + 0.1, w + 0.23, 0.07, 0.27);
  }
  function door(x: number, z: number) {
    b(59, x, 1.08, z, 1.17, 2.16, 0.1);
    b(108, x, 1.04, z + 0.052, 1, 2.08, 0.06);
    for (const y of [0.47, 1.46]) b(85, x, y, z + 0.09, 0.79, 0.72, 0.027);
    b(39, x + 0.37, 0.98, z + 0.127, 0.065, 0.21, 0.03);
    b(205, x + 0.31, 1, z + 0.16, 0.17, 0.03, 0.032);
  }
  function room(w: number, d: number) {
    base(w + 0.3, d + 0.3, 76);
    const n = Math.round(w / 0.17);
    for (let i = 0; i < n; i++) {
      let start = -d / 2;
      while (start < d / 2 - 0.01) {
        const len = Math.min(0.8 + rand() * 2, d / 2 - start);
        b(
          100 + rand() * 34,
          -w / 2 + ((i + 0.5) * w) / n,
          0.009,
          start + len / 2,
          w / n - 0.006,
          0.018,
          len - 0.006,
        );
        start += len;
      }
    }
    for (const [y, h, c] of [
      [1.6, 3.2, 185],
      [0.57, 1.14, 107],
      [0.083, 0.15, 52],
      [1.16, 0.05, 74],
      [3.17, 0.085, 57],
    ]) {
      const th = c === 185 ? 0.12 : 0.17;
      b(c, 0, y, -d / 2 - 0.06, w + 0.24, h, th);
      b(c, -w / 2 - 0.06, y, 0, th, h, d);
    }
  }
  function bollard(x: number, z: number) {
    cy(54, x, 0.37, z, 0.06, 0.74);
    cy(192, x, 0.59, z, 0.062, 0.08);
  }
  function pavement(w: number, d: number) {
    base(w, d, 59);
    for (let x = -w / 2 + 0.5; x < w / 2; x++)
      for (let z = -d / 2 + 0.5; z < d / 2; z++)
        b(89 + rand() * 23, x, 0.009, z, 0.986, 0.018, 0.986);
  }
  function bench(x: number, z: number) {
    for (let i = 0; i < 4; i++)
      b(100 + i * 7, x, 0.48, z - 0.17 + i * 0.115, 1.88, 0.045, 0.098);
    for (let i = 0; i < 3; i++)
      b(99 + i * 7, x, 0.64 + i * 0.116, z - 0.23, 1.88, 0.105, 0.038);
    for (let i of [-0.7, 0.7]) {
      b(45, x + i, 0.24, z, 0.075, 0.45, 0.4);
      b(42, x + i, 0.61, z - 0.26, 0.06, 0.58, 0.052);
    }
  }
  if (id === 5) {
    room(8, 6);
    door(2.9, -2.96);
    for (let i = 0; i < 3; i++) shelf(-3.02 + i * 1.76, -2.62, true);
    for (let i = 0; i < 2; i++) shelf(-2.98 + 1.76 * i, -0.85, true);
    desk(1.55, 0.72);
    for (let i = 0; i < 2; i++) {
      const x = -3.23 + i * 1.07;
      b(88, x, 0.79, 1.96, 1.02, 1.57, 0.64);
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 3; k++) {
          const y = 0.19 + j * 0.3,
            u = x + (k - 1) * 0.327;
          b(128, u, y, 2.293, 0.306, 0.27, 0.04);
          b(42, u, y, 2.33, 0.137, 0.044, 0.047);
          b(228, u, y + 0.075, 2.316, 0.135, 0.042, 0.007);
        }
      folder(x, 1.575, 1.86);
    }
    // wall-mounted plans and clipped registry cards
    for (let i = 0; i < 4; i++) {
      const z = -1.85 + i * 1.16;
      b(50, -3.88, 2, z, 0.04, 1.19, 0.95);
      b(206, -3.855, 2, z, 0.013, 1.11, 0.875);
      for (let k = 0; k < 9; k++)
        b(105, -3.845, 1.58 + k * 0.103, z, 0.012, 0.012, 0.52 + 0.2 * rand());
    }
  } else if (id === 6) {
    room(6, 5);
    windowPane(-1.04, 1.77, -2.46, 2.32, 1.72, true);
    door(2, -2.46);
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++)
        cy(
          133 + rand() * 57,
          -1.04 + s * (1.01 + i * 0.062),
          1.6,
          -2.24 + 0.04 * Math.sin(i * 2),
          0.058,
          2.59,
        );
    for (let k = 0; k < 13; k++)
      b(181, -1.81 + k * 0.13, 0.46, -2.34, 0.092, 0.66, 0.2);
    lamp(-1.1, 1.87, -1.9, 3);
    desk(-0.78, -1.61);
    b(74, -2, 0.22, 0.88, 1.36, 0.4, 2.23);
    b(210, -2, 0.51, 0.88, 1.34, 0.22, 2.18);
    b(83, -2, 0.54, -0.23, 1.4, 1.06, 0.076);
    b(225, -2, 0.72, 0.109, 0.95, 0.187, 0.51, 0.05);
    b(130, -2, 0.635, 1.32, 1.39, 0.083, 1.37);
    b(166, -2, 0.7, 0.73, 1.4, 0.052, 0.25);
    for (let s of [-1, 1])
      b(121, -2 + s * 0.691, 0.46, 1.33, 0.035, 0.43, 1.34);
    b(79, 0.3, 0.03, 0.93, 1.98, 0.013, 2.58);
    b(138, 0.3, 0.039, 0.93, 1.81, 0.008, 2.42);
    b(88, 0.3, 0.045, 0.93, 1.73, 0.008, 2.34);
    for (let j = -3; j <= 3; j++)
      b(114, 0.3, 0.052, 0.93 + j * 0.3, 1.62, 0.008, 0.024);
    b(78, 2, 0.38, 1.54, 1.55, 0.71, 0.55);
    for (let j = 0; j < 3; j++) {
      b(111, 2, 0.17 + j * 0.221, 1.833, 1.51, 0.196, 0.036);
      b(34, 2, 0.18 + j * 0.221, 1.87, 0.26, 0.024, 0.049);
    }
    b(50, 2, 0.751, 1.55, 0.19, 0.032, 0.09, 0.35);
  } else if (id === 4) {
    pavement(10, 8);
    b(90, 0, 0.15, -0.8, 6.1, 0.27, 3.8);
    b(150, 0, 1.71, -0.8, 5.8, 2.91, 3.55);
    for (let j = 0; j < 7; j++)
      b(103, 0, 0.32 + j * 0.11, 0.984, 5.8, 0.098, 0.044);
    for (let j = 0; j < 38; j++)
      b(113, 2.91, 1.69, -2.539 + j * 0.092, 0.035, 2.75, 0.036);
    for (let j = 0; j < 6; j++)
      b(
        62,
        0,
        3.05 + j * 0.036,
        -0.8,
        6.52 - j * 0.065,
        0.033,
        4.38 - j * 0.065,
      );
    b(53, 0, 3.32, -0.8, 6.05, 0.33, 3.94);
    b(23, 0, 3.51, -0.8, 6.2, 0.095, 4.055);
    windowPane(-0.95, 1.87, 1, 2.96, 1.37, true);
    door(1.74, 1);
    for (let k = 0; k < 13; k++)
      b(68, -0.95, 1.367 + k * 0.091, 1.144, 2.93, 0.026, 0.044);
    b(38, -0.95, 1.144, 1.23, 3.28, 0.073, 0.45);
    folder(-0.52, 1.182, 1.32);
    b(38, 1.74, 2.69, 1.114, 0.5, 0.5, 0.07);
    glow(1.74, 2.69, 1.16, 0.34, 0.112, 0.02);
    glow(1.74, 2.69, 1.16, 0.112, 0.34, 0.02);
    b(147, 1.74, 0.105, 1.46, 1.85, 0.18, 0.81);
    bench(-2.8, 2.51);
    lamp(-1, 1.82, 1.45, 2.8);
    for (let i of [-4.2, 0, 3.6]) bollard(i, 3.5);
    for (const i of [-2.71, 2.7]) cy(64, i, 1.67, 1.05, 0.057, 2.78);
  } else if (id === 3) {
    pavement(32, 18);
    b(66, 0, 7.58, -3.5, 28, 15.1, 8.5);
    for (let f = 0; f < 5; f++) {
      const y = 1.58 + f * 3;
      for (let j = 0; j < 10; j++) {
        const x = -12.6 + 2.8 * j;
        b(136 + rand() * 47, x, y, 0.784, 2.77, 2.975, 0.14);
        if (f === 0 && (j === 2 || j === 7)) {
          door(x, 0.863);
          b(67, x, 2.48, 1.46, 2.57, 0.17, 1.54);
          glow(x, 2.375, 1.23, 1, 0.05, 0.16);
          lamp(x, 2.04, 1.38, 3);
          continue;
        }
        windowPane(x, y + 0.12, 0.87, 1.64, 1.48, rand() < 0.31);
        if (f > 0 && [0, 3, 6, 9].includes(j)) {
          b(105, x, y - 1.31, 1.41, 2.68, 0.154, 1.16);
          b(78, x, y - 0.736, 1.943, 2.59, 1.025, 0.073);
          for (let s of [-1, 1])
            b(58, x + s * 1.268, y - 0.736, 1.39, 0.066, 1.025, 1.06);
          for (let k = 0; k < 12; k++)
            b(148, x - 1.2 + k * 0.215, y - 0.736, 1.99, 0.192, 0.947, 0.046);
        }
      }
      for (let i = 0; i < 3; i++)
        for (let s of [-1, 1]) {
          b(131 + i * 7, 14.02 * s, y, -6.3 + i * 2.85, 0.11, 2.965, 2.814);
          b(66, 14.11 * s, y + 0.13, -6.3 + i * 2.85, 0.095, 1.53, 1.39);
          b(142, 14.18 * s, y + 0.13, -6.3 + i * 2.85, 0.07, 1.55, 0.06);
        }
    }
    b(51, 0, 15.23, -3.55, 28.58, 0.35, 9.1);
    for (let x of [-12, -4, 4, 12]) {
      b(121, x, 15.9, -4, 1.4, 1.3, 1.1);
      b(43, x, 16.59, -4, 1.59, 0.1, 1.25);
    }
    for (let x of [-8.44, 0, 8.44]) cy(74, x, 7.61, 0.996, 0.069, 15.1);
    for (let x of [-11, -3, 3, 11]) bench(x, 3.06);
    for (let i = -5; i <= 5; i++) bollard(i * 2.72, 5.88);
    b(37, 0, 0.05, 7.6, 32, 0.06, 2.8);
    for (let j = -4; j <= 4; j++) b(195, j * 3.4, 0.089, 7.7, 1.6, 0.02, 0.08);
  } else {
    pavement(15, 12);
    for (let row = 0; row < 2; row++)
      for (let i = -1; i <= 1; i++) {
        const x = i * 4.35,
          z = -3.64 + row * 5.4;
        for (let s of [-1, 1]) {
          for (let q of [-1, 1])
            b(48, x + s * 1.9, 1.21, z + q * 1.27, 0.084, 2.42, 0.084);
          b(41, x, 2.405, z + s * 1.27, 3.9, 0.15, 0.13);
          for (let j = 0; j < 14; j++) {
            const u = x - 1.95 + 0.3 * j,
              c = Math.floor(j / 2) % 2 ? 74 : 192;
            b(c, u, 2.8, z + s * 0.785, 0.3, 0.072, 1.767, 0, 0, s * 0.42);
            b(c, u, 2.31, z + s * 1.59, 0.3, 0.26, 0.046);
          }
        }
        b(50, x, 3.19, z, 4.26, 0.074, 0.11);
        glow(x, 2.359, z, 1.59, 0.045, 0.09);
        lamp(x, 2.18, z, 3.25);
        table(x, z + 0.66, 3.73, 0.91, 0.93);
        for (let j = 0; j < 4; j++) {
          const u = x - 1.35 + j * 0.9;
          b(72, u, 1, z + 0.66, 0.84, 0.15, 0.74);
          for (let k = 0; k < 3; k++)
            b(136, u, 0.985 + k * 0.065, z + 1.033, 0.838, 0.054, 0.028);
          for (let m = 0; m < 5; m++)
            for (let n = 0; n < 4; n++)
              part(
                3,
                68 + rand() * 133,
                u - 0.315 + m * 0.15,
                1.126 + rand() * 0.08,
                z + 0.427 + n * 0.147,
                0.085,
                0.079,
                0.087,
              );
          for (let s of [-1, 1])
            b(101, u + s * 0.383, 0.47, z + 1.04, 0.061, 0.89, 0.047);
        }
        for (let k = 0; k < 6; k++)
          b(
            100 + rand() * 46,
            x,
            0.175 + k * 0.124,
            z + 1.022,
            3.61,
            0.104,
            0.034,
          );
      }
  }
  const gs = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(1, 1, 1, 16),
    new T.BoxGeometry(),
    new T.IcosahedronGeometry(1, 0),
  ];
  bins.forEach((bin, i) => {
    if (!bin.length) {
      gs[i].dispose();
      return;
    }
    const mat =
      i === 2
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({ roughness: 0.81 });
    const mesh = new T.InstancedMesh(gs[i], mat, bin.length);
    bin.forEach(({ matrix, color }, j) => {
      mesh.setMatrixAt(j, matrix);
      mesh.setColorAt(j, color);
    });
    mesh.castShadow = i !== 2;
    mesh.receiveShadow = i !== 2;
    group.add(mesh);
  });
  return group;
}
