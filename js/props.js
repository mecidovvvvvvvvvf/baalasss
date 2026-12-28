import * as THREE from "three";
import { model } from "./models.js";
import { GAME_CONFIG } from "../config/memories.js";
import { createFlowerVase, createHeartMesh, getCorridorFrame } from "./interior.js";

function createTable(w = 1.35, h = 0.78, d = 0.75) {
  const g = new THREE.Group();
  const t = model("table");
  t.scale.set(w, h / 0.788, d);
  g.add(t);
  return g;
}

export function buildProps(scene, interactables) {
  const group = new THREE.Group();
  scene.add(group);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b574, metalness: 0.8, roughness: 0.22 });
  const roseMat = new THREE.MeshStandardMaterial({ color: 0xde8e9a, roughness: 0.42 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfaf2e4, roughness: 0.5 });

  // ── 1. LETTER TABLE (around corridor t = 0.36, left side) ──
  const lf = getCorridorFrame(0.36);
  const letterTablePos = lf.pos.clone().addScaledVector(lf.right, -1.65);
  const letterTable = createTable(1.15, 0.78, 0.65);
  letterTable.position.set(letterTablePos.x, 0, letterTablePos.z);
  letterTable.lookAt(lf.pos.x, 0, lf.pos.z);

  letterTable.add(model("letter", 0.05, 0.79, 0), model("candle", -0.34, 0.79, -0.1));
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffde8a }));
  flame.scale.y = 2;
  flame.position.set(-0.34, 1.04, -0.1);
  letterTable.add(flame);
  group.add(letterTable);
  interactables.push({
    type: "letter",
    mesh: letterTable,
    prompt: GAME_CONFIG.prompts.readLetter,
    radius: 2.5
  });

  // ── 2. MUSIC BOX (around corridor t = 0.58, right side) ──
  const mf = getCorridorFrame(0.58);
  const musicPos = mf.pos.clone().addScaledVector(mf.right, 1.68);
  const musicTable = createTable(0.85, 0.78, 0.62);
  musicTable.position.set(musicPos.x, 0, musicPos.z);
  musicTable.lookAt(mf.pos.x, 0, mf.pos.z);

  musicTable.add(model("musicbox", 0, 0.79, 0));
  const mbHeart = createHeartMesh(0.18, 0xe89ca6, 0x993847, 0.35);
  mbHeart.position.y = 1.16;
  musicTable.add(mbHeart);
  group.add(musicTable);

  interactables.push({
    type: "musicbox",
    mesh: musicTable,
    prompt: GAME_CONFIG.prompts.playMusicBox,
    radius: 2.4
  });

  // ── 3. COLORFUL MULTI-FLOWER BOUQUET TABLE (replaces Memory Book) ──
  const bf = getCorridorFrame(0.79);
  const bookPos = bf.pos.clone().addScaledVector(bf.right, 1.58);
  const bouquetTable = createTable(0.98, 0.78, 0.68);
  bouquetTable.position.set(bookPos.x, 0, bookPos.z);
  bouquetTable.lookAt(bf.pos.x, 0, bf.pos.z);

  const lushBouquet = new THREE.Group();
  lushBouquet.position.set(0, 0.79, 0);

  // Stylish cream ceramic vase with gold rim
  const vMat = new THREE.MeshStandardMaterial({ color: 0xfbf2e6, roughness: 0.3, metalness: 0.08 });
  const vBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.145, 0.34, 16), vMat);
  vBase.position.y = 0.17;
  lushBouquet.add(vBase);
  const vNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.11, 0.11, 16), vMat);
  vNeck.position.y = 0.38;
  lushBouquet.add(vNeck);
  const vRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 20), goldMat);
  vRim.rotation.x = Math.PI / 2;
  vRim.position.y = 0.435;
  lushBouquet.add(vRim);
  const vBand = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.014, 8, 20), new THREE.MeshStandardMaterial({ color: 0xe08294, roughness: 0.45 }));
  vBand.rotation.x = Math.PI / 2;
  vBand.position.y = 0.24;
  lushBouquet.add(vBand);

  // Lush stems, leaves & colorful blossoms (roses, tulips, lavender, daisies, gold & peach blooms)
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f7045, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f8c55, roughness: 0.78 });
  const bloomColors = [0xe84862, 0xf7a2b5, 0xffd56b, 0xfff5e4, 0xb588e8, 0xff9b6b, 0xf25c84, 0xffea94];
  const bloomGeo = new THREE.SphereGeometry(0.062, 10, 8);
  const petalGeo = new THREE.SphereGeometry(0.036, 8, 6);
  const leafGeo = new THREE.SphereGeometry(0.075, 8, 6);
  const stemGeo = new THREE.CylinderGeometry(0.008, 0.01, 0.36, 6);

  // Outer lush foliage ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(0.65, 1.5, 0.25);
    leaf.position.set(Math.cos(a) * 0.16, 0.49, Math.sin(a) * 0.16);
    leaf.rotation.set(Math.sin(a) * 0.65, -a, -Math.cos(a) * 0.65);
    lushBouquet.add(leaf);
  }

  // Dense colorful multi-tiered bouquet (15 blooms)
  for (let i = 0; i < 15; i++) {
    const ring = i === 0 ? 0 : (i < 6 ? 1 : 2);
    const a = ring === 0 ? 0 : (ring === 1 ? ((i - 1) / 5) * Math.PI * 2 : ((i - 6) / 9) * Math.PI * 2 + 0.3);
    const r = ring === 0 ? 0 : (ring === 1 ? 0.105 : 0.205);
    const h = ring === 0 ? 0.72 : (ring === 1 ? 0.66 + (i % 2) * 0.03 : 0.56 + (i % 3) * 0.035);

    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(Math.cos(a) * r * 0.55, 0.48, Math.sin(a) * r * 0.55);
    stem.rotation.z = -Math.cos(a) * r * 1.9;
    stem.rotation.x = Math.sin(a) * r * 1.9;
    lushBouquet.add(stem);

    const bColor = bloomColors[i % bloomColors.length];
    const bMat = new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.45 });
    const bloom = new THREE.Mesh(bloomGeo, bMat);
    bloom.scale.setScalar(ring === 0 ? 1.15 : (ring === 1 ? 1.02 : 0.88));
    bloom.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
    lushBouquet.add(bloom);

    // Inner bright center petal accent
    const center = new THREE.Mesh(petalGeo, new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0xffe478 : 0xfff8f0, roughness: 0.5 }));
    center.position.set(Math.cos(a) * r, h + 0.025, Math.sin(a) * r);
    lushBouquet.add(center);
  }

  bouquetTable.add(lushBouquet);
  group.add(bouquetTable);

  // Cute Teddy Bear sitting near the illuminated arch
  const teddy = new THREE.Group();
  teddy.add(model("teddy"));

  teddy.position.set(-2.35, 0.0, -35.6);
  teddy.rotation.y = 0.65;
  group.add(teddy);
  interactables.push({
    type: "teddy",
    mesh: teddy,
    prompt: GAME_CONFIG.prompts.touchBear,
    radius: 2.5
  });

  // ── 4. GIFT TABLE & ENGAGEMENT RING BOX (center of final rotunda!) ──
  const giftTable = createTable(1.5, 0.82, 0.92);
  giftTable.position.set(0, 0, -37.2);
  group.add(giftTable);

  // Flower Bouquet next to gift box
  const bouquet = createFlowerVase(0xe88c9a, 0xfff5e8);
  bouquet.position.set(-0.48, 0.85, -0.05);
  bouquet.scale.setScalar(0.8);
  giftTable.add(bouquet);

  // Large Ribbon-Wrapped Gift Box
  const giftGroup = new THREE.Group();
  giftGroup.position.set(0.12, 0.85, 0);
  giftTable.add(giftGroup);

  // REAL hollow open-top gift box (bottom + 4 thin outer walls + soft inner velvet lining)
  const boxOuterMat = new THREE.MeshStandardMaterial({ color: 0xf6ece0, roughness: 0.48, metalness: 0.04 });
  const boxInnerMat = new THREE.MeshStandardMaterial({ color: 0x7d3a46, roughness: 0.85, side: THREE.DoubleSide });
  const bw = 0.56, bh = 0.36, bd = 0.56, wt = 0.032;

  const hollowBox = new THREE.Group();
  // Bottom floor
  const bBottom = new THREE.Mesh(new THREE.BoxGeometry(bw, wt, bd), boxOuterMat);
  bBottom.position.y = wt / 2;
  hollowBox.add(bBottom);
  const bInnerFloor = new THREE.Mesh(new THREE.PlaneGeometry(bw - wt * 2, bd - wt * 2), boxInnerMat);
  bInnerFloor.rotation.x = -Math.PI / 2;
  bInnerFloor.position.y = wt + 0.002;
  hollowBox.add(bInnerFloor);

  // Front & Back walls
  const fbGeo = new THREE.BoxGeometry(bw, bh, wt);
  const bFront = new THREE.Mesh(fbGeo, boxOuterMat);
  bFront.position.set(0, bh / 2, bd / 2 - wt / 2);
  const bBack = new THREE.Mesh(fbGeo, boxOuterMat);
  bBack.position.set(0, bh / 2, -bd / 2 + wt / 2);
  hollowBox.add(bFront, bBack);

  // Left & Right walls
  const lrGeo = new THREE.BoxGeometry(wt, bh, bd - wt * 2);
  const bLeft = new THREE.Mesh(lrGeo, boxOuterMat);
  bLeft.position.set(-bw / 2 + wt / 2, bh / 2, 0);
  const bRight = new THREE.Mesh(lrGeo, boxOuterMat);
  bRight.position.set(bw / 2 - wt / 2, bh / 2, 0);
  hollowBox.add(bRight, bLeft);

  // Soft velvet lining on inner faces of all 4 walls
  const inFBGeo = new THREE.PlaneGeometry(bw - wt * 2, bh - wt);
  const inF = new THREE.Mesh(inFBGeo, boxInnerMat);
  inF.position.set(0, bh / 2 + wt / 2, bd / 2 - wt - 0.002);
  inF.rotation.y = Math.PI;
  const inB = new THREE.Mesh(inFBGeo, boxInnerMat);
  inB.position.set(0, bh / 2 + wt / 2, -bd / 2 + wt + 0.002);
  const inLRGeo = new THREE.PlaneGeometry(bd - wt * 2, bh - wt);
  const inL = new THREE.Mesh(inLRGeo, boxInnerMat);
  inL.position.set(-bw / 2 + wt + 0.002, bh / 2 + wt / 2, 0);
  inL.rotation.y = Math.PI / 2;
  const inR = new THREE.Mesh(inLRGeo, boxInnerMat);
  inR.position.set(bw / 2 - wt - 0.002, bh / 2 + wt / 2, 0);
  inR.rotation.y = -Math.PI / 2;
  hollowBox.add(inF, inB, inL, inR);

  // Crisp gold top rim edges framing the hollow opening
  const rimFBGeo = new THREE.BoxGeometry(bw + 0.008, 0.016, wt + 0.008);
  const rF = new THREE.Mesh(rimFBGeo, goldMat);
  rF.position.set(0, bh, bd / 2 - wt / 2);
  const rB = new THREE.Mesh(rimFBGeo, goldMat);
  rB.position.set(0, bh, -bd / 2 + wt / 2);
  const rimLRGeo = new THREE.BoxGeometry(wt + 0.008, 0.016, bd);
  const rL = new THREE.Mesh(rimLRGeo, goldMat);
  rL.position.set(-bw / 2 + wt / 2, bh, 0);
  const rR = new THREE.Mesh(rimLRGeo, goldMat);
  rR.position.set(bw / 2 - wt / 2, bh, 0);
  hollowBox.add(rF, rB, rL, rR);

  giftGroup.add(hollowBox);

  // Hinged Gift Lid
  const giftLidPivot = new THREE.Group();
  giftLidPivot.position.set(0, 0.36, -0.28);
  giftLidPivot.add(model("giftlid", 0, 0.05, 0.28));
  giftGroup.add(giftLidPivot);

  // Ribbons that unwrap & slide off
  const ribbonX = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.08), goldMat);
  ribbonX.position.set(0, 0.24, 0);
  giftGroup.add(ribbonX);
  const ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.62), goldMat);
  ribbonZ.position.set(0, 0.24, 0);
  giftGroup.add(ribbonZ);
  const bowTop = createHeartMesh(0.18, 0xe8c47a, 0x997028, 0.2);
  bowTop.position.set(0, 0.54, 0);
  bowTop.rotation.x = Math.PI / 2;
  giftGroup.add(bowTop);

  // Inner Velvet Ring Box (rises out of large gift box!)
  const ringBoxGroup = new THREE.Group();
  ringBoxGroup.position.set(0, 0.16, 0);
  giftGroup.add(ringBoxGroup);

  ringBoxGroup.add(model("rbbase"));

  const rbLidPivot = new THREE.Group();
  rbLidPivot.position.set(0, 0.05, -0.11);
  rbLidPivot.add(model("rblid", 0, 0.035, 0.11));
  ringBoxGroup.add(rbLidPivot);

  // Detailed Sparkling Diamond Ring
  const ringGroup = new THREE.Group();
  ringGroup.position.set(0, 0.08, 0);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 14, 32), goldMat);
  band.rotation.x = 0.2;
  ringGroup.add(band);

  // Prong setting
  const setting = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.022, 8), goldMat);
  setting.position.set(0, 0.058, 0.012);
  ringGroup.add(setting);

  // Faceted Diamond
  const diamondMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xdff2ff,
    emissiveIntensity: 0.65,
    metalness: 0.1,
    roughness: 0.02,
    transmission: 0.85,
    thickness: 0.15
  });
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 1), diamondMat);
  diamond.position.set(0, 0.082, 0.014);
  diamond.scale.set(1, 1.15, 1);
  ringGroup.add(diamond);

  const ringLight = new THREE.PointLight(0xeef8ff, 0, 5.5, 1.8);
  ringLight.position.set(0, 0.18, 0.12);
  ringGroup.add(ringLight);

  ringBoxGroup.add(ringGroup);

  interactables.push({
    type: "gift",
    mesh: giftTable,
    prompt: GAME_CONFIG.prompts.openGift,
    radius: 3.1
  });

  return {
    group,
    mbHeart,
    teddy,
    giftTable,
    giftLidPivot,
    ribbonX,
    ribbonZ,
    bowTop,
    ringBoxGroup,
    rbLidPivot,
    ringGroup,
    ringLight,
    flame
  };
}
