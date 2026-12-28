import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { loadStudio, studioRenderer, type Studio } from "../game/studio";
import { BRAMA_VIEWS } from "../game/bramaViews";
import { disposeSet } from "../game/setKit";
import { publicUrl } from "../game/constants";

export const bramaFrame = (i: number) =>
  publicUrl("sets/brama/frame" + i + ".webp");
type Mode = "wait" | "model" | "poster";

export function BramaViewer({
  view,
  studio,
}: {
  view: number;
  studio?: Studio;
}) {
  const views = studio?.shots ?? BRAMA_VIEWS;
  const stage = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("wait");
  const actions = useRef({ aim: (_i: number) => {}, zoom: (_n: number) => {} });
  const requested = useRef(view);
  requested.current = view;
  useEffect(() => {
    actions.current.aim(view);
  }, [view]);
  useEffect(() => {
    const el = stage.current!;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", {
      antialias: true,
      alpha: false,
    });
    if (!context) {
      setMode("poster");
      return;
    }
    let gone = false,
      dirty = 0,
      ready = false;
    let renderer: T.WebGLRenderer | undefined;
    let root: T.Group | undefined;
    let scene = new T.Scene();
    let release: (() => void) | undefined;
    scene.background = new T.Color(0x08080d);
    const camera = new T.PerspectiveCamera(
      72,
      1,
      studio ? 0.018 : 0.01,
      studio ? 300 : 100,
    );
    camera.rotation.order = "YXZ";
    function lost() {
      if (!gone) {
        setMode("poster");
        ready = false;
      }
    }
    function draw() {
      if (!renderer || !ready || gone || dirty) return;
      dirty = requestAnimationFrame(() => {
        dirty = 0;
        if (!gone && ready && renderer) {
          try {
            renderer.render(scene, camera);
            if (ready && !renderer.getContext().isContextLost())
              setMode("model");
            else lost();
          } catch {
            lost();
          }
        }
      });
    }
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h || !renderer) return;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio || 1, 2.5, Math.sqrt(4800000 / (w * h))),
      );
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    };
    const aim = (i: number) => {
      const cam = views[i];
      camera.position.set(...cam.eye);
      camera.lookAt(...cam.target);
      camera.fov = cam.fov;
      camera.updateProjectionMatrix();
      draw();
    };
    const zoom = (delta: number) => {
      camera.fov = T.MathUtils.clamp(camera.fov + delta, 20, 100);
      camera.updateProjectionMatrix();
      draw();
    };
    const pointers = new Map<number, [number, number]>();
    const distance = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    };
    const start = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
    };
    const end = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const from = pointers.get(e.pointerId);
      if (!from) return;
      const d = pointers.size === 2 ? distance() : 0;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (d > 0) {
        zoom((d - distance()) * 0.15);
        return;
      }
      const k = T.MathUtils.degToRad(camera.fov) / Math.max(1, el.clientHeight);
      camera.rotation.y += (e.clientX - from[0]) * k;
      camera.rotation.x = T.MathUtils.clamp(
        camera.rotation.x + (e.clientY - from[1]) * k,
        -1.53,
        1.53,
      );
      draw();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(e.deltaY * 0.043);
    };
    const observer = new ResizeObserver(resize);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("dblclick", () => aim(requested.current));
    canvas.setAttribute(
      "aria-label",
      "3D-сцена. Поворачивайте пальцем или мышью.",
    );
    async function launch() {
      if (studio) {
        const value = await loadStudio(studio);
        if (gone) {
          value.dispose();
          return;
        }
        release = value.dispose;
        scene = value.scene;
        renderer = studioRenderer(canvas);
        if (studio.mono) canvas.style.filter = "grayscale(1)";
      } else {
        const { buildBrama } = await import("../game/bramaModel");
        if (gone) return;
        renderer = new T.WebGLRenderer({
          canvas,
          context: context!,
          antialias: true,
        });
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1;
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.debug.onShaderError = lost;
        root = buildBrama();
        scene.add(root);
      }
      renderer.debug.onShaderError = lost;
      el.appendChild(canvas);
      actions.current = { aim, zoom };
      ready = true;
      observer.observe(el);
      resize();
      aim(requested.current);
    }
    launch().catch(lost);
    return () => {
      gone = true;
      cancelAnimationFrame(dirty);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.remove();
      release?.();
      if (root) disposeSet(root);
      renderer?.dispose();
      renderer?.forceContextLoss();
    };
  }, [studio]);
  return (
    <div className="ba-stage" data-mode={mode}>
      {mode !== "model" && (
        <img
          className="ba-poster"
          alt={(studio?.title ?? "Львівська брама") + " · " + views[view].name}
          src={
            studio
              ? publicUrl("studio/" + studio.id + "-" + (view + 1) + ".webp")
              : bramaFrame(view)
          }
        />
      )}
      <div ref={stage} className="ba-canvas" hidden={mode === "poster"} />
      <div className="ba-chip" role="status">
        {mode === "model"
          ? "3D　/　Обзор пальцем или мышью"
          : mode === "poster"
            ? "Кадр 4K　/　WebGL недоступен"
            : "Загружаю 3D…"}
      </div>
      {mode === "model" && (
        <div className="ca-tools">
          <button
            onClick={() => actions.current.zoom(-8)}
            aria-label="Приблизить"
          >
            ＋
          </button>
          <button onClick={() => actions.current.zoom(8)} aria-label="Отдалить">
            −
          </button>
          <button onClick={() => actions.current.aim(view)}>Сброс</button>
        </div>
      )}
    </div>
  );
}
