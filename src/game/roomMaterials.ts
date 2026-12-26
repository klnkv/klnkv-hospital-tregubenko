import * as T from "three";
import { publicUrl } from "./constants";

export const materialURL = (code: string, channel = "Color") =>
  publicUrl("materials/r10/" + code + "-" + channel + ".webp");

// Repeats apply to a single surface, not the entire level. Colour is sRGB.
// ARM stores occlusion, roughness and metallic. Separate ambientCG maps are linear.
type Finish = [code: string, u: number, v: number, tint: number, roughness: number, metal?: number];
const breakfast: Record<string, Finish> = {
  parquet: ["L02", 4, 3, 0xfff4e0, .65],
  walnut: ["L01", 2, 1, 0xbca890, .74],
  wall: ["L04", 9, 2, 0xdec6ad, .94],
  cloth: ["L03", 3, 2, 0xfff8ea, .93],
  napkin: ["L03", 1, 1, 0xfff8ea, .93],
  velvet: ["L05", 2, 1, 0xb6b8b9, .96],
  brass: ["L06", 1, 1, 0xe1bd8d, .88, .67],
  silver: ["L07", 1, 1, 0xeaeef0, .68, .75],
  stone: ["L08", 1, 1, 0xffffff, .7],
};
const personnel: Record<string, Finish> = {
  parquet: ["R01", 5, 4, 0xe8e6de, .97],
  walnut: ["R02", 2, 1, 0xffffff, .94],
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
    const spec = palettes[look][slot];
    if (!spec) return;
    const hit = materials.get(slot);
    if (hit) return hit;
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
