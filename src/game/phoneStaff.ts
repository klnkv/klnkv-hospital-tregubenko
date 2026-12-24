import * as T from "three";
import { episodeSet, type StaffId } from "./episodeSets";
import { disposeSet } from "./setKit";

// Convert the same placements to the interleaved format of the phone's existing
// WebGL1 shader. The full scene viewer still uses the textured Three.js data.
export function staffBuffer(gl: WebGLRenderingContext, key: StaffId) {
  const g = episodeSet(key);
  if (key !== "F2-TOMA") g.rotation.y = Math.PI;
  g.updateMatrixWorld(true);
  const data: number[] = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    base = new T.Color(),
    color = new T.Color(),
    mat = new T.Matrix4(),
    normal = new T.Matrix3();
  const dir = new T.Vector3(-0.38, 0.87, 0.34).normalize();
  g.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    const { geometry: geo } = obj;
    const total = obj instanceof T.InstancedMesh ? obj.count : 1;
    for (let j = 0; j < total; j++) {
      if (obj instanceof T.InstancedMesh) {
        obj.getMatrixAt(j, mat);
        mat.premultiply(obj.matrixWorld);
        obj.getColorAt(j, base);
      } else {
        mat.copy(obj.matrixWorld);
        base.copy(obj.material.color);
      }
      normal.getNormalMatrix(mat);
      for (
        let i = 0;
        i < (geo.index?.count ?? geo.attributes.position.count);
        i++
      ) {
        const k = geo.index ? geo.index.getX(i) : i;
        p.fromBufferAttribute(geo.attributes.position, k).applyMatrix4(mat);
        n.fromBufferAttribute(geo.attributes.normal, k).applyNormalMatrix(
          normal,
        );
        const light = obj.material.isMeshBasicMaterial
          ? 1
          : 0.37 + 0.64 * Math.max(0, n.dot(dir));
        color
          .copy(base)
          .multiplyScalar(light * (0.7 + Math.min(0.3, p.y)))
          .convertLinearToSRGB();
        data.push(p.x, p.y, p.z, color.r, color.g, color.b);
      }
    }
  });
  disposeSet(g);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  return { buffer, count: data.length / 6 };
}
