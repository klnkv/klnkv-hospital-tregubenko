import * as THREE from 'three';
export function mountDistrict03(canvas: HTMLCanvasElement) {
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x8b9294);scene.fog=new THREE.Fog(0x8b9294,45,110);
 const camera=new THREE.PerspectiveCamera(65,1,.1,120);camera.rotation.order='YXZ';camera.position.set(0,1.7,24);
 scene.add(new THREE.HemisphereLight(0xd5dce0,0x666052,2));
 const textures:THREE.Texture[]=[];const mats:THREE.Material[]=[];const geos:THREE.BufferGeometry[]=[];
 function mat(color:number,repeat:number){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;ctx.fillStyle='#bcbcbc';ctx.fillRect(0,0,128,128);for(let i=0;i<4096;i++){ctx.fillStyle=i%2?'#ffffff22':'#00000022';ctx.fillRect((i*73)%128,(i*37+Math.floor(i/128)*13)%128,2,2);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);textures.push(t);const m=new THREE.MeshStandardMaterial({color,map:t,roughness:.9});mats.push(m);return m;}
 const panel=mat(0x9b978c,3),asphalt=mat(0x4e4f4d,12),grass=mat(0x576041,8),glass=mat(0x394447,1),door=mat(0x5d635e,1);
 const obstacles:THREE.Box3[]=[];
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material,solid=false){const g=new THREE.BoxGeometry(w,h,d);geos.push(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);scene.add(o);if(solid)obstacles.push(new THREE.Box3().setFromObject(o).expandByScalar(.35));}
 box(0,-.15,0,70,.3,70,asphalt);box(0,.01,0,22,.04,30,grass);
 function block(x:number,z:number,w:number,d:number){box(x,7.5,z,w,15,d,panel,true);for(let f=0;f<5;f++)for(let i=1;i<Math.floor(w/3);i++)for(const side of [-1,1])box(x-w/2+i*3,2+f*2.8,z+side*(d/2+.03),1.5,1.4,.06,glass);box(x,1.1,z+d/2+.06,1.4,2.2,.12,door);}
 block(0,-23,42,8);block(-22,0,9,30);block(22,0,9,30);
 let yaw=0,pitch=0,raf=0,last=0,drag=false,px=0,py=0;const keys=new Set<string>();
 const down=(e:KeyboardEvent)=>{keys.add(e.code);},up=(e:KeyboardEvent)=>{keys.delete(e.code);},blur=()=>keys.clear();
 const start=(e:PointerEvent)=>{drag=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId);},end=()=>{drag=false;};
 const move=(e:PointerEvent)=>{if(drag){yaw-=(e.clientX-px)*.004;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-py)*.004,-1.4,1.4);px=e.clientX;py=e.clientY;}};
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('pointermove',move);
 let width=0,height=0;
 function step(now:number){const dt=Math.min((now-(last||now))/1000,.05);last=now;const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h&&(w!==width||h!==height)){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}camera.rotation.set(pitch,yaw,0);const v=new THREE.Vector3(Number(keys.has('KeyD'))-Number(keys.has('KeyA')),0,Number(keys.has('KeyS'))-Number(keys.has('KeyW')));if(v.lengthSq()){v.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw).multiplyScalar(dt*3);const p=camera.position.clone().add(v);p.x=THREE.MathUtils.clamp(p.x,-33,33);p.z=THREE.MathUtils.clamp(p.z,-33,33);if(!obstacles.some(b=>b.containsPoint(p)))camera.position.copy(p);}renderer.render(scene,camera);raf=requestAnimationFrame(step);}
 raf=requestAnimationFrame(step);
 return {move:(key:string,active:boolean)=>{if(active)keys.add(key);else keys.delete(key);},dispose(){cancelAnimationFrame(raf);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);canvas.removeEventListener('pointerdown',start);canvas.removeEventListener('pointerup',end);canvas.removeEventListener('pointercancel',end);canvas.removeEventListener('pointermove',move);geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss();}};
}
