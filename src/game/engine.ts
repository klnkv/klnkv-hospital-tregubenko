import {startFor,places,placeAt,rampHeight} from "./storyPlaces";
import * as THREE from "three";
import {
  CC_FIXED_DT,
  EYE,
  FLOOR_ORDER,
  FLOOR_Z,
  PLAYER_RADIUS,
  SPRINT_SPEED,
  WALK_SPEED,
} from "./constants";
import { moveCharacter } from "./controller";
import {
  corridorAt,
  coreRooms,
  cx,
  cy,
  isOutside,
  isWalkable,
  roomAt,
  SPAWN,
  SPAWN_DOOR,
  toBible,
} from "./layout";
import type { FloorId, GameMode, GameSnapshot } from "./types";
import { SHOT_BY_ID, type ShotId } from "./shots";
import { createWorld, type WorldHandle } from "./world";
import { nightEnv } from "./textures";
import {
  precipOf,
  type DayPhase,
  type SeasonId,
  type WeatherId,
} from "./atmosphere";

import { climate, skyDome, type Lighting } from "./climate";

export type Engine = {
  snapshot: () => GameSnapshot;
  setMode: (mode: GameMode) => void;
  setFloor: (floor: FloorId) => void;
  setShot: (id: ShotId) => void;
  teleportTo: (floor: FloorId, x: number, y: number) => void;
  setLabels: (v: boolean) => void;
  setPhase: (phase: DayPhase) => void;
  setSeason: (season: SeasonId) => void;
  setWeather: (weather: WeatherId) => void;
  setStick: (x: number, y: number) => void;
  resize: () => void;
  dispose: () => void;
};

export type SceneEngine = Engine & { setLighting: (value: Lighting) => void };

type Keys = Set<string>;

function gateStub(): WorldHandle {
  const root = new THREE.Group();
  const interior = new THREE.Group();
  const massing = new THREE.Group();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const yardMat = new THREE.MeshBasicMaterial({ color: 0x1c2218 });
  const driveMat = new THREE.MeshBasicMaterial({ color: 0x2a2c28 });
  const wallMat = new THREE.MeshBasicMaterial({ color: 0xb7b09f, side: THREE.DoubleSide });
  const wingMat = new THREE.MeshBasicMaterial({ color: 0x9a9486, side: THREE.DoubleSide });
  const postMat = new THREE.MeshBasicMaterial({ color: 0x141614 });
  const roofMat = new THREE.MeshBasicMaterial({ color: 0x3a3c38 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xf0d9a0 });
  const y0 = FLOOR_Z.B1;
  const yR = FLOOR_Z.R;
  const H = yR - y0;
  const yC = (y0 + yR) / 2;
  const put = (
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) => {
    const mesh = new THREE.Mesh(box, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    massing.add(mesh);
  };
  put(yardMat, 0, -0.05, 20, 160, 0.1, 200);
  put(driveMat, 0, 0.02, 66, 14, 0.06, 48);
  put(wallMat, 0, yC, 30.6, 96, H, 11.2);
  put(wallMat, 0, yC, -30.6, 96, H, 11.2);
  put(wallMat, -40.5, yC, 0, 15, H, 50);
  put(wingMat, 40.5, yC, 0, 15, H, 50);
  put(wallMat, -55, yC, -4, 14, H, 24);
  put(wingMat, 55, yC, -4, 14, H, 24);
  put(wallMat, 0, 4.2, 40.2, 16, 11.2, 8.4);
  put(roofMat, 0, yR + 0.2, 25, 96, 0.4, 22);
  put(roofMat, 0, yR + 0.2, -25, 96, 0.4, 22);
  put(glassMat, 0, 2.2, 45.7, 3.2, 3.4, 0.2);
  put(postMat, -8, 1.6, 86, 0.4, 3.2, 0.4);
  put(postMat, 8, 1.6, 86, 0.4, 3.2, 0.4);
  root.add(massing, interior);
  const noop = () => {};
  return {
    root,
    interior,
    massing,
    materials: [],
    geometries: [box],
    setInteriorFloor: noop,
    setMassingVisible: () => {},
    setVehicles: noop,
    attachRain: noop,
    setPrecip: noop,
    setClimate: noop,
    tick: noop,
    dispose: () => {
      root.removeFromParent();
      box.dispose();
      yardMat.dispose();
      driveMat.dispose();
      wallMat.dispose();
      wingMat.dispose();
      postMat.dispose();
      roofMat.dispose();
      glassMat.dispose();
    },
  };
}

export function mountEngine(
  canvas: HTMLCanvasElement,
  onChange: () => void,
): SceneEngine {
  const phone =
    window.matchMedia("(max-width: 820px)").matches || window.matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !phone,
    alpha: false,
    stencil: false,
    powerPreference: "default",
  });
  renderer.debug.checkShaderErrors = false;
  renderer.setPixelRatio(phone ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || 1280, canvas.clientHeight || 720, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = phone ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = phone ? 1 : 0.88;
  renderer.shadowMap.enabled = false;
  renderer.setClearColor(0x07080c, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07080c, 0.011);

  const camera = new THREE.PerspectiveCamera(72, 16 / 9, phone ? 0.25 : 0.12, phone ? 180 : 420);
  scene.add(camera);
  const hemi = new THREE.HemisphereLight(0x8aa0b8, 0x1a120c, 0.45);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xc8d4e8, 0.55);
  moon.position.set(-40, 80, 30);
  scene.add(moon);
  const fill = new THREE.DirectionalLight(0xf0d4a0, phone ? 0.35 : 0.18);
  fill.position.set(20, 20, 60);
  scene.add(fill);
  const entry = new THREE.PointLight(0xf3d7a0, phone ? 8 : 22, 32, 1.6);
  entry.position.set(0, 5.5, 44);
  scene.add(entry);
  const gateLamp = new THREE.PointLight(0xf3d7a0, phone ? 6 : 14, 28, 1.8);
  gateLamp.position.set(0, 6.8, 86);
  scene.add(gateLamp);
  const extraLamps: Array<[THREE.PointLight, number]> = [];
  let torch: THREE.SpotLight | null = null;
  if (!phone) {
    const courtLight = new THREE.PointLight(0x9aaa90, 10, 44, 2);
    courtLight.position.set(0, 10, 0);
    scene.add(courtLight);
    const kppLamp = new THREE.PointLight(0xf3d7a0, 9, 14, 2);
    kppLamp.position.set(-11, 3.4, 79);
    scene.add(kppLamp);
    const driveLamp = new THREE.PointLight(0xf3d7a0, 11, 20, 1.8);
    driveLamp.position.set(0, 6.6, 58);
    scene.add(driveLamp);
    const plazaLamp = new THREE.PointLight(0xf3d7a0, 10, 18, 1.8);
    plazaLamp.position.set(0, 6.6, 46);
    scene.add(plazaLamp);
    const eastGateLamp = new THREE.PointLight(0xf3d7a0, 8, 16, 2);
    eastGateLamp.position.set(10, 6.6, 86);
    scene.add(eastGateLamp);
    torch = new THREE.SpotLight(0xf6e4b8, 6.5, 24, Math.PI / 6, 0.45, 1.1);
    torch.position.set(0.15, 0.05, 0.2);
    torch.target.position.set(0, 0, -6);
    camera.add(torch);
    camera.add(torch.target);
    extraLamps.push(
      [courtLight, 10],
      [kppLamp, 9],
      [driveLamp, 11],
      [plazaLamp, 10],
      [eastGateLamp, 8],
    );
  }

  let usingGateStub = phone;
  let world: WorldHandle = usingGateStub ? gateStub() : createWorld();
  scene.add(world.root);
  if (!phone) world.attachRain(camera);
  let phase: DayPhase = "night";
  let season: SeasonId = "autumn";
  let weather: WeatherId = "rain";
  const lampBase: Array<[THREE.PointLight, number]> = [
    [entry, phone ? 8 : 22],
    [gateLamp, phone ? 6 : 14],
    ...extraLamps,
  ];
  const outdoorFog = new THREE.FogExp2(0x07080c, 0.011);

  const dome = skyDome(scene);
  let style: Lighting = "natural";
  let previous = "";
  function applySky(inside: boolean) {
    const key = [phase,weather,season,style,inside,usingGateStub].join("/");
    if(key===previous) return;
    const look = climate(phase, weather, season, style);
    dome.set(look,inside);
    renderer.setClearColor(look.sky, 1);
    scene.environmentIntensity = look.env;
    world.setClimate(season, weather, phase, style);
    previous = key;
    if (inside) {
      scene.fog = null;
      // Recompute every source, even on direct room links or a weather change indoors.
      const daylight = look.light*(1-.58*look.cloud);
      renderer.toneMappingExposure = look.noir ? .96 : 1.1;
      hemi.color.setHex(look.noir?0x899fac:0xc7d6e2);
      hemi.groundColor.setHex(look.noir?0x4b4546:0x827263);
      hemi.intensity = (look.noir?.31:.69) + daylight*.40;
      moon.color.setHex(look.sun);
      moon.position.set(-36,19,8);
      moon.intensity = (.07+daylight*.67)*(look.noir?.48:1);
      fill.color.setHex(look.noir?0xaac7cf:0xffecd6);
      fill.intensity=look.noir?.045:.15;
      for (const [lamp] of lampBase) lamp.intensity=0;
      return;
    }
    outdoorFog.color.set(look.fog);
    outdoorFog.density = look.fogDensity;
    scene.fog = outdoorFog;
    renderer.toneMappingExposure = look.exposure;
    hemi.color.set(look.hemiSky);
    hemi.groundColor.set(look.hemiGround);
    hemi.intensity = look.hemi;
    moon.color.set(look.sun);
    moon.intensity = look.sunIntensity;
    moon.position.set(look.sunPos[0], look.sunPos[1], look.sunPos[2]);
    fill.color.set(look.fill);
    fill.intensity = look.fillIntensity;
    for (const [lamp, base] of lampBase) lamp.intensity = base * look.lamps;
  }

  if (!phone) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    try {
      const envSrc = nightEnv();
      scene.environment = pmrem.fromEquirectangular(envSrc).texture;
      scene.environmentIntensity = 0.55;
      envSrc.dispose();
    } catch {
      scene.environment = null;
    }
    pmrem.dispose();
  }

  let mode: GameMode = "title";
  let floor: FloorId = "F1";
  let shotId: ShotId = "gate";
  let x = SPAWN.x;
  let y = SPAWN.y;
  let yaw = SPAWN.yaw;
  let pitch = -0.12;
  let speed = 0;
  let labels = true;
  let locked = false;
  const keys: Keys = new Set();
  let injectKeys: string[] | null = null;
  let raf = 0;
  let last = performance.now();
  let orbitA = 0.55;
  let orbitY = 28;
  let orbitD = 92;
  let planH = 55;
  let bob = 0;
  let stick = { x: 0, y: 0 };
  let hudAcc = 0;
  let physAcc = 0;
  const pointers = new Map<number, { kind: "move" | "look"; x: number; y: number; ox: number; oy: number }>();

  function touchWalk() {
    return window.matchMedia("(pointer: coarse)").matches;
  }

  world.setMassingVisible(true);
  // Wait until the selected floor is actually visible (including direct room links).
  let interiorFloor: FloorId | undefined;

  const held = (): Keys => {
    if (injectKeys) return new Set(injectKeys);
    return keys;
  };

  function syncVis() {
    const outside = mode === "shot" || mode === "orbit" || mode === "title" || isOutside(floor, x, y);
    const inside = (mode === "walk" || mode === "plan") && !outside;
    world.setMassingVisible(!inside);
    if (inside && !usingGateStub && floor !== interiorFloor) {
      world.setInteriorFloor(floor);
      interiorFloor = floor;
    }
    const fall = !inside && mode !== "plan" ? precipOf(weather) : "none";
    world.setPrecip(fall, mode === "walk" && weather === "rain");
    if (torch) torch.visible = mode === "walk";
    applySky(inside);
  }

  function applyCamera() {
    const zUp = FLOOR_Z[floor] + EYE + (floor==="F1"?rampHeight(x,y):0);
    if (mode === "shot") {
      const s = SHOT_BY_ID[shotId];
      camera.fov = s.fov;
      camera.updateProjectionMatrix();
      camera.position.set(s.pos[0], s.pos[1], s.pos[2]);
      camera.lookAt(s.look[0], s.look[1], s.look[2]);
      return;
    }
    if (camera.fov !== 72) {
      camera.fov = 72;
      camera.updateProjectionMatrix();
    }
    if (mode === "orbit" || mode === "title") {
      const cxn = Math.sin(orbitA) * orbitD;
      const cz = Math.cos(orbitA) * orbitD;
      camera.position.set(cxn, orbitY, cz);
      camera.lookAt(0, 8, 8);
      return;
    }
    if (mode === "plan") {
      camera.position.set(x, FLOOR_Z[floor] + planH, -y);
      camera.up.set(0, 0, -1);
      camera.lookAt(x, FLOOR_Z[floor], -y);
      camera.up.set(0, 1, 0);
      return;
    }
    const bobY = Math.sin(bob) * (speed > 0.4 ? 0.035 : 0);
    camera.position.set(x, zUp + bobY, -y);
    const cyaw = yaw;
    const cp = pitch;
    const lx = x + -Math.sin(cyaw) * Math.cos(cp);
    const ly = zUp + bobY + Math.sin(cp);
    const lz = -y + -Math.cos(cyaw) * Math.cos(cp);
    camera.lookAt(lx, ly, lz);
  }

  function tryMove(nx: number, ny: number) {
    const outsideBefore=isOutside(floor,x,y);
    const moved = moveCharacter(floor, x, y, nx - x, ny - y);
    x = moved.x;
    y = moved.y;
    if(outsideBefore!==isOutside(floor,x,y))syncVis();
  }

  function walkPhysics(dt: number) {
    const k = held();
    const sprint = k.has("ShiftLeft") || k.has("ShiftRight");
    const sp = sprint ? SPRINT_SPEED : WALK_SPEED;
    let fx = 0;
    let fy = 0;
    const fwdX = -Math.sin(yaw);
    const fwdY = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightY = Math.sin(yaw);
    if (k.has("KeyW") || k.has("ArrowUp")) {
      fx += fwdX;
      fy += fwdY;
    }
    if (k.has("KeyS") || k.has("ArrowDown")) {
      fx -= fwdX;
      fy -= fwdY;
    }
    if (k.has("KeyD") || k.has("ArrowRight")) {
      fx += rightX;
      fy += rightY;
    }
    if (k.has("KeyA") || k.has("ArrowLeft")) {
      fx -= rightX;
      fy -= rightY;
    }
    fx += stick.x * rightX + stick.y * fwdX;
    fy += stick.x * rightY + stick.y * fwdY;
    const len = Math.hypot(fx, fy);
    if (len > 1e-4) {
      fx /= len;
      fy /= len;
      tryMove(x + fx * sp * dt, y + fy * sp * dt);
      speed = sp;
      bob += dt * (sprint ? 14 : 10);
    } else {
      speed = 0;
    }
  }

  let frameAcc = 0;
  let drawn = 0;
  function step(now: number) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (canvas.dataset.paused === "true" || canvas.dataset.mapOpen || (document.hidden && !phone)) {
      raf = requestAnimationFrame(step);
      return;
    }

    if (mode === "title") {
      orbitA += dt * 0.08;
      applyCamera();
    } else if (mode === "orbit") {
      const k = held();
      if (k.has("KeyA") || k.has("ArrowLeft")) orbitA -= dt * 0.9;
      if (k.has("KeyD") || k.has("ArrowRight")) orbitA += dt * 0.9;
      if (k.has("KeyW") || k.has("ArrowUp")) orbitD = Math.max(28, orbitD - dt * 28);
      if (k.has("KeyS") || k.has("ArrowDown")) orbitD = Math.min(160, orbitD + dt * 28);
      applyCamera();
    } else if (mode === "walk") {
      physAcc += dt;
      if (physAcc > 0.2) physAcc = 0.2;
      while (physAcc >= CC_FIXED_DT) {
        walkPhysics(CC_FIXED_DT);
        physAcc -= CC_FIXED_DT;
      }
      applyCamera();
      hudAcc += dt;
      if (hudAcc > 0.12) {
        hudAcc = 0;
        syncVis();
        onChange();
      }
    } else if (mode === "plan") {
      const k = held();
      if (k.has("KeyW") || k.has("ArrowUp")) tryMove(x, y + 18 * dt);
      if (k.has("KeyS") || k.has("ArrowDown")) tryMove(x, y - 18 * dt);
      if (k.has("KeyD") || k.has("ArrowRight")) tryMove(x + 18 * dt, y);
      if (k.has("KeyA") || k.has("ArrowLeft")) tryMove(x - 18 * dt, y);
      if (k.has("Equal") || k.has("NumpadAdd")) planH = Math.max(14, planH - 28 * dt);
      if (k.has("Minus") || k.has("NumpadSubtract")) planH = Math.min(140, planH + 28 * dt);
      applyCamera();
    } else if (mode === "shot") {
      applyCamera();
    } else {
      applyCamera();
    }

    if (phone && drawn > 2) {
      frameAcc += dt;
      if (frameAcc < 1 / 30) {
        raf = requestAnimationFrame(step);
        return;
      }
    }
    const drawDt = phone && drawn > 2 ? frameAcc || dt : dt;
    if (phone) frameAcc = 0;
    drawn += 1;
    dome.tick(drawDt);
    world.tick(drawDt, camera.position);
    renderer.render(scene, camera);
    if(floor==="F2"&&canvas.dataset.ward!==world.interior.userData.ward)
      canvas.dataset.ward=world.interior.userData.ward;
    raf = requestAnimationFrame(step);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (canvas.dataset.paused === "true" || canvas.dataset.mapOpen) return;
    keys.add(e.code);
    if ((e.code === "KeyE" || e.code === "KeyQ") && mode === "walk") {
      const cores = coreRooms(floor);
      const here = cores.find((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
      if (here) {
        const idx = FLOOR_ORDER.indexOf(floor);
        const next =
          e.code === "KeyE"
            ? FLOOR_ORDER[Math.max(0, idx - 1)]
            : FLOOR_ORDER[Math.min(FLOOR_ORDER.length - 1, idx + 1)];
        if (next && next !== floor) setFloor(next, true);
      }
    }
    if (e.code === "KeyC") {
      setMode(mode === "orbit" ? "walk" : "orbit");
    }
    if (e.code === "KeyM") {
      setMode(mode === "plan" ? "walk" : "plan");
    }
    if (e.code === "Digit1") setShot("gate");
    if (e.code === "Digit2") setShot("gate-car");
    if (e.code === "Digit3") setShot("gate-taxi");
    if (e.code === "KeyP") {
      setMode(mode === "shot" ? "walk" : "shot");
    }
    if (e.code === "KeyG" || e.code === "KeyF") {
      if (locked) document.exitPointerLock();
    }
    if (e.code === "Escape" && locked) {
      document.exitPointerLock();
    }
  }
  function onKeyUp(e: KeyboardEvent) {
    keys.delete(e.code);
  }

  function onMouse(e: MouseEvent) {
    if (!locked || mode !== "walk") return;
    yaw -= e.movementX * 0.0022;
    pitch -= e.movementY * 0.0022;
    const lim = Math.PI / 2 - 0.04;
    if (pitch > lim) pitch = lim;
    if (pitch < -lim) pitch = -lim;
  }

  function onLockChange() {
    locked = document.pointerLockElement === canvas;
    onChange();
  }

  canvas.addEventListener("click", () => {
    if (mode === "title") return;
    if (mode !== "walk") return;
    if (touchWalk()) return;
    try {
      const req = canvas.requestPointerLock as (opts?: { unadjustedMovement?: boolean }) => Promise<void> | void;
      const result = req.call(canvas, { unadjustedMovement: true });
      if (result && typeof result.catch === "function") {
        result.catch(() => canvas.requestPointerLock());
      }
    } catch {
      canvas.requestPointerLock();
    }
  });

  function applyLook(dx: number, dy: number, sens: number) {
    yaw -= dx * sens;
    pitch -= dy * sens;
    const lim = Math.PI / 2 - 0.04;
    pitch = Math.max(-lim, Math.min(lim, pitch));
  }

  function refreshStickFromPointers() {
    for (const p of pointers.values()) {
      if (p.kind !== "move") continue;
      stick.x = Math.max(-1, Math.min(1, (p.x - p.ox) / 56));
      stick.y = Math.max(-1, Math.min(1, -(p.y - p.oy) / 56));
      return;
    }
    stick = { x: 0, y: 0 };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "walk") return;
    if (e.pointerType === "mouse") return;
    e.preventDefault();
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
    refreshStickFromPointers();
    onChange();
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (p.kind === "look") {
      applyLook(e.clientX - p.x, e.clientY - p.y, 0.004);
    }
    p.x = e.clientX;
    p.y = e.clientY;
    if (p.kind === "move") refreshStickFromPointers();
  });
  function endPointer(id: number) {
    pointers.delete(id);
    refreshStickFromPointers();
    onChange();
  }
  canvas.addEventListener("pointerup", (e) => endPointer(e.pointerId));
  canvas.addEventListener("pointercancel", (e) => endPointer(e.pointerId));

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", () => keys.clear());
  document.addEventListener("mousemove", onMouse);
  document.addEventListener("pointerlockchange", onLockChange);

  function resize() {
    const vv = window.visualViewport;
    const w = Math.round(vv?.width || canvas.clientWidth || 1280);
    const h = Math.round(vv?.height || canvas.clientHeight || 720);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  if (!phone) {
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
  }
  resize();
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (mode !== "plan" && mode !== "orbit") return;
      e.preventDefault();
      if (mode === "plan") {
        planH = Math.min(140, Math.max(14, planH * (e.deltaY < 0 ? 0.88 : 1.14)));
      } else {
        orbitD = Math.min(160, Math.max(28, orbitD + (e.deltaY > 0 ? 10 : -10)));
      }
    },
    { passive: false },
  );

  function setFloor(next: FloorId, keepXy = false) {
    floor = next;
    if (!keepXy) {
      if (next === "F1") {
        x = SPAWN_DOOR.x;
        y = SPAWN_DOOR.y;
      } else if (next === "R") {
        x = 0;
        y = -28;
      } else {
        x = 0;
        y = -23.5;
      }
    } else if (!isWalkable(floor, x, y, 0.1)) {
      x = 0;
      y = next === "R" ? -28 : -23.5;
    }
    syncVis();
    onChange();
  }

  function dressCars() {
    if (mode !== "shot") world.setVehicles("all");
    else world.setVehicles(SHOT_BY_ID[shotId].cars);
  }

  function setShot(id: ShotId) {
    shotId = id;
    mode = "shot";
    if (locked) document.exitPointerLock();
    dressCars();
    syncVis();
    onChange();
  }

  function setMode(next: GameMode) {
    mode = next;
    if (next !== "walk" && locked) document.exitPointerLock();
    if (next === "orbit" || next === "title") {
      orbitA = 0.55;
      orbitY = next === "title" ? 32 : 28;
      orbitD = next === "title" ? 98 : 80;
    }
    if (next === "shot" && !SHOT_BY_ID[shotId]) shotId = "gate";
    dressCars();
    syncVis();
    onChange();
  }

  function snapshot(): GameSnapshot {
    const room = roomAt(floor, x, y);
    const cor = corridorAt(floor, x, y);
    const location=placeAt(floor,x,y);
    return {
      mode,
      floor,
      roomId: room?.id ?? cor?.id ?? null,
      roomName: location?places[location].title:room?.id==="F5-WW2"?"Столовая персонала":room?.name ?? cor?.name ?? (floor === "R" ? "Кровля" : "Территория"),
      x,
      y,
      z: FLOOR_Z[floor],
      yaw,
      speed,
      locked: locked || (mode === "walk" && touchWalk()),
      labels,
      shotId: mode === "shot" ? shotId : null,
      phase,
      season,
      weather,
      core: coreRooms(floor).some((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1),
    };
  }

  window.__controlsTest = {
    getYaw: () => yaw,
    getSpeed: () => speed,
    setKeys: (codes) => {
      injectKeys = codes.length ? codes : null;
    },
    getPosition: () => ({ x, y: FLOOR_Z[floor] + EYE, z: -y }),
    setYaw: (v) => {
      yaw = v;
    },
  };
  window.__hospital = {
    teleport: (f, tx, tz) => {
      const b = toBible(tx, tz);
      teleportTo(f, b.x, b.y);
    },
    setFloor: (f) => setFloor(f),
    setMode,
    setShot: (id) => setShot(id as ShotId),
    walkable: (bx: number, by: number) => isWalkable(floor, bx, by, PLAYER_RADIUS),
  };

  function teleportTo(f: FloorId, bx: number, by: number) {
    floor = f;
    x = bx;
    y = by;
    const entry=startFor(f,bx,by);
    if(entry){ x=entry.x; y=entry.y; pitch=entry.pitch; yaw=entry.yaw; }
    const room = roomAt(f, bx, by);
    if (room?.id === "F1-MEMORY" && bx === cx(room) && by === cy(room)) {
      y = cy(room) + .62;
      yaw = Math.PI;
      pitch = -0.18;
    }
    // Only redirect the catalogue centre, preserving explicit walk and camera coordinates.
    if (room?.id === "F5-508" && bx === cx(room) && by === cy(room)) {
      y = room.y0 + 0.65;
      yaw = 0.06;
      pitch = -0.08;
    }
    // Catalogue requests point at the table. Match the phone's doorway pose.
    if (room?.type === "DINING" && bx === cx(room) && by === cy(room)) {
      y = room.y0 + 1.45;
      yaw = 0;
      pitch = -0.12;
    } else if (room && bx===cx(room) && by===cy(room)) {
      if (room.id==="F1-127" || room.id==="F1-128") {
        y=room.y1-1.55; yaw=Math.PI; pitch=-.14;
      } else if(room.id==="F2-TOMA"){y=room.y1-.7;pitch=-.28;yaw=Math.PI-.65}
    }
    if (mode === "title") mode = "walk";
    syncVis();
    onChange();
  }

  syncVis();
  applyCamera();
  renderer.render(scene, camera);
  drawn = 1;
  raf = requestAnimationFrame(step);

  let closed = false;
  if (phone) {
    setTimeout(() => {
      if (closed) return;
      try {
        const next = createWorld();
        scene.remove(world.root);
        world.dispose();
        world = next;
        usingGateStub = false;
        interiorFloor = undefined;
        scene.add(world.root);
        world.attachRain(camera);
        world.setMassingVisible(true);
        syncVis();
      } catch (err) {
        console.error(err);
      }
    }, 40);
  }

  function dispose() {
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", resize);
    window.visualViewport?.removeEventListener("resize", resize);
    window.visualViewport?.removeEventListener("scroll", resize);
    document.removeEventListener("mousemove", onMouse);
    document.removeEventListener("pointerlockchange", onLockChange);
    world.dispose();
    dome.dispose();
    renderer.dispose();
    delete window.__controlsTest;
    delete window.__hospital;
  }

  return {
    snapshot,
    setMode,
    setShot,
    setFloor,
    teleportTo,
    setLabels: (v) => {
      labels = v;
      onChange();
    },
    setLighting: (next) => { style=next; syncVis(); onChange(); },
    setPhase: (next) => {
      phase = next;
      syncVis();
      onChange();
    },
    setSeason: (next) => {
      season = next;
      syncVis();
      onChange();
    },
    setWeather: (next) => {
      weather = next;
      syncVis();
      onChange();
    },
    setStick: (sx, sy) => {
      stick = { x: Math.max(-1, Math.min(1, sx)), y: Math.max(-1, Math.min(1, sy)) };
    },
    resize,
    dispose,
  };
}
