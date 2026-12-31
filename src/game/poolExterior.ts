import * as T from "three";
import { seeded } from "./liveStageKit";

// Scenic backdrop only. The coordinates do not participate in the town map.
// Three depth bands share one draw call, including steps, penthouses and caps.
export function poolExterior() {
  const rng = seeded(43159);
  const parts: T.Matrix4[] = [];
  const data: number[] = [];
  const tmp = new T.Object3D();
  for (let band = 0; band < 3; band++) {
    const radius = [35, 60, 91][band];
    const count = [13, 25, 39][band];
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.7 * rng()) * Math.PI * 2) / count;
      const r = radius + (rng() - 0.5) * 10;
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      const width = 6 + rng() * 8,
        depth = 6 + rng() * 5;
      const roof =
        (band === 0 ? 2.2 : 5) + Math.pow(rng(), 2) * (band + 1) * 5.6;
      const yaw =
        Math.round((a * 2) / Math.PI) * Math.PI * 0.5 + (rng() - 0.5) * 0.2;
      const seed = rng() * 80;
      const box = (
        dx: number,
        base: number,
        w: number,
        h: number,
        d: number,
        kind: number,
      ) => {
        tmp.position.set(
          x + dx * Math.cos(yaw),
          base + h * 0.5,
          z - dx * Math.sin(yaw),
        );
        tmp.rotation.y = yaw;
        tmp.scale.set(w, h, d);
        tmp.updateMatrix();
        parts.push(tmp.matrix.clone());
        data.push(seed, kind, roof);
      };
      box(0, -16, width, roof + 16, depth, 0);
      box(0, roof, width + 0.25, 0.16, depth + 0.25, 1);
      if (rng() < 0.86)
        box(
          (rng() - 0.5) * width * 0.5,
          roof + 0.15,
          width * (0.19 + 0.3 * rng()),
          0.48 + 1.4 * rng(),
          depth * 0.44,
          1,
        );
      if (rng() < 0.46)
        box(width * 0.39, roof + 0.16, 0.07, 1.3 + 3 * rng(), 0.07, 1);
    }
  }
  const geo = new T.BoxGeometry();
  geo.setAttribute(
    "block",
    new T.InstancedBufferAttribute(new Float32Array(data), 3),
  );
  const mat = new T.ShaderMaterial({
    vertexShader: `
      attribute vec3 block;
      varying vec3 info,world;
      varying vec2 facade;
      void main(){
        world=(instanceMatrix*vec4(position,1.)).xyz;
        info=block;
        info.y+=abs(normal.y);
        info.z=abs(normal.z);
        facade=vec2(uv.x*length(instanceMatrix[abs(normal.z)>.5?0:2].xyz),block.z-world.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 info,world;
      varying vec2 facade;
      float hash(vec2 x){
        vec3 q=fract(x.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        float dist=distance(cameraPosition,world);
        vec2 grid=facade/vec2(1.31+fract(info.x)*.98,2.68);
        vec2 id=floor(grid)+info.x;
        vec2 q=fract(grid);
        vec2 e=max(fwidth(grid)*.68,vec2(.025));
        vec2 frame=abs(q-.5)-vec2(.255,.22);
        vec2 edge=1.-smoothstep(-e,e,frame);
        float glass=edge.x*edge.y;
        float light=hash(id);
        vec3 wall=vec3(.043,.09,.154)*(.61+.48*info.z+.19*fract(info.x));
        vec3 color=wall*.72;
        if(info.y<.5){
          float slat=smoothstep(.009,.047,abs(q.y-.08));
          color=wall*(.67+.33*slat)*(.82+.18*hash(id*.19));
          color=mix(color,vec3(.023,.052,.094),glass*.8);
          float curtain=smoothstep(.19,.26,q.y-.26*hash(id+4.));
          vec3 bulb=mix(vec3(.51,.73,.88),vec3(1.,.69,.39),step(.39,hash(id+7.)));
          color+=bulb*(.7*glass*curtain+.23*exp(-9.*length(max(frame,vec2(0.)))))*
            smoothstep(.61,.97,light);
        }
        float haze=smoothstep(21.,111.,dist);
        color=mix(color,vec3(.39,.47,.61),.052+.58*haze);
        gl_FragColor=vec4(color,1.);
      }`,
    toneMapped: false,
  });
  const city = new T.InstancedMesh(geo, mat, parts.length);
  parts.forEach((m, i) => city.setMatrixAt(i, m));
  city.name = "L09 • exterior";
  return city;
}
