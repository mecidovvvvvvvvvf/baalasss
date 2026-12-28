import * as THREE from "three";
import { GAME_CONFIG } from "../config/memories.js";

export function createNurcanCharacter() {
  const cfg = GAME_CONFIG.character;
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor, roughness: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: cfg.eyeColor, roughness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const lipMat = new THREE.MeshStandardMaterial({ color: cfg.lipColor, roughness: 0.45 });
  const blushMat = new THREE.MeshBasicMaterial({ color: cfg.blushColor, transparent: true, opacity: 0.42 });
  const dressMat = new THREE.MeshStandardMaterial({ color: cfg.dressColor, roughness: 0.52, metalness: 0.04 });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.dressAccentColor, metalness: 0.45, roughness: 0.35 });

  // Flowing White Fairy-Tale Skirt (two layered flared cones)
  const skirtOuter = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.96, 28, 1, false), dressMat);
  skirtOuter.position.y = 0.52;
  skirtOuter.castShadow = true;
  root.add(skirtOuter);

  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 8, 28), accentMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = 0.09;
  root.add(skirtTrim);

  // Cute shoes peeking beneath skirt
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf7eee2, roughness: 0.4 });
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  const shoeL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), shoeMat);
  shoeL.scale.set(0.85, 0.55, 1.5);
  shoeL.position.set(-0.1, 0.04, 0.04);
  legL.add(shoeL);
  const shoeR = shoeL.clone();
  shoeR.position.set(0.1, 0.04, 0.04);
  legR.add(shoeR);
  root.add(legL, legR);

  // Fitted Bodice & Gold Waist Sash
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.46, 18), dressMat);
  bodice.position.y = 1.12;
  bodice.castShadow = true;
  root.add(bodice);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 10, 20), accentMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.92;
  root.add(sash);

  // Shoulders & Arms (pivoted at shoulder for natural swing & ring reaction)
  const buildArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.21, 1.31, 0);
    // Puff fairy-tale sleeve
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), dressMat);
    sleeve.scale.set(1.0, 1.1, 1.0);
    pivot.add(sleeve);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.44, 10), skinMat);
    arm.position.y = -0.24;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
    hand.position.y = -0.47;
    pivot.add(hand);
    return pivot;
  };
  const armL = buildArm(-1);
  const armR = buildArm(1);
  root.add(armL, armR);

  // Neck & Head Group
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.14, 12), skinMat);
  neck.position.y = 1.4;
  root.add(neck);

  const head = new THREE.Group();
  head.position.y = 1.6;
  root.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 22), skinMat);
  face.scale.set(0.94, 1.06, 0.96);
  face.castShadow = true;
  head.add(face);

  // Eyes + Eyelids (for blinking!)
  const eyelids = [];
  const brows = [];
  [-0.058, 0.058].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.029, 12, 10), whiteMat);
    sclera.scale.set(1, 0.9, 0.5);
    sclera.position.set(ex, 0.015, 0.138);
    head.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), eyeMat);
    iris.scale.set(1, 1, 0.5);
    iris.position.set(ex, 0.015, 0.149);
    head.add(iris);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), whiteMat);
    shine.position.set(ex + 0.006, 0.022, 0.156);
    head.add(shine);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.052, 0.02), skinMat);
    lid.position.set(ex, 0.042, 0.147);
    lid.scale.y = 0.05;
    head.add(lid);
    eyelids.push(lid);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.011, 0.012), hairMat);
    brow.position.set(ex, 0.064, 0.142);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    head.add(brow);
    brows.push(brow);

    // Soft blush cheek
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), blushMat);
    blush.position.set(ex * 1.32, -0.032, 0.136);
    blush.rotation.y = ex * 2.2;
    head.add(blush);
  });

  // Delicate nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), skinMat);
  nose.scale.set(0.85, 0.9, 1.3);
  nose.position.set(0, -0.015, 0.158);
  head.add(nose);

  // Expressive Smile Mouth
  const smileGeo = new THREE.TorusGeometry(0.032, 0.007, 8, 16, Math.PI);
  const smile = new THREE.Mesh(smileGeo, lipMat);
  smile.position.set(0, -0.052, 0.148);
  smile.rotation.z = Math.PI;
  head.add(smile);

  const surpriseMouth = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), lipMat);
  surpriseMouth.position.set(0, -0.068, 0.152);
  surpriseMouth.visible = false;
  head.add(surpriseMouth);

  // Layered Long Wavy Hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.178, 20, 18, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hairCap.position.y = 0.02;
  head.add(hairCap);

  const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.22, 0.56, 16), hairMat);
  hairBack.position.set(0, -0.22, -0.09);
  head.add(hairBack);

  // Soft side strands framing face
  [-0.145, 0.145].forEach((sx) => {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.28, 6, 8), hairMat);
    strand.position.set(sx, -0.1, 0.02);
    head.add(strand);
  });

  // Tiny gold hair accessory / star clip
  const clip = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), accentMat);
  clip.position.set(0.12, 0.11, 0.11);
  head.add(clip);

  // Animation state
  let blinkTimer = 2.6;
  let blinkPhase = 0;
  let expression = "smile";

  function setExpression(name) {
    expression = name;
    if (name === "surprise") {
      smile.visible = false;
      surpriseMouth.visible = true;
      brows.forEach((b) => (b.position.y = 0.078));
    } else if (name === "happy") {
      smile.visible = true;
      surpriseMouth.visible = false;
      smile.scale.set(1.25, 1.35, 1);
      brows.forEach((b) => (b.position.y = 0.07));
    } else {
      smile.visible = true;
      surpriseMouth.visible = false;
      smile.scale.set(1, 1, 1);
      brows.forEach((b) => (b.position.y = 0.064));
    }
  }

  function update(dt, elapsed, speed = 0, isJumping = false, mode = "normal") {
    // Natural blinking
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      blinkPhase += dt * 11;
      const closeAmount = blinkPhase < Math.PI ? Math.sin(blinkPhase) : 0;
      eyelids.forEach((lid) => (lid.scale.y = 0.05 + closeAmount * 1.15));
      if (blinkPhase >= Math.PI) {
        blinkPhase = 0;
        blinkTimer = 2.4 + Math.random() * 2.8;
      }
    }

    // Idle breathing
    bodice.scale.y = 1 + Math.sin(elapsed * 2.2) * 0.015;
    head.rotation.x = Math.sin(elapsed * 1.4) * 0.025;

    if (mode === "ringHappy") {
      // Emotional happy reaction: hands near chest/face, slight gentle bounce
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -1.65, dt * 4);
      armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, -0.35, dt * 4);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -1.65, dt * 4);
      armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, 0.35, dt * 4);
      head.rotation.z = Math.sin(elapsed * 2.4) * 0.08;
      root.position.y = Math.max(0, Math.sin(elapsed * 5.0) * 0.04);
      setExpression("happy");
      return;
    }

    if (mode === "ringSurprise") {
      armL.rotation.x = THREE.MathUtils.lerp(armL.rotation.x, -1.4, dt * 4);
      armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -1.4, dt * 4);
      setExpression("surprise");
      return;
    }

    if (isJumping) {
      armL.rotation.x = -0.6;
      armR.rotation.x = -0.6;
      legL.rotation.x = -0.25;
      legR.rotation.x = 0.25;
      return;
    }

    const freq = speed > 4.2 ? 12.0 : 7.5;
    const amp = Math.min(1, speed / 3.2);
    const swing = Math.sin(elapsed * freq) * 0.42 * amp;
    armL.rotation.x = swing;
    armL.rotation.z = -0.06;
    armR.rotation.x = -swing;
    armR.rotation.z = 0.06;
    legL.rotation.x = -swing * 0.55;
    legR.rotation.x = swing * 0.55;
    head.rotation.z = Math.sin(elapsed * 1.1) * 0.025;
  }

  return { root, head, setExpression, update };
}

/**
 * Visible First-Person Hands attached to camera with gentle sway & interaction reach animation.
 */
export function createFirstPersonHands(camera) {
  const cfg = GAME_CONFIG.character;
  const hands = new THREE.Group();
  hands.name = "firstPersonHands";
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2d2c3, roughness: 0.62, metalness: 0.02 });
  const nailMat = new THREE.MeshStandardMaterial({ color: 0xfce7e1, roughness: 0.32 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: cfg.dressColor, roughness: 0.55 });

  // Shared finger geometries
  const seg1Geo = new THREE.CapsuleGeometry(0.0082, 0.024, 5, 8);
  const seg2Geo = new THREE.CapsuleGeometry(0.0072, 0.020, 5, 8);
  const thumb1Geo = new THREE.CapsuleGeometry(0.009, 0.020, 5, 8);
  const nailGeo = new THREE.SphereGeometry(0.0065, 6, 6);

  const makeFinger = (lenScale, spreadZ, xOffset, isThumb = false) => {
    const f = new THREE.Group();
    f.position.set(xOffset, 0.004, isThumb ? -0.008 : -0.036);
    f.rotation.y = spreadZ;

    const p1 = new THREE.Mesh(isThumb ? thumb1Geo : seg1Geo, skinMat);
    p1.scale.set(1, lenScale, 1);
    p1.rotation.x = Math.PI / 2 + 0.14;
    p1.position.set(0, -0.003, -0.014 * lenScale);
    f.add(p1);

    const p2 = new THREE.Mesh(seg2Geo, skinMat);
    p2.scale.set(1, lenScale * 0.92, 1);
    p2.rotation.x = Math.PI / 2 + 0.38;
    p2.position.set(0, -0.012, -0.036 * lenScale);
    f.add(p2);

    const nail = new THREE.Mesh(nailGeo, nailMat);
    nail.scale.set(0.9, 0.4, 1.15);
    nail.position.set(0, -0.013, -0.048 * lenScale);
    f.add(nail);

    return f;
  };

  const makeHand = (side) => {
    const hg = new THREE.Group();

    // Slim wrist & cream dress cuff tucked gently off-edge
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.13, 12), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.008, -0.012, 0.12);
    hg.add(cuff);

    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.06, 10), skinMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0, -0.004, 0.048);
    hg.add(wrist);

    // Sculpted palm
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, 0.074), skinMat);
    palm.position.set(0, 0, -0.002);
    hg.add(palm);

    // 5 fingers on each hand: thumb + index + middle + ring + pinky
    const s = side; // -1 = left hand, +1 = right hand
    const thumb = makeFinger(0.95, -s * 0.62, -s * 0.036, true);
    thumb.position.set(-s * 0.034, 0.0, 0.004);
    hg.add(thumb);
    hg.add(makeFinger(0.98, -s * 0.10, -s * 0.022)); // index
    hg.add(makeFinger(1.08, 0.0,       -s * 0.007)); // middle
    hg.add(makeFinger(0.99,  s * 0.07,  s * 0.009)); // ring
    hg.add(makeFinger(0.82,  s * 0.16,  s * 0.024)); // pinky

    // Positioned gracefully at bottom sides of viewport (won't block center view!)
    hg.position.set(side * 0.36, -0.31, -0.44);
    hg.rotation.set(-0.22, -side * 0.24, side * 0.14);
    return hg;
  };

  const handL = makeHand(-1);
  const handR = makeHand(1);
  hands.add(handL, handR);
  camera.add(hands);

  let interactAnim = 0;

  return {
    group: hands,
    triggerInteract() {
      interactAnim = 1.0;
    },
    update(dt, elapsed, movingSpeed = 0, carryingCat = false) {
      const bob = Math.sin(elapsed * (movingSpeed > 4 ? 10 : 6.5)) * Math.min(0.016, movingSpeed * 0.004);
      hands.position.y = bob;
      hands.position.x = Math.cos(elapsed * 3.2) * Math.min(0.009, movingSpeed * 0.0025);

      if (carryingCat) {
        // Cradling pose under the cat
        handL.position.set(-0.21, -0.27, -0.46);
        handL.rotation.set(-0.18, 0.45, -0.32);
        handR.position.set(0.21, -0.27, -0.46);
        handR.rotation.set(-0.18, -0.45, 0.32);
        return;
      }

      handL.position.set(-0.36, -0.31, -0.44);
      handL.rotation.set(-0.22, 0.24, -0.14);

      if (interactAnim > 0) {
        interactAnim = Math.max(0, interactAnim - dt * 2.8);
        const reach = Math.sin(interactAnim * Math.PI);
        handR.position.set(0.36 - reach * 0.12, -0.31 + reach * 0.13, -0.44 - reach * 0.18);
        handR.rotation.set(-0.22 + reach * 0.15, -0.24, 0.14);
      } else {
        handR.position.set(0.36, -0.31, -0.44);
        handR.rotation.set(-0.22, -0.24, 0.14);
      }
    }
  };
}
