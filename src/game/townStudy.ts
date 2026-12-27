import { ids, titles, townMap, type SiteId } from "./townStudyMap";
import { locById } from "./town";
import { buildTownSet } from "./townSets";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function mountTownStudy(root: HTMLElement, url?: string) {
  document.title = "LAST RESORT TOWN · Декорации";
  root.innerHTML = `<style>
 *{box-sizing:border-box}
 body{margin:0;background:#090a0b;color:#eee;font:16px Arial,sans-serif}
 #study{max-width:1560px;margin:auto}
 #study [hidden]{display:none!important}
 #study button{background:#181a1d;border:1px solid #454749;border-radius:6px;min-height:46px;padding:11px 16px;text-align:left;color:#eee;font:600 16px Arial,sans-serif;cursor:pointer}
 #study button:hover,#study button:focus-visible{color:#ffca63;border-color:#ffca63}
 #study svg{display:block;width:100%}
 #atlas [data-id]{cursor:pointer;outline:none}
 #atlas [data-id]:is(:hover,:focus-visible) .tag{fill:#513e22}
 #atlas [data-id]:is(:hover,:focus-visible) .pin{fill:white}
 #study nav{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:0 15px 20px}
 #study nav button{flex:1 1 auto}
 #study b{color:#ffca63;margin-right:10px}
 #study .note{color:#b7b9bb;font-size:15px;line-height:1.5;margin:14px 16px;text-align:center}
 #study #viewer{height:100vh;height:100dvh;display:flex;flex-direction:column}
 #study header,#study footer{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 16px}
 #study header{border-bottom:1px solid #28292c;padding-top:max(12px,env(safe-area-inset-top))}
 #study header h1{font-size:clamp(18px,2.1vw,29px);margin:0}
 #study small{display:block;text-transform:uppercase;color:#c5c4be;font-size:11px;font-weight:400;letter-spacing:2px;margin-bottom:5px}
 #study #stage{position:relative;flex:1;min-height:0;background:radial-gradient(ellipse at 50% 50%,#323437,#151618 63%,#090a0b)}
 #study canvas{display:block;position:absolute;inset:0;width:100%;height:100%;touch-action:none}
 #study footer{padding-bottom:max(17px,env(safe-area-inset-bottom))}
 #study footer span{font-size:14px;line-height:1.45;color:#b0b1b2;text-align:center}
 #study footer button{font-size:23px}
 @media(max-width:640px){#study nav{display:grid;grid-template-columns:1fr;width:100%}#study header button{padding:9px}#study #mapbox{overflow:auto}#study .note{font-size:14px}#study header{gap:6px}#study header h1{font-size:17px}#study footer{gap:5px}#study footer span{font-size:12px}#study small{letter-spacing:1px}}
 </style>
 <main id="study">
 <section id="overview"><div id="mapbox">${townMap(url)}</div>
 <p class="note">Выберите объект, чтобы осмотреть макет в 3D</p>
 <nav>${ids.map((id) => `<button data-id="${id}"><b>${String(id).padStart(2, "0")}</b>${titles[id]}</button>`).join("")}</nav>
 <p class="note" id="error" role="status"></p></section>
 <section id="viewer" hidden><header><button id="back">← Карта</button><h1 id="name"></h1><button id="reset">Сброс</button></header>
 <div id="stage"></div>
 <footer><button aria-label="Предыдущая декорация" id="prev">←</button><span>Потяните для поворота<br>Сведите или разведите пальцы для масштаба</span><button aria-label="Следующая декорация" id="next">→</button></footer></section></main>`;
  const q = (s: string) => root.querySelector<HTMLElement>("#" + s)!;
  const stage = q("stage"),
    viewer = q("viewer"),
    overview = q("overview");
  let current: SiteId = 3,
    renderer: T.WebGLRenderer | undefined,
    controls: OrbitControls,
    model: T.Group | undefined;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.04, 800);
  scene.add(new T.HemisphereLight(0xffffff, 0x868686, 1.54));
  const sun = new T.DirectionalLight(0xffffff, 2.52);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  scene.add(sun, sun.target);
  const rim = new T.DirectionalLight(0xffffff, 0.88);
  rim.position.set(-3, 5, -5);
  scene.add(rim);
  const draw = () => {
    if (!viewer.hidden && renderer) renderer.render(scene, camera);
  };
  let radius = 5;
  const center = new T.Vector3();
  function fit() {
    if (!renderer || viewer.hidden) return;
    const w = Math.max(1, stage.clientWidth),
      h = Math.max(1, stage.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const distance =
      radius /
      Math.sin(
        Math.atan(
          Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect),
        ),
      );
    controls.target.copy(center);
    camera.position
      .copy(center)
      .addScaledVector(
        new T.Vector3(
          0.56,
          current === 6 || current === 5 ? 0.88 : 0.54,
          1,
        ).normalize(),
        distance * (camera.aspect < 0.82 ? 1.07 : 0.93),
      );
    controls.minDistance = radius * 0.18;
    controls.maxDistance = distance * 2;
    controls.update();
    draw();
  }
  function open(id: SiteId) {
    if (!renderer) {
      try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        q("error").textContent =
          "Для просмотра в 3D откройте карту в браузере с WebGL 2.";
        return;
      }
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      stage.appendChild(renderer.domElement);
      controls = new OrbitControls(camera, renderer.domElement);
      controls.maxPolarAngle = Math.PI * 0.498;
      controls.addEventListener("change", draw);
    }
    if (model) {
      scene.remove(model);
      model.traverse((obj) => {
        if (obj instanceof T.InstancedMesh) {
          obj.geometry.dispose();
          obj.material.dispose();
          obj.dispose();
        }
      });
    }
    current = id;
    overview.hidden = true;
    viewer.hidden = false;
    q("name").innerHTML =
      `<small>${locById(id)!.district === "west" ? "Западный район" : id === 6 ? "Восточный район" : "Старый город"} · Эскиз</small><b>${String(id).padStart(2, "0")}</b>${titles[id]}`;
    model = buildTownSet(id);
    scene.add(model);
    const bounds = new T.Box3().setFromObject(model);
    bounds.getCenter(center);
    radius = bounds.getBoundingSphere(new T.Sphere()).radius;
    sun.position.set(-1.2, 2.7, 1.7).multiplyScalar(radius).add(center);
    sun.target.position.copy(center);
    const c = sun.shadow.camera;
    c.left = c.bottom = -radius;
    c.top = c.right = radius;
    c.near = 0.1;
    c.far = radius * 6;
    c.updateProjectionMatrix();
    sun.shadow.bias = -0.00018;
    sun.shadow.normalBias = radius * 0.00065;
    window.scrollTo(0, 0);
    fit();
  }
  function close() {
    viewer.hidden = true;
    overview.hidden = false;
    window.scrollTo(0, 0);
  }
  function move(delta: number) {
    open(ids[(ids.indexOf(current) + delta + ids.length) % ids.length]);
  }
  root.querySelectorAll<HTMLElement>("[data-id]").forEach((el) => {
    const show = () => open(Number(el.dataset.id) as SiteId);
    el.addEventListener("click", show);
    if (el.tagName === "g")
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          show();
        }
      });
  });
  q("back").onclick = close;
  q("reset").onclick = fit;
  q("prev").onclick = () => move(-1);
  q("next").onclick = () => move(1);
  window.addEventListener("resize", fit);
  window.addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
  });
}
