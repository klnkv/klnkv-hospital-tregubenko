import * as T from "three";
import { publicUrl } from "./constants";

// All distances in metres, in livePool's coordinate system. The reflected
// ray hits the luminous aperture or the closest bar in either bank. Filtering
// the emitters in angular space avoids a second scene render on mobile.
const practicals = /* glsl */ `
float lrBell(float r) {
  float a = 1.0 / (1.0 + r * r);
  return a*a;
}
float lrBarGain(float side, float index) {
  return .92 + .08 * sin(3.1 * index + 2.3 * side + .4);
}
vec3 lrSources(vec3 p, vec3 ray, float spread) {
  vec3 energy = vec3(0.);
  // Front face of the opening, bounded by both baffles and the pool lip.
  if (ray.z < -.001 && p.z > -13.57) {
    float t = (p.z + 13.56) / -ray.z;
    vec2 delta = abs(p.xy + ray.xy*t - vec2(0.,5.17));
    float blur = max(.012, spread*t);
    float u = max(0.,delta.x-.286) / blur;
    float v = max(0.,delta.y-2.79) / blur;
    float edge = length(vec2(u,v));
    float core = lrBell(edge);
    float halo = lrBell(edge*.32);
    float falloff = 1.0 / (1.0+blur*1.7);
    energy += vec3(1., .054, .051) * (core*2.9+halo*.62) * falloff;
  }
  // The bars are 787 x 58 mm. Limit the blur in the long direction so
  // reflections don't turn into a solid line in the distant part of the pool.
  for (int i=0; i<2; i++) {
    float side = i==0 ? -1. : 1.;
    float t = (side*6.173-p.x) / (abs(ray.x)<.001 ? .001 : ray.x);
    if (t<=0. || t>42. || p.x*side>6.18) continue;
    vec2 hit = p.zy + ray.zy*t;
    float j = clamp(floor(hit.x/4.56+.5),-2.,2.);
    vec2 d = max(abs(hit-vec2(4.56*j,1.74))-vec2(.39,.029),vec2(0.));
    float blur = .015+spread*t;
    float r = length(d / vec2(min(1.3,blur/max(.32,abs(ray.x))),blur));
    energy += vec3(.39,.74,1.) * lrBarGain(side,j) *
              (2.1*lrBell(r)+.46*lrBell(r*.38))/(1.+2.4*blur);
  }
  return energy;
}
// Find the exit of a ray from the curved canopy or its vertical skirt.
// The second specular hit uses the smooth shell rather than tracing each rib.
vec3 lrBounce(vec3 p,vec3 ray,float blur){
  vec3 radius=vec3(10.8,6.45,17.75);
  vec3 q=(p-vec3(0.,6.25,0.))/radius;
  vec3 d=ray/radius;
  float a=dot(d,d),b=dot(q,d);
  float t=(sqrt(max(0.,b*b-a*(dot(q,q)-1.)))-b)/a;
  if(q.y+t*d.y<0.){
    a=dot(d.xz,d.xz);
    if(a<.000001)return vec3(0.);
    b=dot(q.xz,d.xz);
    t=(sqrt(max(0.,b*b-a*(dot(q.xz,q.xz)-1.)))-b)/a;
  }
  vec3 hit=p+t*ray;
  if(t<.22||hit.y<2.34)return vec3(0.);
  vec3 v=q+t*d;
  v.y=max(0.,v.y);
  vec3 n=normalize(v/radius);
  float strength=.082+.44*pow(1.-clamp(dot(n,ray),0.,1.),5.);
  return lrSources(hit,reflect(ray,n),blur+.024)*strength;
}
float lrMottle(vec2 p) {
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  vec4 h=fract(sin(dot(i,vec2(17.3,51.7))+vec4(0.,17.3,51.7,69.))*1843.);
  return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);
}
`;

// Linear, independent scalar masks from the Cycles master, with mipmaps for
// wide shots. Each panel has a different sample origin, scale and seal wear.
export async function poolWeather() {
  try {
    const t = await new T.TextureLoader().loadAsync(publicUrl("sets/live/l09-optics.webp"));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 2;
    return t;
  } catch {
    // Preserve reflections even if the optional micro-detail atlas is unavailable.
    const t = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
}

export function poolGlass(weather: T.Texture) {
  const mat = new T.ShaderMaterial({
    uniforms: { weather: { value: weather } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexColors: true,
    vertexShader: /* glsl */ `
      varying vec3 paneP, paneN, panel;
      varying vec2 edge;
      void main() {
        paneP=position;
        paneN=normal;
        panel=color;
        edge=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 paneP, paneN, panel;
      varying vec2 edge;
      uniform sampler2D weather;
      ${practicals}
      void main() {
        vec3 view=normalize(cameraPosition-paneP);
        vec2 border=min(edge,1.-edge);
        float seal=1.-smoothstep(.0,.12,min(border.x,border.y));
        vec2 st=edge*vec2(.71+panel.b*.48,1.27+.42*panel.g)+panel.rg;
        vec3 micro=texture2D(weather,st).rgb;
        vec3 traces=texture2D(weather,st*.41+panel.bb).rgb;
        float vapour=clamp(traces.g*1.75+micro.g+seal*traces.b,0.,1.);
        float mist=lrMottle(st*4.2+panel.rb)*.58+lrMottle(st*13.)*.28+lrMottle(st*34.)*.14;
        float trail=lrMottle(st*vec2(43.,2.9)+panel.rr);
        float runs=smoothstep(.54,.93,trail)*(.12+seal*.73)*panel.b;
        vapour=clamp(vapour+runs+.39*smoothstep(.51,.8,mist)*(.21+seal),0.,1.);
        float film=clamp((.09+.23*seal+.31*vapour)*panel.g+.052*panel.b,0.,1.);
        vec3 n=normalize(paneN + vec3(.0025*sin(16.*st.x+panel.b),
                   .002*sin(st.y*14.),.0015*sin(st.x*24.))*(.3+panel.r));
        vec3 ray=reflect(-view,n);
        float cs=abs(dot(view,n));
        float f=.043+.957*pow(clamp(1.-cs,0.,1.),5.);
        // Two interfaces of the slab, neglecting further internal bounces.
        float fresnel=2.*f/(1.+f);
        float spread=.009+.032*film+.034*micro.g+.019*micro.r;
        // A second, softer lobe accounts for haze around the light, especially
        // at the rubber seals where droplets collect.
        vec3 lamps=lrSources(paneP,ray,spread)+lrBounce(paneP,ray,spread);
        vec3 haze=lrSources(paneP,ray,spread*3.1);
        lamps = (lamps+.48*haze)*vec3(1.59,2.52,2.97);
        vec3 tint=mix(vec3(.008,.027,.064),vec3(.065,.164,.29),.5+.5*ray.y);
        float glint=micro.r*.95+micro.b*.6+vapour*.4;
        vec3 spec=lamps*(.88+glint)*fresnel;
        float a=clamp(.06+film*.55+fresnel*.56+max(spec.r,spec.b)*1.89,.07,.94);
        gl_FragColor=vec4(tint*(.32+film+glint+.25*mist)+spec*1.85/a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.addEventListener("dispose", () => weather.dispose());
  return mat;
}

// Add to Three's PBR result before tone mapping. Sample stable, world-locked
// deposits and vary the gloss of individual tiles, leaving exposed grout matte.
export const basinFunctions = /* glsl */ `
uniform sampler2D lrWeather;
${practicals}
float lrTileHash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
`;

export const basinLight = /* glsl */ `
  vec3 p=lrP;
  vec3 view=normalize(cameraPosition-p);
  vec3 worldN=normalize(normal*mat3(viewMatrix));
  float side=sign(p.x);
  float lampId=clamp(floor(p.z/4.56+.5),-2.,2.);
  vec3 delta=vec3(6.17*side,1.74,lampId*4.56)-p;
  delta.z=sign(delta.z)*max(abs(delta.z)-.36,0.);
  float d2=dot(delta,delta);
  float led=lrBarGain(side,lampId);
  vec3 cool=vec3(.39,.74,1.);
  if (p.y>2.28 && (abs(p.x)>6.42 || abs(p.z)>12.7)) {
    outgoingLight*=vec3(.21,.19,.24);
    outgoingLight+=vec3(.19,.002,.005)*exp(-.59*abs(p.x)-.42*abs(p.z+13.57));
  } else if (p.y<.01 && abs(p.x)<6.251 && abs(p.z)<12.51) {
    vec2 pos=p.xz;
    vec2 cell=floor(pos*4.);
    float variation=lrTileHash(cell);
    float grit=texture2D(map,pos*.184+vec2(.42,.31)).g;
    float film=texture2D(map,pos*.39+vec2(.18,.2)).r;
    vec3 weather=texture2D(lrWeather,pos*.65).rgb;
    // Moisture follows a fractured, continuous field across adjacent tiles.
    vec2 warped=pos+vec2(film,grit)*.38;
    float moisture=.5*lrMottle(warped*.72)+.27*lrMottle(warped*2.9)
                  +.16*lrMottle(pos*9.)+.07*lrMottle(pos*32.);
    float wet=smoothstep(.32,.68,moisture+.24*(grit-.4)+.07*(variation-.5));
    float glaze=smoothstep(.54,.595,moisture+.1*(film-.42));
    bool seam=p.y>.0008 && p.y<.0026;
    // Grout, painted lane markings and glaze have different responses.
    float sheen=seam ? .46 : (p.y>.003 ? .79 : 1.);
    float gloss=mix(.38,1.28,wet)*sheen;
    vec3 n=normalize(mix(vec3(0.,1.,0.),worldN,.98-.72*glaze)+
       vec3(variation-.5,0.,lrTileHash(cell.yx+71.)-.5)*.016);
    vec3 ray=reflect(-view,n);
    float spread=mix(.083,.023,wet)+.014*variation-.008*glaze+.033*weather.r;
    vec3 spec=lrSources(p,ray,spread)+lrBounce(p,ray,spread);
    float f=.27+.73*pow(1.-clamp(dot(n,view),0.,1.),4.);
    float damp=clamp(.99-.18*wet+.23*(variation-.5)+.52*broad+.71*(film-.38),.45,1.31);
    float grout=1.-smoothstep(.0,.077,min(abs(fract(pos.x*4.+.5)-.5),abs(fract(pos.y*4.+.5)-.5)));
    float deposit=lrMottle(pos*1.3)*.61+lrMottle(pos*5.3)*.39;
    float edgeWet=exp(-max(0.,min(6.25-abs(p.x),12.5-abs(p.z)))*1.45);
    damp*=1.06-.21*glaze+.57*(deposit-.46)-(.32*edgeWet+.16*grout)*deposit;
    gloss*=.69+.52*deposit+.14*edgeWet+.15*glaze;
    // Reflected pool lip and dark baffles occlude the sky at shallow angles.
    vec2 tEdge=(vec2(6.25,12.5)-sign(ray.xz)*p.xz)/max(abs(ray.xz),vec2(.001));
    float height=min(tEdge.x,tEdge.y)*ray.y;
    float skyVis=smoothstep(1.8,2.78,height);
    vec2 portal=p.xy+ray.xy*(p.z+13.49)/max(.01,-ray.z);
    float blocked=(1.-smoothstep(2.9,3.5,abs(portal.x)))*smoothstep(2.,2.65,portal.y)
                 *(1.-smoothstep(7.67,8.34,portal.y))*step(.01,-ray.z);
    skyVis*=1.-.93*blocked;
    float grazing=1.-smoothstep(.13,.65,view.y);
    float skyFilm=.41+.52*grazing;
    if(seam) outgoingLight=mix(outgoingLight,vec3(.068,.11,.165),.62);
    outgoingLight*=mix(vec3(.49,.68,.89),vec3(.79,.78,.94),grazing)*damp*skyFilm;
    outgoingLight+=vec3(.054,.079,.109)*grazing*gloss*(.28+.94*skyVis);
    outgoingLight+=vec3(.006,.032,.037)*exp(-.38*(6.25-abs(p.x)));
    outgoingLight+=cool*led*(.16/(d2+.2))*diffuseColor.rgb;
    outgoingLight+=spec*gloss*(.56+1.18*f)*(1.+weather.r*.62);
    outgoingLight+=vec3(.061,.003,.006)*exp(-abs(p.x)*.94-max(0.,p.z+11.)*.31);
    vec2 gap=max(abs(pos-vec2(0.,4.04))-vec2(.598,.286),vec2(0.));
    outgoingLight*=1.-.83*exp(-length(gap)*6.);
  } else if (p.y<2.4) {
    float rim=1.-smoothstep(1.84,2.39,p.y);
    float bounce=led*(.063/(d2+.065)+.5*exp(-d2*4.));
    outgoingLight*=vec3(.84,.89,1.)*(.54+.46*smoothstep(.0,.41,p.y));
    outgoingLight+=cool*bounce*(.37+diffuseColor.rgb)*(.42+.58*rim);
    outgoingLight+=vec3(1.,.022,.044)*(.089*exp(-abs(p.x)*.98-abs(p.z+12.5)));
    outgoingLight+=lrSources(p,reflect(-view,worldN),.076)*.12;
    float horizontal=abs(p.x)>6.2?p.z:p.x;
    float run=lrMottle(vec2(horizontal*6.,p.y*.67));
    float oxide=smoothstep(.43,.86,run)*exp(-abs(p.y-1.98)*2.7);
    outgoingLight*=1.-oxide*vec3(.23,.36,.42);
    float band=exp(-abs(p.y-2.19)*3.);
    outgoingLight+=vec3(.26,.003,.008)*band*exp(-.12*abs(p.z+4.))*(1.-rim);
    outgoingLight+=vec3(.012,.008,.019)*exp(-abs(p.y-1.4));
  } else {
    outgoingLight*=.43;
  }
`;

// Chrome receives the same lamp directions as the floor. The long sky lobe
// falls off below the rim, where the side of the basin occludes the skyline.
export function poolChrome(m: T.MeshStandardMaterial) {
  m.roughness = 0.16;
  m.envMapIntensity = 0.42;
  m.customProgramCacheKey = () => "L09-rail";
  m.onBeforeCompile = (s) => {
    s.fragmentShader =
      practicals +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 eye=normalize(vViewPosition*mat3(viewMatrix));
      vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 ray=reflect(-eye,normalize(normal*mat3(viewMatrix)));
      vec3 bar=lrSources(p,ray,.043);
      float strip=lrBell((ray.y-.09)*12.);
      float rim=smoothstep(1.9,2.6,p.y);
      vec3 sheen=vec3(.32,.63,1.)*(.05*max(0.,ray.y)+.63*strip)*rim;
      outgoingLight=outgoingLight*.43+sheen+bar*.71;
      #include <opaque_fragment>`,
      );
  };
}

// Final display-space lens layer. Capture the resolved canvas only after the
// transparent panes and practicals. No second geometry pass or animation loop.
export function poolLens() {
  const size = new T.Vector2();
  let capture: T.FramebufferTexture | undefined;
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    blending: T.NoBlending,
    uniforms: { source: { value: null }, size: { value: size } },
    vertexShader: /* glsl */ `
      varying vec2 at;
      void main(){
        at=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 at;
      uniform sampler2D source;
      uniform vec2 size;
      vec3 bright(vec2 offset) {
        vec3 c=texture2D(source,at+offset).rgb;
        float gate=smoothstep(.62,1.,max(c.r,max(c.g,c.b)));
        return c*c*gate;
      }
      void main() {
        vec3 base=texture2D(source,at).rgb;
        vec2 radius=vec2(clamp(size.y*.009,1.4,22.))/size;
        vec3 haze=vec3(0.);
        // Two offset rings, plus a restrained horizontal glint.
        for(int i=0;i<8;i++) {
          float a=float(i)*.78539816;
          haze+=bright(radius*vec2(cos(a),sin(a))*.56)*.076;
          haze+=bright(radius*vec2(cos(a+.39),sin(a+.39))*1.78)*.049;
        }
        vec2 flare=vec2(radius.x*3.2,0.);
        vec3 glint=bright(flare)+bright(-flare);
        vec2 p=at-.5;
        vec3 c=base;
        c+= (1.-c)*(.54*haze+.018*glint);
        c *= 1.-.32*dot(p,p)*(1.-smoothstep(.52,.99,c.g));
        // Cool the half tones slightly while keeping practicals warm.
        c *= mix(vec3(.89,1.074,1.03),vec3(1.),smoothstep(.22,.82,c.r));
        float grain=fract(52.982*(fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))-.5;
        c += grain*(.012+.021*c.g);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  quad.name = "L09 • lens";
  quad.frustumCulled = false;
  quad.renderOrder = 10000;
  quad.onBeforeRender = (renderer) => {
    renderer.getDrawingBufferSize(size);
    if (!capture || capture.image.width !== size.x || capture.image.height !== size.y) {
      capture?.dispose();
      capture = new T.FramebufferTexture(size.x, size.y);
      // The atlas requests an opaque canvas. Copy RGB only so both opaque
      // and alpha-enabled 360° contexts can resolve their framebuffer.
      capture.format = T.RGBFormat;
      capture.internalFormat = "RGB8";
      capture.minFilter = capture.magFilter = T.LinearFilter;
      mat.uniforms.source.value = capture;
    }
    renderer.copyFramebufferToTexture(capture);
  };
  mat.addEventListener("dispose", () => capture?.dispose());
  return quad;
}
