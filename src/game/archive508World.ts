import { publicUrl } from "./constants";
import { materialURL } from "./roomMaterials";
import * as THREE from "three";
import { archiveFiles, archiveVertices, watchArchiveSign } from "./archive508";

export function buildArchive508(small: boolean) {
  const group = new THREE.Group();
  group.name = "F5-508";
  const data = archiveVertices(small);
  const extra = ["R07", "R08", "R02", "R04"];
  const batches: number[][] = Array.from({ length: 6 + extra.length }, () => []);
  const color = new THREE.Color();
  for (let i = 0; i < data.length; i += 8) {
    const u = data[i + 6],
      batch = u < 0 ? 0 : 1 + Math.floor(u / 2);
    color.setRGB(data[i + 3], data[i + 4], data[i + 5], THREE.SRGBColorSpace);
    batches[batch].push(
      data[i],
      data[i + 1],
      data[i + 2],
      color.r,
      color.g,
      color.b,
      u - Math.max(0, batch - 1) * 2,
      data[i + 7],
    );
  }
  const meshes = batches.map((values, i) => {
    const buffer = new THREE.InterleavedBuffer(new Float32Array(values), 8);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.InterleavedBufferAttribute(buffer, 3, 0));
    geo.setAttribute("color", new THREE.InterleavedBufferAttribute(buffer, 3, 3));
    geo.setAttribute("uv", new THREE.InterleavedBufferAttribute(buffer, 2, 6));
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    );
    mesh.name = ["furniture", "files", "archive.digitization", "bundles", "surfaces", ...extra, "archive.paper"][i];
    group.add(mesh);
    return mesh;
  });
  const manager = new THREE.LoadingManager();
  const ready = new Promise<void>(resolve => { manager.onLoad = () => resolve(); });
  const loader = new THREE.TextureLoader(manager);
  let disposed = false;
  const versions = meshes.map(() => 0);
  function setMap(batch: number, url: string) {
    const mat = meshes[batch].material;
    const version = ++versions[batch];
    if (!mat.map) mat.color.setHex(batch === 4 ? 0x7c7866 : batch === 2 ? 0xf7f4ea : 0xab8662);
    loader.load(url, (loaded) => {
      let texture: THREE.Texture = loaded;
      if (disposed || version !== versions[batch]) {
        texture.dispose();
        return;
      }
      if (batch === 2 && small) {
        // Keep the source vector, upload a single bounded landscape A4 to the GPU.
        const sheet = document.createElement("canvas");
        sheet.width = 396;
        sheet.height = 280;
        const ctx = sheet.getContext("2d");
        if (ctx) {
          ctx.drawImage(loaded.image, 0, 0, 396, 280);
          texture.dispose();
          texture = new THREE.CanvasTexture(sheet);
          texture.needsUpdate = true;
        }
      }
      if (!small) texture.anisotropy = 4;
      texture.colorSpace = THREE.SRGBColorSpace;
      mat.map?.dispose();
      mat.color.setHex(0xffffff);
      mat.map = texture;
      mat.needsUpdate = true;
    });
  }
  extra.forEach((code, i) => setMap(5 + i, materialURL(code)));
  setMap(5 + extra.length, publicUrl("f5-508/paper-details.svg"));
  setMap(1, archiveFiles(small, "files"));
  setMap(3, archiveFiles(small, "bundles"));
  setMap(4, archiveFiles(small, "surfaces"));
  const stop = watchArchiveSign((url) => setMap(2, url));
  return {
    group, ready,
    dispose() {
      disposed = true;
      stop();
      group.removeFromParent();
      for (const { geometry, material } of meshes) {
        material.map?.dispose();
        material.dispose();
        geometry.dispose();
      }
    },
  };
}
