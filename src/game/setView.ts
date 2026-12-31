import { isLive } from "./liveLocations";
import { liveSets } from "./liveSets";
import { isRiver } from "./riverSets";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { disposeSet, type Point } from "./setKit";
import { loadSet, type SceneInfo } from "./setScenes";

export function viewSet(stage: HTMLElement, info: SceneInfo) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const canvas = renderer.domElement;
  stage.appendChild(canvas);
  canvas.style.cssText =
    "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(67, 1, 0.018, 300);
  const controls = new OrbitControls(cam, canvas);
  controls.maxPolarAngle = 1.545;
  const sky = new T.HemisphereLight(
    0xffffff,
    0xb4b5b6,
    typeof info.key === "number" ? 1.8 : 1.34,
  );
  scene.add(sky);
  const sun = new T.DirectionalLight(0xffffff, 2.46);
  sun.position.set(-7, 16, 9);
  if (typeof info.key === "number" || info.key === "service") {
    scene.add(sun);
    sun.castShadow = true;
    const w = info.key === 3 ? 21 : 11;
    Object.assign(sun.shadow.camera, {
      left: -w,
      right: w,
      top: w,
      bottom: -w,
      near: 0.1,
      far: 80,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.00025;
    sun.shadow.normalBias = 0.015;
  }
  const special = new T.PointLight(0xffffff, 0, 6);
  special.position.set(3.83, 2.73, -3.43);
  scene.add(special);
  const river = isRiver(info.key);
  const live = isLive(info.key) ? liveSets[info.key] : null;
  if (live) {
    sky.intensity = live.sky;
    scene.background = new T.Color(0x060709);
  }
  if (river) {
    const below = info.key === 30;
    sky.color.setHex(0xffffff);
    sky.groundColor.setHex(0x888888);
    sky.intensity = below ? 0.48 : 0.87;
    sun.intensity = below ? 0 : 3.1;
    sun.castShadow = !below;
    sun.position.set(-17, 12, -16);
    scene.background = new T.Color(below ? 0x050505 : 0xbcbcbc);
    scene.fog = new T.FogExp2(
      below ? 0x101010 : 0xbcbcbc,
      below ? 0.065 : 0.023,
    );
  }
  let orbit = !river && typeof info.key === "number",
    yaw = 0,
    pitch = 0,
    gone = false,
    model: T.Group | undefined,
    current = 0,
    frame = 0;
  const draw = () => {
    if (!gone && model) renderer.render(scene, cam);
  };
  function render() {
    if (!orbit) {
      cam.rotation.set(pitch, yaw, 0, "YXZ");
      cam.position.set(...info.eye);
    }
    draw();
  }
  const focus = (label: string, target: Point) => {
    const fovs: Record<string, number> = {
      Пульт: 43,
      Диван: 36,
      Часы: 11,
      Дека: 17,
      Картина: 18,
      Кольцо: 48,
      Решётка: 35,
      Перспектива: 28,
      Лампа: 23,
      Чаша: 36,
      Купол: 72,
      Колпак: 10,
      Стенд: 9,
      Телефон: 11,
      Камень: 9,
      Ящик: 36,
      Поднос: 21,
      Дело: 21,
      Раковина: 21,
      Таз: 31,
      Тележка: 30,
      Стол: 43,
      Следы: 42,
      Коридор: 30,
    };
    const f = fovs[label] ?? 52;
    cam.fov = Math.min(95, cam.aspect < 0.85 ? f * 1.5 : f);
    cam.updateProjectionMatrix();
    aim(target);
  };
  const aim = (target: Point) => {
    const [x, y, z] = target.map((v, i) => v - info.eye[i]);
    yaw = Math.atan2(-x, -z);
    pitch = Math.atan2(y, Math.hypot(x, z));
    render();
  };
  function reset() {
    controls.enabled = orbit;
    if (orbit && model) {
      const bounds = new T.Box3().setFromObject(model),
        center = bounds.getCenter(new T.Vector3()),
        r = bounds.getBoundingSphere(new T.Sphere()).radius;
      cam.fov = 38;
      const dist =
        r /
        Math.sin(
          Math.atan(
            Math.tan((cam.fov * Math.PI) / 360) * Math.min(cam.aspect, 1),
          ),
        );
      controls.target.copy(center);
      cam.position
        .copy(center)
        .addScaledVector(
          new T.Vector3(
            0.56,
            info.key === 5 || info.key === 6 ? 0.88 : 0.54,
            1,
          ).normalize(),
          dist * (cam.aspect < 0.82 ? 1.07 : 0.93),
        );
      controls.minDistance = r * 0.17;
      controls.maxDistance = dist * 2;
      // The wider blockouts can exceed 300 m at portrait fit or full zoom-out.
      if (model.userData.stage === "blockout") {
        cam.far = Math.max(300, controls.maxDistance + r + 1);
      }
      controls.update();
    } else {
      cam.fov =
        cam.aspect < 0.8
          ? info.key === "live-mesh"
            ? 96
            : 84
          : (live?.fov ?? 64);
      cam.updateProjectionMatrix();
      aim(info.aim);
      return;
    }
    cam.updateProjectionMatrix();
    render();
  }
  // The detail ceiling is a UHD-sized pixel budget, not a promise of 4K on every screen.
  let qualityTimer: number | undefined;
  let detail = 1;
  function renderAfterMove() {
    if (!live) return;
    clearTimeout(qualityTimer);
    const motion = Math.min(1.6, detail);
    if (renderer.getPixelRatio() !== motion) renderer.setPixelRatio(motion);
    qualityTimer = window.setTimeout(() => {
      if (!gone && renderer.getPixelRatio() !== detail) {
        renderer.setPixelRatio(detail);
        draw();
      }
    }, 260);
  }
  function resize() {
    const w = Math.max(1, stage.clientWidth),
      h = Math.max(1, stage.clientHeight);
    if (live) {
      const limit = renderer.capabilities.maxTextureSize;
      detail = Math.min(
        3,
        window.devicePixelRatio || 1,
        Math.sqrt((3840 * 2160) / (w * h)),
        limit / Math.max(w, h),
      );
      clearTimeout(qualityTimer);
      if (renderer.getPixelRatio() !== detail) renderer.setPixelRatio(detail);
    }
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    reset();
  }
  let pointer: number | undefined,
    px = 0,
    py = 0;
  canvas.onwheel = (e) => {
    if (orbit || river) return;
    e.preventDefault();
    renderAfterMove();
    cam.fov = T.MathUtils.clamp(cam.fov * Math.exp(e.deltaY * 0.0015), 7, 95);
    cam.updateProjectionMatrix();
    draw();
  };
  canvas.onpointerdown = (e) => {
    if (!orbit && pointer == null) {
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      px = e.clientX;
      py = e.clientY;
    }
  };
  canvas.onpointermove = (e) => {
    if (!orbit && pointer === e.pointerId) {
      yaw += (e.clientX - px) * 0.005 * Math.min(1, cam.fov / 60);
      if (!river)
        pitch = T.MathUtils.clamp(
          pitch + (e.clientY - py) * 0.005 * Math.min(1, cam.fov / 60),
          -1.49,
          1.49,
        );
      px = e.clientX;
      py = e.clientY;
      renderAfterMove();
      if (river || live) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(render);
      } else render();
    }
  };
  canvas.onlostpointercapture = () => {
    pointer = undefined;
  };
  controls.addEventListener("change", draw);
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  const ready = loadSet(info.key).then((set) => {
    if (gone) {
      disposeSet(set);
      return;
    }
    model = set;
    scene.add(set);
    resize();
  });
  function toggle(value: boolean) {
    if (!model) return;
    if (typeof info.key === "number") {
      orbit = !value;
      reset();
      return;
    }
    if (info.key === "ward") {
      special.intensity = value ? 82 : 0;
      sky.intensity = value ? 0.28 : 1.34;
      render();
      return;
    }
    const door = model.getObjectByName("B1-door"),
      grip = model.getObjectByName("handle"),
      crate = model.getObjectByName("crate");
    renderer.shadowMap.needsUpdate = true;
    if (crate) {
      crate.visible = !value;
      render();
      return;
    }
    if (door && grip) {
      door.visible = value;
      cancelAnimationFrame(frame);
      current = 0;
      grip.rotation.z = 0;
      cam.fov = cam.aspect < 0.8 ? 84 : 64;
      cam.updateProjectionMatrix();
      if (value) aim([1.4, 1.41, -3.9]);
      else aim(info.aim);
      const animate = (time: number) => {
        if (!current) current = time;
        const t = Math.min(1, (time - current) / 1300);
        grip.rotation.z = 0.49 * t * t * (3 - 2 * t);
        draw();
        if (t < 1) frame = requestAnimationFrame(animate);
      };
      if (value) frame = requestAnimationFrame(animate);
    }
  }
  return {
    ready,
    focus,
    walk(x: number, y: number, z: number, a: number, p: number) {
      if (
        cam.position.x === x &&
        cam.position.y === y &&
        cam.position.z === z &&
        cam.rotation.y === a &&
        cam.rotation.x === p
      )
        return;
      cam.position.set(x, y, z);
      cam.rotation.set(p, a, 0, "YXZ");
      draw();
    },
    aim,
    reset,
    toggle,
    dispose() {
      gone = true;
      clearTimeout(qualityTimer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      if (model) disposeSet(model);
      sun.dispose();
      special.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
