import { scatter } from "./models.js";
import * as THREE from "three";
import { makeGrassTexture, makePlasterTexture } from "./textures.js";

export function buildExterior(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // Night Sky Dome (deep velvety indigo with soft horizon glow)
  const skyGeo = new THREE.SphereGeometry(110, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0b1228) },
      midColor: { value: new THREE.Color(0x1a2648) },
      horizonColor: { value: new THREE.Color(0x3a3e5e) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.08, 0.25, h));
        col = mix(col, topColor, smoothstep(0.25, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.name = "sky";
  group.add(sky);

  // Twinkling Starfield
  const starCount = 1200;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 75 + Math.random() * 25;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff8e6, size: 0.55, transparent: true, opacity: 0.92 });
  const stars = new THREE.Points(starGeo, starMat);
  stars.name = "night";
  group.add(stars);

  // Glowing Moon
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff3cf })
  );
  moonGroup.add(moonMesh);
  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffebb8, transparent: true, opacity: 0.16, depthWrite: false })
  );
  moonGroup.add(moonHalo);
  moonGroup.position.set(-18, 24, -44);
  moonGroup.name = "night";
  group.add(moonGroup);

  // Moon Directional Light
  const moonLight = new THREE.DirectionalLight(0xd8e4ff, 0.95);
  moonLight.position.set(-18, 26, 22);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 70;
  moonLight.shadow.camera.left = -20;
  moonLight.shadow.camera.right = 20;
  moonLight.shadow.camera.top = 20;
  moonLight.shadow.camera.bottom = -20;
  scene.add(moonLight);

  // Soft Ambient Hemisphere Light
  const hemi = new THREE.HemisphereLight(0xa4b8e8, 0x3b352c, 0.55);
  scene.add(hemi);

  // Grass Lawn
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 0.95 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.02;
  lawn.receiveShadow = true;
  lawn.name = "lawn";
  group.add(lawn);

  // Stone Garden Path leading to the house door
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xded2c0, roughness: 0.88 });
  for (let i = 0; i < 11; i++) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.06, 12), stoneMat);
    step.position.set(Math.sin(i * 0.5) * 0.18, 0.02, 13.8 - i * 1.15);
    step.scale.set(1.35, 1, 0.8);
    step.receiveShadow = true;
    group.add(step);
  }

  // White & Beige Fairy-Tale House Facade (at z = +2.0)
  const plasterTex = makePlasterTexture("#f7efe2", "#e9dac3", 3, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, color: 0xf8f0e4, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xc8a98a, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4b072, metalness: 0.7, roughness: 0.28 });

  // Left & Right front facade panels leaving an opening for the entrance door (width 2.0, height 2.8)
  const leftFacade = new THREE.Mesh(new THREE.BoxGeometry(5.2, 6.2, 0.6), wallMat);
  leftFacade.position.set(-3.6, 3.1, 2.0);
  leftFacade.castShadow = true;
  leftFacade.receiveShadow = true;
  group.add(leftFacade);

  const rightFacade = new THREE.Mesh(new THREE.BoxGeometry(5.2, 6.2, 0.6), wallMat);
  rightFacade.position.set(3.6, 3.1, 2.0);
  rightFacade.castShadow = true;
  rightFacade.receiveShadow = true;
  group.add(rightFacade);

  const topFacade = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 0.6), wallMat);
  topFacade.position.set(0, 4.5, 2.0);
  group.add(topFacade);

  // Exterior House Side Shells (so house looks full from outside)
  const sideGeo = new THREE.BoxGeometry(0.6, 6.2, 10.5);
  const sideL = new THREE.Mesh(sideGeo, wallMat);
  sideL.position.set(-6.0, 3.1, -3.0);
  group.add(sideL);
  const sideR = new THREE.Mesh(sideGeo, wallMat);
  sideR.position.set(6.0, 3.1, -3.0);
  group.add(sideR);

  // Pitched Fairy-Tale Roof
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.35, 11.4), roofMat);
  roofLeft.position.set(-3.1, 7.65, -2.8);
  roofLeft.rotation.z = 0.56;
  roofLeft.castShadow = true;
  group.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.35, 11.4), roofMat);
  roofRight.position.set(3.1, 7.65, -2.8);
  roofRight.rotation.z = -0.56;
  roofRight.castShadow = true;
  group.add(roofRight);

  // Cute Gable Triangle
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-6.2, 0);
  gableShape.lineTo(6.2, 0);
  gableShape.lineTo(0, 3.4);
  gableShape.closePath();
  const gable = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gableShape, { depth: 0.4, bevelEnabled: false }),
    wallMat
  );
  gable.position.set(0, 6.1, 1.9);
  group.add(gable);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 1.1), trimMat);
  chimney.position.set(3.8, 8.6, -2.2);
  group.add(chimney);

  // Porch Floor & Columns
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 2.2), trimMat);
  porchFloor.position.set(0, 0.08, 3.1);
  porchFloor.receiveShadow = true;
  group.add(porchFloor);

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 2.3), roofMat);
  porchRoof.position.set(0, 3.35, 3.1);
  porchRoof.castShadow = true;
  group.add(porchRoof);

  [-1.9, 1.9].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.15, 16), trimMat);
    col.position.set(px, 1.72, 3.85);
    col.castShadow = true;
    group.add(col);
  });

  // Glowing Fairy-Tale Windows on Front Facade
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffc66d,
    emissiveIntensity: 1.15,
    roughness: 0.2
  });
  const addWindow = (x, y, z, w = 1.4, h = 1.7) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.18), trimMat);
    wg.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), windowGlowMat);
    wg.add(glass);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.25), trimMat);
    wg.add(barV);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.25), trimMat);
    wg.add(barH);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.14, 0.3), trimMat);
    sill.position.y = -h / 2 - 0.1;
    wg.add(sill);
    wg.position.set(x, y, z);
    group.add(wg);
  };
  addWindow(-3.6, 2.2, 2.28);
  addWindow(3.6, 2.2, 2.28);
  addWindow(-3.6, 4.6, 2.28, 1.25, 1.4);
  addWindow(3.6, 4.6, 2.28, 1.25, 1.4);
  addWindow(0, 7.3, 2.34, 1.1, 1.1);

  // Decorative Arched Door Frame
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.16, 12, 28, Math.PI), trimMat);
  archFrame.position.set(0, 2.75, 2.32);
  group.add(archFrame);

  // Hinged Entrance Door (animated pivot on left edge)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.98, 0, 2.02);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d4, roughness: 0.55 });
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.96, 2.76, 0.14), doorMat);
  doorPanel.position.set(0.98, 1.42, 0);
  doorPanel.castShadow = true;
  doorPivot.add(doorPanel);

  // Decorative inset & gold handle
  const doorInset = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 0.18), new THREE.MeshStandardMaterial({ color: 0xe6d3b8, roughness: 0.6 }));
  doorInset.position.set(0.98, 1.48, 0);
  doorPivot.add(doorInset);

  const doorHeartWindow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), windowGlowMat);
  doorHeartWindow.scale.set(1.0, 1.0, 0.28);
  doorHeartWindow.position.set(0.98, 2.05, 0.08);
  doorPivot.add(doorHeartWindow);

  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), goldMat);
  handle.position.set(1.72, 1.18, 0.13);
  doorPivot.add(handle);
  group.add(doorPivot);

  // Warm Porch Light
  const porchLight = new THREE.PointLight(0xffd79b, 2.8, 12, 1.6);
  porchLight.position.set(0, 2.95, 3.3);
  group.add(porchLight);

  // White Picket Fence Surrounding the Flower Garden
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ec, roughness: 0.68 });
  const buildFenceSegment = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const seg = new THREE.Group();
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), fenceMat);
    railTop.position.set(0, 0.82, len / 2);
    seg.add(railTop);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), fenceMat);
    railBot.position.set(0, 0.28, len / 2);
    seg.add(railBot);
    const count = Math.max(2, Math.floor(len / 0.42));
    for (let i = 0; i <= count; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.06, 0.06), fenceMat);
      p.position.set(0, 0.53, (i / count) * len);
      seg.add(p);
    }
    seg.position.set(x1, 0, z1);
    seg.rotation.y = angle;
    group.add(seg);
  };
  buildFenceSegment(-10.5, 16.0, -2.0, 16.0);
  buildFenceSegment(2.0, 16.0, 10.5, 16.0);
  buildFenceSegment(-10.5, 2.0, -10.5, 16.0);
  buildFenceSegment(10.5, 2.0, 10.5, 16.0);

  const beds = [[], [], []];
  for (let i = 0; i < 72; i++) beds[i % 3].push([(i % 2 ? 1 : -1) * (2.1 + Math.random() * 7.6), 3.4 + Math.random() * 11.8, 0.8 + Math.random() * 0.5, Math.random() * 6]);
  ["bushP", "bushY", "bushW"].forEach((n, i) => scatter(group, n, beds[i]));

  // Garden Path Lanterns
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe4aa });
  [
    [-1.7, 13.0], [1.7, 13.0],
    [-1.7, 8.6], [1.7, 8.6],
    [-1.7, 4.6], [1.7, 4.6]
  ].forEach(([lx, lz], idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.25, 10), trimMat);
    post.position.set(lx, 0.62, lz);
    group.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), lampGlowMat);
    bulb.position.set(lx, 1.32, lz);
    group.add(bulb);
    if (idx % 2 === 0) {
      const pl = new THREE.PointLight(0xffd28d, 1.3, 8, 2);
      pl.position.set(lx, 1.45, lz);
      group.add(pl);
    }
  });

  scatter(group, "tree", [[-12.5, 9], [-13.2, 3], [12.5, 10], [13.5, 4], [-9.5, -14], [10.5, -18], [-11, -30], [11, -32], [-15, 17], [15, 18], [-17, -6], [17, -8], [-6, -50], [8, -52]].map(([x, z], i) => [x, z, 0.9 + (i % 3) * 0.15, i]));
  scatter(group, "blossom", [[-8.6, 3.6], [8.6, 3.6], [-12.8, 14], [12.8, 14.5], [0, -54]].map(([x, z], i) => [x, z, 0.8, i * 2]));

  // Back Garden Lantern Glow (visible through final rotunda window!)
  const backLantern = new THREE.PointLight(0xffdf9e, 1.4, 20);
  backLantern.position.set(0, 4.5, -42);
  group.add(backLantern);

  return {
    group,
    doorPivot,
    doorPosition: new THREE.Vector3(0, 1.3, 2.2),
    moonLight
  };
}
