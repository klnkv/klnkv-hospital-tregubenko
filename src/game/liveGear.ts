import * as T from "three";
import type { kit } from "./setKit";

type Kit = ReturnType<typeof kit>;
const ink = 0x15171b,
  graphite = 0x30333b,
  alloy = 0xa4a6aa;

/** Each socket sits on the tabletop. glTF uses metres, pads towards +Z. */
export function djDesk(
  k: Kit,
  x: number,
  y: number,
  z: number,
  laptop: boolean,
) {
  const { box } = k;
  const mount = new T.Group();
  mount.name = "Twin Deck";
  mount.position.set(x, y, z);
  k.root.add(mount);
  const mounts: T.Group[] = (k.root.userData.deckMounts ??= []);
  mounts.push(mount);
  if (!laptop) return;
  const p = z - 0.158;
  for (const side of [-1, 1])
    box(
      "iron",
      graphite,
      x + side * 0.122,
      y + 0.079,
      z - 0.223,
      0.016,
      0.158,
      0.016,
    );
  box("iron", alloy, x, y + 0.164, p, 0.318, 0.012, 0.17);
  box("iron", ink, x, y + 0.171, p - 0.012, 0.282, 0.003, 0.081);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 15; i++)
      box(
        "iron",
        graphite,
        x + (i - 7) * 0.0185,
        y + 0.174,
        p - 0.043 + 0.016 * j,
        0.016,
        0.003,
        0.013,
      );
  box("iron", 0x767a80, x, y + 0.171, p + 0.055, 0.105, 0.002, 0.051);
  box("iron", ink, x, y + 0.265, p - 0.088, 0.319, 0.195, 0.009);
  const screen = k.decal(x, y + 0.265, p - 0.082, 0.303, 0.177, (c) => {
    c.fillStyle = "#0c1726";
    c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 2; i++) {
      const l = 14 + 382 * i;
      for (let j = 0; j < 2; j++) {
        const top = 31 + 93 * j;
        c.fillStyle = "#162e44";
        c.fillRect(l, top, 355, 82);
        c.fillStyle = j ? "#eb923e" : "#358dd4";
        for (let a = 0; a < 355; a++) {
          const h =
            4 +
            Math.abs(
              Math.sin(a * 37 + i) *
                Math.cos(a * 0.015 + j) *
                Math.sin(a * 0.127),
            ) *
              61;
          c.fillRect(l + a, top + 41 - h * 0.5, 1, h);
        }
        c.fillStyle = "#f0ece3";
        c.fillRect(l + 148, top, 2, 82);
      }
      for (let j = 0; j < 15; j++) {
        c.fillStyle = j === 4 ? "#226ea5" : "#1e3046";
        c.fillRect(l, 237 + j * 17, 355, 16);
        c.fillStyle = "#94aeca";
        c.fillRect(l + 10, 244 + j * 17, 65 + 47 * Math.sin(j * 4.3 + i), 3);
        c.fillRect(l + 162, 244 + j * 17, 40 + 32 * Math.cos(j + i), 3);
        c.fillRect(l + 310, 244 + j * 17, 24, 3);
      }
    }
  });
  const panel = screen.material;
  panel.emissive.set(0xffffff);
  panel.emissiveMap = panel.map;
  panel.emissiveIntensity = 0.84;
}
