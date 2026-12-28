import * as THREE from "three";
import { GAME_CONFIG } from "../config/memories.js";
import { CORRIDOR_HALF_WIDTH, createFlowerVase, createHeartMesh, getCorridorFrame } from "./interior.js";
import { makeMessageBoardTexture, makePlaqueTexture } from "./textures.js";

export function buildGallery(scene, interactables, textureLoader) {
  const group = new THREE.Group();
  scene.add(group);

  const goldFrameMat = new THREE.MeshStandardMaterial({ color: 0xd4b072, metalness: 0.65, roughness: 0.3 });
  const creamFrameMat = new THREE.MeshStandardMaterial({ color: 0xf7eee0, roughness: 0.55 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.65 });

  const photoItems = [];

  const createFramedPhoto = (mem, width, height, frameStyle = "gold") => {
    const fg = new THREE.Group();
    const fMat = new THREE.MeshStandardMaterial({ color: 0x4a2e20, roughness: 0.45 });
    const border = 0.08;
    const back = new THREE.Mesh(new THREE.BoxGeometry(width + border * 2, height + border * 2, 0.06), fMat);
    fg.add(back);

    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }));
    const trim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xc9a14f }));
    trim.scale.set(width + 0.05, height + 0.05, 1);
    trim.position.z = 0.033;
    fg.add(trim);
    const photoMat = plane.material;
    const tex = textureLoader.load(mem.image, (loaded) => {
      const img = loaded.image;
      if (img && img.width && img.height) {
        const aspect = img.width / img.height;
        let nw = width;
        let nh = height;
        if (aspect >= 1) {
          nw = Math.max(width, height);
          nh = nw / aspect;
        } else {
          nh = Math.max(width, height);
          nw = nh * aspect;
        }
        trim.scale.set(nw + 0.05, nh + 0.05, 1);
        plane.geometry.dispose();
        plane.geometry = new THREE.PlaneGeometry(nw, nh);
        back.geometry.dispose();
        back.geometry = new THREE.BoxGeometry(nw + border * 2, nh + border * 2, 0.06);
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    photoMat.map = tex;
    plane.position.z = 0.036;
    fg.add(plane);

    // Subtle soft glow light activated when player approaches
    const glow = new THREE.PointLight(0xffe4b8, 0.25, 4.2, 2);
    glow.position.set(0, 0.1, 0.55);

    photoItems.push({ group: fg, mat: photoMat, glow, data: mem });
    return fg;
  };

  // 1. Large Portrait of the Couple (entrance hall back wall, welcoming player into corridor)
  const coupleFrame = createFramedPhoto(GAME_CONFIG.couplePortrait, 1.55, 1.92, "gold");
  coupleFrame.position.set(-2.35, 1.85, -5.32);
  group.add(coupleFrame);
  interactables.push({
    type: "photo",
    data: GAME_CONFIG.couplePortrait,
    mesh: coupleFrame,
    prompt: GAME_CONFIG.prompts.viewPhoto,
    radius: 3.1
  });

  // 2. Small, Medium & Large Memory Frames Along Curved Corridor
  GAME_CONFIG.memories.forEach((mem, idx) => {
    const dims =
      mem.size === "large" ? [1.28, 1.28] :
      mem.size === "medium" ? [0.96, 0.96] :
      [0.72, 0.72];

    const f = getCorridorFrame(mem.t);
    const sideSign = mem.side === "left" ? -1 : 1;
    const wallOffset = CORRIDOR_HALF_WIDTH - 0.24;
    const pos = f.pos.clone().addScaledVector(f.right, sideSign * wallOffset);
    pos.y = 1.72 + (idx % 2 === 0 ? 0.06 : -0.04);

    const frame = createFramedPhoto(mem, dims[0], dims[1], idx % 2 === 0 ? "gold" : "cream");
    frame.position.copy(pos);
    // Face inward toward corridor center
    const lookTarget = f.pos.clone();
    lookTarget.y = pos.y;
    frame.lookAt(lookTarget);
    group.add(frame);

    interactables.push({
      type: "photo",
      data: mem,
      mesh: frame,
      prompt: GAME_CONFIG.prompts.viewPhoto,
      radius: 2.9
    });
  });

  // 3. Hanging Photo Strips suspended from corridor ceiling
  GAME_CONFIG.photoStrips.forEach((strip, idx) => {
    const stripPositions = [0.24, 0.56, 0.81];
    const f = getCorridorFrame(stripPositions[idx % stripPositions.length]);
    const sideSign = idx % 2 === 0 ? 1 : -1;
    const pos = f.pos.clone().addScaledVector(f.right, sideSign * 1.45);
    const sg = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 6), goldFrameMat);
    cord.position.y = 3.25;
    sg.add(cord);

    const tex = textureLoader.load(strip.image);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 1.26), mat);
    mesh.position.y = 2.15;
    sg.add(mesh);

    sg.position.copy(pos);
    sg.rotation.y = Math.atan2(f.tan.x, f.tan.z) + 0.28 * sideSign;
    group.add(sg);

    photoItems.push({ group: sg, mat, glow: null, data: strip, swingPhase: idx * 2.1 });
    interactables.push({
      type: "photo",
      data: strip,
      mesh: sg,
      prompt: GAME_CONFIG.prompts.viewPhoto,
      radius: 2.6
    });
  });

  // 5. Heart Wall Decorations along corridor
  [0.09, 0.39, 0.56, 0.81].forEach((t, i) => {
    const f = getCorridorFrame(t);
    const sideSign = i % 2 === 0 ? 1 : -1;
    const pos = f.pos.clone().addScaledVector(f.right, sideSign * (CORRIDOR_HALF_WIDTH - 0.18));
    pos.y = 2.42;
    const h = createHeartMesh(0.32, 0xe89ca6, 0x993847, 0.32);
    h.position.copy(pos);
    const lt = f.pos.clone();
    lt.y = pos.y;
    h.lookAt(lt);
    group.add(h);
  });

  // 6. Flower Vases on Slim Pedestals inside corridor
  [0.20, 0.46, 0.74].forEach((t, i) => {
    const f = getCorridorFrame(t);
    const sideSign = i % 2 === 0 ? -1 : 1;
    const pos = f.pos.clone().addScaledVector(f.right, sideSign * (CORRIDOR_HALF_WIDTH - 0.55));
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.78, 12), whiteMat);
    ped.position.set(pos.x, 0.39, pos.z);
    group.add(ped);
    const vase = createFlowerVase(i === 1 ? 0xffe0a8 : 0xf4b2bd);
    vase.position.set(pos.x, 0.78, pos.z);
    group.add(vase);
  });

  // 7. Final Message Board — centered hanging stage-curtain sign suspended by two gold ropes
  const boardTex = makeMessageBoardTexture(GAME_CONFIG.finalBoard.title, GAME_CONFIG.finalBoard.body);
  const boardMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    emissive: new THREE.Color(0xffe9c2),
    emissiveIntensity: 0.12,
    roughness: 0.45
  });
  const boardW = 2.4;
  const boardH = 1.2;
  const boardZ = -34.2;
  const baseY = 2.28;
  const upY = 4.45;
  const ceilY = 4.85;

  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.06), boardMat);
  boardMesh.position.set(0, baseY, boardZ);
  group.add(boardMesh);

  // Two thin gold ropes hanging from the ceiling to the top corners of the board
  const ropeGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 8);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd4b072, metalness: 0.65, roughness: 0.3 });
  const ropeL = new THREE.Mesh(ropeGeo, ropeMat);
  const ropeR = new THREE.Mesh(ropeGeo, ropeMat);
  ropeL.position.set(-0.92, (ceilY + baseY + boardH / 2) / 2, boardZ);
  ropeR.position.set(0.92, (ceilY + baseY + boardH / 2) / 2, boardZ);
  group.add(ropeL, ropeR);

  const hangingBoard = {
    mesh: boardMesh,
    ropeL,
    ropeR,
    baseY,
    upY,
    ceilY,
    boardH,
    currentY: baseY,
    z: boardZ
  };
  // Initial rope fit
  const initTop = baseY + boardH / 2;
  const initLen = Math.max(0.05, ceilY - initTop);
  ropeL.scale.set(1, initLen, 1);
  ropeR.scale.set(1, initLen, 1);
  ropeL.position.y = initTop + initLen / 2;
  ropeR.position.y = initTop + initLen / 2;

  return { group, photoItems, hangingBoard };
}
