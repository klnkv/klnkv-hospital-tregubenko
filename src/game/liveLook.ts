import {
  basinFunctions,
  basinLight,
  poolWeather,
  poolGlass,
  poolLens,
  poolChrome,
} from "./poolOptics";
import * as T from "three";
import type { LiveKey } from "./liveLocations";
import { publicUrl } from "./constants";

// Linear HDR capture of the practicals as seen from the controller. Broad sources
// give brushed metal a long soft highlight even when the lamp is behind camera.
function reflections(lights: T.PointLight[], center: T.Vector3, pool: boolean) {
  const w = 256,
    h = 128,
    pixels = new Uint16Array(w * h * 4);
  const sources = lights.map((l) => {
    const v = l.position.clone().sub(center),
      distance = Math.max(0.5, v.length());
    return {
      dir: v.normalize(),
      color: l.color
        .clone()
        .multiplyScalar(
          Math.min(11, (2.1 * l.intensity) / (distance * distance)),
        ),
    };
  });
  const p = new T.Vector3(),
    c = new T.Color();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = (x / w - 0.5) * 2 * Math.PI,
        b = (y / h - 0.5) * Math.PI;
      p.set(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
      const sky = Math.max(0, p.y);
      c.setRGB(0.006 + 0.024 * sky, 0.007 + 0.028 * sky, 0.01 + 0.04 * sky);
      if (pool)
        c.setRGB(0.03 + 0.08 * sky, 0.05 + 0.17 * sky, 0.1 + 0.31 * sky);
      for (const { dir, color } of sources) {
        const d = 1 - p.dot(dir);
        const k =
          Math.exp(-d * 21) * 0.1 +
          Math.exp(-d * 58 - 165 * (p.y - dir.y) ** 2);
        c.r += k * color.r;
        c.g += k * color.g;
        c.b += k * color.b;
      }
      const i = (y * w + x) * 4;
      pixels[i] = T.DataUtils.toHalfFloat(c.r);
      pixels[i + 1] = T.DataUtils.toHalfFloat(c.g);
      pixels[i + 2] = T.DataUtils.toHalfFloat(c.b);
      pixels[i + 3] = 15360;
    }
  const t = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  t.mapping = T.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// Project material library. Colour is sampled in linear space, ARM in raw data space.
// code, repeat in metres, normal strength, base roughness, mean linear luminance
const finish: Record<string, [string, number, number, number, number]> = {
  oak: ["L01", 1.12, 0.78, 0.55, 0.22],
  stone: ["R05", 2.46, 0.74, 0.78, 0.38],
  stucco: ["R05", 1.65, 0.8, 0.88, 0.38],
  iron: ["R06", 0.79, 0.44, 0.44, 0.3],
  shine: ["R06", 0.53, 0.25, 0.24, 0.3],
  cloth: ["L03", 0.45, 0.78, 0.88, 0.39],
  tile: ["R05", 1.62, 0.115, 0.28, 0.38],
  enamel: ["R06", 0.86, 0.095, 0.32, 0.3],
};
const levels: Record<LiveKey, [number, number, number]> = {
  // intensity of existing practicals, shadow source index, indirect reflection strength
  "live-room": [0.84, 2, 0.31],
  "live-club": [1.08, 2, 0.4],
  "live-balcony": [0.93, 4, 0.21],
  "live-tile": [0.63, 0, 0.22],
  "live-foil": [0.61, 0, 0.32],
  "live-halo": [0.93, 2, 0.46],
  "live-mesh": [0.85, 0, 0.36],
  "live-corridor": [0.77, 1, 0.23],
  "live-pool": [0.9, 5, 0.38],
};
export async function liveLook(root: T.Group, key: LiveKey, mounts: T.Group[]) {
  const pool = key === "live-pool",
    outside = key === "live-balcony";
  const [gain, index, indirect] = levels[key];
  const lights = root.children.filter(
    (m): m is T.PointLight => m instanceof T.PointLight,
  );
  lights.forEach((l, i) => {
    l.intensity *= gain;
    if (key === "live-room" && i === 4) l.intensity *= 0.74;
    if (key === "live-mesh" && i === lights.length - 1) l.intensity *= 2.5;
    if (key === "live-halo" && i === 2) l.intensity *= 1.35;
    if (pool && i > 0 && i < 5) l.intensity *= 0.64;
    if (pool && i === 5) l.intensity *= 1.65;
    if (key === "live-tile" && i === 1) l.intensity *= 0.45;
    if (key === "live-foil" && i > 0) l.intensity *= 0.72;
    l.castShadow = i === index;
    if (l.castShadow) {
      l.shadow.camera.near = 0.04;
      l.shadow.camera.far = l.distance || 12;
      l.shadow.camera.updateProjectionMatrix();
      l.shadow.mapSize.set(768, 768);
      l.shadow.bias = -0.00017;
      l.shadow.normalBias = 0.003;
      l.shadow.radius = 2.6;
    }
  });
  if (outside) {
    const moon = new T.DirectionalLight(0x9dbcef, 0.15);
    moon.position.set(-12, 27, -8);
    moon.target.position.set(0, 12, -10);
    Object.assign(moon.shadow.camera, {
      left: -24,
      right: 24,
      bottom: -24,
      top: 24,
      near: 0.15,
      far: 65,
    });
    moon.shadow.camera.updateProjectionMatrix();
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.normalBias = 0.025;
    moon.castShadow = true;
    root.add(moon, moon.target);
  }
  const center = mounts[0]?.position.clone() ?? new T.Vector3(0, 17, 0);
  center.x = 0;
  const env = reflections(lights, center, pool);
  const loader = new T.TextureLoader(),
    maps = new Map<string, Promise<T.Texture>>();
  function texture(code: string, channel: string) {
    const file = code + "-" + channel;
    if (!maps.has(file))
      maps.set(
        file,
        loader
          .loadAsync(publicUrl("materials/r10/" + file + ".webp"))
          .then((t) => {
            t.wrapS = t.wrapT = T.RepeatWrapping;
            t.anisotropy = 4;
            if (channel === "Color") t.colorSpace = T.SRGBColorSpace;
            return t;
          }),
      );
    return maps.get(file)!;
  }
  const wetMap = pool ? poolWeather() : null;
  const tasks: Promise<void>[] = [];
  root.traverse((obj) => {
    if (
      !(obj instanceof T.Mesh) ||
      !(obj.material instanceof T.MeshStandardMaterial)
    )
      return;
    const m = obj.material;
    m.envMap = env;
    m.envMapIntensity = indirect;
    if (wetMap && obj.name === "L09 • glass") {
      tasks.push(
        wetMap.then((weather) => {
          obj.material = poolGlass(weather);
          m.dispose();
        }),
      );
      return;
    }
    if (pool && obj.geometry.type === "TubeGeometry" && m.metalness > 0.5) {
      poolChrome(m);
    }
    if (!obj.name.startsWith("b:")) return;
    const f = obj.name.slice(2),
      spec = finish[f];
    if (!spec) return;
    const [code, scale, strength, rough, gray] = spec;
    const basin =
      wetMap && (f === "tile" || f === "enamel") && obj.parent === root;
    const gloss = f === "tile" || f === "enamel",
      metal = f === "iron" || f === "shine";
    tasks.push(
      (async () => {
        const [albedo, normal, arm] = await Promise.all([
          texture(code, "Color"),
          texture(code, "NormalGL"),
          texture(code, code === "R06" ? "Roughness" : "ARM"),
        ]);
        const weather = basin ? await wetMap : null;
        m.map = albedo;
        m.bumpMap = null;
        m.normalMap = normal;
        m.normalScale.setScalar(strength);
        m.roughnessMap = arm;
        m.roughness = rough;
        if (metal) m.metalness = f === "shine" ? 0.74 : 0.43;
        m.customProgramCacheKey = () =>
          key + "-live-" + f + (basin ? "-basin" : "");
        m.onBeforeCompile = (s) => {
          if (basin) s.uniforms.lrWeather = { value: weather };
          s.uniforms.desk = { value: center };
          const vary =
            "varying vec3 lrP; varying vec2 lrSize; varying vec2 lrUV;\n";
          s.vertexShader =
            vary +
            s.vertexShader.replace(
              "#include <uv_vertex>",
              `#include <uv_vertex>
 vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 lrP=(instanceMatrix*vec4(position,1.)).xyz;
 lrSize=abs(normal.x)>.5?dims.zy:(abs(normal.y)>.5?dims.xz:dims.xy);
 lrUV=uv;
 vec2 st=uv*lrSize;
 ${f === "oak" ? "if(lrSize.y>lrSize.x)st=st.yx;" : ""}
 vMapUv=st/${scale.toFixed(3)}+fract(instanceMatrix[3].xz*vec2(.573,.738)+instanceMatrix[3].y*.34);
 vNormalMapUv=vRoughnessMapUv=vMapUv;`,
            );
          s.fragmentShader =
            vary +
            (basin ? basinFunctions : "") +
            "uniform vec3 desk;\n" +
            s.fragmentShader
              .replace(
                "#include <map_fragment>",
                `
 vec2 rim=min(lrUV,1.-lrUV)*lrSize;
 float distEdge=min(rim.x,rim.y);
 float bevel=1.-smoothstep(0.,${gloss ? ".0022" : ".003"},distEdge);
 vec3 tex=texture2D(map,vMapUv).rgb;
 float grain=dot(tex,vec3(.2126,.7152,.0722))/${gray.toFixed(3)};
 float broad=texture2D(map,vMapUv*.31+vec2(.47,.14)).g/${gray.toFixed(3)}-1.;
 float albedo=clamp(1.+(grain-1.)*${gloss ? ".19" : metal ? ".49" : ".83"}+broad*.16,.32,1.48);
 diffuseColor.rgb*=albedo*${gloss ? ".89" : ".82"};
 diffuseColor.rgb*=1.-bevel*${gloss ? ".29" : ".12"};
 float occlusion=1.;
 ${
   outside && f === "stucco"
     ? `
 // Sills repeat every three metres on the existing city facades.
 float xx=lrUV.x*lrSize.x+.01;
 float dx=abs(mod(xx,3.)-1.5);
 float drip=mod(.67-lrP.y,3.56);
 float rain=texture2D(map,lrP.xy*vec2(.49,.047)).r;
 float damp=exp(-drip*2.25)*exp(-abs(dx-.79)*7.);
 float overhang=exp(-drip*6.)*(1.-smoothstep(.8,1.,dx));
 float age=texture2D(map,vMapUv*.37+vec2(.5,.23)).g;
 diffuseColor.rgb*=clamp(.76+1.6*(grain-1.)+1.7*(age-.38)+1.2*(rain-.41),.22,1.37);
 if(lrP.z< -20.)occlusion*=1.-min(.74,.43*overhang+.62*damp);
 occlusion*=.58+.42*smoothstep(0.,1.2,lrP.y);
 `
     : ""
 }
 ${
   outside && f === "stone"
     ? `
 if(lrP.y<.003){
 float track=abs(mod(lrP.z+1.4,3.15)-1.57);
 float wear=exp(-10.*pow(abs(track-.81),2.));
 diffuseColor.rgb*=clamp(.61+1.71*(grain-1.)+1.1*broad-.17*wear,.23,1.07);
 }
 `
     : ""
 }
 ${
   outside
     ? ""
     : `if(abs(lrP.y-desk.y)<.006){
 vec2 delta=abs(lrP.xz-desk.xz);
 ${key === "live-mesh" ? "delta.x=abs(delta.x-.523);" : ""}
 vec2 gap=max(delta-vec2(.289,.151),0.);
 occlusion*=1.-.82*exp(-length(gap)*43.);
 }
 if(lrP.y>.009)occlusion*=.7+.3*smoothstep(0.,.27,lrP.y);`
 }
 ${
   pool
     ? `if(lrP.y<2.34){
 float boundary=min(6.25-abs(lrP.x),12.5-abs(lrP.z));
 if(lrP.y<.01)occlusion*=.46+.54*smoothstep(0.,.8,boundary);
 float stain=exp(-abs(lrP.y-1.98-broad*.025)*22.);
 diffuseColor.rgb*=1.-.16*stain;
 }`
     : ""
 }
 ${
   key === "live-tile"
     ? `float wall=min(.714-abs(lrP.x),1.17-abs(lrP.z));
 if(lrP.y<.011)occlusion*=.54+.46*smoothstep(0.,.22,wall);`
     : ""
 }
 `,
              )
              .replace(
                "#include <roughnessmap_fragment>",
                `
 vec3 micro=texture2D(roughnessMap,vRoughnessMapUv).rgb;
 float roughnessFactor=clamp(roughness+(micro.g-${code === "R06" ? ".47" : code === "R05" ? ".92" : ".62"})*.51+broad*.15+bevel*.09,.17,.98);
 ${outside && f === "stone" ? "if(lrP.y<.003)roughnessFactor=clamp(.43+broad*.53+(grain-1.)*.34,.23,.68);" : ""}
 ${code === "R06" ? "" : "occlusion*=mix(1.,micro.r,.46);"}
 `,
              )
              .replace(
                "#include <normal_fragment_maps>",
                `#include <normal_fragment_maps>
                 vec2 slope=sign(lrUV-.5)*(1.-smoothstep(vec2(.0),vec2(.0021),rim));
                 ${f === "oak" ? "if(lrSize.y>lrSize.x)slope=slope.yx;" : ""}
                 slope *= 1.-smoothstep(.001,.006,max(fwidth(rim.x),fwidth(rim.y)));
                 normal=normalize(normal+.36*(slope.x*tbn[0]+slope.y*tbn[1]));`,
              )
              .replace(
                "#include <opaque_fragment>",
                `${basin ? basinLight : ""}
 outgoingLight*=occlusion;
 #include <opaque_fragment>`,
              );
        };
      })().catch(() => {
        console.warn("Live material unavailable", code);
      }),
    );
  });
  await Promise.all(tasks);
  if (pool) root.add(poolLens());
}
