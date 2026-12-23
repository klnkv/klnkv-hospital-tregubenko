// Loaded on entry only. Reuse the existing WebGL 1 context, camera and frame loop.
import { CLEAR_H, publicUrl } from "./constants";
import { rd, rw } from "./layout";
import { furniture as f, type Placement } from "./phoneDiningLayout";
import type { RoomDef } from "./types";

// Original canvasTex repeats. WebPs baked at half linear resolution from bd6b5a77.
const repeat = { parquet: 4, walnut: 2, damask: 2, velvet: 2, rug: 1, china: 1, silver: 2, napkin: 1 };
const fallback: Record<keyof typeof repeat, string> = {
  parquet: "#704829", walnut: "#54351e", damask: "#e7dcc4", velvet: "#243028",
  rug: "#3a2820", china: "#f6f1e8", silver: "#b8bec4", napkin: "#f4eee4",
};
type Surface = keyof typeof repeat | "plain" | "glass";
type Part = [Placement[], string];


const vertexShader = `
  attribute vec3 position, normal, color;
  attribute vec2 uv;
  uniform mat4 m;
  varying vec3 p, n, tint;
  varying vec2 st;
  void main() {
    p = position;
    n = normal;
    tint = color;
    st = uv;
    gl_Position = m * vec4(position, 1.0);
  }`;

const fragmentShader = `
  precision mediump float;
  varying vec3 p, n, tint;
  varying vec2 st;
  uniform sampler2D pattern;
  uniform vec3 grade;
  uniform float fabric;
  uniform float staff;
  uniform float polish;
  uniform float opacity;
  void main() {
    vec3 a = pow(texture2D(pattern, st).rgb * tint, vec3(2.2));
    // Keep the same pile, shift the second room's upholstery toward petrol blue.
    a = mix(a, a.rbg * vec3(0.68, 1.55, 1.2), staff * fabric);
    vec3 N = normalize(n);
    vec3 L = vec3(0.0, 2.7, 0.28) - p;
    float falloff = 1.0 / (1.0 + 0.20 * dot(L,L));
    float key = max(0.0, dot(N, normalize(L))) * falloff;
    vec2 sconce = vec2(abs(p.x) - 4.8, p.y - 2.0);
    float rim = max(0.0, -p.z - 3.8) / (1.0 + 3.0 * dot(sconce, sconce));
    float edge = min(6.23 - abs(p.x), 4.94 - abs(p.z));
    float ao = 0.62 + 0.38 * smoothstep(0.02, 0.7, p.y);
    if (p.y < 0.05 && N.y > 0.9) {
      vec2 q = max(abs(p.xz - vec2(0.0, 0.10)) - vec2(1.1, 0.51), 0.0);
      ao = (0.40 + 0.6 * smoothstep(0.0, 0.85, edge)) * (0.32 + 0.68 * smoothstep(0.0, 1.0, length(q)));
    }
    vec3 light = vec3(0.53 + 0.15 * N.y + 0.09 * N.x) + vec3(1.0,0.82,0.61) * (1.48 * key + 0.95 * rim);
    vec3 sheen = vec3(polish * pow(max(0.0, dot(N, vec3(0.30,0.8,0.52))), 12.0));
    gl_FragColor = vec4(pow((a * light * ao + sheen) * grade, vec3(1.0 / 2.2)), opacity);
  }`;


type Vec = [number, number, number];
type Vertex = [Vec, Vec, number, number];
type Shape = Vertex[];
function rgb(hex: string): Vec {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

// Same unit primitives and segment counts as the mobile furniture in world.ts.
function cube() {
  const out: Shape = [];
  for (const [u, v, w, su, sv, sw] of [
    [2, 1, 0, -1, 1, 1], [2, 1, 0, 1, 1, -1],
    [0, 2, 1, 1, -1, 1], [0, 2, 1, 1, 1, -1],
    [0, 1, 2, 1, 1, 1], [0, 1, 2, -1, 1, -1],
  ]) {
    for (const [i, j] of [[0, 1], [0, 0], [1, 1], [0, 0], [1, 0], [1, 1]]) {
      const p: Vec = [0, 0, 0], n: Vec = [0, 0, 0];
      p[u] = (i - 0.5) * su;
      p[v] = (j - 0.5) * sv;
      p[w] = sw / 2;
      n[w] = sw;
      out.push([p, n, i, j]);
    }
  }
  return out;
}

function cylinder(segments: number) {
  const out: Shape = [];
  function rim(i: number, sign: number, cap: boolean): Vertex {
    const angle = (i / segments) * Math.PI * 2;
    const x = Math.sin(angle), z = Math.cos(angle);
    const p: Vec = [x, sign / 2, z];
    return cap ? [p, [0, sign, 0], 0.5 + z / 2, 0.5 + sign * x / 2]
      : [p, [x, 0, z], i / segments, (sign + 1) / 2];
  }
  for (let i = 0; i < segments; i++) {
    const a = rim(i, 1, false), b = rim(i, -1, false);
    const c = rim(i + 1, -1, false), d = rim(i + 1, 1, false);
    out.push(a, b, d, b, c, d);
    for (const sign of [1, -1]) {
      const j = sign === 1 ? i : i + 1;
      out.push(rim(j, sign, true), rim(j + sign, sign, true),
        [[0, sign / 2, 0], [0, sign, 0], 0.5, 0.5]);
    }
  }
  return out;
}

function globe() {
  const out: Shape = [];
  function at(x: number, y: number): Vertex {
    const a = Math.PI * x / 4, b = Math.PI * y / 6;
    const p: Vec = [-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)];
    return [p, p, x / 8 + (y === 0 ? 1 / 16 : y === 6 ? -1 / 16 : 0), 1 - y / 6];
  }
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 8; x++) {
      const a = at(x + 1, y), b = at(x, y), c = at(x, y + 1), d = at(x + 1, y + 1);
      if (y > 0) out.push(a, b, d);
      if (y < 5) out.push(b, c, d);
    }
  }
  return out;
}

const stride = 11;
function geometry(room: RoomDef) {
  const box = cube(), fine = cylinder(8), cyl = cylinder(6), sphere = globe();
  const batches = new Map<Surface, Array<[Shape, Placement[], string]>>();
  function batch(shape: Shape, key: Surface, ...parts: Part[]) {
    const list = batches.get(key) ?? [];
    for (const [placements, color] of parts) list.push([shape, placements, color]);
    batches.set(key, list);
  }
  const w = rw(room), d = rd(room), h = CLEAR_H[room.floor];
  const china = "#f4efe6", silver = "#c5ccd2", brass = "#c4a056", glass = "#e8eef4";
  // Light-neutral multipliers preserve the baked wood and fabric in the unlit phone pass.
  batch(box, "parquet", [[[0, 0.02, 0, w, 0.04, d]], "#fff2dc"]);
  batch(box, "plain", [[[0, h - 0.02, 0, w, 0.04, d]], "#efe6d2"],
    [[[0, 0.05, d / 2 - 0.28, 1.2, 0.015, 0.07]], "#8a9094"],
    [f.plaster, "#cfc6b4"], [f.dark, "#363438"], [f.brass, brass], [f.light, "#fff3d0"]);
  batch(box, "walnut", [f.walnut, "#fff4ed"]);
  batch(box, "damask", [f.cloth, "#efe6d2"]);
  batch(box, "velvet", [f.velvet, "#ffffff"]);
  batch(box, "rug", [f.rug, "#fffafa"]);
  batch(box, "china", [f.china, china]);
  batch(box, "silver", [f.silver, silver]);
  batch(box, "napkin", [f.napkin, "#f4eee4"]);
  batch(box, "glass", [f.crystal, glass]);
  batch(fine, "walnut", [f.cylWalnut, "#fff4ed"]);
  batch(fine, "velvet", [f.cylVelvet, "#ffffff"]);
  batch(fine, "china", [f.cylChina, china]);
  batch(fine, "glass", [f.cylCrystal, glass]);
  batch(cyl, "plain", [f.cylBrass, brass], [f.cylDark, "#2a2e30"]);
  batch(cyl, "silver", [f.cylSilver, silver]);
  batch(sphere, "silver", [f.sphereSilver, silver]);
  batch(sphere, "glass", [f.sphereCrystal, glass]);
  batch(sphere, "plain", [f.sphereBrass, brass], [f.sphereLight, "#fff4ce"]);


  let count = 0;
  for (const list of batches.values()) {
    for (const [shape, rows] of list) count += shape.length * rows.length;
  }
  const vertices = new Float32Array(count * stride);
  const ranges: { key: Surface; first: number; count: number }[] = [];
  let offset = 0;
  // Glass comes last, after all opaque surfaces have written depth.
  for (const [key, list] of batches) {
    const tiling = key === "plain" || key === "glass" ? 1 : repeat[key];
    const first = offset / stride;
    for (const [shape, rows, hex] of list) {
      const [r, g, b] = rgb(hex);
      for (const [x, y, z, sx, sy, sz] of rows) {
        for (const [p, n, u, v] of shape) {
          vertices.set([x + sx * p[0], y + sy * p[1], z + sz * p[2],
            n[0] / sx, n[1] / sy, n[2] / sz, r / 255, g / 255, b / 255,
            u * tiling, v * tiling], offset);
          offset += stride;
        }
      }
    }
    ranges.push({ key, first, count: offset / stride - first });
  }
  return { vertices, ranges };
}

export function createPhoneDining(gl: WebGLRenderingContext, room: RoomDef) {
  const program = gl.createProgram();
  if (!program) throw new Error("Dining program allocation failed");
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) {
      gl.deleteProgram(program);
      throw new Error("Dining shader allocation failed");
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  ["position", "normal", "color", "uv"].forEach((name, i) => gl.bindAttribLocation(program, i, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error("Dining shader link failed: " + log);
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const m = uniform("m"), staff = uniform("staff"), grade = uniform("grade");
  const polish = uniform("polish"), fabric = uniform("fabric"), opacity = uniform("opacity");
  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    throw new Error("Dining buffer allocation failed");
  }
  const { vertices, ranges } = geometry(room);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  const maps = new Map<Surface, WebGLTexture>();
  let disposed = false;
  function dispose() {
    disposed = true;
    for (const tex of maps.values()) gl.deleteTexture(tex);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  }
  for (const { key } of ranges) {
    if (key === "glass") continue;
    const tex = gl.createTexture();
    if (!tex) {
      dispose();
      throw new Error("Dining texture allocation failed");
    }
    maps.set(key, tex);
    const base = key === "plain" ? "#ffffff" : fallback[key];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
      new Uint8Array([...rgb(base), 255]));
    if (key === "plain") continue;
    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    };
    image.onerror = () => { if (!disposed) console.warn("Dining texture unavailable", key); };
    image.src = publicUrl("dining/" + key + ".webp");
  }

  return {
    dispose,
    draw(mvp: Float32Array, isStaff: boolean) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(2);
      gl.enableVertexAttribArray(3);
      for (let i = 0; i < 4; i++) gl.vertexAttribPointer(i, i === 3 ? 2 : 3, gl.FLOAT, false, stride * 4, i * 12);
      gl.uniformMatrix4fv(m, false, mvp);
      gl.uniform1f(staff, isStaff ? 1 : 0);
      if (isStaff) gl.uniform3f(grade, 0.74, 0.96, 1.14);
      else gl.uniform3f(grade, 1.1, 1, 0.91);
      for (const { key, first, count } of ranges) {
        const glass = key === "glass";
        if (glass) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        }
        if (key === "rug") {
          gl.enable(gl.POLYGON_OFFSET_FILL);
          gl.polygonOffset(-1, -1);
        }
        gl.bindTexture(gl.TEXTURE_2D, maps.get(glass ? "plain" : key)!);
        gl.uniform1f(fabric, key === "velvet" ? 1 : 0);
        gl.uniform1f(polish, key === "silver" || glass ? 0.55 : 0);
        gl.uniform1f(opacity, glass ? 0.32 : 1);
        gl.drawArrays(gl.TRIANGLES, first, count);
        if (key === "rug") gl.disable(gl.POLYGON_OFFSET_FILL);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(2);
      gl.disableVertexAttribArray(3);
    },
  };
}
