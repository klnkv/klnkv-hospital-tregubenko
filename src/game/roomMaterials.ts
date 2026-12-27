import * as T from "three";
import { cabinetFinish, ceramicFinish, detailFunctions, furnitureUV, tableFinish, woodEdge } from "./diningDetails";
import { FLOOR_Z, publicUrl } from "./constants";

export const materialURL = (code: string, channel = "Color") =>
  publicUrl("materials/r10/" + code + "-" + channel + ".webp");

// Repeats apply to a single surface, not the entire level. Colour is sRGB.
// ARM stores occlusion, roughness and metallic. Separate ambientCG maps are linear.
type Finish = [code: string, u: number, v: number, tint: number, roughness: number, metal?: number];
const breakfast: Record<string, Finish> = {
  plaster: ["R05", 3, 2, 0xe8d6be, .98],
  panel: ["L01", 3, 1, 0xc9ad90, .5],
  rug: ["L05", 2, 1, 0x785547, .95],
  parquet: ["L02", 3, 2.4, 0xe3d5c5, .65],
  walnut: ["L01", 3, 1, 0xe4ccb8, .74],
  wall: ["L04", 6, 1, 0xe3d0b8, .94],
  cloth: ["L03", 3, 2, 0xfff8ea, .93],
  napkin: ["L03", 1, 1, 0xfff8ea, .93],
  velvet: ["L05", 2, 1, 0x937478, .96],
  brass: ["L06", 1, 1, 0xe1bd8d, .88, .67],
  silver: ["L07", 1, 1, 0xeaeef0, .68, .75],
  stone: ["L08", 1, 1, 0xffffff, .7],
};
const personnel: Record<string, Finish> = {
  plaster: ["R05", 2, 2, 0xd4ddd9, .98],
  panel: ["R02", 3, 1, 0xd3e0db, .9],
  parquet: ["R04", 4, 3.2, 0xcee1df, .97],
  walnut: ["R02", 3, 1, 0xffffff, .94],
  wall: ["R05", 4, 1, 0xcbf2e4, .99],
  velvet: ["R05", 2, 1, 0x72908b, .97],
  brass: ["R06", 1, 1, 0xc5c8c7, .98, .38],
  silver: ["R06", 1, 1, 0xf5f7fa, .94, .46],
  cloth: ["R06", 3, 1, 0xe5eae9, .95, .28],
  stone: ["R06", 3, 1, 0xf0f3f3, .97, .36],
};
const ward: Record<string, Finish> = {
  floor: ["R04", 3, 5, 0xc8c8bd, 1],
  wall: ["R05", 3, 1, 0xc9f2db, 1],
  steel: ["R06", 1, 1, 0xffffff, .97, .42],
};

export type RoomLook = "breakfast" | "personnel" | "ward";
const palettes = { breakfast, personnel, ward };

// A room owns its maps. Dropping a room during a load cannot rebind a stale texture.
export function roomMaterials(look: RoomLook, mobile: boolean) {
  const manager = new T.LoadingManager();
  const ready = new Promise<void>(resolve => { manager.onLoad = () => resolve(); });
  const loader = new T.TextureLoader(manager);
  const materials = new Map<string, T.MeshStandardMaterial | T.MeshLambertMaterial>();
  const textures = new Map<string, T.Texture>();
  let active = true;
  function get(slot: string) {
    const hit = materials.get(slot);
    if (hit) return hit;
    if (look !== "ward" && (slot === "plate" || slot === "porcelain")) {
      const color = look === "personnel" ? 0xc2cfca : 0xf4ead8;
      const dish = mobile ? new T.MeshLambertMaterial({ color })
        : new T.MeshStandardMaterial({ color, roughness: look === "personnel" ? .48 : .25 });
      if (slot === "plate") diningFinish(dish, look, slot);
      dish.name = look + "/" + slot;
      materials.set(slot, dish);
      return dish;
    }
    const spec = palettes[look][slot];
    if (!spec) return;
    const [code, u, v, tint, roughness, metalness = .01] = spec;
    const map = (channel: string) => {
      const url = materialURL(code, channel);
      const key = url + ":" + u + ":" + v;
      const known = textures.get(key);
      if (known) return known;
      const texture = loader.load(url, t => { if (!active) t.dispose(); });
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.repeat.set(u, v);
      texture.anisotropy = mobile ? 1 : 4;
      if (channel === "Color") texture.colorSpace = T.SRGBColorSpace;
      textures.set(key, texture);
      return texture;
    };
    const props = { color: tint, map: map("Color") };
    const m = mobile ? new T.MeshLambertMaterial(props)
      : new T.MeshStandardMaterial({ ...props, roughness, metalness });
    if (m instanceof T.MeshStandardMaterial) {
      m.normalMap = map("NormalGL");
      m.normalScale.setScalar(code.startsWith("L") ? .38 : .55);
      m.roughnessMap = map(metalness > .1 ? "Roughness" : "ARM");
      if (metalness > .1) m.metalnessMap = map("Metalness");
    }
    // Keep the source weave, tint it in linear space. Blue linen and red
    // jacquard would otherwise overpower the original warm palette.
    if (code === "L03" || code === "L04") {
      const weave = code === "L03" ? "b * 1.48" : "r * 1.58";
      m.customProgramCacheKey = () => code;
      m.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          `diffuseColor.rgb *= texture2D(map, vMapUv).${weave};`,
        );
      };
    }
    if (look !== "ward") diningFinish(m, look, slot);
    m.name = look + "/" + slot + "/" + code;
    materials.set(slot, m);
    return m;
  }
  return { get, ready, dispose() {
    active = false;
    for (const t of textures.values()) t.dispose();
    for (const m of materials.values()) m.dispose();
    materials.clear();
    textures.clear();
  } };
}

// Only dining batches get these small static shading terms. No shadow map or extra pass.
function diningFinish(m: T.MeshLambertMaterial | T.MeshStandardMaterial, look: RoomLook, slot: string) {
  const staff = look === "personnel";
  let shade = "";
  if (slot === "parquet" || slot === "rug") {
    // Coordinates relative to the tabletop, in metres, on the top face.
    shade = `
      vec2 p = vRoomLocal.xz;
      p.y += ${slot === "rug" ? "0.15" : "0.0"};
      vec2 leg = abs(vec2(p.x, p.y - .28)) - vec2(1.28,.50);
      vec2 under = max(abs(p-vec2(.04,.24))-vec2(1.33,.65),vec2(0.));
      float contact = 1.0 - .84*exp(-dot(leg,leg)*97.);
      contact *= .16+.84*smoothstep(0.,1.0,length(under));
      contact *= .50+.50*smoothstep(0.,.76,4.38+p.y);
      contact *= .42+.58*smoothstep(0.,1.6,6.1-abs(p.x));
      ${staff ? `
        float luma = dot(diffuseColor.rgb,vec3(.32,.54,.14));
        diffuseColor.rgb = mix(diffuseColor.rgb,luma*vec3(.92,1.03,.96),.63);
        vec2 tile = abs(fract(p/.55)-.5);
        float seam = max(tile.x,tile.y);
        float edgeWidth = clamp(fwidth(seam),.002,.07);
        diffuseColor.rgb *= 1.0 - .24*smoothstep(.494-edgeWidth,.494+edgeWidth,seam);
      ` : slot === "rug" ? `
        vec2 edge = vec2(2.70,2.10)-abs(vRoomLocal.xz);
        float d = min(edge.x,edge.y);
        float trim = 1.-smoothstep(.006,.019,min(abs(d-.11),abs(d-.24)));
        float stitch = .5 + .5*cos(77.*(edge.x+edge.y));
        diffuseColor.rgb *= vec3(1.8,2.1,1.75);
        diffuseColor.rgb += vec3(.28,.145,.05)*(trim+.65*stitch*step(.14,d)*step(d,.20));
      ` : `
        vec2 edge = abs(p-vec2(0.,.15))-vec2(2.70,2.10);
        contact *= .5+.5*smoothstep(0.,.10,max(edge.x,edge.y));
      `}
      diffuseColor.rgb *= contact;
    `;
  } else if (slot === "panel" || slot === "walnut" || slot === "wall") {
    // Model the falloff from the existing wall lights on long vertical surfaces.
    shade = `
      float h = vRoomHeight;
      float edgeUV = min(vRoomUv.x, min(1.-vRoomUv.x,min(vRoomUv.y,1.-vRoomUv.y)));
      float pool = exp(-2.2*pow(abs(abs(vRoomXZ.x)-4.8),2.)-.88*pow(abs(h-2.),2.));
      diffuseColor.rgb *= (.62+.38*smoothstep(.0,.5,h))*(.65+.35*smoothstep(.0,.05,edgeUV));
      diffuseColor.rgb *= 1.+pool*${staff ? "1.8" : "4.8"};
      ${slot === "panel" ? cabinetFinish(staff) : slot === "walnut" ? `
        diffuseColor.rgb *= (.83+.32*smoothstep(.05,.46,h));
        ${woodEdge(staff)}
      ` : `
        diffuseColor.rgb *= .76+.24*smoothstep(.0,.50,3.2-h);
      `}
    `;
  } else if (slot === "plaster") {
    shade = `
      vec2 edge = vec2(.5)-abs(vRoomUv-.5);
      float border = min(edge.x,edge.y);
      diffuseColor.rgb *= .54 + .46*smoothstep(0.,.088,border);
      diffuseColor.rgb *= 1.0-.64*exp(-dot(vRoomXZ-vec2(-.18,.22),vRoomXZ-vec2(-.18,.22))*2.);
    `;
  } else if (slot === "cloth") {
    shade = tableFinish(staff);
  } else if (slot === "plate") {
    shade = ceramicFinish(staff);
  } else if (slot === "silver" && m instanceof T.MeshLambertMaterial) {
    // The mobile Lambert model lacks the environment response of the desktop metal.
    shade = `
      vec3 N = normalize(vNormal);
      vec3 reflection = reflect(-normalize(vViewPosition), N);
      float glint = pow(max(0.,dot(reflection,normalize(vec3(-.54,.76,.38)))),18.);
      diffuseColor.rgb *= .74 + .58*smoothstep(-.1,.28,reflection.y) + 1.2*glint;
    `;
  } else if (slot === "velvet") {
    shade = `
      float u = vRoomLocal.z;
      float fold = .5+.5*cos(29.*u+sin(7.*u)*.48);
      float back = step(.25,vRoomSpan.y) * (1.-step(.1,vRoomSpan.z));
      vec2 seam = vec2(vRoomSpan.x,.5*vRoomSpan.y) - abs(vRoomLocal.xy);
      float welt = fineLine(min(seam.x,seam.y)-.023,.003);
      diffuseColor.rgb *= mix(.32+fold*.9, .88+.15*fold,back);
      diffuseColor.rgb += back*welt*${staff ? "vec3(.045,.05,.04)" : "vec3(.22,.096,.046)"};
    `;
  } else return;
  const previous = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + "/dining/" + look + "/" + slot;
  m.onBeforeCompile = (shader, renderer) => {
    previous.call(m, shader, renderer);
    const vars = `varying vec3 vRoomLocal;
      varying vec2 vRoomUv;
      varying vec3 vRoomSpan;
      varying vec2 vRoomXZ;
      varying float vRoomHeight;
    `;
    shader.vertexShader = vars + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vRoomLocal = mat3(instanceMatrix)*position;
      vRoomUv = uv;
      vRoomSpan = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      ${furnitureUV(slot, staff)}
      vec3 roomPos = (instanceMatrix*vec4(position,1.)).xyz;
      // Both WW2 slots share the same west-wing horizontal centre.
      vRoomXZ = roomPos.xz - vec2(-55.,-11.1);
      vRoomHeight = roomPos.y - ${FLOOR_Z[staff ? "F5" : "F1"].toFixed(2)};
    `);
    shader.fragmentShader = vars + detailFunctions + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      { ${shade} }
    `);
  };
}
