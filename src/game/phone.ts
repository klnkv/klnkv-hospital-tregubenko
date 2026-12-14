import {
  BoxGeometry,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { CC_FIXED_DT, EYE, FLOOR_Z, SPRINT_SPEED, WALK_SPEED } from "./constants";
import { moveCharacter } from "./controller";
import { corridorAt, coreRooms, isOutside, roomAt, SPAWN } from "./layout";
import type { Engine } from "./engine";
import type { FloorId, GameMode, GameSnapshot } from "./types";

const SKY: Record<string, number> = {
  dawn: 0xc9846a,
  day: 0x8eb4d4,
  sunset: 0xe07040,
  dusk: 0x3a2a38,
  night: 0x141820,
  rain: 0x3a4048,
  snow: 0xc8d0d8,
  fog: 0x8a9088,
};

export function mountPhone(canvas: HTMLCanvasElement, onChange: () => void): Engine {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x141820, 1);
  const scene = new Scene();
  scene.fog = new FogExp2(0x141820, 0.012);
  scene.add(new HemisphereLight(0xc5d0dc, 0x2a241c, 0.9));
  const sun = new DirectionalLight(0xffe2c0, 0.85);
  sun.position.set(-30, 40, 20);
  scene.add(sun);

  const camera = new PerspectiveCamera(72, 1, 0.25, 160);
  scene.add(camera);

  const box = new BoxGeometry(1, 1, 1);
  const wall = new MeshBasicMaterial({ color: 0xc4bba8 });
  const wing = new MeshBasicMaterial({ color: 0xa39c8c });
  const roof = new MeshBasicMaterial({ color: 0x4a4e48 });
  const yard = new MeshBasicMaterial({ color: 0x243028 });
  const drive = new MeshBasicMaterial({ color: 0x3a3c36 });
  const glass = new MeshBasicMaterial({ color: 0xf3d7a0 });
  const post = new MeshBasicMaterial({ color: 0x1a1c18 });
  const y0 = FLOOR_Z.B1;
  const yR = FLOOR_Z.R;
  const H = yR - y0;
  const yC = (y0 + yR) / 2;
  const put = (mat: MeshBasicMaterial, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = new Mesh(box, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
  };
  put(yard, 0, -0.05, 20, 160, 0.1, 200);
  put(drive, 0, 0.02, 66, 14, 0.06, 48);
  put(wall, 0, yC, 30.6, 96, H, 11.2);
  put(wall, 0, yC, -30.6, 96, H, 11.2);
  put(wall, -40.5, yC, 0, 15, H, 50);
  put(wing, 40.5, yC, 0, 15, H, 50);
  put(wall, -55, yC, -4, 14, H, 24);
  put(wing, 55, yC, -4, 14, H, 24);
  put(wall, 0, 4.2, 40.2, 16, 11.2, 8.4);
  put(roof, 0, yR + 0.2, 0, 120, 0.5, 70);
  put(glass, 0, 2.2, 45.7, 3.2, 3.4, 0.2);
  put(post, -8, 1.6, 86, 0.45, 3.4, 0.45);
  put(post, 8, 1.6, 86, 0.45, 3.4, 0.45);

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

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width || window.innerWidth || 390));
    const h = Math.max(2, Math.round(r.height || window.innerHeight || 700));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function paintSky() {
    const id = weather === "clear" ? phase : weather;
    const color = SKY[id] ?? SKY.day;
    renderer.setClearColor(color, 1);
    (scene.fog as FogExp2).color.set(new Color(color));
    (scene.fog as FogExp2).density = weather === "fog" ? 0.028 : weather === "clear" && phase === "day" ? 0.006 : 0.012;
  }

  function applyCamera() {
    const zUp = FLOOR_Z[floor] + EYE + Math.sin(bob) * (speed > 0.4 ? 0.03 : 0);
    camera.position.set(x, zUp, -y);
    const lx = x + -Math.sin(yaw) * Math.cos(pitch);
    const ly = zUp + Math.sin(pitch);
    const lz = -y + -Math.cos(yaw) * Math.cos(pitch);
    camera.lookAt(lx, ly, lz);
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
    let fx = stick.x * rightX + stick.y * fwdX;
    let fy = stick.x * rightY + stick.y * fwdY;
    const len = Math.hypot(fx, fy);
    if (len > 1e-4) {
      fx /= len;
      fy /= len;
      tryMove(x + fx * sp * dt, y + fy * sp * dt);
      speed = sp;
      bob += dt * 10;
    } else {
      speed = 0;
    }
  }

  function step(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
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
    renderer.render(scene, camera);
    raf = requestAnimationFrame(step);
  }

  function snapshot(): GameSnapshot {
    const room = roomAt(floor, x, y);
    const cor = corridorAt(floor, x, y);
    const outside = isOutside(floor, x, y);
    return {
      mode,
      floor,
      roomId: room?.id ?? cor?.id ?? null,
      roomName: room?.name ?? cor?.name ?? (outside ? "Территория" : "Корпус"),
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
    for (const p of pointers.values()) {
      if (p.kind !== "move") continue;
      stick = {
        x: Math.max(-1, Math.min(1, (p.x - p.ox) / 56)),
        y: Math.max(-1, Math.min(1, -(p.y - p.oy) / 56)),
      };
      return;
    }
    stick = { x: 0, y: 0 };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    const r = canvas.getBoundingClientRect();
    const left = e.clientX - r.left < r.width * 0.46;
    pointers.set(e.pointerId, { kind: left ? "move" : "look", x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* iOS */
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (p.kind === "look") {
      yaw -= (e.clientX - p.x) * 0.004;
      pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - p.y) * 0.004));
    }
    p.x = e.clientX;
    p.y = e.clientY;
    if (p.kind === "move") refreshStick();
  });
  const end = (id: number) => {
    pointers.delete(id);
    refreshStick();
  };
  canvas.addEventListener("pointerup", (e) => end(e.pointerId));
  canvas.addEventListener("pointercancel", (e) => end(e.pointerId));
  window.addEventListener("resize", resize);

  resize();
  paintSky();
  applyCamera();
  renderer.render(scene, camera);
  raf = requestAnimationFrame(step);
  onChange();

  return {
    snapshot,
    setMode: (next) => {
      mode = next === "walk" ? "walk" : "walk";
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
      onChange();
    },
    setLabels: () => {},
    setPhase: (id) => {
      phase = id;
      paintSky();
    },
    setSeason: (id) => {
      season = id;
    },
    setWeather: (id) => {
      weather = id;
      paintSky();
    },
    setStick: (sx, sy) => {
      stick = { x: sx, y: sy };
    },
    resize,
    dispose: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      box.dispose();
      wall.dispose();
      wing.dispose();
      roof.dispose();
      yard.dispose();
      drive.dispose();
      glass.dispose();
      post.dispose();
      renderer.dispose();
    },
  };
}
