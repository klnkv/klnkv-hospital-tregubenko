import { useEffect, useState } from "react";
import { studioIndex, studioFor } from "../game/studio";
import pins from "../game/studioPins.json";
import { publicUrl } from "../game/constants";
import { BramaViewer, bramaFrame } from "./BramaViewer";
import "./cityAtlas.css";
import "./studioAtlas.css";
const categories = Array.from(new Set(studioIndex.map((s) => s.category)));
const list = categories.flatMap((c) =>
  studioIndex.filter((s) => s.category === c),
);
function read() {
  const p = new URLSearchParams(location.search);
  const id = list.find((s) => s.id === p.get("scene"))?.id ?? "L09";
  const i = Number(p.get("view")) - 1;
  return { id, view: [0, 1, 2].includes(i) ? i : -1 };
}
export default function StudioAtlas() {
  const [{ id, view }, set] = useState(read);
  useEffect(() => {
    const back = () => set(read());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const n = list.findIndex((s) => s.id === id),
    s = list[n],
    studio = studioFor(id);
  const go = (scene: string, i = -1) => {
    history.pushState(
      null,
      "",
      "?atlas=studio&scene=" + scene + (i >= 0 ? "&view=" + (i + 1) : ""),
    );
    set({ id: scene, view: i });
  };
  const step = (d: number) =>
    go(list[(n + list.length + d) % list.length].id, view);
  const frame = (i: number) =>
    studio
      ? publicUrl("studio/" + id + "-" + (i + 1) + ".webp")
      : bramaFrame(i);
  const svg = publicUrl("studio/" + id + ".svg");
  const map = studio
    ? "?atlas=city&" +
      (studio.room ? "room=" + studio.room : "site=" + studio.town)
    : "?atlas=section";
  return (
    <main className="lr-st">
      <header>
        <strong>
          LAST RESORT <small> / {id}</small>
        </strong>
        <nav>
          <a href={map}>{studio ? "Карта" : "Станция · 4 точки"}</a>
          <button aria-pressed={view < 0} onClick={() => go(id)}>
            Разрез
          </button>
          <button
            aria-pressed={view >= 0}
            onClick={() => go(id, Math.max(0, view))}
          >
            3D
          </button>
          <a href={svg} target="_blank" rel="noreferrer">
            SVG
          </a>
        </nav>
      </header>
      <section className="st-display">
        {view < 0 ? (
          <div className="st-sheet">
            <img src={svg} alt={"Разрез · " + s.title} />
            {pins[id as keyof typeof pins].map(([x, y], i) => (
              <button
                key={i}
                className="st-pin"
                style={{ left: x / 11 + "%", top: y / 7.8 + "%" }}
                aria-label={s.shots[i].name}
                onClick={() => go(id, i)}
              />
            ))}
            {s.shots.map((shot, i) => (
              <button
                key={i}
                tabIndex={-1}
                aria-label={"Камера " + shot.name}
                className="st-hit"
                style={{ left: (35 + 350 * i) / 11 + "%" }}
                onClick={() => go(id, i)}
              />
            ))}
          </div>
        ) : (
          <BramaViewer key={id} studio={studio} view={view} />
        )}
      </section>
      <aside>
        <small>
          {s.category}　 /　 СЦЕНА {String(n + 1).padStart(2, "0")} ИЗ{" "}
          {list.length}
        </small>
        <div className="st-switch">
          <button aria-label="Предыдущая сцена" onClick={() => step(-1)}>
            ‹
          </button>
          <select
            aria-label="Сцена"
            value={id}
            onChange={(e) => go(e.target.value, view)}
          >
            {categories.map((c) => (
              <optgroup key={c} label={c}>
                {list
                  .filter((t) => t.category === c)
                  .map((t) => (
                    <option value={t.id} key={t.id}>
                      {t.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <button aria-label="Следующая сцена" onClick={() => step(1)}>
            ›
          </button>
        </div>
        <h1>{s.title}</h1>
        {s.shots.map((shot, i) => (
          <div key={i} className="st-shot">
            <button onClick={() => go(id, i)} aria-pressed={view === i}>
              <img src={frame(i)} alt="" />
              <span>
                <small>
                  0{i + 1}　/　{shot.fov}°
                </small>
                {shot.name}
              </span>
            </button>
            <a
              target="_blank"
              rel="noreferrer"
              href={frame(i)}
              aria-label={"4K · " + shot.name}
            >
              4K
            </a>
          </div>
        ))}
        <p>
          Нажмите номер, чтобы посмотреть сцену с этой точки. Сектор показывает
          направление камеры.
        </p>
      </aside>
    </main>
  );
}
