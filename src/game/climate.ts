import * as T from "three";
import type { DayPhase, SeasonId, WeatherId, SkyLook } from "./atmosphere";
import { skyLook } from "./atmosphere";

export type Lighting = "natural" | "thriller";
const zenith = { dawn: 0x7997b6, day: 0x477eae, sunset: 0x545982, dusk: 0x263754, night: 0x101c32 };
const horizon = {
  dawn: 0xffd7ad,
  day: 0xe3f0fa,
  sunset: 0xffaf6c,
  dusk: 0x92879a,
  night: 0x35445b,
};
const mix = (a: number, b: number, x: number) => new T.Color(a).lerp(new T.Color(b), x).getHex();
export function climate(phase: DayPhase, weather: WeatherId, season: SeasonId, style: Lighting) {
  const l = skyLook(phase, weather);
  const noir = style === "thriller",
    late = phase === "night" || phase === "dusk";
  const cloud = { clear: 0.1, rain: 0.89, snow: 0.77, fog: 0.94 }[weather];
  const light = { dawn: 0.72, day: 1, sunset: 0.56, dusk: 0.24, night: 0.06 }[phase];
  const grey = late
    ? phase === "night"
      ? 0x29394a
      : 0x586b7e
    : weather === "snow"
      ? 0xc7d5e0
      : weather === "rain"
        ? 0x758490
        : 0xb7c5cf;
  l.sky = mix(zenith[phase], grey, cloud * 0.76);
  l.fog = mix(horizon[phase], grey, cloud);
  l.fogDensity =
    { clear: 0.0038, rain: 0.01, snow: 0.014, fog: 0.023 }[weather] * (noir ? 1.16 : 1);
  l.hemiGround = late ? 0x495160 : season === "winter" ? 0xb5bbc0 : 0x918982;
  l.hemiSky = mix(l.hemiSky, grey, cloud * 0.52);
  l.hemi = (0.58 + 1.14 * light) * (noir ? 0.62 : 1);
  l.sunIntensity = (0.23 + 1.65 * light) * (1 - cloud * 0.78) * (noir ? 1.16 : 1);
  l.sunPos = [
    l.sunPos[0],
    l.sunPos[1] * (season === "winter" ? 0.61 : season === "summer" ? 1.08 : 0.89),
    l.sunPos[2],
  ];
  l.fillIntensity = (0.08 + 0.23 * light) * (noir ? 0.45 : 1);
  l.lamps = Math.min(1.12, l.lamps + cloud * 0.19);
  l.windowColor = mix(l.windowColor, grey, cloud * 0.36);
  if (noir) {
    l.sky = mix(l.sky, 0x081827, 0.61);
    l.fog = mix(l.fog, 0x162e38, 0.56);
    l.hemiSky = mix(l.hemiSky, 0x6595a8, 0.45);
    l.sun = mix(l.sun, late ? 0x85b5d9 : 0xffcf93, 0.25);
    l.exposure *= 0.91;
    l.env *= 0.55;
  }
  return { ...l, light, cloud, noir };
}

// A single camera-centred dome. The procedural cloud field has no external assets.
export function skyDome(scene: T.Scene) {
  const u = {
    high: { value: new T.Color() },
    low: { value: new T.Color() },
    sun: { value: new T.Color() },
    dir: { value: new T.Vector3() },
    overcast: { value: 0 },
    clock: { value: 0 },
    day: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: u,
    vertexShader: `varying vec3 ray;
    void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `varying vec3 ray;uniform vec3 high,low,sun,dir;uniform float overcast,clock,day;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float n(vec2 p){vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);return mix(mix(h(i),h(i+vec2(1,0)),a.x),mix(h(i+vec2(0,1)),h(i+1.),a.x),a.y);}
    void main(){
      vec3 r=normalize(ray);float y=max(r.y,0.);
      float a=max(dot(r,dir),0.);vec2 p=2.4*r.xz/(y+.14)+vec2(clock*.009,clock*.003);
      float f=.53*n(p)+.265*n(p*2.03+7.)+.14*n(p*4.1)+.065*n(p*8.3);
      vec3 sky=mix(low,high,smoothstep(.0,.86,y));
      float cover=smoothstep(.59-overcast*.39,.79-overcast*.28,f)*smoothstep(.01,.23,y);
      vec3 c=mix(sky, mix(high,low,.74)*(.58+f*.58), cover);
      c+=sun*(.20*pow(a,16.)+1.8*pow(a,1200.))*(1.-overcast)*day*(1.-cover);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(1, 24, 12), mat);
  dome.frustumCulled = false;
  dome.renderOrder = 100;
  scene.add(dome);
  return {
    set(l: SkyLook & { cloud: number; light: number }, inside: boolean) {
      dome.visible = !inside;
      u.high.value.setHex(l.sky);
      u.low.value.setHex(l.fog);
      u.sun.value.setHex(l.sun);
      u.dir.value.set(...l.sunPos).normalize();
      u.overcast.value = l.cloud;
      u.day.value = l.light;
    },
    tick(dt: number) {
      u.clock.value += dt;
    },
    dispose() {
      dome.removeFromParent();
      dome.geometry.dispose();
      mat.dispose();
    },
  };
}

// Low-cost lighting on the existing drive. No shadow map or reflection framebuffer.
export function groundLight(road: T.Material, puddle: T.Material, snow: T.Material) {
  const u = {
    lrWet: { value: 0 },
    lrLight: { value: 1 },
    lrLamp: { value: 0 },
    lrSky: { value: new T.Color() },
  };
  function patch(m: T.Material, kind: string) {
    m.customProgramCacheKey = () => "drive/" + kind;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader =
        "varying vec3 lrPos; varying vec2 lrUV;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nlrPos=(modelMatrix*vec4(position,1.)).xyz;lrUV=uv;",
        );
      s.fragmentShader =
        `varying vec3 lrPos; varying vec2 lrUV;uniform float lrWet,lrLight,lrLamp;uniform vec3 lrSky;
        float lrHash(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
        float lrPool(vec2 p,vec2 a){vec2 d=(p-a)*vec2(.20,.15);return 1./(1.+dot(d,d)*1.35);}
        float lrGlint(vec2 p,vec2 a,float grain){
          vec2 toL=a-p;vec2 toC=cameraPosition.xz-p;
          float len=length(toL);float eye=length(toC);
          float b=dot(toL,toC)/max(.01,len*eye);
          float w=abs(6.7*eye-max(.1,cameraPosition.y)*len);
          return exp(-max(0.,1.+b)*23.)*exp(-w*.037)*(.09+grain*grain)*smoothstep(.3,2.,eye);
        }
      ` +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec2 p=lrPos.xz;
        float g=lrHash(floor(p*vec2(21.,65.)));
        float side=abs(p.x);
        float pool=lrPool(vec2(side,p.y),vec2(10.,68.))+lrPool(p,vec2(0.,58.))+lrPool(vec2(side,p.y),vec2(10.,86.));
        vec3 lamp=vec3(1.,.55,.23)*lrLamp;
        ${
          kind === "snow"
            ? `
          float track=1.-smoothstep(.12,.35,abs(abs(side-3.2)-.78)+g*.065);
          diffuseColor.a*=1.-.63*track;
          outgoingLight=outgoingLight*(.67+g*.19)+lamp*.105*pool;
        `
            : `
          float glint=lrGlint(p,vec2(0.,58.),g)+lrGlint(p,vec2(10.,68.),g)+lrGlint(p,vec2(-10.,68.),g);
          vec3 wet=lrSky*(.06+.12*g)+lamp*glint*.52;
          ${
            kind === "puddle"
              ? `
            float rim=length((lrUV-.5)*2.)+.10*sin(p.x*9.+p.y*2.)+.12*g;
            diffuseColor.a*=1.-smoothstep(.56,1.,rim);
            outgoingLight=wet*1.5+lrSky*.12;
          `
              : `
            float grit=(.5+.45*g)+min(.5,12.*diffuseColor.r);
            outgoingLight+=vec3(.10,.112,.128)*(.025+lrLight)*grit*(1.-.6*lrWet);
            outgoingLight+=lamp*.050*pool*grit + wet*lrWet;
          `
          }
        `
        }
        #include <opaque_fragment>
      `,
        );
    };
  }
  patch(road, "road");
  patch(puddle, "puddle");
  patch(snow, "snow");
  return (l: ReturnType<typeof climate>, rain: boolean) => {
    u.lrLamp.value = l.lamps;
    u.lrLight.value = l.light * (l.noir ? 0.5 : 1) * (1 - l.cloud * 0.57);
    u.lrWet.value = rain ? 1 : 0;
    u.lrSky.value.setHex(l.fog);
  };
}
