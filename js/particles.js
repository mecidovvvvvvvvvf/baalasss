import * as THREE from "three";
import { makeHeartSpriteTexture, makeSparkleSpriteTexture } from "./textures.js";

export class ParticleSystem {
  constructor(scene, fireflyCount = 90) {
    this.scene = scene;
    this.fireflyCount = fireflyCount;
    this.sparkleTex = makeSparkleSpriteTexture();
    this.heartTex = makeHeartSpriteTexture();
    this.bursts = [];
    this.confetti = null;
    this.confettiVel = [];
    this.fireflies = null;
    this.fireflyBase = [];
    this.initAmbientFireflies();
  }

  initAmbientFireflies() {
    const count = this.fireflyCount;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Spread across garden & corridor
      const inGarden = i < 45;
      const x = inGarden ? (Math.random() - 0.5) * 24 : (Math.random() - 0.5) * 4.2 + (i > 65 ? Math.sin((i - 65) * 0.1) * 2 : 0);
      const y = 0.7 + Math.random() * 3.1;
      const z = inGarden ? 2.5 + Math.random() * 16 : -Math.random() * 30;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      this.fireflyBase.push({ x, y, z, phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 0.9 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: this.sparkleTex,
      color: 0xffe9b5,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.fireflies = new THREE.Points(geo, mat);
    this.scene.add(this.fireflies);
  }

  spawnSparkleBurst(origin, count = 48, color = 0xffe8b0, spread = 2.6, life = 2.0) {
    const pos = new Float32Array(count * 3);
    const vel = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = (0.4 + Math.random() * 0.9) * spread;
      vel.push({
        x: Math.sin(phi) * Math.cos(theta) * spd,
        y: Math.cos(phi) * spd * 0.8 + 0.5,
        z: Math.sin(phi) * Math.sin(theta) * spd
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: this.sparkleTex,
      color,
      size: 0.34,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.bursts.push({ pts, vel, age: 0, life, gravity: -0.7 });
  }

  spawnHeartConfetti(origin, count = 140) {
    if (this.confetti) {
      this.scene.remove(this.confetti);
      this.confetti.geometry.dispose();
    }
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.confettiVel = [];
    const palette = [
      new THREE.Color(0xe67e8c),
      new THREE.Color(0xf6b5be),
      new THREE.Color(0xffe0a3),
      new THREE.Color(0xfff5e8)
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = origin.x + (Math.random() - 0.5) * 3.5;
      pos[i * 3 + 1] = origin.y + Math.random() * 1.4;
      pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 3.5;
      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      this.confettiVel.push({
        x: (Math.random() - 0.5) * 2.4,
        y: 1.8 + Math.random() * 3.4,
        z: (Math.random() - 0.5) * 2.4,
        sway: Math.random() * Math.PI * 2
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      map: this.heartTex,
      vertexColors: true,
      size: 0.3,
      transparent: true,
      opacity: 0.96,
      depthWrite: false
    });
    this.confetti = new THREE.Points(geo, mat);
    this.scene.add(this.confetti);
  }

  dispose() {
    if (this.fireflies) {
      this.scene.remove(this.fireflies);
      this.fireflies.geometry.dispose();
      this.fireflies.material.dispose();
      this.fireflies = null;
    }
    if (this.confetti) {
      this.scene.remove(this.confetti);
      this.confetti.geometry.dispose();
      this.confetti.material.dispose();
      this.confetti = null;
    }
    this.bursts.forEach((b) => {
      this.scene.remove(b.pts);
      b.pts.geometry.dispose();
      b.pts.material.dispose();
    });
    this.bursts.length = 0;
    this.sparkleTex.dispose();
    this.heartTex.dispose();
  }

  spawnFirework(origin) {
    const colors = [0xffa6b8, 0xffe49e, 0xd4e8ff, 0xf7b2d9, 0xfff3cf];
    const col = colors[Math.floor(Math.random() * colors.length)];
    this.spawnSparkleBurst(origin, 75, col, 6.5, 2.3);
  }

  update(dt, elapsed) {
    // Ambient fireflies gentle drift
    if (this.fireflies) {
      const attr = this.fireflies.geometry.attributes.position;
      for (let i = 0; i < this.fireflyBase.length; i++) {
        const b = this.fireflyBase[i];
        attr.setXYZ(
          i,
          b.x + Math.sin(elapsed * b.speed + b.phase) * 0.25,
          b.y + Math.cos(elapsed * b.speed * 0.8 + b.phase) * 0.18,
          b.z + Math.sin(elapsed * b.speed * 0.6 + b.phase * 1.3) * 0.22
        );
      }
      attr.needsUpdate = true;
    }

    // Active sparkle / firework bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      if (b.age >= b.life) {
        this.scene.remove(b.pts);
        b.pts.geometry.dispose();
        b.pts.material.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      const attr = b.pts.geometry.attributes.position;
      for (let j = 0; j < b.vel.length; j++) {
        const v = b.vel[j];
        v.y += b.gravity * dt;
        attr.setXYZ(
          j,
          attr.getX(j) + v.x * dt,
          attr.getY(j) + v.y * dt,
          attr.getZ(j) + v.z * dt
        );
      }
      attr.needsUpdate = true;
      b.pts.material.opacity = Math.max(0, 1 - b.age / b.life);
    }

    // Heart confetti float
    if (this.confetti) {
      const attr = this.confetti.geometry.attributes.position;
      for (let i = 0; i < this.confettiVel.length; i++) {
        const v = this.confettiVel[i];
        v.y = Math.max(-0.9, v.y - 1.9 * dt);
        const sway = Math.sin(elapsed * 2.5 + v.sway) * 0.4;
        let x = attr.getX(i) + (v.x * 0.35 + sway) * dt;
        let y = attr.getY(i) + v.y * dt;
        let z = attr.getZ(i) + v.z * 0.35 * dt;
        if (y < 0.15) {
          y = 3.8 + Math.random() * 0.6;
        }
        attr.setXYZ(i, x, y, z);
      }
      attr.needsUpdate = true;
    }
  }
}
