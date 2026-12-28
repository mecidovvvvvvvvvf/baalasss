import * as THREE from "three";
import { GLTFLoader } from "../vendor/loaders/GLTFLoader.js";
const LIB = {};
export async function loadModels() {
  const l = new GLTFLoader();
  for (const g of await Promise.all(["props", "nurcan"].map((n) => l.loadAsync(`models/${n}.glb`))))
    g.scene.children.slice().forEach((c) => (LIB[c.name] = c));
}
export function model(name, x = 0, y = 0, z = 0) {
  const m = LIB[name].clone();
  m.position.set(x, y, z);
  return m;
}
export function useModel(character) {
  const root = character.root, old = character.update, m = model("nurcan");
  root.children.forEach((c) => (c.visible = false));
  // Refine Nurcan's skin, warm chestnut hair, hazel eyes & soft rosy lips to match reference photos
  m.traverse((c) => {
    if (!c.isMesh || !c.material) return;
    const mats = Array.isArray(c.material) ? c.material : [c.material];
    mats.forEach((mat) => {
      const name = mat.name || "";
      if (name.startsWith("me8b99a")) {
        // Bright warm fair-peach skin
        mat.color.setHex(0xf2d2c3);
        mat.roughness = 0.62;
        if (mat.emissive) mat.emissive.setHex(0x1f1411);
      } else if (name.startsWith("m4a2a1c")) {
        // Light-to-medium warm chestnut / honey-brown hair
        mat.color.setHex(0x8d6643);
        mat.roughness = 0.56;
        if (mat.emissive) mat.emissive.setHex(0x140d07);
      } else if (name.startsWith("m4a2c18")) {
        // Warm dark hazel-brown iris
        mat.color.setHex(0x4f3524);
        mat.roughness = 0.2;
      } else if (name.startsWith("mb9566a")) {
        // Soft natural rosy-pink lips
        mat.color.setHex(0xd4828c);
        mat.roughness = 0.42;
      } else if (name.startsWith("m231712")) {
        // Soft warm dark brown brows & lashes
        mat.color.setHex(0x3a291f);
        mat.roughness = 0.4;
      }
    });
  });
  root.add(m);
  const [aL, aR, lL, lR, head] = ["armL", "armR", "legL", "legR", "head"].map((n) => m.getObjectByName(n));
  character.update = (dt, t, speed = 0, jump = false, mode = "normal") => {
    old(dt, t, speed, jump, mode);
    const s = Math.sin(t * 7) * Math.min(speed / 3.2, 1) * 0.45;
    lL.rotation.x = s; lR.rotation.x = -s;
    aL.rotation.x = -s * 0.7; aR.rotation.x = s * 0.7;
    aR.rotation.z = mode === "normal" ? 0 : 1.9 + Math.sin(t * 6) * 0.25;
    head.rotation.y = Math.sin(t * 0.6) * 0.12;
    m.position.y = Math.sin(t * 1.8) * 0.004;
  };
}

export function scatter(parent, name, list) {
  const m = LIB[name], d = new THREE.Object3D();
  m.updateMatrixWorld(true);
  m.traverse((c) => {
    if (!c.isMesh) return;
    const im = new THREE.InstancedMesh(c.geometry, c.material, list.length);
    list.forEach(([x, z, s = 1, r = 0], i) => {
      d.position.set(x, 0, z); d.scale.setScalar(s); d.rotation.y = r; d.updateMatrix();
      im.setMatrixAt(i, d.matrix.clone().multiply(c.matrixWorld));
    });
    parent.add(im);
  });
}
