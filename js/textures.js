import * as THREE from "three";

export function makeWoodTexture(repeatX = 4, repeatY = 12) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#b89572";
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const shade = 165 + ((row * 17) % 24) - 12;
    ctx.fillStyle = `rgb(${shade + 18}, ${shade - 12}, ${shade - 44})`;
    ctx.fillRect(0, y, 512, plankH - 2);
    // wood grain lines
    ctx.strokeStyle = "rgba(95, 65, 38, 0.16)";
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = y + 8 + g * 9;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((row + g) % 3 - 1) * 4, 340, gy - ((row + g) % 2) * 3, 512, gy);
      ctx.stroke();
    }
    // vertical plank seam
    const offset = (row % 2) * 160 + 90;
    ctx.fillStyle = "rgba(82, 56, 36, 0.35)";
    ctx.fillRect(offset, y, 2, plankH);
    ctx.fillRect((offset + 256) % 512, y, 2, plankH);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makePlasterTexture(baseHex = "#f5ecde", accentHex = "#e8dac5", repeatX = 6, repeatY = 2) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle decorative wainscoting lines
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 380, 512, 132);
  ctx.fillStyle = "#dfd0b7";
  ctx.fillRect(0, 376, 512, 8);
  ctx.fillRect(0, 12, 512, 10);

  // Subtle vertical cream panel frames
  ctx.strokeStyle = "rgba(190, 165, 130, 0.45)";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 400, 200, 92);
  ctx.strokeRect(284, 400, 200, 92);

  // Soft plaster grain
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(160,130,96,0.04)";
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeRugTexture(repeatY = 1) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f2e7d8";
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = "#d4a8a8";
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 484);
  ctx.strokeStyle = "#c9a36a";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 200, 456);

  // Soft diamond motifs
  ctx.fillStyle = "rgba(217, 140, 151, 0.28)";
  for (let y = 76; y < 460; y += 90) {
    ctx.beginPath();
    ctx.moveTo(128, y - 26);
    ctx.lineTo(170, y);
    ctx.lineTo(128, y + 26);
    ctx.lineTo(86, y);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeGrassTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#2d4a3a";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(74, 118, 86, 0.35)" : "rgba(32, 58, 42, 0.45)";
    ctx.fillRect(x, y, 2, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makePlaqueTexture(text) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f9f1e2";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#c9a36a";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = "#5a4232";
  ctx.font = "bold 56px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 82);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeMessageBoardTexture(title, body) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fbf4e8";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = "#c9a36a";
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 988, 476);
  ctx.strokeStyle = "#e6cfa8";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 952, 440);

  // Two tiny gold grommet rings at top corners for the hanging ropes
  [120, 904].forEach((gx) => {
    ctx.beginPath();
    ctx.arc(gx, 48, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#d4b072";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#8a6830";
    ctx.stroke();
  });

  // Title
  ctx.fillStyle = "#a35b67";
  ctx.font = "700 44px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 512, 138, 860);

  // Soft divider line
  ctx.strokeStyle = "#dec49c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(290, 185);
  ctx.lineTo(734, 185);
  ctx.stroke();

  // Body with clean auto word-wrap
  ctx.fillStyle = "#4d382a";
  ctx.font = "500 28px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
  const maxWidth = 840;
  const wrapped = [];
  for (const para of body.split("\n")) {
    const words = para.trim().split(/\s+/);
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        wrapped.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) wrapped.push(line);
  }
  const lineH = 42;
  const startY = 262 - ((wrapped.length - 1) * lineH) * 0.25;
  wrapped.forEach((ln, i) => {
    ctx.fillText(ln, 512, startY + i * lineH, maxWidth);
  });

  ctx.fillStyle = "#d98c97";
  ctx.font = "38px Arial, sans-serif";
  ctx.fillText("♥", 512, 434);

  // Small cheeky bottom-left credit line
  ctx.fillStyle = "#000000";
  ctx.font = "bold 18px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("@fidan (sekilleri fidannan goturmusm diye mecbur elemisem)", 52, 456);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeHeartSpriteTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(32, 54);
  ctx.bezierCurveTo(6, 36, 6, 12, 22, 12);
  ctx.bezierCurveTo(28, 12, 32, 18, 32, 20);
  ctx.bezierCurveTo(32, 18, 36, 12, 42, 12);
  ctx.bezierCurveTo(58, 12, 58, 36, 32, 54);
  ctx.fill();
  return new THREE.CanvasTexture(c);
}

export function makeSparkleSpriteTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,244,210,0.85)");
  g.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
