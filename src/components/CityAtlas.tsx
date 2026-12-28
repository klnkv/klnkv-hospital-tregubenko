import { useEffect, useState } from "react";
import { BRAMA_VIEWS } from "../game/bramaViews";
import { brama } from "../game/cityIndex";
import { publicUrl } from "../game/constants";
import { BramaViewer, bramaFrame } from "./BramaViewer";
import { BramaSection } from "./BramaSection";
import CityDirectory from "./CityDirectory";
import "./cityAtlas.css";

const modes = [
  ["city", "Карта"],
  ["section", "Разрез"],
  ["brama", "Зал 3D"],
] as const;
const notes = [
  "Ряды бетонных пилонов разделяют центральный зал и тёмные боковые проёмы.",
  "Камера у самого пола. Свет ламп дробится в лужах на неровном бетоне.",
  "Матовый плафон под металлическим колпаком, кронштейн и ржавые петли на пилоне.",
  "Сегменты свода, продольные рёбра и стыки металлических тюбингов.",
];
function readPage() {
  const p = new URLSearchParams(location.search);
  const mode = modes.find(([m]) => m === p.get("atlas"))?.[0] ?? "city";
  const view = Number(p.get("view")) - 1;
  return { mode, view: BRAMA_VIEWS[view] ? view : 0 };
}
export default function CityAtlas() {
  const [{ mode, view }, update] = useState(readPage);
  const city = mode === "city",
    section = mode === "section";
  const viewLink = (m: string, i = view) =>
    "?atlas=" + m + (m === "city" ? "" : "&view=" + (i + 1));
  const move = (m: typeof mode, i: number) => {
    if (m === mode) history.replaceState(null, "", viewLink(m, i));
    else history.pushState(null, "", viewLink(m, i));
    update({ mode: m, view: i });
  };
  useEffect(() => {
    const pop = () => update(readPage());
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    document.title =
      (city ? "Черноводдя" : brama.name + (section ? " · Разрез" : " · 3D")) +
      " | Last Resort";
  }, [mode]);
  return (
    <main className="ca">
      <header className="ca-bar">
        <div>
          <small>
            LAST RESORT　/　{city ? "АТЛАС ГОРОДА" : "ПОДЗЕМНЫЙ СЛОЙ"}
          </small>
          <h1>{city ? "Черноводдя" : brama.name}</h1>
        </div>
        <nav>
          {modes.map(([m, name]) => (
            <a
              href={viewLink(m)}
              key={m}
              aria-current={m === mode ? "page" : undefined}
              onClick={(e) => {
                if (
                  m !== "city" &&
                  !city &&
                  !e.ctrlKey &&
                  !e.metaKey &&
                  !e.shiftKey
                ) {
                  e.preventDefault();
                  move(m, view);
                }
              }}
            >
              {name}
            </a>
          ))}
        </nav>
        <a
          className="ca-export"
          href={publicUrl("maps/" + (city ? "atlas" : "brama") + ".svg")}
          target="_blank"
          rel="noreferrer"
        >
          {city ? "Карта" : "Разрез"} SVG →
        </a>
      </header>
      {city ? (
        <CityDirectory />
      ) : (
        <div className="ba-content">
          <div className="ba-media">
            {section ? (
              <div className="ba-drawing">
                <BramaSection view={view} onSelect={(i) => move("brama", i)} />
              </div>
            ) : (
              <BramaViewer view={view} />
            )}
          </div>
          <div className="ba-index">
            <div className="ba-label">
              <small>ПРОБА　/　04 РАКУРСА</small>
              <a href={bramaFrame(view)} target="_blank" rel="noreferrer">
                Кадр 4K　→
              </a>
            </div>
            <div className="ba-cams">
              {BRAMA_VIEWS.map((v, i) => (
                <button
                  key={v.name}
                  aria-pressed={view === i}
                  onClick={() => move("brama", i)}
                >
                  <img src={bramaFrame(i)} alt="" draggable={false} />
                  <span>
                    <b>0{i + 1}</b>
                    {v.name}
                  </span>
                </button>
              ))}
            </div>
            <div className="ba-copy">
              <h2>{section ? "Разрез зала" : BRAMA_VIEWS[view].name}</h2>
              <p>
                {section
                  ? "Выбери метку на чертеже, чтобы увидеть деталь изнутри."
                  : notes[view]}
              </p>
            </div>
            <div className="ba-credit">
              <p>Пробная декорация по шести кадрам. Масштаб условный.</p>
              <a
                href={
                  "?atlas=city" + (brama.hostId ? "&site=" + brama.hostId : "")
                }
              >
                {brama.placement} →
              </a>
            </div>
          </div>
        </div>
      )}
      <footer>
        <span>
          {city ? "31 объект　/　35 отметок" : "Черноводдя　/　Львівська брама"}
        </span>
        <a href="?map=L09">Boiler Room Live　→</a>
      </footer>
    </main>
  );
}
