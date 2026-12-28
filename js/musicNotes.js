import * as THREE from "three";

/**
 * Lightweight pooled 3D floating musical notes above the music box.
 * Zero per-frame allocations; spawns while music plays and fades out gracefully on stop.
 */
function makeNoteTexture(symbol, color) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 64, 64);
  ctx.font = "bold 46px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(255, 224, 160, 0.7)";
  ctx.shadowBlur = 8;
  ctx.fillText(symbol, 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMusicNotes(scene, anchorMesh, poolSize = 10) {
  const textures = [
    makeNoteTexture("♪", "#ffe2a1"),
    makeNoteTexture("♫", "#f8b9c4"),
    makeNoteTexture("♩", "#fff3d6")
  ];

  const group = new THREE.Group();
  scene.add(group);

  const notes = [];
  for (let i = 0; i < poolSize; i++) {
    const mat = new THREE.SpriteMaterial({
      map: textures[i % textures.length],
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    group.add(sprite);
    notes.push({
      sprite,
      mat,
      active: false,
      age: 0,
      life: 2.2,
      baseX: 0,
      baseZ: 0,
      baseScale: 0.22,
      swayAmp: 0.12,
      swayFreq: 2.0,
      phase: 0,
      riseSpeed: 0.55
    });
  }

  const origin = new THREE.Vector3();
  let spawnTimer = 0;

  function spawnOne() {
    const slot = notes.find((n) => !n.active);
    if (!slot) return;
    anchorMesh.getWorldPosition(origin);
    slot.active = true;
    slot.age = 0;
    slot.life = 2.1 + Math.random() * 1.1;
    slot.baseX = origin.x + (Math.random() - 0.5) * 0.28;
    slot.baseZ = origin.z + (Math.random() - 0.5) * 0.28;
    slot.baseScale = 0.16 + Math.random() * 0.18;
    slot.swayAmp = 0.08 + Math.random() * 0.14;
    slot.swayFreq = 1.6 + Math.random() * 1.4;
    slot.phase = Math.random() * Math.PI * 2;
    slot.riseSpeed = 0.42 + Math.random() * 0.34;
    slot.sprite.position.set(slot.baseX, origin.y + 1.12, slot.baseZ);
    slot.sprite.scale.setScalar(slot.baseScale * 0.5);
    slot.mat.opacity = 0;
    slot.sprite.visible = true;
  }

  function update(dt, playing) {
    if (playing) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnOne();
        spawnTimer = 0.32 + Math.random() * 0.24;
      }
    } else {
      spawnTimer = 0;
    }

    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      if (!n.active) continue;
      // Fade out faster if music stopped
      n.age += dt * (playing ? 1.0 : 1.75);
      if (n.age >= n.life) {
        n.active = false;
        n.sprite.visible = false;
        n.mat.opacity = 0;
        continue;
      }
      const p = n.age / n.life;
      n.sprite.position.y += n.riseSpeed * dt;
      n.sprite.position.x = n.baseX + Math.sin(n.age * n.swayFreq + n.phase) * n.swayAmp;
      const scale = n.baseScale * (0.65 + p * 0.55);
      n.sprite.scale.setScalar(scale);
      // Smooth fade-in then fade-out
      const fadeIn = Math.min(1, p / 0.18);
      const fadeOut = Math.max(0, 1 - (p - 0.35) / 0.65);
      n.mat.opacity = Math.min(fadeIn, fadeOut) * 0.92;
    }
  }

  function dispose() {
    notes.forEach((n) => n.mat.dispose());
    textures.forEach((t) => t.dispose());
    scene.remove(group);
  }

  return { update, dispose };
}
