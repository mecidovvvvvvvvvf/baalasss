export class PlayerControls {
  constructor(canvas, onInteract, onJump, onEscape = () => {}, onCallCat = () => {}, onCarryCat = () => {}) {
    this.canvas = canvas;
    this.onInteract = onInteract;
    this.onJump = onJump;
    this.onEscape = onEscape;
    this.onCallCat = onCallCat;
    this.onCarryCat = onCarryCat;

    this.keys = {};
    this.yaw = 0;
    this.pitch = 0;
    this.sensitivity = 1.0;
    this.enabled = false;

    this.joyVec = { x: 0, y: 0 };
    this.isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    this.dragging = false;
    this.lastMouse = { x: 0, y: 0 };
    this.lookTouchId = null;
    this.lastLookTouch = { x: 0, y: 0 };

    this.bindEvents();
    this.bindMobile();
  }

  bindEvents() {
    window.addEventListener("keydown", (e) => {
      this.keys[e.code] = true;
      if (e.code === "Escape" && !e.repeat) {
        this.onEscape();
        return;
      }
      if (!this.enabled) return;
      if (e.code === "KeyE" && !e.repeat) this.onInteract();
      if (e.code === "KeyC" && !e.repeat) this.onCallCat();
      if (e.code === "KeyF" && !e.repeat) this.onCarryCat();
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) this.onJump();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    // PointerLock + smooth drag fallback
    this.canvas.addEventListener("click", () => {
      if (!this.enabled || this.isTouchDevice) return;
      if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
        try { this.canvas.requestPointerLock(); } catch (_) {}
      }
    });

    window.addEventListener("mousemove", (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.canvas) {
        this.yaw -= e.movementX * 0.0022 * this.sensitivity;
        this.pitch -= e.movementY * 0.0022 * this.sensitivity;
        this.pitch = Math.max(-1.05, Math.min(1.05, this.pitch));
      } else if (this.dragging) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        this.yaw -= dx * 0.004 * this.sensitivity;
        this.pitch -= dy * 0.004 * this.sensitivity;
        this.pitch = Math.max(-1.05, Math.min(1.05, this.pitch));
      }
    });

    this.canvas.addEventListener("mousedown", (e) => {
      if (!this.enabled || this.isTouchDevice) return;
      this.dragging = true;
      this.lastMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("mouseup", () => {
      this.dragging = false;
    });
  }

  bindMobile() {
    const joyZone = document.getElementById("joystickZone");
    const joyThumb = document.getElementById("joystickThumb");
    const btnInteract = document.getElementById("btnMobileInteract");
    const btnJump = document.getElementById("btnMobileJump");

    // Prevent accidental pinch-zoom / scroll on mobile
    document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
    document.addEventListener("touchmove", (e) => {
      if (this.enabled && e.touches.length > 1 && e.target === this.canvas) {
        e.preventDefault();
      }
    }, { passive: false });

    const bindActionBtn = (btn, handler) => {
      if (!btn) return;
      let lastTouchAt = 0;
      const fire = () => {
        if (this.enabled) handler();
      };
      btn.addEventListener("touchstart", (e) => {
        e.preventDefault();
        e.stopPropagation();
        lastTouchAt = Date.now();
        btn.classList.add("pressed");
        fire();
      }, { passive: false });
      const release = (e) => {
        e.stopPropagation();
        btn.classList.remove("pressed");
      };
      btn.addEventListener("touchend", release);
      btn.addEventListener("touchcancel", release);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (Date.now() - lastTouchAt < 450) return;
        fire();
      });
    };

    const btnCallCat = document.getElementById("btnMobileCallCat");
    const btnCarryCat = document.getElementById("btnMobileCarryCat");
    bindActionBtn(btnInteract, () => this.onInteract());
    bindActionBtn(btnJump, () => this.onJump());
    bindActionBtn(btnCallCat, () => this.onCallCat());
    bindActionBtn(btnCarryCat, () => this.onCarryCat());

    if (joyZone && joyThumb) {
      let joyTouchId = null;
      const getMaxR = () => Math.max(28, joyZone.getBoundingClientRect().width * 0.34);
      const updateJoy = (touch) => {
        const rect = joyZone.getBoundingClientRect();
        const maxR = getMaxR();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = touch.clientX - cx;
        let dy = touch.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        joyThumb.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        this.joyVec.x = dx / maxR;
        this.joyVec.y = dy / maxR;
      };
      joyZone.addEventListener("touchstart", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (joyTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        joyTouchId = t.identifier;
        joyZone.classList.add("active");
        updateJoy(t);
      }, { passive: false });
      joyZone.addEventListener("touchmove", (e) => {
        e.preventDefault();
        e.stopPropagation();
        for (const t of e.changedTouches) {
          if (t.identifier === joyTouchId) updateJoy(t);
        }
      }, { passive: false });
      const resetJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === joyTouchId) {
            joyTouchId = null;
            this.joyVec.x = 0;
            this.joyVec.y = 0;
            joyThumb.style.transform = "translate(-50%, -50%)";
            joyZone.classList.remove("active");
          }
        }
      };
      joyZone.addEventListener("touchend", resetJoy);
      joyZone.addEventListener("touchcancel", resetJoy);

      // Mouse support so virtual joystick also works when testing phone mode on PC
      let joyMouseDown = false;
      joyZone.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        joyMouseDown = true;
        joyZone.classList.add("active");
        updateJoy(e);
      });
      window.addEventListener("mousemove", (e) => {
        if (!joyMouseDown) return;
        updateJoy(e);
      });
      window.addEventListener("mouseup", () => {
        if (!joyMouseDown) return;
        joyMouseDown = false;
        this.joyVec.x = 0;
        this.joyVec.y = 0;
        joyThumb.style.transform = "translate(-50%, -50%)";
        joyZone.classList.remove("active");
      });
    }

    // Touch camera look on canvas (supports multitouch while joystick is held)
    this.canvas.addEventListener("touchstart", (e) => {
      if (!this.enabled) return;
      for (const t of e.changedTouches) {
        if (this.lookTouchId === null) {
          this.lookTouchId = t.identifier;
          this.lastLookTouch = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: true });

    this.canvas.addEventListener("touchmove", (e) => {
      if (!this.enabled || this.lookTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) {
          const dx = t.clientX - this.lastLookTouch.x;
          const dy = t.clientY - this.lastLookTouch.y;
          this.lastLookTouch = { x: t.clientX, y: t.clientY };
          this.yaw -= dx * 0.0055 * this.sensitivity;
          this.pitch -= dy * 0.0055 * this.sensitivity;
          this.pitch = Math.max(-1.0, Math.min(1.0, this.pitch));
        }
      }
    }, { passive: true });

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) this.lookTouchId = null;
      }
    };
    this.canvas.addEventListener("touchend", endLook);
    this.canvas.addEventListener("touchcancel", endLook);
  }

  getMoveInput() {
    let forward = 0;
    let right = 0;
    if (this.keys["KeyW"] || this.keys["ArrowUp"]) forward += 1;
    if (this.keys["KeyS"] || this.keys["ArrowDown"]) forward -= 1;
    if (this.keys["KeyD"] || this.keys["ArrowRight"]) right += 1;
    if (this.keys["KeyA"] || this.keys["ArrowLeft"]) right -= 1;
    if (Math.abs(this.joyVec.y) > 0.08) forward -= this.joyVec.y;
    if (Math.abs(this.joyVec.x) > 0.08) right += this.joyVec.x;

    const len = Math.hypot(forward, right);
    if (len > 1) {
      forward /= len;
      right /= len;
    }
    const running = Boolean(this.keys["ShiftLeft"] || this.keys["ShiftRight"]);
    return { forward, right, running };
  }

  releasePointerLock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      try { document.exitPointerLock(); } catch (_) {}
    }
  }
}
