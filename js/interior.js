import * as THREE from "three";
import { model } from "./models.js";
import { Reflector } from "../vendor/three/Reflector.js";
import { makePlasterTexture, makeRugTexture, makeWoodTexture } from "./textures.js";

// Smooth slightly curved path for the memory corridor (approx. 29m long)
export const CORRIDOR_HALF_WIDTH = 2.65;
export const CORRIDOR_HEIGHT = 3.8;
export const corridorCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, -5.5),
  new THREE.Vector3(1.15, 0, -12.5),
  new THREE.Vector3(0.45, 0, -20.0),
  new THREE.Vector3(-0.95, 0, -27.2),
  new THREE.Vector3(0, 0, -34.5)
]);

export function getCorridorFrame(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const pos = corridorCurve.getPoint(clamped);
  const tan = corridorCurve.getTangent(clamped).normalize();
  // right vector perpendicular to tangent on XZ plane
  const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
  return { pos, tan, right };
}

export function createHeartMesh(scale = 1, color = 0xd98c97, emissive = 0x5c202a, emissiveIntensity = 0.25) {
  const s = new THREE.Shape();
  s.moveTo(0, 0.25);
  s.bezierCurveTo(0, 0.55, -0.5, 0.55, -0.5, 0.18);
  s.bezierCurveTo(-0.5, -0.15, 0, -0.42, 0, -0.62);
  s.bezierCurveTo(0, -0.42, 0.5, -0.15, 0.5, 0.18);
  s.bezierCurveTo(0.5, 0.55, 0, 0.55, 0, 0.25);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3
  });
  geo.center();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness: 0.35,
    metalness: 0.15
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(scale);
  return mesh;
}

export function createFlowerVase(petalColor, vaseColor) {
  return new THREE.Group().add(model("vase"));
  const g = new THREE.Group();
  const vaseMat = new THREE.MeshStandardMaterial({ color: vaseColor, roughness: 0.32, metalness: 0.08 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 16), vaseMat);
  base.position.y = 0.21;
  g.add(base);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.16, 16), vaseMat);
  neck.position.y = 0.48;
  g.add(neck);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4f7c54, roughness: 0.85 });
  const colors = [petalColor, 0xfff0f2, 0xffe2a8];
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const tilt = 0.18 + (i % 2) * 0.14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.42, 6), stemMat);
    stem.position.set(Math.cos(ang) * 0.06, 0.66, Math.sin(ang) * 0.06);
    stem.rotation.z = Math.cos(ang) * tilt;
    stem.rotation.x = Math.sin(ang) * tilt;
    g.add(stem);

    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 10),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.55 })
    );
    bloom.position.set(Math.cos(ang) * (0.14 + (i % 2) * 0.05), 0.86 + (i % 3) * 0.04, Math.sin(ang) * (0.14 + (i % 2) * 0.05));
    g.add(bloom);
  }
  return g;
}

export function createPottedPlant(s = 1) {
  const p = new THREE.Group().add(model("plant"));
  p.scale.setScalar(s);
  return p;
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.36, 14),
    new THREE.MeshStandardMaterial({ color: 0xe6d3bc, roughness: 0.75 })
  );
  pot.position.y = 0.18;
  g.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x497553, roughness: 0.78 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), leafMat);
    leaf.scale.set(0.7, 1.5, 0.35);
    leaf.position.set(Math.cos(a) * 0.14, 0.56 + (i % 2) * 0.12, Math.sin(a) * 0.14);
    leaf.rotation.z = -Math.cos(a) * 0.5;
    leaf.rotation.x = Math.sin(a) * 0.5;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildInterior(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const woodTex = makeWoodTexture(4, 14);
  const floorMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0.05 });
  const wallTex = makePlasterTexture("#f7efe2", "#e8d8c2", 2, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85, side: THREE.DoubleSide });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xfbf5ec, roughness: 0.9, side: THREE.DoubleSide });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4b072, metalness: 0.72, roughness: 0.28 });
  const creamWood = new THREE.MeshStandardMaterial({ color: 0xf2e6d5, roughness: 0.55 });

  // ── 1. SPACIOUS ENTRANCE HALL (x: -3.4..3.4, z: -5.5..+2.0) ──
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 8.0), floorMat);
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(0, 0.01, -1.75);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  const hallCeil = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 8.0), ceilMat);
  hallCeil.rotation.x = Math.PI / 2;
  hallCeil.position.set(0, CORRIDOR_HEIGHT, -1.75);
  group.add(hallCeil);

  // Side walls of entrance hall
  const hallWallGeo = new THREE.BoxGeometry(0.25, CORRIDOR_HEIGHT, 7.6);
  const hwL = new THREE.Mesh(hallWallGeo, wallMat);
  hwL.position.set(-3.4, CORRIDOR_HEIGHT / 2, -1.75);
  group.add(hwL);
  const hwR = new THREE.Mesh(hallWallGeo, wallMat);
  hwR.position.set(3.4, CORRIDOR_HEIGHT / 2, -1.75);
  group.add(hwR);

  // Transition shoulder walls framing the curved corridor opening
  [-2.95, 2.95].forEach((sx) => {
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.1, CORRIDOR_HEIGHT, 0.25), wallMat);
    shoulder.position.set(sx, CORRIDOR_HEIGHT / 2, -5.5);
    group.add(shoulder);
  });

  // Soft Entrance Rug
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 4.4),
    new THREE.MeshStandardMaterial({ map: makeRugTexture(1), roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.025, -1.6);
  group.add(rug);

  // ★ LARGE DECORATIVE REAL-TIME MIRROR (left wall of entrance hall) ★
  // Reflector renders Nurcan's full 3D model in real time!
  const mirrorFrameGroup = new THREE.Group();
  const mirrorGeo = new THREE.PlaneGeometry(1.45, 2.25);
  const mirror = new Reflector(mirrorGeo, {
    multisample: 0,
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0xeae5df
  });
  mirror.position.set(0, 1.32, 0.06);
  mirrorFrameGroup.add(mirror);

  // Decorative champagne-gold mirror frame
  const mfTop = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 0.12), goldMat);
  mfTop.position.set(0, 2.46, 0.03);
  mirrorFrameGroup.add(mfTop);
  const mfBot = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 0.12), goldMat);
  mfBot.position.set(0, 0.18, 0.03);
  mirrorFrameGroup.add(mfBot);
  [-0.78, 0.78].forEach((fx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.38, 0.12), goldMat);
    side.position.set(fx, 1.32, 0.03);
    mirrorFrameGroup.add(side);
  });
  mirrorFrameGroup.position.set(-3.24, 0, -1.65);
  mirrorFrameGroup.rotation.y = Math.PI / 2;
  group.add(mirrorFrameGroup);

  // Shoe Rack (right wall of entrance hall)
  const rack = new THREE.Group();
  const rackTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.48), creamWood);
  rackTop.position.y = 0.56;
  rack.add(rackTop);
  const rackMid = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.44), creamWood);
  rackMid.position.y = 0.24;
  rack.add(rackMid);
  [[-0.68, -0.18], [0.68, -0.18], [-0.68, 0.18], [0.68, 0.18]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), creamWood);
    leg.position.set(lx, 0.28, lz);
    rack.add(leg);
  });
  // Cute tiny shoes
  const shoeMat1 = new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.5 });
  const shoeMat2 = new THREE.MeshStandardMaterial({ color: 0x6a5344, roughness: 0.55 });
  [[-0.36, 0.30, shoeMat1], [-0.14, 0.30, shoeMat1], [0.22, 0.30, shoeMat2], [0.44, 0.30, shoeMat2]].forEach(([sx, sy, sm]) => {
    const shoe = model("shoe");
    shoe.position.set(sx, sy, 0);
    rack.add(shoe);
  });
  rack.position.set(3.05, 0, -1.65);
  rack.rotation.y = -Math.PI / 2;
  group.add(rack);

  // Flower Vase on pedestal in entrance hall
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.85, 16), creamWood);
  ped.position.set(2.55, 0.425, -4.1);
  group.add(ped);
  const hallVase = createFlowerVase(0xf2a7b3);
  hallVase.position.set(2.55, 0.85, -4.1);
  group.add(hallVase);

  // Decorative plants flanking entrance
  const plantL = createPottedPlant(1.1);
  plantL.position.set(-2.65, 0, 0.9);
  group.add(plantL);
  const plantR = createPottedPlant(1.1);
  plantR.position.set(2.65, 0, 0.9);
  group.add(plantR);

  // Heart-shaped decoration above entrance mirror area
  const hallHeart = createHeartMesh(0.55, 0xe08f9b, 0x993847, 0.35);
  hallHeart.position.set(3.22, 2.25, -1.65);
  hallHeart.rotation.y = -Math.PI / 2;
  group.add(hallHeart);

  // Hanging Chandelier Lights in Entrance Hall
  const addChandelier = (pos) => {
    const cg = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 8), goldMat);
    cord.position.y = CORRIDOR_HEIGHT - 0.42;
    cg.add(cord);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.025, 10, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = CORRIDOR_HEIGHT - 0.86;
    cg.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffe8ba })
      );
      bulb.position.set(Math.cos(a) * 0.45, CORRIDOR_HEIGHT - 0.82, Math.sin(a) * 0.45);
      cg.add(bulb);
    }
    const pl = new THREE.PointLight(0xffe0ac, 2.2, 11, 1.5);
    pl.position.set(0, CORRIDOR_HEIGHT - 1.0, 0);
    cg.add(pl);
    cg.position.copy(pos);
    group.add(cg);
  };
  addChandelier(new THREE.Vector3(0, 0, -1.7));

  // ── 2. SLIGHTLY CURVED MEMORY CORRIDOR (~29m long) ──
  const segs = 36;
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8a5442, roughness: 0.85 });
  const runnerMat = new THREE.MeshStandardMaterial({ map: makeRugTexture(1), roughness: 0.94 });

  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const f0 = getCorridorFrame(t0);
    const f1 = getCorridorFrame(t1);
    const mid = f0.pos.clone().lerp(f1.pos, 0.5);
    const segLen = f0.pos.distanceTo(f1.pos) + 0.08;
    const yaw = Math.atan2(f1.pos.x - f0.pos.x, f1.pos.z - f0.pos.z);

    const sg = new THREE.Group();
    sg.position.copy(mid);
    sg.rotation.y = yaw;

    // Floor segment
    const fl = new THREE.Mesh(new THREE.BoxGeometry(CORRIDOR_HALF_WIDTH * 2 + 0.4, 0.1, segLen + 0.3), floorMat);
    fl.position.y = -0.04 - (i % 2) * 0.003;
    fl.receiveShadow = true;
    sg.add(fl);

    // Soft center runner rug
    const rn = new THREE.Mesh(new THREE.PlaneGeometry(1.55, segLen), runnerMat);
    rn.rotation.x = -Math.PI / 2;
    rn.position.y = 0.025;
    sg.add(rn);

    // Ceiling segment
    const ce = new THREE.Mesh(new THREE.BoxGeometry(CORRIDOR_HALF_WIDTH * 2 + 0.4, 0.14, segLen + 0.3), ceilMat);
    ce.position.y = CORRIDOR_HEIGHT + 0.06 + (i % 2) * 0.003;
    sg.add(ce);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(CORRIDOR_HALF_WIDTH * 2 + 0.7, 0.14, segLen + 0.16), roofMat);
    roof.position.y = CORRIDOR_HEIGHT + 0.22 + (i % 2) * 0.004;
    sg.add(roof);

    // Left & Right Walls
    [-CORRIDOR_HALF_WIDTH, CORRIDOR_HALF_WIDTH].forEach((wx) => {
      const a = f0.pos.clone().addScaledVector(f0.right, wx);
      const b = f1.pos.clone().addScaledVector(f1.right, wx);
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.18, CORRIDOR_HEIGHT, a.distanceTo(b) + 0.14), wallMat);
      w.position.lerpVectors(a, b, 0.5).setY(CORRIDOR_HEIGHT / 2);
      w.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      group.add(w);
    });

    // Subtle decorative ceiling beam & hanging fairy bulb every 4 segments
    if (i % 4 === 2 && i < segs - 2) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(CORRIDOR_HALF_WIDTH * 2, 0.16, 0.18), creamWood);
      beam.position.y = CORRIDOR_HEIGHT - 0.08;
      sg.add(beam);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), goldMat);
      cord.position.y = CORRIDOR_HEIGHT - 0.35;
      sg.add(cord);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffebb8 }));
      bulb.position.y = CORRIDOR_HEIGHT - 0.65;
      sg.add(bulb);
      if (i % 8 === 2) {
        const pl = new THREE.PointLight(0xffdfaa, 1.8, 12, 1.6);
        pl.position.set(0, CORRIDOR_HEIGHT - 0.9, 0);
        sg.add(pl);
      }
    }

    // Wall sconces every 6 segments
    if (i % 6 === 3) {
      [-CORRIDOR_HALF_WIDTH + 0.16, CORRIDOR_HALF_WIDTH - 0.16].forEach((sx) => {
        const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe4ad }));
        sconce.position.set(sx, 2.15, 0);
        sg.add(sconce);
      });
    }

    group.add(sg);
  }

  // ── 3. FINAL SURPRISE ROTUNDA (around z = -34.5) ──
  const rotundaCenter = new THREE.Vector3(0, 0, -37.2);
  const rotFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.12, 28), floorMat);
  rotFloor.position.set(rotundaCenter.x, -0.05, rotundaCenter.z);
  rotFloor.receiveShadow = true;
  group.add(rotFloor);

  const rotCeil = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.18, 28), ceilMat);
  rotCeil.position.set(rotundaCenter.x, CORRIDOR_HEIGHT + 0.08, rotundaCenter.z);
  group.add(rotCeil);

  // Rotunda curved wall panels with a wide open Fairy-Tale Window at the back (facing -Z)
  for (let a = 0; a < 10; a++) {
    const angle = (a / 10) * Math.PI * 2;
    // Leave entrance opening facing +Z (~0) and back window facing -Z (~PI)
    const distFromFront = Math.min(Math.abs(angle), Math.abs(angle - Math.PI * 2));
    const distFromBack = Math.abs(angle - Math.PI);
    if (distFromFront < 0.7 || distFromBack < 0.42) continue;
    const wp = new THREE.Mesh(new THREE.BoxGeometry(2.6, CORRIDOR_HEIGHT, 0.2), wallMat);
    wp.position.set(
      rotundaCenter.x + Math.sin(angle) * 4.2,
      CORRIDOR_HEIGHT / 2,
      rotundaCenter.z + Math.cos(angle) * 4.2
    );
    wp.rotation.y = angle;
    group.add(wp);
  }

  const shellMat = new THREE.MeshStandardMaterial({ color: 0xf3e9dc, roughness: 0.8, side: THREE.DoubleSide });
  [[0.58, Math.PI - 0.94], [Math.PI + 0.36, Math.PI - 0.94]].forEach(([a, len]) => {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, CORRIDOR_HEIGHT, 40, 1, true, a, len), shellMat);
    shell.position.set(rotundaCenter.x, CORRIDOR_HEIGHT / 2, rotundaCenter.z);
    group.add(shell);
  });
  [-2.55, 2.55].forEach((x) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.2, CORRIDOR_HEIGHT, 1.7), shellMat);
    side.position.set(x, CORRIDOR_HEIGHT / 2, -33.9);
    group.add(side);
  });

  const roofDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 4.75, 0.14, 40), roofMat);
  roofDisc.position.set(rotundaCenter.x, CORRIDOR_HEIGHT + 0.3, rotundaCenter.z);
  group.add(roofDisc);

  // Back Fairy-Tale Window Frame (looking out at starry sky & moon!)
  const winFrame = new THREE.Group();
  const wfL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.8, 0.22), creamWood);
  wfL.position.set(-1.55, 1.9, 0);
  winFrame.add(wfL);
  const wfR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.8, 0.22), creamWood);
  wfR.position.set(1.55, 1.9, 0);
  winFrame.add(wfR);
  const wfB = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 0.24), creamWood);
  wfB.position.set(0, 0.45, 0);
  winFrame.add(wfB);
  const wfT = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 0.24), creamWood);
  wfT.position.set(0, 3.68, 0);
  winFrame.add(wfT);
  winFrame.position.set(0, 0, -41.2);
  group.add(winFrame);

  // Soft warm spotlight illuminating the final rotunda
  const rotLight = new THREE.PointLight(0xffe5b8, 2.8, 14, 1.4);
  rotLight.position.set(0, 3.25, -36.6);
  group.add(rotLight);

  // Illuminated Decorative Arch leading into the final rotunda
  const archGroup = new THREE.Group();
  const archOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.12, 12, 36, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xf7e6c4, emissive: 0xffd58a, emissiveIntensity: 0.45 })
  );
  archOuter.position.y = 1.65;
  archGroup.add(archOuter);
  [-2.15, 2.15].forEach((ax) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.65, 12), creamWood);
    col.position.set(ax, 0.825, 0);
    archGroup.add(col);
  });
  // Fairy bulb garland along arch
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c4 }));
    b.position.set(Math.cos(a) * 2.15, 1.65 + Math.sin(a) * 2.15, 0.14);
    archGroup.add(b);
  }
  archGroup.position.set(0, 0, -33.6);
  group.add(archGroup);

  // Large Illuminated Heart hovering gently behind the gift table
  const bigHeart = createHeartMesh(1.35, 0xe88c9a, 0xd4556a, 0.65);
  bigHeart.position.set(0, 2.35, -39.2);
  group.add(bigHeart);

  return {
    group,
    mirror,
    bigHeart,
    rotundaCenter
  };
}
