import {mobilePlaces} from "./mobilePlaces";
import {startFor,places,placeAt} from "./storyPlaces";
import { CC_FIXED_DT, EYE, FLOOR_Z, SPRINT_SPEED, WALK_SPEED } from "./constants";
import { moveCharacter } from "./controller";
import { contains, corridorAt, coreRooms, cx, cy, isOutside, roomAt, roomsOn, SPAWN } from "./layout";
import type { Engine } from "./engine";
import type { FloorId, GameMode, GameSnapshot, RoomDef } from "./types";
import type { createPhoneDining } from "./phoneDining";

const SKY: Record<string, [number, number, number]> = {
  dawn: [0.79, 0.52, 0.42],
  day: [0.56, 0.71, 0.83],
  sunset: [0.88, 0.44, 0.25],
  dusk: [0.23, 0.16, 0.22],
  night: [0.08, 0.09, 0.12],
  rain: [0.23, 0.25, 0.28],
  snow: [0.78, 0.82, 0.85],
  fog: [0.54, 0.56, 0.53],
};

type Box = [number, number, number, number, number, number, number, number, number];

export function mountPhone(canvas: HTMLCanvasElement, onChange: () => void): Engine {
  const ctx = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    stencil: false,
    depth: true,
    powerPreference: "default",
  });
  if (!ctx) throw new Error("webgl");
  const gl: WebGLRenderingContext = ctx;

  const vs = gl.createShader(gl.VERTEX_SHADER)!;
  gl.shaderSource(
    vs,
    "attribute vec3 a;attribute vec3 c;uniform mat4 m;varying vec3 v;void main(){v=c;gl_Position=m*vec4(a,1.0);}",
  );
  gl.compileShader(vs);
  const fs = gl.createShader(gl.FRAGMENT_SHADER)!;
  gl.shaderSource(fs, "precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.0);}");
  gl.compileShader(fs);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "a");
  gl.bindAttribLocation(prog, 1, "c");
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const uM = gl.getUniformLocation(prog, "m");

  const y0 = FLOOR_Z.B1;
  const yR = FLOOR_Z.R;
  const H = yR - y0;
  const yC = (y0 + yR) / 2;
  const boxes: Box[] = [
    [0, -0.05, 20, 160, 0.1, 200, 0.14, 0.19, 0.14],
    [0, 0.02, 66, 14, 0.06, 48, 0.23, 0.24, 0.21],
    [0, yC, 30.6, 96, H, 11.2, 0.77, 0.73, 0.66],
    [0, yC, -30.6, 96, H, 11.2, 0.77, 0.73, 0.66],
    [-40.5, yC, 0, 15, H, 50, 0.77, 0.73, 0.66],
    [40.5, yC, 0, 15, H, 50, 0.64, 0.61, 0.55],
    [-55, yC, -4, 14, H, 24, 0.77, 0.73, 0.66],
    [55, yC, -4, 14, H, 24, 0.64, 0.61, 0.55],
    [0, 4.2, 40.2, 16, 11.2, 8.4, 0.77, 0.73, 0.66],
    [0, yR + 0.2, 0, 120, 0.5, 70, 0.29, 0.31, 0.28],
    [0, 2.2, 45.7, 3.2, 3.4, 0.2, 0.95, 0.84, 0.63],
    [-8, 1.6, 86, 0.45, 3.4, 0.45, 0.1, 0.11, 0.09],
    [8, 1.6, 86, 0.45, 3.4, 0.45, 0.1, 0.11, 0.09],
  ];
  // Mobile shell uses flat shading. Supply landing geometry on both sides of
  // the marked room thresholds, including the short crossing from Toma to 204.
  const corridor=(floor:FloorId,x:number,north:number,w:number,doors:[number,number][])=>{
    const h=FLOOR_Z[floor],z=-north+1.5;
    boxes.push([x,h+.017,z,w,.034,3,.32,.34,.34],[x,h+3.29,z,w,.1,3,.66,.67,.67]);
    for(const s of [-1,1]) {
      const wall=z+s*1.49;
      boxes.push([x,h+1.64,wall,w,3.28,.056,.69,.71,.7],[x,h+.63,wall-s*.039,w,1.26,.055,.38,.44,.43],
        [x,h+.05,wall-s*.077,w,.1,.045,.15,.17,.16]);
    }
    for(let i=0;i<w-1.5;i+=3.2)boxes.push([x-w/2+1.52+i,h+3.195,z,1.53,.1,.32,.98,.99,.95]);
    for(const [dx,s] of doors){
      const t=z+s*1.37;
      boxes.push([dx,h+1.12,t,1.29,2.24,.095,.19,.21,.2],
        [dx,h+1.07,t-s*.048,1.14,2.14,.04,.51,.53,.52],
        [dx,h+1.63,t-s*.083,.43,.32,.04,.77,.79,.78],
        [dx+.39,h+1.04,t-s*.12,.22,.04,.083,.86,.85,.81]);
    }
  };
  corridor("F2",-25,25,26,[[-30,-1],[-23,-1],[-23.9,1]]);
  corridor("F5",55,6,12.8,[[55,-1],[55,1]]);
  corridor("F1",-25,-22,26,[[-23,1],[-30,1]]);
  boxes.push([-30,.21,38.66,11,.42,5.28,.46,.47,.46],[-30,1.68,36.5,2.18,2.65,.16,.28,.29,.28],[-30,4.1,38.23,6.83,.14,4.02,.27,.28,.29]);
  const data = new Float32Array(boxes.length * 36 * 6);
  let p = 0;
  const push = (x: number, y: number, z: number, r: number, g: number, b: number) => {
    data[p++] = x;
    data[p++] = y;
    data[p++] = z;
    data[p++] = r;
    data[p++] = g;
    data[p++] = b;
  };
  for (const [cx, cy, cz, sx, sy, sz, r, g, b] of boxes) {
    const x0 = cx - sx / 2;
    const x1 = cx + sx / 2;
    const y0b = cy - sy / 2;
    const y1b = cy + sy / 2;
    const z0 = cz - sz / 2;
    const z1 = cz + sz / 2;
    const face = (v: number[][]) => {
      push(v[0][0], v[0][1], v[0][2], r, g, b);
      push(v[1][0], v[1][1], v[1][2], r, g, b);
      push(v[2][0], v[2][1], v[2][2], r, g, b);
      push(v[0][0], v[0][1], v[0][2], r, g, b);
      push(v[2][0], v[2][1], v[2][2], r, g, b);
      push(v[3][0], v[3][1], v[3][2], r, g, b);
    };
    face([[x0, y0b, z1], [x1, y0b, z1], [x1, y1b, z1], [x0, y1b, z1]]);
    face([[x1, y0b, z0], [x0, y0b, z0], [x0, y1b, z0], [x1, y1b, z0]]);
    face([[x0, y1b, z1], [x1, y1b, z1], [x1, y1b, z0], [x0, y1b, z0]]);
    face([[x0, y0b, z0], [x1, y0b, z0], [x1, y0b, z1], [x0, y0b, z1]]);
    face([[x0, y0b, z0], [x0, y0b, z1], [x0, y1b, z1], [x0, y1b, z0]]);
    face([[x1, y0b, z1], [x1, y0b, z0], [x1, y1b, z0], [x1, y1b, z1]]);
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const count = boxes.length * 36;

  let mode: GameMode = "walk";
  let floor: FloorId = "F1";
  let x = SPAWN.x;
  let y = SPAWN.y;
  let yaw = SPAWN.yaw;
  let pitch = -0.08;
  let speed = 0;
  let phase: GameSnapshot["phase"] = "day";
  let season: GameSnapshot["season"] = "autumn";
  let weather: GameSnapshot["weather"] = "clear";
  const keys = new Set<string>();
  let stick = { x: 0, y: 0 };
  let bob = 0;
  let physAcc = 0;
  let hudAcc = 0;
  let raf = 0;
  let last = performance.now();
  const pointers = new Map<number, { kind: "move" | "look"; x: number; y: number; ox: number; oy: number }>();
  const mvp = new Float32Array(16);
  const view = new Float32Array(16);
  const proj = new Float32Array(16);

  const details=mobilePlaces(canvas);
  const staffRooms=[...roomsOn("F1"),...roomsOn("F2")].filter(r=>["F1-127","F1-128","F2-TOMA"].includes(r.id));
  let staffRoom:RoomDef|undefined;
  let geometry: {buffer:WebGLBuffer|null;count:number}|undefined;
  function syncStory(){
    const next=staffRooms.find(r=>r.floor===floor&&contains(r,x,y,.02));
    if(staffRoom===next)return;
    if(geometry)gl.deleteBuffer(geometry.buffer);
    geometry=undefined;staffRoom=next;
    if(!next){if(!active)project(.25);return}
    void import("./phoneStaff").then(({staffBuffer})=>{
      if(disposed||staffRoom!==next||geometry)return;
      geometry=staffBuffer(gl,next.id as "F1-127"|"F1-128"|"F2-TOMA");
      project(.035)
    }).catch(e=>console.warn("Staff set unavailable",e));
  }
  const first = roomsOn("F1").find((r) => r.id === "F1-DINING");
  const fifth = roomsOn("F5").find((r) => r.id === "F5-WW2");
  let active: RoomDef | undefined;
  let dining: ReturnType<typeof createPhoneDining> | undefined;
  let disposed = false;
  let loading = false;
  let release: number | undefined;

  function diningAt(f: FloorId, bx: number, by: number) {
    const room = f === "F1" ? first : f === "F5" ? fifth : undefined;
    return room && contains(room, bx, by, 0.28) ? room : undefined;
  }

  function syncDining() {
    const next = diningAt(floor, x, y);
    if (next === active) return;
    active = next;
    window.clearTimeout(release);
    if (!active) {
      // Restore the original exterior pipeline when stepping into the corridor.
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      project(0.25);
      if (dining) release = window.setTimeout(() => {
        dining?.dispose();
        dining = undefined;
      }, 12000);
    } else if (!dining && !loading) {
      loading = true;
      void import("./phoneDining").then(({ createPhoneDining }) => {
        if (disposed || !active) return;
        dining = createPhoneDining(gl, active);
        project(0.035);
      }).catch((error: unknown) => {
        console.warn("Dining unavailable", error);
      }).finally(() => { loading = false; });
    } else if (dining) {
      project(0.035);
    }
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width || window.innerWidth || 390));
    const h = Math.max(2, Math.round(r.height || window.innerHeight || 700));
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    project(geometry || (active && dining) ? 0.035 : 0.25);
  }

  function project(near: number) {
    const f = 1 / Math.tan((72 * Math.PI) / 360);
    const aspect = canvas.width / canvas.height;
    const far = 180;
    proj.set([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) / (near - far), -1,
      0, 0, (2 * far * near) / (near - far), 0,
    ]);
  }

  function sky(): [number, number, number] {
    if (weather !== "clear") return SKY[weather] ?? SKY.day;
    return SKY[phase] ?? SKY.day;
  }

  function applyCamera() {
    const zUp = FLOOR_Z[floor] + EYE + Math.sin(bob) * (speed > 0.4 ? 0.03 : 0);
    syncDining();
    syncStory();
    const room = geometry ? staffRoom : dining && active;
    const ex = room ? x - cx(room) : x;
    const ey = room ? zUp - FLOOR_Z[room.floor] : zUp;
    const ez = room ? cy(room) - y : -y;
    let bx = Math.sin(yaw) * Math.cos(pitch);
    let by = -Math.sin(pitch);
    let bz = Math.cos(yaw) * Math.cos(pitch);
    const bl = Math.hypot(bx, by, bz) || 1;
    bx /= bl;
    by /= bl;
    bz /= bl;
    let sx = bz;
    let sy = 0;
    let sz = -bx;
    const sl = Math.hypot(sx, sy, sz) || 1;
    sx /= sl;
    sy /= sl;
    sz /= sl;
    const ux = by * sz - bz * sy;
    const uy = bz * sx - bx * sz;
    const uz = bx * sy - by * sx;
    view.set([
      sx, ux, bx, 0,
      sy, uy, by, 0,
      sz, uz, bz, 0,
      -(sx * ex + sy * ey + sz * ez),
      -(ux * ex + uy * ey + uz * ez),
      -(bx * ex + by * ey + bz * ez),
      1,
    ]);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        mvp[c * 4 + r] =
          proj[r] * view[c * 4] +
          proj[4 + r] * view[c * 4 + 1] +
          proj[8 + r] * view[c * 4 + 2] +
          proj[12 + r] * view[c * 4 + 3];
      }
    }
  }

  function tryMove(nx: number, ny: number) {
    const moved = moveCharacter(floor, x, y, nx - x, ny - y);
    x = moved.x;
    y = moved.y;
  }

  function walk(dt: number) {
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const sp = sprint ? SPRINT_SPEED : WALK_SPEED;
    const fwdX = -Math.sin(yaw);
    const fwdY = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightY = Math.sin(yaw);
    let mx = stick.x * rightX + stick.y * fwdX;
    let my = stick.x * rightY + stick.y * fwdY;
    const len = Math.hypot(mx, my);
    if (len > 1e-4) {
      mx /= len;
      my /= len;
      tryMove(x + mx * sp * dt, y + my * sp * dt);
      speed = sp;
      bob += dt * 10;
    } else speed = 0;
  }

  function draw() {
    if(details.draw(floor,x,y,EYE+Math.sin(bob)*(speed>.4?.03:0),yaw,pitch))return;
    const [r, g, b] = sky();
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (active && dining) {
      dining.draw(mvp, active === fifth);
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER,geometry?geometry.buffer:buf);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
    gl.uniformMatrix4fv(uM, false, mvp);
    gl.drawArrays(gl.TRIANGLES, 0, geometry?.count??count);
  }

  function step(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if(canvas.hasAttribute("data-paused")){raf=requestAnimationFrame(step);return}
    if (mode === "walk") {
      physAcc += dt;
      if (physAcc > 0.2) physAcc = 0.2;
      while (physAcc >= CC_FIXED_DT) {
        walk(CC_FIXED_DT);
        physAcc -= CC_FIXED_DT;
      }
      hudAcc += dt;
      if (hudAcc > 0.15) {
        hudAcc = 0;
        onChange();
      }
    }
    applyCamera();
    draw();
    raf = requestAnimationFrame(step);
  }

  function snapshot(): GameSnapshot {
    const room = roomAt(floor, x, y);
    const cor = corridorAt(floor, x, y);
    const location=placeAt(floor,x,y);
    const outside = isOutside(floor, x, y);
    return {
      mode,
      floor,
      roomId: room?.id ?? cor?.id ?? null,
      roomName: location?places[location].title:room?.id === "F5-WW2" ? "Столовая персонала" :
        room?.name ?? cor?.name ?? (outside ? "Территория" : "Корпус"),
      x,
      y,
      z: FLOOR_Z[floor],
      yaw,
      speed,
      locked: true,
      labels: false,
      shotId: null,
      phase,
      season,
      weather,
      core: coreRooms(floor).some((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1),
    };
  }

  function refreshStick() {
    for (const ptr of pointers.values()) {
      if (ptr.kind !== "move") continue;
      stick = {
        x: Math.max(-1, Math.min(1, (ptr.x - ptr.ox) / 56)),
        y: Math.max(-1, Math.min(1, -(ptr.y - ptr.oy) / 56)),
      };
      return;
    }
    stick = { x: 0, y: 0 };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    const r = canvas.getBoundingClientRect();
    const left = e.clientX - r.left < r.width * 0.46;
    pointers.set(e.pointerId, {
      kind: left ? "move" : "look",
      x: e.clientX,
      y: e.clientY,
      ox: e.clientX,
      oy: e.clientY,
    });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* iOS */
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    const ptr = pointers.get(e.pointerId);
    if (!ptr) return;
    if (ptr.kind === "look") {
      yaw -= (e.clientX - ptr.x) * 0.004;
      pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - ptr.y) * 0.004));
    }
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    if (ptr.kind === "move") refreshStick();
  });
  const end = (id: number) => {
    pointers.delete(id);
    refreshStick();
  };
  canvas.addEventListener("pointerup", (e) => end(e.pointerId));
  canvas.addEventListener("pointercancel", (e) => end(e.pointerId));
  window.addEventListener("resize", resize);

  resize();
  applyCamera();
  draw();
  raf = requestAnimationFrame(step);
  onChange();

  return {
    snapshot,
    setMode: () => {
      mode = "walk";
      onChange();
    },
    setFloor: (f) => {
      floor = f;
      onChange();
    },
    setShot: () => onChange(),
    teleportTo: (f, bx, by) => {
      floor = f;
      x = bx;
      y = by;
    const entry=startFor(f,bx,by);
    if(entry){ x=entry.x; y=entry.y; pitch=entry.pitch; yaw=entry.yaw; }
      const staff=staffRooms.find(r=>r.floor===f&&bx===cx(r)&&by===cy(r));
      if(staff){
        y=staff.y1-(staff.id==="F2-TOMA"?.7:1.55);
        yaw=Math.PI-(staff.id==="F2-TOMA"?.65:0);
        pitch=staff.id==="F2-TOMA"?-.28:-.14;
      }
      // The catalogue targets the table centre. Enter from the south doorway.
      const room = diningAt(f, bx, by);
      if (room && bx === cx(room) && by === cy(room)) {
        y = room.y0 + 1.45;
        yaw = 0;
        pitch = -0.12;
      }
      onChange();
    },
    setLabels: () => {},
    setPhase: (id) => {
      phase = id;
    },
    setSeason: (id) => {
      season = id;
    },
    setWeather: (id) => {
      weather = id;
    },
    setStick: (sx, sy) => {
      stick = { x: sx, y: sy };
    },
    resize,
    dispose: () => {
      disposed = true;
      details.clear();
      window.clearTimeout(release);
      dining?.dispose();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      if(geometry)gl.deleteBuffer(geometry.buffer);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    },
  };
}
