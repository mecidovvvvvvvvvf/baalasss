import * as THREE from "three";
import { GAME_CONFIG } from "../config/memories.js";
import { loadModels, useModel } from "./models.js";
import { isSongPlaying, stopSong, toggleSong } from "./song.js";
import { createHouseCat } from "./cat.js";
import { createMusicNotes } from "./musicNotes.js";
import { AudioManager } from "./audio.js";
import { createFirstPersonHands, createNurcanCharacter } from "./character.js";
import { CinematicDirector } from "./cinematics.js";
import { PlayerControls } from "./controls.js";
import { buildExterior } from "./environment.js";
import { buildGallery } from "./gallery.js";
import { CORRIDOR_HALF_WIDTH, buildInterior, corridorCurve } from "./interior.js";
import { ParticleSystem } from "./particles.js";
import { buildProps } from "./props.js";

const SAVE_KEY = "nurcan_3d_memory_save_v1";

function showFatalError(msg) {
  const ov = document.getElementById("errorOverlay");
  const txt = document.getElementById("errorMessage");
  if (txt) txt.textContent = msg;
  if (ov) ov.classList.remove("hidden");
}

function setLoading(pct, text) {
  const bar = document.getElementById("loadingBar");
  const st = document.getElementById("loadingStatus");
  if (bar) bar.style.width = `${pct}%`;
  if (st) st.textContent = text;
}

class NurcanGame {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.state = "menu"; // menu | playing | paused | modal | cinematic | ending
    this.settingsReturnTo = "menu"; // menu | paused
    this.enteredHouse = false;
    this.viewedPhotos = new Set();
    this.doorOpened = false;
    this.giftOpened = false;
    this.catPetCount = 0;
    this.bookPageIdx = 0;
    this.activeInteractable = null;
    this.activePhotoToast = null;
    this.musicBoxItem = null;
    this.mirror = null;
    this._skyCache = null;
    this._lastOutState = null;

    // Pre-allocated scratch math objects (eliminates per-frame GC allocations)
    this._tmpPos = new THREE.Vector3();
    this._tmpFwd = new THREE.Vector3();
    this._tmpRight = new THREE.Vector3();
    this._tmpMove = new THREE.Vector3();
    this._tmpEuler = new THREE.Euler(0, 0, 0, "YXZ");
    this._tmpQuat = new THREE.Quaternion();

    // Auto-detected device performance profile & adaptive frame-time monitor
    this.deviceTier = this.detectDeviceTier();
    this.currentPixelRatio = 1;
    this._perfAccum = 0;
    this._perfFrames = 0;
    this._perfLowered = false;

    this.playerPos = new THREE.Vector3(0, 1.65, 13.6);
    this.velY = 0;
    this.isGrounded = true;
    this.stepAccum = 0;
    this.saveTimer = 0;
    this.teddyHop = 0;
    this.musicSpinBoost = 0;

    this.audio = new AudioManager();
    this.interactables = [];

    this.ui = this.createUI();
    this.init().catch((err) => {
      console.error(err);
      showFatalError("Oyun yüklənərkən xəta baş verdi: " + (err?.message || err));
    });
  }

  createUI() {
    const get = (id) => document.getElementById(id);
    return {
      loading: get("loadingScreen"),
      mainMenu: get("mainMenu"),
      btnContinue: get("btnContinue"),
      pauseModal: get("pauseModal"),
      settingsModal: get("settingsModal"),
      exitOverlay: get("exitOverlay"),
      crosshair: get("crosshair"),
      interactPrompt: get("interactPrompt"),
      interactPromptText: get("interactPromptText"),
      catCarryPrompt: get("catCarryPrompt"),
      catCarryPromptText: get("catCarryPromptText"),
      mobileCarryCat: get("btnMobileCarryCat"),
      mobileCarryLabel: get("mobileCarryLabel"),
      photoToast: get("photoCaptionToast"),
      toastDate: get("toastDate"),
      toastTitle: get("toastTitle"),
      toastCaption: get("toastCaption"),
      pauseIcon: get("btnPauseIcon"),
      magicFlash: get("magicFlash"),
      mobileControls: get("mobileControls"),
      photoModal: get("photoModal"),
      letterModal: get("letterModal"),
      envelopeBox: get("envelopeBox"),
      bookModal: get("bookModal"),
      proposalOverlay: get("proposalOverlay"),
      endingOverlay: get("endingOverlay"),

      hideHUDForCinematic: () => {
        this.ui.crosshair.classList.add("hidden");
        this.ui.interactPrompt.classList.add("hidden");
        this.ui.catCarryPrompt.classList.add("hidden");
        this.ui.photoToast.classList.add("hidden");
        this.ui.mobileControls.classList.add("hidden");
        this.ui.pauseIcon.classList.add("hidden");
      },
      showPlayHUD: () => {
        this.ui.crosshair.classList.remove("hidden");
        this.ui.pauseIcon.classList.remove("hidden");
        if (this.controls?.isTouchDevice) {
          this.ui.mobileControls.classList.remove("hidden");
        }
      },
      setMagicFlash: (on) => {
        this.ui.magicFlash.classList.toggle("active", on);
      },
      showProposal: () => {
        this.ui.proposalOverlay.classList.remove("hidden");
      },
      hideProposal: () => {
        this.ui.proposalOverlay.classList.add("hidden");
      },
      showEnding: () => {
        this.ui.endingOverlay.classList.remove("hidden");
      }
    };
  }

  async init() {
    setLoading(15, "sevirem seni");

    const isLow = this.deviceTier === "low";
    const isHigh = this.deviceTier === "high";
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !isLow,
      powerPreference: isLow ? "default" : "high-performance"
    });
    const dpr = window.devicePixelRatio || 1;
    this.currentPixelRatio = Math.min(dpr, isLow ? 1.0 : (isHigh ? 1.5 : 1.25));
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = isHigh;
    if (isHigh) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d152a);
    this.scene.fog = new THREE.FogExp2(0x1b233d, 0.014);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.08, 180);
    this.scene.add(this.camera);

    const textureLoader = new THREE.TextureLoader();

    await loadModels();
    setLoading(35, "asikem sene.");
    this.exterior = buildExterior(this.scene);

    setLoading(55, "very beyafitul");
    this.interior = buildInterior(this.scene);

    // Add interactive door target
    this.interactables.push({
      type: "door",
      mesh: this.exterior.doorPivot,
      worldPos: new THREE.Vector3(0, 1.4, 2.3),
      prompt: GAME_CONFIG.prompts.openDoor,
      radius: 3.1
    });

    setLoading(72, "cano yiyimmmmm.");
    this.gallery = buildGallery(this.scene, this.interactables, textureLoader);
    this.props = buildProps(this.scene, this.interactables);
    this.musicBoxItem = this.interactables.find((it) => it.type === "musicbox") || null;
    this.musicNotes = this.musicBoxItem
      ? createMusicNotes(this.scene, this.musicBoxItem.mesh, this.deviceTier === "low" ? 8 : 12)
      : null;

    this.cat = createHouseCat(this.scene, this.interactables);

    setLoading(86, "nejesen askm!!!!!!!");
    this.nurcan = createNurcanCharacter();
    this.nurcan.root.position.set(0, 0, 14.1);
    this.scene.add(this.nurcan.root);
    useModel(this.nurcan);

    this.fpHands = createFirstPersonHands(this.camera);
    this.fpHands.group.visible = true;
    this.particles = new ParticleSystem(this.scene, this.deviceTier === "low" ? 42 : (this.deviceTier === "medium" ? 65 : 90));

    this.cacheSceneReferences();

    this.controls = new PlayerControls(
      this.canvas,
      () => this.tryInteract(),
      () => this.tryJump(),
      () => this.handleEscape(),
      () => this.callCat(),
      () => this.toggleCarryCat()
    );

    this.cinematics = new CinematicDirector({
      camera: this.camera,
      controls: this.controls,
      exterior: this.exterior,
      props: this.props,
      nurcan: this.nurcan,
      fpHands: this.fpHands,
      particles: this.particles,
      audio: this.audio,
      ui: this.ui,
      setPlayerPos: (x, y, z) => this.playerPos.set(x, y, z),
      onEnteredHouse: () => {
        this.enteredHouse = true;
        this.doorOpened = true;
        this.saveProgress();
        this.ui.showPlayHUD();
      }
    });

    // Apply config strings to UI
    this.bindUI();
    this.applySavedAvailability();
    this.chooseDevice();

    window.addEventListener("resize", () => this.onResize());

    // Start render loop with exterior scenic camera behind main menu
    this.camera.position.set(6.8, 4.4, 18.2);
    this.camera.lookAt(0, 2.6, 2.0);

    setLoading(100, "i fsyo");
    setTimeout(() => {
      this.ui.loading.classList.add("fade-out");
      setTimeout(() => {
        this.ui.loading.classList.add("hidden");
        document.getElementById("deviceScreen").classList.remove("hidden");
      }, 650);
    }, 350);

    this.animate();
  }

  bindUI() {
    const get = (id) => document.getElementById(id);
    get("menuTitle").textContent = GAME_CONFIG.title;
    get("menuSubtitle").textContent = GAME_CONFIG.subtitle;
    get("btnStart").textContent = GAME_CONFIG.menu.start;
    get("btnContinue").textContent = GAME_CONFIG.menu.continue;
    get("btnSettings").textContent = GAME_CONFIG.menu.settings;
    get("btnExit").textContent = GAME_CONFIG.menu.exit;
    get("exitText").textContent = GAME_CONFIG.menu.exitMessage;
    get("proposalQuestion").textContent = GAME_CONFIG.proposal.question;
    get("btnYes1").textContent = GAME_CONFIG.proposal.choice1;
    get("btnYes2").textContent = GAME_CONFIG.proposal.choice2;
    get("endingText").textContent = GAME_CONFIG.proposal.finalMessage;
    get("btnReplay").textContent = GAME_CONFIG.proposal.replay;
    get("btnFreeRoam").textContent = GAME_CONFIG.proposal.freeRoam;
    const mInteractLbl = document.querySelector("#btnMobileInteract .mobile-btn-label");
    if (mInteractLbl && GAME_CONFIG.prompts.mobileInteract) {
      mInteractLbl.textContent = GAME_CONFIG.prompts.mobileInteract;
    }
    const mJumpLbl = document.querySelector("#btnMobileJump .mobile-btn-label");
    if (mJumpLbl && GAME_CONFIG.prompts.mobileJump) {
      mJumpLbl.textContent = GAME_CONFIG.prompts.mobileJump;
    }

    // Pre-fill letter text
    get("letterGreeting").textContent = GAME_CONFIG.letter.greeting;
    const bodyEl = get("letterBody");
    bodyEl.innerHTML = "";
    GAME_CONFIG.letter.paragraphs.forEach((p) => {
      const el = document.createElement("p");
      el.textContent = p;
      bodyEl.appendChild(el);
    });
    get("letterSignature").textContent = GAME_CONFIG.letter.signature;

    // Start new game
    get("btnStart").addEventListener("click", () => {
      this.audio.init();
      this.resetWorldState();
      this.ui.mainMenu.classList.add("hidden");
      this.state = "playing";
      this.cinematics.startOpening();
    });

    // Continue saved game
    get("btnContinue").addEventListener("click", () => {
      this.audio.init();
      if (this.loadProgress()) {
        this.ui.mainMenu.classList.add("hidden");
        this.state = "playing";
        this.controls.enabled = true;
        this.ui.showPlayHUD();
        this.audio.setOutdoor(!this.enteredHouse);
      }
    });

    // Main menu background music toggle (does NOT control the music box MP3)
    const btnMusicToggle = get("btnMusicToggle");
    const musicToggleLabel = get("musicToggleLabel");
    const syncMusicToggleUI = () => {
      if (!btnMusicToggle) return;
      const on = this.audio.bgMusicEnabled;
      btnMusicToggle.classList.toggle("is-on", on);
      btnMusicToggle.classList.toggle("is-off", !on);
      btnMusicToggle.setAttribute("aria-pressed", String(on));
      if (musicToggleLabel) {
        musicToggleLabel.textContent = on ? "muzika: acix" : "muzika: bagli";
      }
    };
    if (btnMusicToggle) {
      btnMusicToggle.addEventListener("click", () => {
        this.audio.init();
        this.audio.setBgMusicEnabled(!this.audio.bgMusicEnabled);
        syncMusicToggleUI();
      });
      syncMusicToggleUI();
      this._syncMusicToggleUI = syncMusicToggleUI;
    }

    // Load persisted audio & sensitivity preferences safely
    this.loadPreferencesOnly();
    get("sliderMusic").value = String(this.audio.musicVolume);
    get("sliderSound").value = String(this.audio.sfxVolume);
    get("sliderSensitivity").value = String(this.controls.sensitivity);

    // Settings (opened from Main Menu or Pause Menu)
    get("btnSettings").addEventListener("click", () => {
      this.audio.init();
      this.settingsReturnTo = "menu";
      this.ui.settingsModal.classList.remove("hidden");
    });
    get("btnSettingsBack").addEventListener("click", () => {
      this.ui.settingsModal.classList.add("hidden");
      this.saveProgress();
      if (this.settingsReturnTo === "paused") {
        this.ui.pauseModal.classList.remove("hidden");
      }
    });
    get("sliderMusic").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v)) {
        this.audio.setMusicVolume(v);
        this.saveProgress();
      }
    });
    get("sliderSound").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v)) {
        this.audio.setSfxVolume(v);
        this.saveProgress();
      }
    });
    get("sliderSensitivity").addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v)) {
        this.controls.sensitivity = v;
        this.saveProgress();
      }
    });
    get("btnResetSave").addEventListener("click", () => {
      try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
      this.applySavedAvailability();
    });

    // Exit overlay
    get("btnExit").addEventListener("click", () => {
      this.ui.exitOverlay.classList.remove("hidden");
    });
    get("btnExitBack").addEventListener("click", () => {
      this.ui.exitOverlay.classList.add("hidden");
    });

    // Pause icon / ESC -> Pause Menu
    get("btnPauseIcon").addEventListener("click", () => this.openPauseMenu());
    get("btnPauseResume").addEventListener("click", () => this.resumeFromPause());
    get("btnPauseSettings").addEventListener("click", () => {
      this.audio.init();
      this.settingsReturnTo = "paused";
      this.ui.pauseModal.classList.add("hidden");
      this.ui.settingsModal.classList.remove("hidden");
    });
    get("btnPauseMainMenu").addEventListener("click", () => this.returnToMainMenu());

    // Close modals
    get("btnClosePhoto").addEventListener("click", () => this.closeModals());
    get("btnCloseLetter").addEventListener("click", () => this.closeModals());
    get("btnCloseBook").addEventListener("click", () => this.closeModals());
    get("btnBookPrev").addEventListener("click", () => this.turnBookPage(-1));
    get("btnBookNext").addEventListener("click", () => this.turnBookPage(1));

    // Proposal choices (both trigger celebration!)
    const acceptProposal = () => {
      this.audio.init();
      this.audio.playMusicBoxBoost();
      this.cinematics.startFinalCelebration();
    };
    get("btnYes1").addEventListener("click", acceptProposal);
    get("btnYes2").addEventListener("click", acceptProposal);

    // Ending buttons
    get("btnReplay").addEventListener("click", () => {
      this.ui.endingOverlay.classList.add("hidden");
      this.resetWorldState();
      this.cinematics.startOpening();
    });
    get("btnFreeRoam").addEventListener("click", () => {
      this.ui.endingOverlay.classList.add("hidden");
      this.cinematics.active = null;
      this.audio.setEndingMode(false);
      this.audio.setOutdoor(false);
      this.fpHands.group.visible = true;
      this.playerPos.set(0, 1.65, -34.2);
      this.controls.yaw = 0;
      this.controls.pitch = 0;
      this.controls.enabled = true;
      this.ui.showPlayHUD();
    });
  }

  detectDeviceTier() {
    const ua = navigator.userAgent || "";
    const isMobileUA = /iPhone|iPad|iPod|Android|Mobile/i.test(ua);
    const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    if (isMobileUA || isCoarse || cores <= 2 || mem <= 2) return "low";
    if (cores >= 8 && mem >= 8 && window.innerWidth >= 1200) return "high";
    return "medium";
  }

  cacheSceneReferences() {
    const cache = { nightObjs: [], lawns: [], skies: [], hemiLights: [], dirLights: [] };
    this.scene.traverse((o) => {
      if (o.name === "night") {
        o.visible = false;
        cache.nightObjs.push(o);
      } else if (o.name === "lawn") {
        o.material.color.setRGB(2.7, 2.4, 1.3);
        cache.lawns.push(o);
      } else if (o.name === "sky" && o.material?.uniforms) {
        const u = o.material.uniforms;
        u.topColor.value.setRGB(0.42, 0.68, 0.93);
        u.midColor.value.setRGB(0.65, 0.82, 0.96);
        u.horizonColor.value.setRGB(0.87, 0.93, 0.98);
        cache.skies.push(o);
      }
      if (o.isHemisphereLight) cache.hemiLights.push(o);
      if (o.isDirectionalLight) cache.dirLights.push(o);
      if (o.isReflector && !this.mirror) this.mirror = o;
    });
    if (this.mirror && !this.mirror._handsWrapped) {
      this.mirror._handsWrapped = true;
      const origBefore = this.mirror.onBeforeRender;
      this.mirror.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
        const wasVisible = this.fpHands ? this.fpHands.group.visible : false;
        if (this.fpHands) this.fpHands.group.visible = false;
        try {
          origBefore.call(this.mirror, renderer, scene, camera, geometry, material, group);
        } finally {
          if (this.fpHands) this.fpHands.group.visible = wasVisible;
        }
      };
    }
    this.scene.background.set(0xa9d4f5);
    this._skyCache = cache;
    this._lastOutState = null;
  }

  updateSky() {
    const c = this.camera.position;
    const out = c.z > 2.2 || c.z < -42 || c.y > 5;
    if (out !== this._lastOutState && this._skyCache) {
      this._lastOutState = out;
      this.scene.fog.color.set(out ? 0xc4def2 : 0x1b233d);
      this.scene.fog.density = out ? 0.007 : 0.012;
      const hemiI = out ? 2.4 : 0.55;
      const dirI = out ? 2.2 : 0.6;
      for (const l of this._skyCache.hemiLights) l.intensity = hemiI;
      for (const l of this._skyCache.dirLights) l.intensity = dirI;
    }
    this.props.ringGroup.visible = this.props.rbLidPivot.rotation.x < -0.5;
  }

  handleEscape() {
    if (this.state === "modal") {
      this.closeModals();
      return;
    }
    if (!this.ui.settingsModal.classList.contains("hidden")) {
      this.ui.settingsModal.classList.add("hidden");
      this.saveProgress();
      if (this.settingsReturnTo === "paused") {
        this.ui.pauseModal.classList.remove("hidden");
      }
      return;
    }
    if (this.state === "paused") {
      this.resumeFromPause();
    } else if (this.state === "playing" && !this.cinematics.isPlaying()) {
      this.openPauseMenu();
    }
  }

  openPauseMenu() {
    if (this.state !== "playing" || this.cinematics.isPlaying()) return;
    this.state = "paused";
    this.controls.enabled = false;
    this.controls.releasePointerLock();
    this.audio.setPaused(true);
    this.ui.interactPrompt.classList.add("hidden");
    this.ui.photoToast.classList.add("hidden");
    this.ui.pauseModal.classList.remove("hidden");
  }

  resumeFromPause() {
    if (this.state !== "paused") return;
    this.ui.pauseModal.classList.add("hidden");
    this.ui.settingsModal.classList.add("hidden");
    this.state = "playing";
    this.controls.enabled = true;
    this.audio.setPaused(false);
    this.clock.getDelta(); // consume paused elapsed time so zero jump occurs
  }

  returnToMainMenu() {
    stopSong(this.audio);
    this.saveProgress();
    this.ui.pauseModal.classList.add("hidden");
    this.ui.settingsModal.classList.add("hidden");
    this.state = "menu";
    this.controls.enabled = false;
    this.controls.releasePointerLock();
    this.audio.setPaused(false);
    this.ui.hideHUDForCinematic();
    this.applySavedAvailability();
    this.ui.mainMenu.classList.remove("hidden");
  }

  chooseDevice() {
    const screen = document.getElementById("deviceScreen");
    const pick = (phone) => {
      this.audio.init();
      this.controls.isTouchDevice = phone;
      if (!phone) {
        this.ui.mobileControls.classList.add("hidden");
      }
      this.applyQuality(phone ? "low" : this.deviceTier);
      screen.classList.add("hidden");
      if (this._syncMusicToggleUI) this._syncMusicToggleUI();
      this.ui.mainMenu.classList.remove("hidden");
    };
    document.getElementById("btnPhone").onclick = () => pick(true);
    document.getElementById("btnPC").onclick = () => pick(false);
    let start = null;
    this.canvas.addEventListener("touchstart", (e) => {
      if (e.changedTouches.length !== 1) return;
      start = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY, t: Date.now() };
    }, { passive: true });
    this.canvas.addEventListener("touchend", (e) => {
      const c = e.changedTouches[0];
      if (start && c && this.controls.enabled && Date.now() - start.t < 280 && Math.hypot(c.clientX - start.x, c.clientY - start.y) < 10) {
        this.tryInteract();
      }
    }, { passive: true });
  }

  applyQuality(level) {
    const dpr = window.devicePixelRatio || 1;
    const cap = level === "low" ? 0.9 : (level === "high" ? 1.5 : 1.2);
    this.currentPixelRatio = Math.min(dpr, cap);
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.shadowMap.enabled = level === "high";
  }

  resetWorldState() {
    stopSong(this.audio);
    this.enteredHouse = false;
    this.doorOpened = false;
    this.giftOpened = false;
    if (this.cat && this.cat.isCarried()) this.cat.putDown(this.playerPos, this.controls.yaw);
    if (this.doorOpened) this.audio.playDoorClose();
    this.exterior.doorPivot.rotation.y = 0;
    this.props.ribbonX.scale.set(1, 1, 1);
    this.props.ribbonZ.scale.set(1, 1, 1);
    this.props.bowTop.visible = true;
    this.props.bowTop.position.y = 0.54;
    this.props.giftLidPivot.rotation.x = 0;
    this.props.ringBoxGroup.position.y = 0.16;
    this.props.rbLidPivot.rotation.x = 0;
    this.props.ringGroup.position.y = 0.08;
    this.props.ringLight.intensity = 0;
    this.fpHands.group.visible = true;
    this.playerPos.set(0, 1.65, 13.6);
    this.controls.yaw = 0;
    this.controls.pitch = 0;
    this.audio.setEndingMode(false);
    this.audio.setOutdoor(true);
    this.ui.proposalOverlay.classList.add("hidden");
    this.ui.endingOverlay.classList.add("hidden");
  }

  loadPreferencesOnly() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || typeof d !== "object") return;
      if (Number.isFinite(d.musicVolume)) this.audio.musicVolume = THREE.MathUtils.clamp(d.musicVolume, 0, 1);
      if (Number.isFinite(d.sfxVolume)) this.audio.sfxVolume = THREE.MathUtils.clamp(d.sfxVolume, 0, 1);
      if (typeof d.bgMusicEnabled === "boolean") this.audio.bgMusicEnabled = d.bgMusicEnabled;
      if (Number.isFinite(d.sensitivity)) this.controls.sensitivity = THREE.MathUtils.clamp(d.sensitivity, 0.4, 2.0);
    } catch (_) {}
  }

  saveProgress() {
    try {
      const data = {
        v: 2,
        x: Number.isFinite(this.playerPos.x) ? this.playerPos.x : 0,
        y: Number.isFinite(this.playerPos.y) ? this.playerPos.y : 1.65,
        z: Number.isFinite(this.playerPos.z) ? this.playerPos.z : 13.6,
        yaw: Number.isFinite(this.controls.yaw) ? this.controls.yaw : 0,
        pitch: Number.isFinite(this.controls.pitch) ? this.controls.pitch : 0,
        enteredHouse: Boolean(this.enteredHouse),
        doorOpened: Boolean(this.doorOpened),
        giftOpened: Boolean(this.giftOpened),
        catPetCount: Number.isFinite(this.catPetCount) ? this.catPetCount : 0,
        viewed: Array.from(this.viewedPhotos),
        musicVolume: this.audio.musicVolume,
        sfxVolume: this.audio.sfxVolume,
        bgMusicEnabled: this.audio.bgMusicEnabled,
        sensitivity: this.controls.sensitivity
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d || typeof d !== "object") throw new Error("Invalid save format");
      const px = Number.isFinite(d.x) ? THREE.MathUtils.clamp(d.x, -10, 10) : 0;
      const py = Number.isFinite(d.y) ? THREE.MathUtils.clamp(d.y, 1.4, 4.0) : 1.65;
      const pz = Number.isFinite(d.z) ? THREE.MathUtils.clamp(d.z, -42, 16) : 13.6;
      this.playerPos.set(px, py, pz);
      this.controls.yaw = Number.isFinite(d.yaw) ? d.yaw : 0;
      this.controls.pitch = Number.isFinite(d.pitch) ? THREE.MathUtils.clamp(d.pitch, -1.05, 1.05) : 0;
      this.enteredHouse = Boolean(d.enteredHouse);
      this.doorOpened = Boolean(d.doorOpened);
      this.giftOpened = Boolean(d.giftOpened);
      this.catPetCount = Number.isFinite(d.catPetCount) ? d.catPetCount : 0;
      this.viewedPhotos = new Set(Array.isArray(d.viewed) ? d.viewed.filter((x) => typeof x === "string") : []);
      if (Number.isFinite(d.musicVolume)) this.audio.setMusicVolume(THREE.MathUtils.clamp(d.musicVolume, 0, 1));
      if (Number.isFinite(d.sfxVolume)) this.audio.setSfxVolume(THREE.MathUtils.clamp(d.sfxVolume, 0, 1));
      if (typeof d.bgMusicEnabled === "boolean") this.audio.setBgMusicEnabled(d.bgMusicEnabled);
      if (Number.isFinite(d.sensitivity)) this.controls.sensitivity = THREE.MathUtils.clamp(d.sensitivity, 0.4, 2.0);
      if (this.doorOpened) {
        this.exterior.doorPivot.rotation.y = -1.48;
      }
      return true;
    } catch (_) {
      // Corrupted save -> safely reset to default state without crashing
      try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
      this.resetWorldState();
      return false;
    }
  }

  applySavedAvailability() {
    let hasSave = false;
    try { hasSave = Boolean(localStorage.getItem(SAVE_KEY)); } catch (_) {}
    this.ui.btnContinue.disabled = !hasSave;
  }

  closeModals() {
    this.ui.photoModal.classList.add("hidden");
    this.ui.letterModal.classList.add("hidden");
    this.ui.envelopeBox.classList.remove("open");
    this.ui.bookModal.classList.add("hidden");
    if (this.state === "modal") {
      this.state = "playing";
      this.controls.enabled = true;
    }
  }

  openPhotoModal(data) {
    this.audio.playInteract();
    this.fpHands.triggerInteract();
    this.viewedPhotos.add(data.id);
    this.saveProgress();
    document.getElementById("photoModalImg").src = data.image;
    document.getElementById("photoModalDate").textContent = data.date || "";
    document.getElementById("photoModalTitle").textContent = data.title || "";
    document.getElementById("photoModalCaption").textContent = data.caption || "";
    this.state = "modal";
    this.controls.enabled = false;
    this.controls.releasePointerLock();
    this.ui.photoModal.classList.remove("hidden");
    this.particles.spawnSparkleBurst(this.playerPos.clone().add(new THREE.Vector3(0, 0, -0.5)), 24, 0xffe8b8, 1.5, 1.1);
  }

  openLetterModal() {
    this.audio.playPaper();
    this.fpHands.triggerInteract();
    this.state = "modal";
    this.controls.enabled = false;
    this.controls.releasePointerLock();
    this.ui.letterModal.classList.remove("hidden");
    setTimeout(() => this.ui.envelopeBox.classList.add("open"), 40);
  }

  openBookModal() {
    this.audio.playPaper();
    this.fpHands.triggerInteract();
    this.bookPageIdx = 0;
    document.getElementById("bookTitle").textContent = GAME_CONFIG.memoryBook.title;
    this.renderBookPage();
    this.state = "modal";
    this.controls.enabled = false;
    this.controls.releasePointerLock();
    this.ui.bookModal.classList.remove("hidden");
  }

  turnBookPage(delta) {
    const pages = GAME_CONFIG.memoryBook.pages;
    this.bookPageIdx = (this.bookPageIdx + delta + pages.length) % pages.length;
    this.audio.playPaper();
    this.renderBookPage();
  }

  renderBookPage() {
    const pages = GAME_CONFIG.memoryBook.pages;
    document.getElementById("bookPageText").textContent = pages[this.bookPageIdx];
    document.getElementById("bookPageIndicator").textContent = `${this.bookPageIdx + 1} / ${pages.length}`;
  }

  tryJump() {
    if (this.state !== "playing" || !this.isGrounded || this.cinematics.isPlaying()) return;
    this.velY = 4.2;
    this.isGrounded = false;
  }

  callCat() {
    if (this.state !== "playing" || !this.cat || this.cinematics.isPlaying()) return;
    if (this.cat.isCarried()) return;
    this.audio.init();
    this.audio.playPisPis();
    if (this.cat.callTo(this.playerPos, this.controls.yaw)) {
      setTimeout(() => this.audio.playMeow(), 260);
    }
  }

  toggleCarryCat() {
    if (this.state !== "playing" || !this.cat || this.cinematics.isPlaying()) return;
    this.audio.init();
    if (this.cat.isCarried()) {
      this.cat.putDown(this.playerPos, this.controls.yaw);
      this.audio.playMeow();
    } else if (this.cat.getDistanceTo(this.playerPos) < 2.5) {
      this.cat.pickUp(this.camera);
      this.audio.playMeow();
      this.particles.spawnSparkleBurst(this.playerPos.clone().add(new THREE.Vector3(0, -0.1, -0.5)), 14, 0xf6b2bd, 0.9, 0.9);
    }
  }

  tryInteract() {
    if (this.state !== "playing" || !this.activeInteractable || this.cinematics.isPlaying()) return;
    const item = this.activeInteractable;
    if (item.type === "door") {
      this.cinematics.startDoorTransition();
    } else if (item.type === "photo") {
      this.openPhotoModal(item.data);
    } else if (item.type === "letter") {
      this.openLetterModal();
    } else if (item.type === "book") {
      this.openBookModal();
    } else if (item.type === "musicbox") {
      const playing = toggleSong(this.audio);
      this.musicSpinBoost = playing ? 3.2 : 0;
      this.fpHands.triggerInteract();
      if (playing) {
        this.particles.spawnSparkleBurst(item.mesh.position.clone().add(new THREE.Vector3(0, 1.15, 0)), 28, 0xffe4a8, 1.4, 1.2);
      }
    } else if (item.type === "cat") {
      if (this.cat.isCarried()) return;
      this.cat.pet();
      this.catPetCount++;
      this.audio.playMeow();
      this.fpHands.triggerInteract();
      this.particles.spawnSparkleBurst(this.cat.root.position.clone().add(new THREE.Vector3(0, 0.55, 0)), 20, 0xf6b2bd, 1.1, 1.0);
      this.saveProgress();
    } else if (item.type === "teddy") {
      this.audio.playInteract();
      this.teddyHop = 1.0;
      this.fpHands.triggerInteract();
      this.particles.spawnSparkleBurst(item.mesh.position.clone().add(new THREE.Vector3(0, 0.85, 0)), 22, 0xf6b2bd, 1.3, 1.1);
    } else if (item.type === "board") {
      this.audio.playInteract();
      this.openPhotoModal({
        id: "final_board",
        image: GAME_CONFIG.finalBoard.image,
        date: "Final Fəsil",
        title: GAME_CONFIG.finalBoard.title,
        caption: GAME_CONFIG.finalBoard.body.replace("\n", " ")
      });
    } else if (item.type === "gift") {
      if (!this.giftOpened) {
        this.giftOpened = true;
        this.saveProgress();
        this.cinematics.startGiftReveal();
      } else {
        this.ui.showProposal();
      }
    }
  }

  constrainPlayerPosition(pos) {
    // 1. Exterior flower garden (z > 2.0)
    if (pos.z > 2.0) {
      pos.x = THREE.MathUtils.clamp(pos.x, -9.6, 9.6);
      pos.z = THREE.MathUtils.clamp(pos.z, this.doorOpened ? 0.5 : 2.85, 15.2);
      return;
    }
    // 2. Entrance hall (z: -5.5..2.0)
    if (pos.z >= -5.5) {
      pos.x = THREE.MathUtils.clamp(pos.x, -2.85, 2.85);
      return;
    }
    // 3. Final surprise rotunda (z < -33.2)
    if (pos.z < -33.2) {
      const dx = pos.x;
      const dz = pos.z + 37.2;
      const dist = Math.hypot(dx, dz);
      const maxR = 3.55;
      if (dist > maxR && !(dz > 0 && Math.abs(pos.x) < 1.5)) {
        pos.x = (dx / dist) * maxR;
        pos.z = -37.2 + (dz / dist) * maxR;
      }
      return;
    }
    // 4. Curved memory corridor (smoothly clamp lateral offset to curve!)
    const approxT = THREE.MathUtils.clamp((-5.5 - pos.z) / 29.0, 0, 1);
    const center = corridorCurve.getPoint(approxT);
    const maxLat = CORRIDOR_HALF_WIDTH - 0.58;
    pos.x = THREE.MathUtils.clamp(pos.x, center.x - maxLat, center.x + maxLat);
  }

  updateInteractables(dt, elapsed) {
    let closest = null;
    let bestDist = Infinity;

    for (const it of this.interactables) {
      if (it.type === "door" && this.doorOpened) continue;
      if (it.type === "cat" && this.cat && this.cat.isCarried()) continue;
      if (it.worldPos) {
        this._tmpPos.copy(it.worldPos);
      } else {
        it.mesh.getWorldPosition(this._tmpPos);
      }
      const d = Math.hypot(this._tmpPos.x - this.playerPos.x, this._tmpPos.z - this.playerPos.z);
      if (d < it.radius && d < bestDist) {
        bestDist = d;
        closest = it;
      }
    }

    this.activeInteractable = closest;


    if (closest && this.state === "playing" && !this.cinematics.isPlaying()) {
      if (closest.prompt) {
        this.ui.interactPrompt.classList.remove("hidden");
        this.ui.interactPromptText.textContent = closest.prompt;
      } else {
        this.ui.interactPrompt.classList.add("hidden");
      }

      if (closest.type === "photo") {
        if (this.activePhotoToast !== closest.data.id) {
          this.activePhotoToast = closest.data.id;
          this.ui.toastDate.textContent = closest.data.date || "";
          this.ui.toastTitle.textContent = closest.data.title || "";
          this.ui.toastCaption.textContent = closest.data.caption || "";
          this.ui.photoToast.classList.remove("hidden");
        }
      } else {
        this.activePhotoToast = null;
        this.ui.photoToast.classList.add("hidden");
      }
    } else {
      this.ui.interactPrompt.classList.add("hidden");
      this.activePhotoToast = null;
      this.ui.photoToast.classList.add("hidden");
    }

    // Contextual cat carry prompt (PC: F) & button (Mobile) — ONLY shown near cat or while carrying
    if (this.cat && this.state === "playing" && !this.cinematics.isPlaying()) {
      const carried = this.cat.isCarried();
      const canCarry = carried || this.cat.getDistanceTo(this.playerPos) < 2.5;
      this.ui.catCarryPrompt.classList.toggle("hidden", !canCarry);
      if (canCarry) {
        this.ui.catCarryPromptText.textContent = carried ? "Pişiyi yerə qoymaq üçün F" : "Pişiyi qucağa almaq üçün F";
      }
      if (this.ui.mobileCarryCat) {
        this.ui.mobileCarryCat.classList.toggle("hidden", !canCarry);
        if (this.ui.mobileCarryLabel) {
          this.ui.mobileCarryLabel.textContent = carried ? "yere qoy blet" : "gotur qucgva";
        }
      }
    } else {
      this.ui.catCarryPrompt.classList.add("hidden");
      if (this.ui.mobileCarryCat) this.ui.mobileCarryCat.classList.add("hidden");
    }

    // Softly illuminate nearby photos & sway hanging strips
    for (const p of this.gallery.photoItems) {
      p.group.getWorldPosition(this._tmpPos);
      const d = Math.hypot(this._tmpPos.x - this.playerPos.x, this._tmpPos.z - this.playerPos.z);
      const near = THREE.MathUtils.clamp(1 - d / 4.2, 0, 1);
      p.mat.emissiveIntensity = THREE.MathUtils.lerp(p.mat.emissiveIntensity, 0.06 + near * 0.34, dt * 4);
      if (p.glow) {
        p.glow.intensity = THREE.MathUtils.lerp(p.glow.intensity, 0.15 + near * 1.45, dt * 4);
      }
      if (p.swingPhase !== undefined) {
        p.group.rotation.z = Math.sin(elapsed * 1.1 + p.swingPhase) * 0.035;
      }
    }
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    if (document.hidden) return;
    if (this.state === "paused") {
      this.clock.getDelta();
      return;
    }
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    // Gentle automatic adaptive resolution if device consistently struggles
    if (!this._perfLowered && this.state === "playing" && rawDt < 0.25) {
      this._perfAccum += rawDt;
      this._perfFrames++;
      if (this._perfAccum >= 2.2) {
        const avgMs = (this._perfAccum / this._perfFrames) * 1000;
        if (avgMs > 42 && this.currentPixelRatio > 0.78) {
          this.currentPixelRatio = Math.max(0.75, this.currentPixelRatio - 0.2);
          this.renderer.setPixelRatio(this.currentPixelRatio);
          this._perfLowered = true;
        }
        this._perfAccum = 0;
        this._perfFrames = 0;
      }
    }

    // Gentle living prop animations
    if (this.interior.bigHeart) {
      const pulse = 1 + Math.sin(this.elapsed * 2.2) * 0.05;
      this.interior.bigHeart.scale.setScalar(1.35 * pulse);
      this.interior.bigHeart.rotation.y = Math.sin(this.elapsed * 0.7) * 0.18;
    }
    if (this.props.mbHeart) {
      const spd = 1.0 + this.musicSpinBoost;
      this.props.mbHeart.rotation.y += dt * spd;
      this.musicSpinBoost = Math.max(0, this.musicSpinBoost - dt * 0.7);
    }
    if (this.teddyHop > 0) {
      this.teddyHop = Math.max(0, this.teddyHop - dt * 2.4);
      this.props.teddy.position.y = Math.sin(this.teddyHop * Math.PI) * 0.24;
    }
    if (this.props.flame) {
      this.props.flame.scale.setScalar(0.9 + Math.sin(this.elapsed * 14) * 0.15);
    }

    // Subtle scenic pan behind main menu
    if (this.state === "menu") {
      this.camera.position.set(Math.sin(this.elapsed * 0.18) * 6.5, 4.3, 18.2);
      this.camera.lookAt(0, 2.6, 2.0);
    }

    // Cinematics take over camera when active
    if (this.cinematics.isPlaying()) {
      this.cinematics.update(dt, this.elapsed);
    } else if (this.state === "playing") {
      const { forward, right, running } = this.controls.getMoveInput();
      const speed = running ? 5.6 : 3.2;

      const fwdVec = this._tmpFwd.set(-Math.sin(this.controls.yaw), 0, -Math.cos(this.controls.yaw));
      const rightVec = this._tmpRight.set(Math.cos(this.controls.yaw), 0, -Math.sin(this.controls.yaw));
      const move = this._tmpMove.set(0, 0, 0)
        .addScaledVector(fwdVec, forward)
        .addScaledVector(rightVec, right);

      const moveSpeed = move.length() * speed;
      if (moveSpeed > 0.05) {
        this.playerPos.addScaledVector(move, speed * dt);
        this.constrainPlayerPosition(this.playerPos);
        this.stepAccum += moveSpeed * dt;
        const stepThreshold = running ? 1.85 : 1.55;
        if (this.stepAccum >= stepThreshold && this.isGrounded) {
          this.stepAccum = 0;
          this.audio.playFootstep(this.playerPos.z > 2.0, running);
        }
      }

      // Vertical jump physics
      if (!this.isGrounded || this.velY !== 0) {
        this.velY -= 11.5 * dt;
        this.playerPos.y += this.velY * dt;
        if (this.playerPos.y <= 1.65) {
          this.playerPos.y = 1.65;
          this.velY = 0;
          this.isGrounded = true;
        }
      }

      // Apply camera transform
      this.camera.position.copy(this.playerPos);
      this._tmpEuler.set(this.controls.pitch, this.controls.yaw, 0, "YXZ");
      this._tmpQuat.setFromEuler(this._tmpEuler);
      this.camera.quaternion.copy(this._tmpQuat);

      // Position Nurcan's full 3D body directly behind the camera center so she reflects FULL-BODY in the real-time entrance mirror!
      this.nurcan.root.position.set(
        this.playerPos.x - fwdVec.x * 0.28,
        Math.max(0, this.playerPos.y - 1.65),
        this.playerPos.z - fwdVec.z * 0.28
      );
      this.nurcan.root.rotation.y = this.controls.yaw + Math.PI;
      this.nurcan.update(dt, this.elapsed, moveSpeed, !this.isGrounded, "normal");

      this.fpHands.update(dt, this.elapsed, moveSpeed, Boolean(this.cat && this.cat.isCarried()));
      this.updateInteractables(dt, this.elapsed);

      // Auto-save every 4 seconds
      this.saveTimer += dt;
      if (this.saveTimer > 4.0) {
        this.saveTimer = 0;
        this.saveProgress();
      }
    }

    if (this.cat) this.cat.update(dt, this.elapsed, this.playerPos);
    if (this.gallery && this.gallery.hangingBoard) {
      const hb = this.gallery.hangingBoard;
      const distToBoard = Math.hypot(this.playerPos.x, this.playerPos.z - hb.z);
      const targetY = distToBoard < 3.1 ? hb.upY : hb.baseY;
      hb.currentY = THREE.MathUtils.lerp(hb.currentY, targetY, Math.min(1, dt * 3.8));
      hb.mesh.position.y = hb.currentY;
      const topY = hb.currentY + hb.boardH / 2;
      const ropeLen = Math.max(0.05, hb.ceilY - topY);
      hb.ropeL.scale.set(1, ropeLen, 1);
      hb.ropeR.scale.set(1, ropeLen, 1);
      hb.ropeL.position.y = topY + ropeLen / 2;
      hb.ropeR.position.y = topY + ropeLen / 2;
    }
    if (this.musicNotes) this.musicNotes.update(dt, isSongPlaying());
    this.particles.update(dt, this.elapsed);
    this.updateSky();
    if (this.mirror) this.mirror.visible = this.playerPos.z < 4 && this.playerPos.z > -7;
    const n = this.nurcan.root.position;
    if (this.cinematics.isPlaying() && Math.abs(n.x) < 1 && Math.abs(n.z + 37.2) < 0.8) n.x = -1.25;
    this.renderer.render(this.scene, this.camera);
  }
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", () => new NurcanGame());
} else {
  new NurcanGame();
}
