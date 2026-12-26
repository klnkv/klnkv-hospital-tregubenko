import { useEffect, useRef, useState } from "react";
import { cityScenes, hasCityScene } from "@/game/city/registry";
export function CityScene({id,onBack}:{id:number;onBack:()=>void}) {
 const canvas=useRef<HTMLCanvasElement>(null);
 const handle=useRef<ReturnType<typeof import("@/game/city/district03").mountDistrict03>|null>(null);
 const [error,setError]=useState<string|null>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{let cancelled=false;setReady(false);setError(null);
 if(!hasCityScene(id)){setError("Локация недоступна");return;}
 void cityScenes[id]().then(m=>{if(cancelled||!canvas.current)return;handle.current=m.mountDistrict03(canvas.current);setReady(true);}).catch(e=>{if(!cancelled)setError(String(e));});
 return()=>{cancelled=true;handle.current?.dispose();handle.current=null;};
 },[id]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.code==="Escape"||e.code==="KeyG")onBack();};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);},[onBack]);
 return <section className="pointer-events-auto absolute inset-0 z-40 bg-bg">
 <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-none"/>
 <button className="absolute left-3 top-4 z-10 rounded bg-fg px-4 py-3 text-accent-fg" onClick={onBack}>← Атлас</button>
 <div className="absolute right-3 top-4 bg-bg/80 p-2">03 · Жилой квартал</div>
 {!ready&&<div className="absolute inset-0 pointer-events-none grid place-items-center">{error??"Загрузка…"}</div>}
 <div className="absolute bottom-5 left-4 flex gap-2 touch-none">{[["KeyW","↑"],["KeyA","←"],["KeyS","↓"],["KeyD","→"]].map(([key,label])=><button key={key} className="h-12 w-12 rounded bg-bg/80" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);handle.current?.move(key,true);}} onPointerUp={()=>handle.current?.move(key,false)} onPointerCancel={()=>handle.current?.move(key,false)} onLostPointerCapture={()=>handle.current?.move(key,false)}>{label}</button>)}</div>
 </section>;
}
