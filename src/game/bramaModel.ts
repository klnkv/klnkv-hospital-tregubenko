import * as T from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

// A self-contained scenic fragment. The units, arches and bays are local to this model.
type P = [number, number, number];
const pi = Math.PI;
function aggregate() {
  let state = 40221;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const n = 512,
    cells = new Uint8Array(4 * n * n);
  const layer = new Float32Array(n * n);
  for (let k = 0; k < 8; k++) {
    const size = 4 << k,
      mask = size - 1,
      a = Float32Array.from({ length: size * size }, () => random() - 0.5);
    const index = (x: number, y: number) => a[(x & mask) + size * (y & mask)];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * size) / n,
          v = (y * size) / n,
          i = Math.floor(u),
          j = Math.floor(v),
          t = u - i,
          s = v - j;
        const lo = index(i, j) * (1 - t) + index(i + 1, j) * t,
          hi = index(i, j + 1) * (1 - t) + index(i + 1, j + 1) * t;
        layer[y * n + x] +=
          (lo * (1 - s) + hi * s) * (0.44 * Math.pow(0.81, k));
      }
  }
  const b = (v: number) => Math.min(255, Math.max(0, 128 + v * 255));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      cells[4 * i] = b(layer[i]);
      cells[4 * i + 1] = b((layer[i] - layer[y * n + ((x + 1) % n)]) * 3);
      cells[4 * i + 2] = b((layer[i] - layer[((y + 1) % n) * n + x]) * 3);
      cells[4 * i + 3] = random() * 255;
    }
  const t = new T.DataTexture(cells, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
const vertex = `
 varying vec3 w,wn,base;
 varying vec2 st;
 void main(){
  mat4 m=modelMatrix*instanceMatrix;
  vec4 p=m*vec4(position,1.);
  w=p.xyz; wn=normalize(mat3(m)*normal); st=uv; base=instanceColor;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`;
const common = `
uniform sampler2D grain;
varying vec3 w;
float sq(float x){return x*x;}
float planeNoise(vec2 uv){return texture2D(grain,uv).r;}
vec3 evening(vec3 p){
 float cool=.32+.88*exp(-sq((p.z-6.)*.135))+.58*exp(-sq((p.z+12.)*.20));
 vec3 sky=vec3(.15,.182,.32)*cool;
 sky+=vec3(.29,.42,.68)*exp(-sq((p.z+20.)*.236)-sq((p.x+3.)*.32));
 float edge=1.-smoothstep(3.9,5.4,abs(p.x));
 return sky*(.22+.78*edge)*(.48+.75*smoothstep(1.,7.,p.y));
}
vec3 incidence(vec3 n,vec3 V,vec3 d,float power,float wet){
 float r2=dot(d,d);
 vec3 dir=normalize(d);
 float diffuse=max(.03,dot(dir,n));
 float spec=pow(max(0.,dot(n,normalize(dir+V))),mix(22.,95.,wet));
 return vec3(1.,.60,.345)*power/(r2+.085)*(diffuse+spec*(.22+wet*2.));
}
vec3 lit(vec3 p,vec3 n,vec3 V,float wet) {
 float q=clamp(floor(p.z/6.)*6.,-36.,6.);
 vec3 light=evening(p);
 for(int side=-1;side<=1;side+=2) {
   vec3 d=vec3(4.08*float(side),2.12,q)-p;
   light+=incidence(n,V,d,1.55,wet);
   d.z+=6.;
   light+=incidence(n,V,d,1.55,wet);
 }
 float stop=smoothstep(34.65,35.75,-p.z);
 light+=vec3(2.6,.95,.26)*stop*exp(-sq(p.x*.39)-sq((p.y-3.8)*.405));
 return light;
}
vec3 smoke(vec3 col, vec3 p){
 float d=length(cameraPosition-p);
 float k=1.-exp(-.00098*d*d);
 vec3 fogCol=mix(vec3(.083,.094,.16),vec3(.022,.024,.037),smoothstep(6.,47.,d));
 return mix(col,fogCol,k*.78);
}`;
const fragment =
  common +
  `
 varying vec3 wn,base;
 varying vec2 st;
 void main(){
  vec3 N=normalize(wn);
  vec3 V=normalize(cameraPosition-w);
  vec2 uv=abs(N.z)>.75?w.xy:vec2(w.z,abs(N.y)>.89?w.x:w.y);
  vec4 fine=texture2D(grain,uv*1.64);
  vec4 rock=texture2D(grain,uv*.343);
  float streaks=planeNoise(uv*vec2(1.05,.072)+.19);
  float stain=smoothstep(.48,.85,streaks*.65+rock.x*.35);
  float rusting=planeNoise(uv*.056+rock.g*.018);
  stain+=.55*smoothstep(.54,.78,rusting*.77+streaks*.23);
  float weather=clamp(.4+rock.x*.83+fine.x*.37+(fine.w-.5)*.62-stain*.41,.2,1.8);
  vec3 paint=base*weather;
  paint=mix(paint,vec3(.093,.047,.022),min(.75,stain*.57));
  vec3 bump=vec3(fine.yz-.5,rock.g-.5)*.49+vec3(rock.b-.5,rock.g-.5,fine.g-.5)*.36;
  vec3 n=normalize(N+bump);
  float bay=abs(mod(w.z+3.,6.)-3.);
  float back=smoothstep(4.5,5.5,abs(w.x));
  float ao=.45+.55*smoothstep(.02,.52,w.y);
  ao*=1.-.88*back;
  float rad=length(vec2(w.x,w.y-2.8));
  if(w.y>2.8){
    float groove=min(abs(mod(w.z+.6,1.2)-.6),.65);
    float rib=abs(fract(atan(w.y-2.8,w.x)*3.81972+.5)-.5);
    ao*=mix(.26,1.,smoothstep(.085,.43,groove)*smoothstep(.045,.25,rib)+.12);
    ao=mix(ao,1.,1.-smoothstep(4.14,4.44,rad));
  }
  // Contact shadows on the cast ribs, under the lip and around exposed steel.
  if(w.y<2.61&&abs(w.x)>4.18){
    float wall=smoothstep(4.19,4.34,abs(w.x));
    ao*=1.-wall*(.56*exp(-sq((w.y-1.25+(abs(w.x)-4.125)*1.25)*15.))*(1.-smoothstep(.8,1.18,bay))+.36*exp(-sq((bay-.5)*18.)));
    ao*=.52+.48*smoothstep(0.,.21,2.61-w.y);
    ao*=1.-.6*exp(-sq((w.y-2.32)*12.)-sq((bay-.06)*9.));
  }
  vec3 light=lit(w,n,V,min(1.,stain));
  float endMask=1.-.92*smoothstep(34.,36.,-w.z)*smoothstep(5.,30.,length(cameraPosition-w));
  vec3 col=paint*light*ao*endMask;
  col+=paint*vec3(.17,.22,.41)*.75*max(0.,dot(n,normalize(vec3(-.4,-.28,.82))))*exp(-sq((w.z-7.)*.12))*ao;
  if(base.r>1.6){
    col=base*(.35+.65*pow(abs(dot(N,V)),.52));
  }
  gl_FragColor=vec4(smoke(col,w),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
const floorShader = {
  name: "BramaWetConcrete",
  uniforms: {
    color: { value: null },
    textureMatrix: { value: null },
    grain: { value: null },
    tDiffuse: { value: null },
    hasMirror: { value: 1 },
  },
  vertexShader: `
 uniform mat4 textureMatrix;
 varying vec3 w; varying vec4 projected;
 void main(){
  vec4 p=vec4(position,1.); w=(modelMatrix*p).xyz;
  projected=textureMatrix*p;gl_Position=projectionMatrix*viewMatrix*modelMatrix*p;
 }`,
  fragmentShader:
    common +
    `
 uniform sampler2D tDiffuse;
 uniform float hasMirror;
 varying vec4 projected;
 void main(){
   vec2 p=w.xz;
   vec4 a=texture2D(grain,p*.174);
   vec4 b=texture2D(grain,p*.74);
   vec4 c=texture2D(grain,p*3.9);
   vec3 V=normalize(cameraPosition-w);
   float seed=.8*a.x+.23*b.x+.075*c.x;
   seed+=.21*exp(-sq((abs(p.x)-2.42)*.94)-sq((p.y-4.)*.71));
   float wet=smoothstep(.54,.63,seed);
   float grit=.48+c.a*.58+c.r*.26;
   vec2 noise=(c.gb-.5)*.35+(b.gb-.5)*.54+(a.gb-.5)*.58;
   vec3 normal=normalize(vec3(noise.x,1.,noise.y)*vec3(1.-wet*.85,1.,1.-wet*.85));
   float lambert=.135*grit*(.4+.76*a.r+.26*b.r)*(1.-.54*wet);
   float rain=smoothstep(.35,.72,seed);
   vec3 colour=lit(w,normal,V,rain)*lambert*vec3(1.,.95,.91);
   vec2 offset=noise*mix(.074,.012,wet);
   vec2 uv=projected.xy/projected.w;
   vec3 reflected=texture2D(tDiffuse,uv+offset).rgb;
   reflected+=texture2D(tDiffuse,uv+offset*.62).rgb;
   reflected+=texture2D(tDiffuse,uv-offset*.82).rgb;
   float fresnel=.19+.78*pow(1.-max(0.,V.y),3.);
   colour+=min(reflected*.333,vec3(3.,2.42,1.74))*fresnel*(.073*rain+wet*.77)*hasMirror;
   colour*=.46+.54*smoothstep(.02,.33,4.5-abs(w.x));
   gl_FragColor=vec4(smoke(colour,w),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
};

export function buildBrama(): T.Group {
  const root = new T.Group();
  root.name = "Львівська брама · центральний зал";
  const field = aggregate();
  const mat = new T.ShaderMaterial({
    uniforms: { grain: { value: field } },
    vertexShader: vertex,
    fragmentShader: fragment,
  });
  mat.addEventListener("dispose", () => field.dispose());
  const boxG = new T.BoxGeometry(1, 1, 1),
    tubeG = new T.CylinderGeometry(1, 1, 1, 10),
    sphereG = new T.SphereGeometry(1, 16, 12),
    coneG = new T.CylinderGeometry(0.59, 1, 1, 22);
  const groups = new Map<
    T.BufferGeometry,
    { mx: T.Matrix4; color: T.Color }[]
  >();
  let seed = 49285;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const V = T.Vector3,
    up = new V(0, 1, 0);
  const paint = (
    g: T.BufferGeometry,
    col: number | T.Color,
    xyz: P,
    w: P,
    rot = new T.Quaternion(),
    variance = 0.18,
  ) => {
    if (!groups.has(g)) groups.set(g, []);
    const color = new T.Color(col).multiplyScalar(1 - variance * rng());
    groups.get(g)!.push({
      mx: new T.Matrix4().compose(new V(...xyz), rot, new V(...w)),
      color,
    });
  };
  const box = (
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
  ) =>
    paint(
      boxG,
      col,
      [x, y, z],
      [w, h, d],
      new T.Quaternion().setFromAxisAngle(new V(0, 0, 1), rz),
    );
  const rod = (col: number, r: number, a: P, b: P) => {
    const v = new V(...a),
      t = new V(...b).sub(v),
      d = t.length();
    paint(
      tubeG,
      col,
      v.addScaledVector(t, 0.5).toArray(),
      [r, d, r],
      new T.Quaternion().setFromUnitVectors(up, t.normalize()),
    );
  };
  const wire = (col: number, r: number, pts: P[]) => {
    for (let j = 1; j < pts.length; j++) rod(col, r, pts[j - 1], pts[j]);
  };
  const cement = 0xaca295,
    steel = 0x655953,
    iron = 0x302629,
    rust = 0x864a2d,
    beam = 0x8c8278,
    black = 0x181719;
  const back = 0x423836,
    globe = new T.Color(36, 20, 10);
  const fogLights: P[] = [];
  // Recessed coffers, double seams, rusted splice plates and radial fasteners.
  const bay = pi / 12;
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * bay,
      x = Math.cos(a),
      y = Math.sin(a),
      angle = a - pi / 2;
    function panel(
      r: number,
      z: number,
      width: number,
      height: number,
      depth: number,
      col: number,
      off = 0,
    ) {
      box(
        col,
        x * r + y * off,
        2.8 + y * r - x * off,
        z,
        width,
        height,
        depth,
        angle,
      );
    }
    const len = 2 * 4.44 * Math.tan(bay * 0.5);
    panel(4.57, -12, len + 0.08, 0.09, 48, black);
    for (let j = 0; j < 40; j++) {
      const z = 11.4 - j * 1.2,
        open = i >= 2 && i < 10;
      panel(4.49, z, len - 0.012, 0.1, 1.18, open ? 0x796e62 : cement);
      if (!open) {
        panel(4.438, z + 0.6, len, 0.015, 0.016, iron);
        if (j % 5 === 0) panel(4.42, z + 0.6, len, 0.045, 0.054, steel);
        if (j % 3 === 1) panel(4.43, z, 0.027, 0.018, 1.1, steel, -len * 0.46);
        continue;
      }
      panel(4.321, z + 0.588, len, 0.245, 0.115, beam);
      panel(4.188, z + 0.588, len, 0.027, 0.168, cement);
      panel(4.28, z, len * 0.072, 0.28, 1.19, beam, -len * 0.462);
      panel(4.14, z, len * 0.105, 0.032, 1.15, cement, -len * 0.46);
      panel(4.337, z - 0.503, len - 0.086, 0.198, 0.034, steel);
      panel(4.295, z + 0.463, len - 0.086, 0.156, 0.035, steel);
      for (const s of [-1, 1]) {
        panel(4.235, z + 0.392, 0.092, 0.096, 0.15, iron, s * 0.35);
        panel(4.183, z + 0.39, 0.065, 0.033, 0.07, rust, s * 0.35);
      }
      if (j % 4 === 0) panel(4.245, z, 0.06, 0.075, 1.1, steel, 0.38);
    }
  }
  for (const s of [-1, 1]) {
    // Heavy lintel, side galleries and formwork ties.
    box(black, s * 6.68, 1.64, -12, 0.2, 3.5, 48);
    box(back, s * 5.65, 2.77, -12, 2.23, 0.3, 48);
    box(steel, s * 5.6, -0.08, -12, 2.5, 0.14, 48);
    box(iron, s * 4.54, 2.62, -12, 0.38, 0.08, 48);
    for (let i = 0; i < 8; i++) {
      const z = 9 - 6 * i;
      box(0x857c70, s * 4.555, 2.847, z, 0.41, 0.42, 5.97);
      for (let j = -1; j <= 1; j++)
        box(0x9b948a, s * 4.32, 2.852, z + 1.98 * j, 0.094, 0.37, 1.96);
      box(back, s * 5.39, 1.11, z, 0.21, 0.76, 3.86);
      box(steel, s * 4.98, 0.18, z, 0.75, 0.39, 3.69);
      box(beam, s * 4.98, 0.39, z, 0.77, 0.055, 3.69);
      box(iron, s * 4.6, 0.04, z, 0.25, 0.08, 3.7);
      if (i === 2 || i === 6) {
        for (let j = 0; j < 4; j++)
          box(back, s * 4.89, 1.49, z + (j - 1.5) * 0.89, 0.27, 2.37, 0.878);
        box(steel, s * 4.74, 1.55, z, 0.061, 0.054, 3.6);
      }
      // Cable runs sag between high brackets.
      for (let line = 0; line < 4; line++) {
        const points: P[] = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10;
          points.push([
            s * (4.141 + line * 0.043),
            2.69 - Math.sin(t * pi) * (0.075 + 0.023 * line) + 0.01 * rng(),
            z - 3 + 6 * t,
          ]);
        }
        wire(line === 2 ? 0x59463c : black, line === 2 ? 0.018 : 0.026, points);
      }
      for (let j = -2; j <= 2; j++) {
        box(iron, s * 4.234, 2.492, z + j * 1.2, 0.045, 0.3, 0.024);
        box(steel, s * 4.266, 2.52, z + j * 1.2, 0.35, 0.048, 0.038);
      }
    }
    for (let i = 0; i <= 8; i++) {
      const z = 12 - 6 * i;
      box(beam, s * 5.27, 1.29, z, 1.54, 2.63, 2.37);
      box(steel, s * 4.52, 0.085, z, 0.19, 0.17, 2.38);
      for (const side of [-1, 1]) {
        const axis = z + side * 0.818;
        box(cement, s * 4.39, 1.28, axis, 0.255, 2.55, 0.62);
        box(0xb2a998, s * 4.253, 1.28, axis + side * 0.033, 0.039, 2.55, 0.41);
        box(steel, s * 4.278, 0.16, axis, 0.06, 0.32, 0.68);
        box(steel, s * 4.405, 1.37, z + side * 1.152, 0.185, 2.56, 0.026);
        box(iron, s * 4.483, 1.29, z + side * 0.494, 0.029, 2.58, 0.021);
        for (const h of [0.52, 1.25, 1.86]) {
          wire(rust, 0.015, [
            [s * 4.26, h + 0.061, axis],
            ...Array.from({ length: 10 }, (_, i): P => {
              const theta = (i * pi) / 9;
              return [
                s * (4.133 - 0.063 * Math.sin(theta)),
                h + 0.064 * Math.cos(theta),
                axis,
              ];
            }),
            [s * 4.26, h - 0.072, axis],
          ]);
          rod(
            iron,
            0.028,
            [s * 4.24, h + 0.066, axis],
            [s * 4.23, h + 0.066, axis],
          );
        }
        box(steel, s * 5.25, 1.29, z + side * 1.192, 1.7, 2.56, 0.025);
      }
      for (let j = -1; j <= 1; j++) {
        box(0x999185, s * 4.463, 1.29, z + j * 0.321, 0.11, 2.56, 0.313);
      }
      rod(
        0x755342,
        0.022,
        [s * 4.127, 1.25, z - 0.86],
        [s * 4.13, 1.24, z + 0.88],
      );
      for (let k = 0; k < 51; k++)
        rod(
          0x845f44,
          0.0245,
          [s * 4.13, 1.25, z - 0.84 + k * 0.033],
          [s * 4.13, 1.25, z - 0.832 + k * 0.033],
        );
      for (let k = 0; k < 2; k++)
        wire(k === 1 ? 0x584236 : iron, 0.014, [
          [s * (4.159 + k * 0.04), 2.64, z + 0.26],
          [s * (4.2 + k * 0.054), 2.48, z + 0.2],
          [s * (4.22 + k * 0.05), 2.4, z + 0.08],
          [s * (4.27 + k * 0.06), 2.38, z],
        ]);
      // Enamel fixture and brass conduit. A physical opal diffuser sits inside each halo.
      box(iron, s * 4.327, 2.28, z, 0.16, 0.205, 0.132);
      box(steel, s * 4.242, 2.28, z, 0.012, 0.195, 0.124);
      for (const sign of [-1, 1]) {
        rod(
          iron,
          0.013,
          [s * 4.228, 2.28 + sign * 0.071, z - 0.038],
          [s * 4.248, 2.28 + sign * 0.071, z - 0.038],
        );
        rod(
          iron,
          0.013,
          [s * 4.228, 2.28 + sign * 0.071, z + 0.038],
          [s * 4.248, 2.28 + sign * 0.071, z + 0.038],
        );
      }
      rod(black, 0.028, [s * 4.37, 2.37, z], [s * 4.08, 2.37, z]);
      rod(iron, 0.047, [s * 4.08, 2.24, z], [s * 4.08, 2.37, z]);
      rod(steel, 0.065, [s * 4.25, 2.25, z + 0.12], [s * 4.13, 2.25, z + 0.12]);
      wire(black, 0.012, [
        [s * 4.255, 2.23, z + 0.12],
        [s * 4.19, 2.14, z + 0.186],
        [s * 4.112, 2.134, z + 0.178],
        [s * 4.12, 2.24, z + 0.12],
      ]);
      paint(coneG, 0x44383a, [s * 4.08, 2.25, z], [0.151, 0.083, 0.151]);
      paint(tubeG, 0x514041, [s * 4.08, 2.203, z], [0.15, 0.017, 0.15]);
      // Collar, clamps and fasteners.
      for (let j = 0; j < 7; j++) {
        const t = (j * pi * 2) / 7;
        rod(
          steel,
          0.009,
          [s * 4.08 + 0.137 * Math.cos(t), 2.194, z + 0.137 * Math.sin(t)],
          [s * 4.08 + 0.137 * Math.cos(t), 2.18, z + 0.137 * Math.sin(t)],
        );
      }
      for (let j = 0; j < 4; j++) {
        const y = 2.289 + 0.012 * j;
        rod(
          j % 2 ? 0x795a3a : iron,
          0.055,
          [s * 4.08, y, z],
          [s * 4.08, y + 0.007, z],
        );
      }
      paint(tubeG, globe, [s * 4.08, 2.145, z], [0.094, 0.123, 0.094]);
      paint(sphereG, globe, [s * 4.08, 2.082, z], [0.094, 0.079, 0.094]);
      fogLights.push([s * 4.08, 2.135, z]);
    }
    // Fine dangling pairs secured to the concrete seams.
    for (let side = 0; side < (s === -1 ? 3 : 1); side++) {
      const x = 3.29 + 0.04 * side,
        y = 5.49 - 0.06 * side;
      for (let j = 0; j < 8; j++) {
        const points: P[] = [];
        const sway = 0.08 + 0.18 * rng() + (s === 1 ? 0.03 : 0.17);
        for (let k = 0; k <= 10; k++) {
          const z = 12 - 6 * (j + k * 0.1);
          points.push([
            s * (x - 0.08 * Math.sin((k * pi) / 10)),
            y - sway * Math.sin((k * pi) / 10),
            z,
          ]);
        }
        wire(side === 0 ? 0x553226 : black, side === 0 ? 0.019 : 0.012, points);
        rod(
          steel,
          0.033,
          [s * x, y, 12 - j * 6],
          [s * (x + 0.16), y + 0.22, 12 - j * 6],
        );
      }
    }
    // Upper longitudinal rails at the haunch.
    rod(0x635551, 0.068, [s * 3.72, 4.92, 12], [s * 3.72, 4.92, -36]);
    rod(0x544438, 0.033, [s * 3.66, 5.02, 12], [s * 3.66, 5.02, -36]);
    for (let i = 0; i < 20; i++)
      box(
        0x54463d,
        s * 3.66,
        4.86,
        10.8 - 2.4 * i,
        0.266,
        0.127,
        0.076,
        s * 0.61,
      );
  }
  // Both ends are stops of the model. No transit infrastructure beyond the stage.
  for (const z of [-36, 12]) {
    const dir = z < 0 ? 1 : -1;
    box(0x44342d, 0, 3.66, z - dir * 0.1, 9.1, 7.34, 0.2);
    for (let j = -6; j <= 6; j++)
      box(0x64503b, j * 0.71, 3.66, z + dir * 0.015, 0.702, 7.32, 0.025);
    for (let j = 0; j < 6; j++) {
      const y = 0.65 + j * 1.15;
      for (let k = -6; k < 6; k++) {
        const x = k * 0.71;
        box(
          0x754935,
          x + 0.356,
          y - 0.023 * x * x,
          z + dir * 0.043,
          0.722,
          0.08,
          0.075,
          -0.046 * x,
        );
      }
    }
    for (const s of [-1, 1])
      rod(
        rust,
        0.028,
        [s * 0.255, 0, z + dir * 0.14],
        [s * 0.255, 7.12, z + dir * 0.14],
      );
    for (let j = 1; j <= 19; j++)
      rod(
        steel,
        0.022,
        [-0.255, 0.35 * j, z + dir * 0.14],
        [0.255, 0.35 * j, z + dir * 0.14],
      );
  }
  for (const [g, parts] of groups) {
    const mesh = new T.InstancedMesh(g, mat, parts.length);
    parts.forEach((o, i) => {
      mesh.setMatrixAt(i, o.mx);
      mesh.setColorAt(i, o.color);
    });
    mesh.computeBoundingSphere();
    root.add(mesh);
  }
  const floor = new Reflector(new T.PlaneGeometry(9.5, 48.08), {
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    shader: floorShader,
  });
  floor.rotation.x = -pi * 0.5;
  floor.position.z = -12;
  const wet = floor.material as T.ShaderMaterial;
  wet.uniforms.grain.value = field;
  const reflect = floor.onBeforeRender;
  floor.onBeforeRender = function (...args) {
    if (
      args[0].extensions.has("EXT_color_buffer_float") ||
      args[0].extensions.has("EXT_color_buffer_half_float")
    )
      reflect.apply(floor, args);
    else {
      wet.uniforms.hasMirror.value = 0;
      wet.uniforms.tDiffuse.value = field;
      wet.uniforms.textureMatrix.value = new T.Matrix4();
    }
  };
  root.add(floor);
  const lightMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 st; varying float d;
   void main(){
      vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      st=uv;d=-v.z;
      v.z+=.17;
      v.xy+=position.xy*min(3.1,.76+.24*d);
      gl_Position=projectionMatrix*v;
   }`,
    fragmentShader: `varying vec2 st; varying float d;
   void main(){
      float r=length(st-.5);
      float h=(.20*exp(-r*5.)+.44*exp(-r*16.)+.43*exp(-r*32.))*(1.-smoothstep(.38,.5,r));
      gl_FragColor=vec4(vec3(1.,.682,.425),h*min(1.,10./d));
      #include <colorspace_fragment>
   }`,
  });
  const lamps = new T.InstancedMesh(
    new T.PlaneGeometry(),
    lightMat,
    fogLights.length,
  );
  fogLights.forEach((p, i) =>
    lamps.setMatrixAt(i, new T.Matrix4().makeTranslation(...p)),
  );
  lamps.frustumCulled = false;
  root.add(lamps);
  return root;
}
