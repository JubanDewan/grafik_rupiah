/**
 * LocalSaveRupiahAudio - Drop-in 100% Offline Audio Engine untuk Grafik Rupiah
 * Mendukung Web Audio API (saat via localhost/HTTP) sekaligus fallback otomatis
 * HTMLAudioElement yang hemat memori saat dibuka langsung via file://.
 */
class LocalSaveRupiahAudio {
  constructor(initialEnabled = true, basePath = "./") {
    this.enabled = Boolean(initialEnabled);
    this.basePath = basePath.endsWith("/") ? basePath : `${basePath}/`;
    this.sfxVolume = 0.85;
    this.bgmVolume = 0.34;
    this.ctx = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.buffers = new Map();
    this.htmlPools = new Map();
    this.activeBgmSource = null;
    this.activeBgmAudio = null;
    this.activeBgmKey = null;
    this.useHtmlFallback = window.location.protocol === "file:";
    this.preloaded = false;

    this.manifest = {
      flap1: "audio/sfx/gameplay/sfx_flap_1.wav",
      flap2: "audio/sfx/gameplay/sfx_flap_2.wav",
      flap3: "audio/sfx/gameplay/sfx_flap_3.wav",
      score1: "audio/sfx/gameplay/sfx_score_1.wav",
      score2: "audio/sfx/gameplay/sfx_score_2.wav",
      scoreBull: "audio/sfx/gameplay/sfx_score_bull.wav",
      milestone: "audio/sfx/gameplay/sfx_milestone.wav",
      nearMiss: "audio/sfx/gameplay/sfx_near_miss.wav",

      phaseFlashCrash: "audio/sfx/events/sfx_phase_flash_crash.wav",
      phaseBullRun: "audio/sfx/events/sfx_phase_bull_run.wav",
      phaseRegulatory: "audio/sfx/events/sfx_phase_regulatory.wav",
      phaseEnd: "audio/sfx/events/sfx_phase_end.wav",
      liquidated: "audio/sfx/events/sfx_liquidated.wav",
      coinCrack: "audio/sfx/events/sfx_coin_crack.wav",
      newAth: "audio/sfx/events/sfx_new_ath.wav",

      sessionOpen: "audio/sfx/ui/sfx_session_open.wav",
      uiClick: "audio/sfx/ui/sfx_ui_click.wav",
      uiHover: "audio/sfx/ui/sfx_ui_hover.wav",
      pause: "audio/sfx/ui/sfx_pause.wav",
      resume: "audio/sfx/ui/sfx_resume.wav",
      toggleOn: "audio/sfx/ui/sfx_toggle_on.wav",
      toggleOff: "audio/sfx/ui/sfx_toggle_off.wav",
      retryUnlock: "audio/sfx/ui/sfx_retry_unlock.wav",

      bgmMenu: "audio/bgm/bgm_menu_loop.wav",
      bgmGameplay: "audio/bgm/bgm_gameplay_loop.wav",
      bgmFlashCrash: "audio/bgm/bgm_flash_crash_loop.wav"
    };
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.useHtmlFallback && !this.ctx) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.sfxGain = this.ctx.createGain();
          this.sfxGain.gain.value = this.sfxVolume;
          this.sfxGain.connect(this.ctx.destination);

          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = this.bgmVolume;
          this.bgmGain.connect(this.ctx.destination);
        } else {
          this.useHtmlFallback = true;
        }
      } catch (_err) {
        this.useHtmlFallback = true;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.preloaded) {
      this.preloadAll();
    }
  }

  async preloadAll() {
    this.preloaded = true;
    const entries = Object.entries(this.manifest);
    const hotKeys = new Set(["flap1", "flap2", "flap3", "score1", "score2", "scoreBull", "uiClick", "uiHover"]);
    if (this.useHtmlFallback || !this.ctx) {
      for (const [key, relPath] of entries) {
        const isHot = hotKeys.has(key);
        const poolSize = isHot ? 2 : 1;
        const preloadMode = isHot || key === "bgmGameplay" ? "auto" : "metadata";
        this._initHtmlPool(key, relPath, poolSize, preloadMode);
      }
      return;
    }
    await Promise.all(
      entries.map(async ([key, relPath]) => {
        try {
          const res = await fetch(this.basePath + relPath);
          if (!res.ok) throw new Error("HTTP " + res.status);
          const arrBuf = await res.arrayBuffer();
          const audioBuf = await this.ctx.decodeAudioData(arrBuf);
          this.buffers.set(key, audioBuf);
        } catch (_err) {
          // Fallback per-file ke HTMLAudioElement jika fetch gagal
          this._initHtmlPool(key, relPath, hotKeys.has(key) ? 2 : 1, "metadata");
        }
      })
    );
  }

  _initHtmlPool(key, relPath, size = 2, preloadMode = "metadata") {
    if (this.htmlPools.has(key)) return;
    const pool = [];
    for (let i = 0; i < size; i++) {
      const a = new Audio(this.basePath + relPath);
      a.preload = preloadMode;
      pool.push(a);
    }
    this.htmlPools.set(key, { pool, cursor: 0 });
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.enabled) {
      this.unlock();
      if (this.activeBgmKey) {
        const keyToResume = this.activeBgmKey;
        this.activeBgmKey = null;
        this.playBgm(keyToResume);
      }
    } else {
      this.stopBgm(false);
    }
  }

  playKey(key, { volume = 1.0, rate = 1.0 } = {}) {
    if (!this.enabled) return;
    this.unlock();

    if (this.ctx && this.buffers.has(key)) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.get(key);
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = volume;
      src.connect(g);
      g.connect(this.sfxGain);
      src.start(0);
      return;
    }

    if (!this.htmlPools.has(key) && this.manifest[key]) {
      this._initHtmlPool(key, this.manifest[key], 3);
    }
    const entry = this.htmlPools.get(key);
    if (entry) {
      const a = entry.pool[entry.cursor];
      entry.cursor = (entry.cursor + 1) % entry.pool.length;
      a.currentTime = 0;
      a.volume = Math.min(1, Math.max(0, this.sfxVolume * volume));
      a.playbackRate = rate;
      a.play().catch(() => {});
    }
  }

  playBgm(key = "bgmGameplay") {
    this.activeBgmKey = key;
    if (!this.enabled) return;
    this.unlock();
    this.stopBgm(false);

    if (this.ctx && this.buffers.has(key)) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers.get(key);
      src.loop = true;
      src.connect(this.bgmGain);
      src.start(0);
      this.activeBgmSource = src;
      return;
    }

    if (!this.htmlPools.has(key) && this.manifest[key]) {
      this._initHtmlPool(key, this.manifest[key], 1);
    }
    const entry = this.htmlPools.get(key);
    if (entry) {
      const a = entry.pool[0];
      a.loop = true;
      a.currentTime = 0;
      a.volume = this.bgmVolume;
      a.play().catch(() => {});
      this.activeBgmAudio = a;
    }
  }

  stopBgm(clearKey = true) {
    if (clearKey) this.activeBgmKey = null;
    if (this.activeBgmSource) {
      try { this.activeBgmSource.stop(); } catch (_e) {}
      this.activeBgmSource = null;
    }
    if (this.activeBgmAudio) {
      try {
        this.activeBgmAudio.pause();
        this.activeBgmAudio.currentTime = 0;
      } catch (_e) {}
      this.activeBgmAudio = null;
    }
  }

  // ---- Metode Kompatibel Langsung 1:1 dengan index.html ----
  playFlap() {
    const keys = ["flap1", "flap2", "flap3"];
    const pick = keys[Math.floor(Math.random() * keys.length)];
    const jitter = 0.97 + Math.random() * 0.06;
    this.playKey(pick, { volume: 0.9, rate: jitter });
  }

  playScore(isDouble = false) {
    if (isDouble) {
      this.playKey("scoreBull", { volume: 0.95 });
    } else {
      const pick = Math.random() < 0.5 ? "score1" : "score2";
      this.playKey(pick, { volume: 0.88 });
    }
  }

  playPhaseShift(phaseId) {
    if (phaseId === "FLASH_CRASH") this.playKey("phaseFlashCrash", { volume: 0.95 });
    else if (phaseId === "BULL_RUN") this.playKey("phaseBullRun", { volume: 0.95 });
    else if (phaseId === "REGULATORY_RESISTANCE") this.playKey("phaseRegulatory", { volume: 0.92 });
    else this.playKey("phaseEnd", { volume: 0.8 });
  }

  playLiquidated() {
    this.playKey("liquidated", { volume: 1.0 });
  }

  playUiClick() {
    this.playKey("uiClick", { volume: 0.78 });
  }

  // ---- Metode Tambahan untuk Polish Ekstra ----
  playMilestone() { this.playKey("milestone", { volume: 0.95 }); }
  playNearMiss() { this.playKey("nearMiss", { volume: 0.72 }); }
  playCoinCrack() { this.playKey("coinCrack", { volume: 0.85 }); }
  playNewAth() { this.playKey("newAth", { volume: 1.0 }); }
  playSessionOpen() { this.playKey("sessionOpen", { volume: 0.9 }); }
  playPause() { this.playKey("pause", { volume: 0.82 }); }
  playResume() { this.playKey("resume", { volume: 0.82 }); }
  playToggle(on) { this.playKey(on ? "toggleOn" : "toggleOff", { volume: 0.78 }); }
  playRetryUnlock() { this.playKey("retryUnlock", { volume: 0.7 }); }
}

if (typeof window !== "undefined") {
  window.LocalSaveRupiahAudio = LocalSaveRupiahAudio;
}
