import * as THREE from "three";
import { CORRIDOR_HALF_WIDTH, corridorCurve } from "./interior.js";

/**
 * Lightweight cute 3D cat roaming safely inside the house.
 * Low-poly shared materials, gentle state machine (walk / sit / look / happy),
 * strict corridor/hall bounds so it never clips through walls or tables.
 */
export function createHouseCat(scene, interactables) {
  const root = new THREE.Group();
  root.name = "houseCat";

  const furMat = new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.78 });
  const patchMat = new THREE.MeshStandardMaterial({ color: 0xd9a176, roughness: 0.8 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xf0a8b4, roughness: 0.7 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.25 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xe88d9c, roughness: 0.5 });

  // Body group (so sitting/happy bounce animates cleanly)
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.38), furMat);
  torso.position.set(0, 0.2, 0);
  bodyGroup.add(torso);

  // Cute caramel back patch
  const backPatch = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.08, 0.16), patchMat);
  backPatch.position.set(0, 0.255, -0.04);
  bodyGroup.add(backPatch);

  // Legs (4 paws)
  const legGeo = new THREE.BoxGeometry(0.065, 0.14, 0.065);
  const legOffsets = [
    [-0.072, 0.07, 0.125],
    [0.072, 0.07, 0.125],
    [-0.072, 0.07, -0.125],
    [0.072, 0.07, -0.125]
  ];
  const legs = legOffsets.map(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(x, y, z);
    bodyGroup.add(leg);
    return leg;
  });

  // Head group (turns toward player or looks around)
  const head = new THREE.Group();
  head.position.set(0, 0.33, 0.19);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.19, 0.19), furMat);
  head.add(skull);

  const headPatch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.195), patchMat);
  headPatch.position.set(0.058, 0.052, 0);
  head.add(headPatch);

  // Ears
  const earGeo = new THREE.ConeGeometry(0.048, 0.09, 4);
  const innerGeo = new THREE.ConeGeometry(0.025, 0.05, 4);
  [-0.068, 0.068].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, ex > 0 ? patchMat : furMat);
    ear.position.set(ex, 0.125, 0.01);
    ear.rotation.y = Math.PI / 4;
    head.add(ear);

    const inner = new THREE.Mesh(innerGeo, earInnerMat);
    inner.position.set(ex, 0.118, 0.025);
    inner.rotation.y = Math.PI / 4;
    head.add(inner);
  });

  // Eyes + nose
  const eyeGeo = new THREE.BoxGeometry(0.032, 0.032, 0.02);
  [-0.055, 0.055].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(ex, 0.015, 0.092);
    head.add(eye);
  });

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.02), noseMat);
  nose.position.set(0, -0.022, 0.096);
  head.add(nose);

  // Tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.25, -0.19);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.24), patchMat);
  tail.position.set(0, 0.06, -0.1);
  tail.rotation.x = 0.6;
  tailPivot.add(tail);
  bodyGroup.add(tailPivot);

  // Start inside entrance hall, clearly visible once player enters
  const pos = new THREE.Vector3(0.95, 0, -2.4);
  root.position.copy(pos);
  scene.add(root);

  // Register as interactable so E / TOXUN pets the cat
  interactables.push({
    type: "cat",
    mesh: root,
    prompt: "Pişiyi sığallamaq üçün E",
    radius: 2.3
  });

  // Safe waypoints inside entrance hall & clear center of early corridor (avoids walls & side tables)
  const waypoints = [
    { x: 0.95, z: -2.4 },
    { x: -1.1, z: -2.1 },
    { x: 0.2, z: -4.2 },
    { x: -0.35, z: -7.5 },
    { x: 0.75, z: -9.8 },
    { x: 1.05, z: -13.2 },
    { x: 0.1, z: -4.8 }
  ];

  let wpIdx = 0;
  let state = "sit"; // walk | sit | look | happy | come
  let stateTimer = 3.2;
  let happyTimer = 0;
  let carried = false;
  let targetX = waypoints[0].x;
  let targetZ = waypoints[0].z;
  let lookPhase = 0;

  // Scratch vectors (zero GC allocations)
  const _toPlayer = new THREE.Vector3();

  function clampInsideHouse(v) {
    if (v.z >= -5.5) {
      v.x = THREE.MathUtils.clamp(v.x, -2.25, 2.25);
      v.z = THREE.MathUtils.clamp(v.z, -5.5, 0.8);
      return;
    }
    v.z = THREE.MathUtils.clamp(v.z, -16.5, -5.5);
    const t = THREE.MathUtils.clamp((-5.5 - v.z) / 29.0, 0, 1);
    const center = corridorCurve.getPoint(t);
    const maxLat = CORRIDOR_HALF_WIDTH - 1.15;
    v.x = THREE.MathUtils.clamp(v.x, center.x - maxLat, center.x + maxLat);
  }

  function pickNextWaypoint() {
    wpIdx = (wpIdx + 1 + Math.floor(Math.random() * 2)) % waypoints.length;
    targetX = waypoints[wpIdx].x + (Math.random() - 0.5) * 0.4;
    targetZ = waypoints[wpIdx].z + (Math.random() - 0.5) * 0.4;
  }

  function pet() {
    happyTimer = 2.0;
    state = "happy";
    stateTimer = 2.0;
  }

  function callTo(playerPos, yaw) {
    if (carried) return false;
    const dest = new THREE.Vector3(
      playerPos.x - Math.sin(yaw) * 1.1,
      0,
      playerPos.z - Math.cos(yaw) * 1.1
    );
    clampInsideHouse(dest);
    targetX = dest.x;
    targetZ = dest.z;
    state = "come";
    stateTimer = 9.0;
    happyTimer = 0;
    return true;
  }

  function pickUp(camera) {
    if (carried) return false;
    carried = true;
    happyTimer = 0;
    camera.add(root);
    root.position.set(0, -0.34, -0.58);
    root.rotation.set(0.08, Math.PI * 0.52, 0);
    root.scale.setScalar(0.86);
    torso.rotation.x = 0;
    legs.forEach((l) => (l.rotation.x = 0.25));
    return true;
  }

  function putDown(playerPos, yaw) {
    if (!carried) return false;
    carried = false;
    scene.add(root);
    root.scale.setScalar(1);
    const drop = new THREE.Vector3(
      playerPos.x - Math.sin(yaw) * 1.05,
      0,
      playerPos.z - Math.cos(yaw) * 1.05
    );
    clampInsideHouse(drop);
    pos.copy(drop);
    root.position.set(pos.x, 0, pos.z);
    root.rotation.set(0, yaw, 0);
    state = "sit";
    stateTimer = 3.5;
    return true;
  }

  function getDistanceTo(playerPos) {
    if (carried) return 0;
    return Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
  }

  function isCarried() {
    return carried;
  }

  function update(dt, elapsed, playerPos) {
    if (carried) {
      // Gentle purring cuddle motion in player's arms
      bodyGroup.position.y = Math.sin(elapsed * 3.8) * 0.008;
      tailPivot.rotation.y = Math.sin(elapsed * 5.2) * 0.42;
      head.rotation.y = Math.sin(elapsed * 1.8) * 0.16;
      return;
    }

    const dxP = playerPos.x - pos.x;
    const dzP = playerPos.z - pos.z;
    const distToPlayer = Math.hypot(dxP, dzP);
    const playerNear = distToPlayer < 3.2;

    if (happyTimer > 0) {
      happyTimer = Math.max(0, happyTimer - dt);
      bodyGroup.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.085;
      tailPivot.rotation.y = Math.sin(elapsed * 16) * 0.65;
      torso.rotation.x = 0;
      legs[0].rotation.x = 0;
      legs[1].rotation.x = 0;
      legs[2].rotation.x = 0;
      legs[3].rotation.x = 0;
      const desiredYaw = Math.atan2(dxP, dzP);
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, desiredYaw, Math.min(1, dt * 6));
      head.rotation.y = Math.sin(elapsed * 8) * 0.14;
      if (happyTimer === 0) {
        state = "sit";
        stateTimer = 2.5;
        bodyGroup.position.y = 0;
      }
      return;
    }

    stateTimer -= dt;

    if (state === "walk" || state === "come") {
      const isCalling = state === "come";
      if (!isCalling && distToPlayer < 1.8) {
        state = "look";
        stateTimer = 2.4;
        return;
      }
      const dx = targetX - pos.x;
      const dz = targetZ - pos.z;
      const d = Math.hypot(dx, dz);
      if (d < (isCalling ? 0.35 : 0.22) || stateTimer <= 0) {
        if (isCalling) {
          state = "sit";
          stateTimer = 5.5;
          happyTimer = 1.0;
        } else {
          state = Math.random() < 0.6 ? "sit" : "look";
          stateTimer = 2.6 + Math.random() * 2.8;
          pickNextWaypoint();
        }
        return;
      }
      const spd = isCalling ? 1.85 : 0.72;
      pos.x += (dx / d) * spd * dt;
      pos.z += (dz / d) * spd * dt;
      clampInsideHouse(pos);
      root.position.set(pos.x, 0, pos.z);

      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      root.rotation.y += diff * Math.min(1, dt * 5);

      const swing = Math.sin(elapsed * 9) * 0.38;
      legs[0].rotation.x = swing;
      legs[3].rotation.x = swing;
      legs[1].rotation.x = -swing;
      legs[2].rotation.x = -swing;
      torso.rotation.x = 0;
      bodyGroup.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.015;
      tailPivot.rotation.y = Math.sin(elapsed * 4.5) * 0.25;
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, 0, Math.min(1, dt * 4));
    } else if (state === "sit") {
      legs[0].rotation.x = THREE.MathUtils.lerp(legs[0].rotation.x, 0, dt * 5);
      legs[1].rotation.x = THREE.MathUtils.lerp(legs[1].rotation.x, 0, dt * 5);
      legs[2].rotation.x = THREE.MathUtils.lerp(legs[2].rotation.x, -0.55, dt * 5);
      legs[3].rotation.x = THREE.MathUtils.lerp(legs[3].rotation.x, -0.55, dt * 5);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, -0.22, dt * 5);
      bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, -0.025, dt * 5);
      tailPivot.rotation.y = Math.sin(elapsed * 2.1) * 0.32;

      if (playerNear) {
        _toPlayer.set(dxP, 0, dzP);
        const angle = Math.atan2(_toPlayer.x, _toPlayer.z) - root.rotation.y;
        const clamped = Math.max(-0.9, Math.min(0.9, Math.sin(angle)));
        head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, clamped, Math.min(1, dt * 4));
      } else {
        lookPhase += dt;
        head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(lookPhase * 0.7) * 0.35, dt * 2);
      }

      if (stateTimer <= 0) {
        state = "walk";
        stateTimer = 4.5 + Math.random() * 3.5;
      }
    } else {
      // look state
      legs[0].rotation.x = 0;
      legs[1].rotation.x = 0;
      legs[2].rotation.x = 0;
      legs[3].rotation.x = 0;
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0, dt * 5);
      bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, 0, dt * 5);
      tailPivot.rotation.y = Math.sin(elapsed * 3.2) * 0.38;
      if (playerNear) {
        const angle = Math.atan2(dxP, dzP) - root.rotation.y;
        const clamped = Math.max(-1.0, Math.min(1.0, Math.sin(angle)));
        head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, clamped, Math.min(1, dt * 5));
      } else {
        lookPhase += dt;
        head.rotation.y = Math.sin(lookPhase * 1.4) * 0.55;
      }
      if (stateTimer <= 0) {
        state = Math.random() < 0.65 ? "walk" : "sit";
        stateTimer = 3.5 + Math.random() * 3.0;
      }
    }
  }

  return { root, pet, callTo, pickUp, putDown, getDistanceTo, isCarried, update };
}
