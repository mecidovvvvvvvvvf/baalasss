import * as THREE from "three";

export class CinematicDirector {
  constructor(ctx) {
    this.ctx = ctx; // { camera, controls, exterior, props, nurcan, particles, audio, ui, setPlayerPos }
    this.active = null;
    this.timer = 0;
    this.fwCooldown = 0;
  }

  isPlaying() {
    return this.active !== null;
  }

  startOpening() {
    this.active = "opening";
    this.timer = 0;
    this.ctx.controls.enabled = false;
    this.ctx.ui.hideHUDForCinematic();
  }

  startDoorTransition() {
    this.active = "door";
    this.timer = 0;
    this.ctx.controls.enabled = false;
    this.ctx.audio.playDoorOpen();
    this.ctx.particles.spawnSparkleBurst(new THREE.Vector3(0, 1.5, 2.2), 65, 0xfff0c8, 3.2, 2.0);
  }

  startGiftReveal() {
    this.active = "gift";
    this.timer = 0;
    this.ctx.controls.enabled = false;
    this.ctx.controls.releasePointerLock();
    this.ctx.ui.hideHUDForCinematic();
    this.ctx.audio.playRingReveal();
    this.ctx.particles.spawnSparkleBurst(new THREE.Vector3(0.12, 1.35, -37.2), 55, 0xffe8b8, 2.0, 2.2);
  }

  startFinalCelebration() {
    this.active = "celebration";
    this.timer = 0;
    this.fwCooldown = 0.2;
    this.ctx.audio.setEndingMode(true);
    this.ctx.audio.setOutdoor(true);
    this.ctx.particles.spawnHeartConfetti(new THREE.Vector3(0, 2.6, -37.2), 160);
    this.ctx.ui.hideProposal();
    // Place Nurcan visibly beside the gift table so the cinematic camera frames her face & ring!
    this.ctx.nurcan.root.visible = true;
    this.ctx.nurcan.root.position.set(-0.62, 0, -37.05);
    this.ctx.nurcan.root.rotation.y = 0.48;
    this.ctx.nurcan.setExpression("happy");
    this.ctx.fpHands.group.visible = false;
  }

  update(dt, elapsed) {
    const { camera, exterior, props, nurcan, particles, audio, ui, controls } = this.ctx;
    if (!this.active) return;
    this.timer += dt;

    if (this.active === "opening") {
      const dur = 5.2;
      const p = Math.min(1, this.timer / dur);
      const ease = p * p * (3 - 2 * p);
      // Sweep from elevated front-right garden angle into first-person view outside the fence
      const startPos = new THREE.Vector3(7.2, 5.2, 19.5);
      const endPos = new THREE.Vector3(0, 1.65, 13.6);
      camera.position.lerpVectors(startPos, endPos, ease);
      const lookStart = new THREE.Vector3(0, 2.9, 2.0);
      const lookEnd = new THREE.Vector3(0, 1.65, 2.0);
      const look = new THREE.Vector3().lerpVectors(lookStart, lookEnd, ease);
      camera.lookAt(look);

      if (p >= 1) {
        this.active = null;
        this.ctx.setPlayerPos(0, 1.65, 13.6);
        controls.yaw = 0;
        controls.pitch = 0;
        controls.enabled = true;
        ui.showPlayHUD();
      }
      return;
    }

    if (this.active === "door") {
      const dur = 2.6;
      const p = Math.min(1, this.timer / dur);
      // Open hinged door smoothly
      exterior.doorPivot.rotation.y = -THREE.MathUtils.smoothstep(p, 0, 0.7) * 1.48;
      // Magical white flash at midpoint
      if (p > 0.35 && p < 0.72) {
        ui.setMagicFlash(true);
      } else {
        ui.setMagicFlash(false);
      }
      // Step smoothly through doorway into entrance hall
      if (p > 0.55) {
        this.ctx.setPlayerPos(0, 1.65, 0.2);
        controls.yaw = 0;
        controls.pitch = -0.02;
        audio.setOutdoor(false);
      }
      if (p >= 1) {
        this.active = null;
        ui.setMagicFlash(false);
        this.ctx.onEnteredHouse();
        controls.enabled = true;
      }
      return;
    }

    if (this.active === "gift") {
      // Smoothly move camera to hero close-up of the gift box
      const targetCam = new THREE.Vector3(0.22, 1.68, -35.45);
      camera.position.lerp(targetCam, Math.min(1, dt * 3.0));
      camera.lookAt(0.12, 1.15, -37.2);

      // Step 1 (0..1.4s): ribbons unwrap outward & bow lifts
      const rP = Math.min(1, this.timer / 1.4);
      props.ribbonX.scale.set(1 + rP * 0.3, Math.max(0.02, 1 - rP), 1 + rP * 0.3);
      props.ribbonZ.scale.set(1 + rP * 0.3, Math.max(0.02, 1 - rP), 1 + rP * 0.3);
      props.bowTop.position.y = 0.54 + rP * 0.7;
      props.bowTop.rotation.z = rP * 3.0;
      props.bowTop.visible = rP < 0.96;

      // Step 2 (1.1..2.4s): large gift box lid opens
      const lP = THREE.MathUtils.clamp((this.timer - 1.1) / 1.3, 0, 1);
      props.giftLidPivot.rotation.x = -lP * 1.95;

      // Step 3 (2.1..3.8s): inner velvet ring box rises smoothly
      const bP = THREE.MathUtils.clamp((this.timer - 2.1) / 1.7, 0, 1);
      const bEase = 1 - Math.pow(1 - bP, 3);
      props.ringBoxGroup.position.y = 0.16 + bEase * 0.52;

      // Step 4 (3.4..4.6s): ring box opens & sparkling diamond ring reveals!
      const oP = THREE.MathUtils.clamp((this.timer - 3.4) / 1.2, 0, 1);
      props.rbLidPivot.rotation.x = -oP * 1.85;
      props.ringGroup.position.y = 0.07;
      props.ringGroup.rotation.y += dt * 1.2;
      props.ringLight.intensity = oP * 3.6;

      if (oP > 0.4 && Math.random() < 0.16) {
        particles.spawnSparkleBurst(new THREE.Vector3(0.12, 1.72, -37.2), 6, 0xebf6ff, 0.75, 1.0);
      }

      if (this.timer >= 4.9) {
        this.active = "proposalWait";
        ui.showProposal();
      }
      return;
    }

    if (this.active === "proposalWait") {
      props.ringGroup.rotation.y += dt * 1.1;
      camera.position.lerp(new THREE.Vector3(0.18, 1.65, -35.6), Math.min(1, dt * 2.0));
      camera.lookAt(0.12, 1.56, -37.2);
      return;
    }

    if (this.active === "celebration") {
      props.ringGroup.rotation.y += dt * 1.8;
      nurcan.update(dt, elapsed, 0, false, "ringHappy");

      // Periodic sky fireworks
      this.fwCooldown -= dt;
      if (this.fwCooldown <= 0) {
        this.fwCooldown = 1.05 + Math.random() * 0.7;
        particles.spawnFirework(new THREE.Vector3((Math.random() - 0.5) * 18, 11 + Math.random() * 7, -46 - Math.random() * 14));
        particles.spawnFirework(new THREE.Vector3((Math.random() - 0.5) * 16, 12 + Math.random() * 6, 14 + Math.random() * 8));
        audio.playFirework();
      }

      // Phase A (0..4.5s): Cinematic close-up on Nurcan's joyful face & sparkling ring
      if (this.timer < 4.5) {
        const target = new THREE.Vector3(-0.02, 1.66, -35.35);
        camera.position.lerp(target, Math.min(1, dt * 1.8));
        camera.lookAt(-0.48, 1.52, -37.05);
      }
      // Phase B (4.5..9.5s): Camera smoothly moves outside through the back fairy-tale window
      else if (this.timer < 9.5) {
        const p = (this.timer - 4.5) / 5.0;
        const ease = p * p * (3 - 2 * p);
        const startPos = new THREE.Vector3(-0.02, 1.66, -35.35);
        const outPos = new THREE.Vector3(0, 3.6, -45.5);
        camera.position.lerpVectors(startPos, outPos, ease);
        camera.lookAt(0, 2.2, -37.2);
      }
      // Phase C (9.5s+): Grand starry night reveal of the illuminated fairy-tale house!
      else {
        const p = Math.min(1, (this.timer - 9.5) / 5.5);
        const ease = p * p * (3 - 2 * p);
        const aPos = new THREE.Vector3(0, 3.6, -45.5);
        const bPos = new THREE.Vector3(7.5, 6.2, 18.8);
        // High sweeping arc over the starry roof so we see the glowing front facade cleanly
        const pos = new THREE.Vector3().lerpVectors(aPos, bPos, ease);
        pos.y += Math.sin(ease * Math.PI) * 14.0;
        camera.position.copy(pos);
        camera.lookAt(0, 2.8, 2.0);
        if (p > 0.72) {
          ui.showEnding();
        }
      }
    }
  }
}
