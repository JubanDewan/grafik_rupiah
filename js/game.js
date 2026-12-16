(function (GR) {
  "use strict";

  const {
    CONFIG,
    STATES,
    StorageService,
    AssetManager,
    renderBrandLogo,
    GrafikRupiahAudio,
    SpeechNarrator,
    CandlestickGenerator,
    PlayerPhysics,
    TerminalRenderer,
    formatRupiah,
    pickRandom
  } = GR;

  // Main game state machine coordinating assets, physics, market events, audio, HUD, and accessibility.
  class GrafikRupiahGame {
    constructor() {
      this.dom = {
        stage: document.getElementById("gameStage"),
        canvas: document.getElementById("gameCanvas"),
        brandLogoCanvas: document.getElementById("brandLogoCanvas"),
        hudCoinState: document.getElementById("hudCoinState"),
        hudKurs: document.getElementById("hudKurs"),
        hudPhaseTag: document.getElementById("hudPhaseTag"),
        hudScore: document.getElementById("hudScore"),
        hudMultiplier: document.getElementById("hudMultiplier"),
        btnHudAudio: document.getElementById("btnHudAudio"),
        iconHudAudio: document.getElementById("iconHudAudio"),
        hudAudioText: document.getElementById("hudAudioText"),
        btnHudPause: document.getElementById("btnHudPause"),
        iconHudPause: document.getElementById("iconHudPause"),
        hudPauseText: document.getElementById("hudPauseText"),
        phaseBanner: document.getElementById("phaseBanner"),
        phaseBannerImg: document.getElementById("phaseBannerImg"),
        phaseMeterFill: document.getElementById("phaseMeterFill"),
        readyCue: document.getElementById("readyCue"),
        menuOverlay: document.getElementById("menuOverlay"),
        menuAthValue: document.getElementById("menuAthValue"),
        menuAthNote: document.getElementById("menuAthNote"),
        btnPlay: document.getElementById("btnPlay"),
        btnMenuAudio: document.getElementById("btnMenuAudio"),
        iconMenuAudio: document.getElementById("iconMenuAudio"),
        menuAudioText: document.getElementById("menuAudioText"),
        btnMenuSpeech: document.getElementById("btnMenuSpeech"),
        menuSystemNote: document.getElementById("menuSystemNote"),
        pauseOverlay: document.getElementById("pauseOverlay"),
        pauseSummary: document.getElementById("pauseSummary"),
        btnResume: document.getElementById("btnResume"),
        btnPauseRestart: document.getElementById("btnPauseRestart"),
        btnPauseMenu: document.getElementById("btnPauseMenu"),
        liquidatedOverlay: document.getElementById("liquidatedOverlay"),
        finalScoreValue: document.getElementById("finalScoreValue"),
        newAthBadge: document.getElementById("newAthBadge"),
        finalAthValue: document.getElementById("finalAthValue"),
        finalKursValue: document.getElementById("finalKursValue"),
        satireBox: document.getElementById("satireBox"),
        satireMessage: document.getElementById("satireMessage"),
        btnRetry: document.getElementById("btnRetry"),
        retryLockLabel: document.getElementById("retryLockLabel"),
        btnLiquidatedMenu: document.getElementById("btnLiquidatedMenu"),
        retryHint: document.getElementById("retryHint"),
        a11yAnnouncer: document.getElementById("a11yAnnouncer"),
        tickerFooter: document.getElementById("tickerFooter"),
        tickerTrack: document.getElementById("tickerTrack"),
        btnTickerToggle: document.getElementById("btnTickerToggle"),
        iconTickerToggle: document.getElementById("iconTickerToggle"),
        tickerToggleText: document.getElementById("tickerToggleText")
      };

      // Preserve any prior ATH stored under the original Save Rupiah key.
      const currentAth = parseInt(StorageService.get(CONFIG.storageKeys.ath, "0"), 10);
      const legacyAth = parseInt(StorageService.get(CONFIG.storageKeys.legacyAth, "0"), 10);
      const bestStored = Math.max(
        Number.isFinite(currentAth) ? currentAth : 0,
        Number.isFinite(legacyAth) ? legacyAth : 0
      );
      this.ath = bestStored > 0 ? bestStored : 0;
      if (this.ath > 0 && currentAth !== this.ath) {
        StorageService.set(CONFIG.storageKeys.ath, this.ath);
      }

      const storedAudio = StorageService.get(CONFIG.storageKeys.audio, "1") !== "0";
      const storedSpeech = StorageService.get(CONFIG.storageKeys.speech, "0") === "1";

      this.assetStatus = { loaded: 0, total: 1, done: false, failedCount: 0 };
      renderBrandLogo(this.dom.brandLogoCanvas, null);
      this.assets = new AssetManager(
        CONFIG.assets,
        (status) => {
          this.assetStatus = status;
          this._needsRender = true;
          this._syncSystemNotes();
        },
        (logoImg) => {
          renderBrandLogo(this.dom.brandLogoCanvas, logoImg);
        }
      );

      this.audio = new GrafikRupiahAudio(storedAudio);
      this.speech = new SpeechNarrator(storedSpeech);
      this.renderer = new TerminalRenderer(this.dom.canvas, this.assets);
      this.generator = new CandlestickGenerator();
      this.player = new PlayerPhysics();

      this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.reducedMotion = this.reducedMotionQuery.matches;

      this.state = STATES.MENU;
      this.lastHudCoinMode = "idle";
      this.score = 0;
      this.isNewAth = false;
      this.baseKurs = CONFIG.kurs.threshold;
      this.displayKurs = CONFIG.kurs.threshold;
      this.kursTickTimer = 0;
      this.gridOffset = 0;

      this.activePhase = null;
      this.phaseTimer = 0;
      this.nextEventScore = CONFIG.events.triggerEvery;
      this.lastPhaseId = null;

      this.particles = [];
      this.rings = [];
      this.popups = [];
      this.hitStopTimer = 0;
      this.flashTimer = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;

      this.liquidatedAt = 0;
      this.restartUnlocked = false;
      this.modalTimerId = null;
      this.restartTimerId = null;
      this.coinCrackTimerId = null;
      this.scorePopTimerId = null;
      this.lastFrameTime = performance.now();
      this._needsRender = true;
      this._boundLoop = (ts) => this._loop(ts);

      this._initTicker();
      this._handleResize();
      this._syncSettingsUI();
      this._syncAthUI();
      this._bindEvents();
      this._enterMenu(false);

      requestAnimationFrame(this._boundLoop);
    }

    _initTicker() {
      const parts = CONFIG.tickerHeadlines
        .map((line) => `<span>${line}</span><span class="ticker-sep" aria-hidden="true">|</span>`)
        .join("");
      this.dom.tickerTrack.innerHTML = parts + parts;

      if (this.reducedMotion) {
        this.dom.tickerFooter.classList.add("is-paused");
        this.dom.btnTickerToggle.setAttribute("aria-pressed", "true");
        this.dom.tickerToggleText.textContent = "Putar";
        this.dom.iconTickerToggle.src = CONFIG.assets.iconPlay;
        this.dom.btnTickerToggle.setAttribute("aria-label", "Jalankan gerakan teks berita");
      }
    }

    _bindEvents() {
      const onViewportChange = () => this._handleResize();
      window.addEventListener("resize", onViewportChange);
      window.addEventListener("orientationchange", () => {
        setTimeout(onViewportChange, 80);
      });
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", onViewportChange);
      }
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(onViewportChange);
        ro.observe(this.dom.stage);
      }

      if (this.reducedMotionQuery.addEventListener) {
        this.reducedMotionQuery.addEventListener("change", (e) => {
          this.reducedMotion = e.matches;
        });
      }

      document.addEventListener("visibilitychange", () => {
        if (document.hidden && this.state === STATES.PLAYING) {
          this.pauseGame(true);
        } else if (document.hidden) {
          this.audio.stopBgm(false);
        } else if (!document.hidden && this.state === STATES.MENU) {
          this.audio.ensureBgm("bgmMenu");
        }
      });

      // Subtle tactile hover SFX on enabled buttons once audio has been unlocked.
      document.addEventListener("pointerover", (e) => {
        const btn = e.target.closest("button");
        if (!btn || btn.disabled) return;
        if (e.relatedTarget && btn.contains(e.relatedTarget)) return;
        this.audio.playUiHover();
      });

      // Unlock menu ambient BGM cleanly on first user interaction when staying on MENU.
      document.addEventListener(
        "pointerdown",
        (e) => {
          this.audio.unlock();
          if (this.state === STATES.MENU && !e.target.closest("#btnPlay")) {
            this.audio.ensureBgm("bgmMenu");
          }
        },
        { capture: true }
      );

      // Unified pointerdown eliminates mobile touchstart + mousedown double-trigger bugs.
      this.dom.stage.addEventListener("pointerdown", (e) => this._onStagePointerDown(e));
      window.addEventListener("keydown", (e) => this._onKeyDown(e));

      this.dom.btnPlay.addEventListener("click", () => {
        this.audio.unlock();
        this.startNewRun();
      });

      this.dom.btnMenuAudio.addEventListener("click", () => this.toggleAudio());
      this.dom.btnHudAudio.addEventListener("click", () => this.toggleAudio());
      this.dom.btnMenuSpeech.addEventListener("click", () => this.toggleSpeech());

      this.dom.btnHudPause.addEventListener("click", () => {
        this.audio.unlock();
        if (this.state === STATES.PAUSED) {
          this.resumeGame();
        } else if (this.state === STATES.PLAYING || this.state === STATES.READY) {
          this.pauseGame(false);
        }
      });

      this.dom.btnResume.addEventListener("click", () => {
        this.audio.unlock();
        this.resumeGame();
      });

      this.dom.btnPauseRestart.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startNewRun();
      });

      this.dom.btnPauseMenu.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this._enterMenu(true);
      });

      this.dom.btnRetry.addEventListener("click", () => {
        if (!this.restartUnlocked) return;
        this.audio.unlock();
        this.startNewRun();
      });

      this.dom.btnLiquidatedMenu.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this._enterMenu(true);
      });

      this.dom.btnTickerToggle.addEventListener("click", () => {
        this.audio.unlock();
        const paused = this.dom.tickerFooter.classList.toggle("is-paused");
        this.audio.playToggle(!paused);
        this.dom.btnTickerToggle.setAttribute("aria-pressed", String(paused));
        this.dom.tickerToggleText.textContent = paused ? "Putar" : "Jeda";
        this.dom.iconTickerToggle.src = paused ? CONFIG.assets.iconPlay : CONFIG.assets.iconPause;
        this.dom.btnTickerToggle.setAttribute(
          "aria-label",
          paused ? "Jalankan gerakan teks berita" : "Hentikan gerakan teks berita"
        );
      });
    }

    _handleResize() {
      const rect = this.dom.stage.getBoundingClientRect();
      const prevAnchor = this.player.x;
      this.renderer.resize(rect.width, rect.height);
      const nextAnchor = this.player.anchorX(this.renderer.virtualWidth);
      const shiftX = nextAnchor - prevAnchor;

      this.player.x = nextAnchor;
      this._needsRender = true;
      if (shiftX !== 0) {
        for (let i = 0; i < this.generator.candles.length; i++) {
          this.generator.candles[i].x += shiftX;
        }
        for (let i = 0; i < this.player.trail.length; i++) {
          this.player.trail[i].x += shiftX;
        }
      }
    }

    _onStagePointerDown(e) {
      if (e.target.closest("button")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      this.audio.unlock();

      if (this.state === STATES.READY) {
        e.preventDefault();
        this._beginFlight();
        return;
      }

      if (this.state === STATES.PLAYING) {
        e.preventDefault();
        this._flap();
        return;
      }

      if (this.state === STATES.LIQUIDATED && this.restartUnlocked) {
        e.preventDefault();
        this.startNewRun();
      }
    }

    _onKeyDown(e) {
      if (e.repeat) return;

      const code = e.code;
      if (code === "KeyM") {
        e.preventDefault();
        this.toggleAudio();
        return;
      }

      if (code === "KeyP" || code === "Escape") {
        if (this.state === STATES.PLAYING || this.state === STATES.READY) {
          e.preventDefault();
          this.audio.unlock();
          this.pauseGame(false);
        } else if (this.state === STATES.PAUSED) {
          e.preventDefault();
          this.audio.unlock();
          this.resumeGame();
        }
        return;
      }

      const isFlapKey = code === "Space" || code === "ArrowUp" || code === "KeyW";
      const activeTag = document.activeElement ? document.activeElement.tagName : "";

      if (this.state === STATES.READY && isFlapKey) {
        e.preventDefault();
        this.audio.unlock();
        this._beginFlight();
        return;
      }

      if (this.state === STATES.PLAYING && isFlapKey) {
        e.preventDefault();
        this.audio.unlock();
        this._flap();
        return;
      }

      if (this.state === STATES.LIQUIDATED && code === "Space") {
        if (activeTag === "BUTTON" && document.activeElement !== this.dom.btnRetry) {
          return;
        }
        e.preventDefault();
        if (this.restartUnlocked) {
          this.audio.unlock();
          this.startNewRun();
        }
        return;
      }

      if (this.state === STATES.MENU && code === "Space" && activeTag !== "BUTTON") {
        e.preventDefault();
        this.audio.unlock();
        this.startNewRun();
      }
    }

    _desiredBgmKey() {
      if (this.state === STATES.MENU) return "bgmMenu";
      if (this.state === STATES.READY || this.state === STATES.PLAYING) {
        return this.activePhase && this.activePhase.id === "FLASH_CRASH"
          ? "bgmFlashCrash"
          : "bgmGameplay";
      }
      return null;
    }

    toggleAudio() {
      const next = !this.audio.enabled;
      this.audio.setEnabled(next, this._desiredBgmKey());
      StorageService.set(CONFIG.storageKeys.audio, next ? "1" : "0");
      this._syncSettingsUI();
      this._announce(next ? "Audio diaktifkan." : "Audio dimatikan.");
    }

    toggleSpeech() {
      if (!this.speech.isSupported()) return;
      this.audio.unlock();
      const next = !this.speech.enabled;
      this.audio.playToggle(next);
      this.speech.setEnabled(next);
      StorageService.set(CONFIG.storageKeys.speech, next ? "1" : "0");
      this._syncSettingsUI();
      if (next) {
        this.speech.speak("Narasi menu diaktifkan. Grafik Rupiah siap dimainkan.");
      }
    }

    _syncSystemNotes() {
      const notes = [];
      if (!this.assetStatus.done) {
        notes.push(`Memuat aset grafik (${this.assetStatus.loaded}/${this.assetStatus.total})...`);
      } else if (this.assetStatus.failedCount > 0) {
        notes.push(`Sebagian aset gambar tidak ditemukan (${this.assetStatus.failedCount}); fallback grafik otomatis aktif.`);
      }
      if (!this.speech.isSupported()) {
        notes.push("Browser ini tidak mendukung Web Speech API untuk narasi menu.");
      }
      if (!StorageService.isAvailable()) {
        notes.push("Penyimpanan lokal dibatasi; rekor ATH hanya bertahan selama tab terbuka.");
      }

      if (notes.length > 0) {
        this.dom.menuSystemNote.textContent = notes.join(" ");
        this.dom.menuSystemNote.classList.remove("is-hidden");
      } else {
        this.dom.menuSystemNote.classList.add("is-hidden");
      }
    }

    _syncSettingsUI() {
      const audioOn = this.audio.enabled;
      const audioIcon = audioOn ? CONFIG.assets.iconAudioOn : CONFIG.assets.iconAudioOff;

      this.dom.btnMenuAudio.setAttribute("aria-pressed", String(audioOn));
      this.dom.menuAudioText.textContent = audioOn ? "Audio: AKTIF" : "Audio: BISU";
      this.dom.iconMenuAudio.src = audioIcon;

      this.dom.btnHudAudio.setAttribute("aria-pressed", String(audioOn));
      this.dom.btnHudAudio.setAttribute(
        "aria-label",
        audioOn ? "Matikan audio (tombol M)" : "Aktifkan audio (tombol M)"
      );
      this.dom.hudAudioText.textContent = audioOn ? "Audio" : "Bisu";
      this.dom.iconHudAudio.src = audioIcon;

      const speechSupported = this.speech.isSupported();
      const speechOn = this.speech.enabled;
      this.dom.btnMenuSpeech.disabled = !speechSupported;
      this.dom.btnMenuSpeech.setAttribute("aria-pressed", String(speechOn));
      this.dom.btnMenuSpeech.textContent = speechSupported
        ? speechOn
          ? "Narasi Menu: AKTIF"
          : "Narasi Menu: MATI"
        : "Narasi: Tidak Tersedia";

      this._syncSystemNotes();
    }

    _syncHudCoinMode(mode) {
      if (mode === this.lastHudCoinMode) return;
      this.lastHudCoinMode = mode;
      const map = {
        idle: CONFIG.assets.coinIdle64,
        pump: CONFIG.assets.coinPump64,
        dive: CONFIG.assets.coinDive64,
        bull: CONFIG.assets.coinBull64,
        liquidated: CONFIG.assets.coinLiquidated64
      };
      this.dom.hudCoinState.src = map[mode] || CONFIG.assets.coinIdle64;
    }

    _syncAthUI() {
      if (this.ath > 0) {
        this.dom.menuAthValue.textContent = String(this.ath);
        this.dom.menuAthValue.classList.remove("is-empty");
        this.dom.menuAthNote.textContent = "Rekor bertahan tertinggi tersimpan di perangkat ini.";
      } else {
        this.dom.menuAthValue.textContent = "Belum ada";
        this.dom.menuAthValue.classList.add("is-empty");
        this.dom.menuAthNote.textContent = "Belum ada rekor. Mulai ronde pertama.";
      }
    }

    _clearPendingTimers() {
      if (this.modalTimerId !== null) {
        clearTimeout(this.modalTimerId);
        this.modalTimerId = null;
      }
      if (this.restartTimerId !== null) {
        clearTimeout(this.restartTimerId);
        this.restartTimerId = null;
      }
      if (this.coinCrackTimerId !== null) {
        clearTimeout(this.coinCrackTimerId);
        this.coinCrackTimerId = null;
      }
    }

    _enterMenu(shouldSpeak) {
      this._clearPendingTimers();
      this.state = STATES.MENU;
      this.activePhase = null;
      this.phaseTimer = 0;
      this.score = 0;
      this.baseKurs = CONFIG.kurs.threshold;
      this.displayKurs = CONFIG.kurs.threshold;
      this.particles = [];
      this.rings = [];
      this.popups = [];
      this.generator.reset();
      this.player.reset(this.renderer.virtualWidth);

      this._hideAllOverlays();
      this.dom.menuOverlay.classList.remove("is-hidden");
      this.dom.btnHudPause.classList.add("is-hidden");
      this._syncHudCoinMode("idle");
      this._syncAthUI();
      this._syncHud();
      this.audio.ensureBgm("bgmMenu");

      this.dom.btnPlay.focus({ preventScroll: true });
      if (shouldSpeak) {
        const athText = this.ath > 0 ? `Rekor tertinggi saat ini ${this.ath}.` : "Belum ada rekor.";
        this.speech.speak(`Menu utama Grafik Rupiah. ${athText} Tekan Play untuk mulai.`);
      }
    }

    startNewRun() {
      this._clearPendingTimers();
      this.speech.stop();

      this.state = STATES.READY;
      this.score = 0;
      this.isNewAth = false;
      this.baseKurs = CONFIG.kurs.threshold;
      this.displayKurs = CONFIG.kurs.threshold;
      this.activePhase = null;
      this.phaseTimer = 0;
      this.nextEventScore = CONFIG.events.triggerEvery;
      this.lastPhaseId = null;
      this.particles = [];
      this.rings = [];
      this.popups = [];
      this.hitStopTimer = 0;
      this.flashTimer = 0;
      this.shakeTimer = 0;
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
      this.restartUnlocked = false;

      this.player.reset(this.renderer.virtualWidth);
      this.generator.spawnInitial(
        this.player.x,
        this.renderer.virtualWidth,
        this.score,
        this.activePhase
      );

      this._hideAllOverlays();
      this.dom.readyCue.classList.remove("is-hidden");
      this.dom.btnHudPause.classList.remove("is-hidden");
      this.dom.iconHudPause.src = CONFIG.assets.iconPause;
      this.dom.hudPauseText.textContent = "Jeda";
      this._syncHudCoinMode("idle");
      this._syncHud();

      this.audio.playSessionOpen();
      this.audio.ensureBgm("bgmGameplay");

      if (document.activeElement && document.activeElement.blur) {
        document.activeElement.blur();
      }
      this._announce("Ronde siap. Ketuk atau tekan Spasi untuk mulai.");
    }

    _beginFlight() {
      this.state = STATES.PLAYING;
      this.dom.readyCue.classList.add("is-hidden");
      this.audio.ensureBgm("bgmGameplay");
      this._flap();
    }

    _flap() {
      this.player.pump();
      this.audio.playFlap();
      this._spawnFlapParticles();
    }

    pauseGame(silent = false) {
      if (this.state !== STATES.PLAYING && this.state !== STATES.READY) return;
      this.stateBeforePause = this.state;
      this.state = STATES.PAUSED;
      this._needsRender = true;
      this.audio.stopBgm(false);
      if (!silent) {
        this.audio.playPause();
      }
      this.dom.readyCue.classList.add("is-hidden");
      this.dom.iconHudPause.src = CONFIG.assets.iconPlay;
      this.dom.hudPauseText.textContent = "Lanjut";
      this.dom.pauseSummary.textContent = `Skor sementara ${this.score} pada kurs simulasi ${formatRupiah(this.displayKurs)} / USD.`;
      this.dom.pauseOverlay.classList.remove("is-hidden");
      this.dom.btnResume.focus({ preventScroll: true });
      this.speech.speak(`Permainan dijeda. Skor sementara ${this.score}.`);
    }

    resumeGame() {
      if (this.state !== STATES.PAUSED) return;
      this.dom.pauseOverlay.classList.add("is-hidden");
      this.dom.iconHudPause.src = CONFIG.assets.iconPause;
      this.dom.hudPauseText.textContent = "Jeda";
      this.state = this.stateBeforePause || STATES.PLAYING;
      if (this.state === STATES.READY) {
        this.dom.readyCue.classList.remove("is-hidden");
      }
      this.audio.playResume();
      this.audio.ensureBgm(this._desiredBgmKey());
      this.lastFrameTime = performance.now();
      if (document.activeElement && document.activeElement.blur) {
        document.activeElement.blur();
      }
    }

    _triggerLiquidation() {
      if (this.state === STATES.LIQUIDATED) return;
      this.state = STATES.LIQUIDATED;
      this.liquidatedAt = performance.now();
      this.restartUnlocked = false;

      this.hitStopTimer = CONFIG.juice.hitStopSec;
      this.flashTimer = CONFIG.juice.flashSec;
      if (!this.reducedMotion) {
        this.shakeTimer = CONFIG.juice.crashShakeSec;
        this.shakeIntensity = CONFIG.juice.crashShakeIntensity;
      }

      this.audio.stopBgm(true);
      this.audio.playLiquidated();
      this.coinCrackTimerId = setTimeout(() => {
        this.coinCrackTimerId = null;
        if (this.state === STATES.LIQUIDATED) {
          this.audio.playCoinCrack();
        }
      }, CONFIG.juice.coinCrackDelayMs);

      this._spawnCrashParticles();
      this._syncHudCoinMode("liquidated");

      const crashExtra = Math.random() * CONFIG.kurs.crashSpikeMaxExtra;
      this.displayKurs = Math.max(
        CONFIG.kurs.threshold + 1400,
        this.displayKurs + CONFIG.kurs.crashSpikeBase + crashExtra
      );

      if (this.score > this.ath) {
        this.ath = this.score;
        this.isNewAth = true;
        StorageService.set(CONFIG.storageKeys.ath, this.ath);
      }

      this.dom.btnHudPause.classList.add("is-hidden");
      this.dom.phaseBanner.classList.add("is-hidden");
      this._syncHud(true);

      const satireText = this._pickSatireMessage();
      this.dom.finalScoreValue.textContent = String(this.score);
      this.dom.finalAthValue.textContent = String(this.ath);
      this.dom.finalKursValue.textContent = formatRupiah(this.displayKurs);
      this.dom.newAthBadge.classList.toggle("is-hidden", !this.isNewAth);
      this.dom.satireMessage.textContent = satireText;
      this.dom.satireBox.classList.toggle("tier-hero", this.score >= 25 || this.isNewAth);

      this.dom.btnRetry.disabled = true;
      this.dom.retryLockLabel.classList.remove("is-hidden");
      this.dom.retryHint.textContent = "Jeda pengaman singkat agar ketukan terakhir tidak langsung mengulang.";

      this.modalTimerId = setTimeout(() => {
        this.modalTimerId = null;
        if (this.state !== STATES.LIQUIDATED) return;
        this.dom.liquidatedOverlay.classList.remove("is-hidden");
        if (this.isNewAth) {
          this.audio.playNewAth();
        }
      }, CONFIG.juice.modalDelayMs);

      // Enforce 400ms anti-accidental cooldown before activating retry actions.
      this.restartTimerId = setTimeout(() => {
        this.restartTimerId = null;
        if (this.state !== STATES.LIQUIDATED) return;
        this.restartUnlocked = true;
        this.dom.btnRetry.disabled = false;
        this.dom.retryLockLabel.classList.add("is-hidden");
        this.dom.retryHint.textContent = "Tekan Spasi atau ketuk layar untuk langsung mulai ronde baru.";
        this.dom.btnRetry.focus({ preventScroll: true });
        this.audio.playRetryUnlock();
      }, CONFIG.juice.restartLockMs);

      const speechPrefix = this.isNewAth
        ? `Liquidated. Rekor baru ${this.score} poin.`
        : `Liquidated. Skor akhir ${this.score}.`;
      this.speech.speak(`${speechPrefix} ${satireText}`);
      this._announce(`Liquidated. Skor akhir ${this.score}. Kurs ${formatRupiah(this.displayKurs)}.`);
    }

    _pickSatireMessage() {
      if (this.isNewAth && this.score >= 10) {
        return pickRandom(CONFIG.satire.tier25PlusOrAth);
      }
      if (this.score >= 25) return pickRandom(CONFIG.satire.tier25PlusOrAth);
      if (this.score >= 10) return pickRandom(CONFIG.satire.tier10to24);
      if (this.score >= 3) return pickRandom(CONFIG.satire.tier3to9);
      return pickRandom(CONFIG.satire.tier0to2);
    }

    _triggerMarketEvent(forcedId) {
      const keys = Object.keys(CONFIG.events.phases);
      let chosenKey = forcedId;
      if (!chosenKey || !CONFIG.events.phases[chosenKey]) {
        const candidates = keys.filter((id) => id !== this.lastPhaseId);
        chosenKey = pickRandom(candidates.length > 0 ? candidates : keys);
      }
      const phase = CONFIG.events.phases[chosenKey];

      this.activePhase = phase;
      this.lastPhaseId = phase.id;
      this.phaseTimer = CONFIG.events.durationSec;
      this.audio.playPhaseShift(phase.id);

      if (phase.id === "FLASH_CRASH") {
        this.audio.ensureBgm("bgmFlashCrash");
      } else {
        this.audio.ensureBgm("bgmGameplay");
      }

      this.dom.phaseBanner.setAttribute("data-phase", phase.id);
      this.dom.phaseBannerImg.src = phase.bannerSrc;
      this.dom.phaseBannerImg.alt = `${phase.title}: ${phase.desc}`;
      this.dom.phaseMeterFill.style.transform = "scaleX(1)";
      this.dom.phaseBanner.classList.remove("is-hidden");

      this._syncHud();
      this._announce(`Fase pasar ${phase.title}: ${phase.desc}.`);
    }

    _awardPoint(candle) {
      const prevScore = this.score;
      const isBull = this.activePhase && this.activePhase.id === "BULL_RUN";
      const delta = isBull ? this.activePhase.scoreMultiplier : 1;
      this.score += delta;

      const kursRelief =
        CONFIG.kurs.improvePerPoint * delta + (isBull ? CONFIG.kurs.improveBullBonus : 0);
      this.baseKurs = Math.max(CONFIG.kurs.minHealthy, this.baseKurs - kursRelief);
      this.displayKurs = this.baseKurs;

      this.audio.playScore(delta > 1);
      this._triggerScorePop();

      // Trigger near-miss SFX and callout when the coin barely clears either candlestick wick.
      const r = CONFIG.physics.coinRadius * CONFIG.physics.hitboxScale;
      const gapTop = candle.gapCenterY - candle.gapHeight * 0.5;
      const gapBottom = candle.gapCenterY + candle.gapHeight * 0.5;
      const clearance = Math.min(this.player.y - r - gapTop, gapBottom - (this.player.y + r));
      if (clearance >= 0 && clearance <= CONFIG.juice.nearMissThreshold) {
        this.audio.playNearMiss();
        this.popups.push({
          x: candle.x + candle.width * 0.5,
          y: candle.gapCenterY + 18,
          vy: -42,
          text: "TIPIS!",
          assetKey: null,
          size: 16,
          color: CONFIG.colors.gold,
          life: 0.65,
          maxLife: 0.65
        });
      }

      this.popups.push({
        x: candle.x + candle.width * 0.5,
        y: candle.gapCenterY - 12,
        vy: -54,
        text: delta > 1 ? `+${delta} BULL` : "+1",
        assetKey: delta > 1 ? "vfxPlus2Bull" : "vfxPlus1",
        size: delta > 1 ? 30 : 26,
        color: delta > 1 ? CONFIG.colors.green : CONFIG.colors.gold,
        life: 0.78,
        maxLife: 0.78
      });

      if (Math.floor(this.score / 10) > Math.floor(prevScore / 10)) {
        this.audio.playMilestone();
      }

      if (this.score >= this.nextEventScore) {
        while (this.score >= this.nextEventScore) {
          this.nextEventScore += CONFIG.events.triggerEvery;
        }
        this._triggerMarketEvent();
      }

      this._syncHud();
    }

    _triggerScorePop() {
      this.dom.hudScore.classList.remove("pop");
      if (this.scorePopTimerId !== null) clearTimeout(this.scorePopTimerId);
      void this.dom.hudScore.offsetWidth;
      this.dom.hudScore.classList.add("pop");
      this.scorePopTimerId = setTimeout(() => {
        this.dom.hudScore.classList.remove("pop");
        this.scorePopTimerId = null;
      }, 125);
    }

    _spawnFlapParticles() {
      if (!this.reducedMotion) {
        this.rings.push({
          x: this.player.x,
          y: this.player.y,
          startSize: 38,
          endSize: 88,
          assetKey: "vfxPumpRing",
          fallbackColor: CONFIG.colors.green,
          rotation: 0,
          life: 0.28,
          maxLife: 0.28
        });
      }

      this.particles.push({
        kind: "text",
        text: "+Rp",
        assetKey: "vfxPlusRp",
        x: this.player.x - 14,
        y: this.player.y + 8,
        vx: -55 + (Math.random() - 0.5) * 26,
        vy: -52 - Math.random() * 24,
        color: CONFIG.colors.green,
        size: 22,
        rot: 0,
        vrot: 0,
        life: 0.6,
        maxLife: 0.6
      });

      const count = this.reducedMotion ? 2 : 5;
      for (let i = 0; i < count; i++) {
        const isGreen = i % 2 === 0;
        this.particles.push({
          kind: "arrow",
          assetKey: isGreen ? "vfxArrowGreen" : "vfxArrowGold",
          x: this.player.x - 16 + (Math.random() - 0.5) * 18,
          y: this.player.y + 10 + (Math.random() - 0.5) * 12,
          vx: -70 - Math.random() * 55,
          vy: -36 - Math.random() * 68,
          color: isGreen ? CONFIG.colors.green : CONFIG.colors.gold,
          size: 16 + Math.random() * 4,
          rot: 0,
          vrot: 0,
          life: 0.45 + Math.random() * 0.2,
          maxLife: 0.65
        });
      }
    }

    _spawnCrashParticles() {
      this.rings.push({
        x: this.player.x,
        y: this.player.y,
        startSize: 44,
        endSize: 168,
        assetKey: "vfxLiquidationBurst",
        fallbackColor: CONFIG.colors.red,
        rotation: Math.random() * Math.PI,
        life: 0.36,
        maxLife: 0.36
      });

      const count = this.reducedMotion ? 8 : 20;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 95 + Math.random() * 225;
        const isGold = i % 3 === 0;
        this.particles.push({
          kind: "shard",
          assetKey: isGold ? "vfxShardGold" : "vfxShardRed",
          x: this.player.x,
          y: this.player.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: isGold ? CONFIG.colors.gold : CONFIG.colors.red,
          size: 14 + Math.random() * 8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
          life: 0.48 + Math.random() * 0.32,
          maxLife: 0.8
        });
      }
    }

    _hideAllOverlays() {
      this.dom.menuOverlay.classList.add("is-hidden");
      this.dom.pauseOverlay.classList.add("is-hidden");
      this.dom.liquidatedOverlay.classList.add("is-hidden");
      this.dom.readyCue.classList.add("is-hidden");
      this.dom.phaseBanner.classList.add("is-hidden");
    }

    _syncHud(isLiquidatedNow) {
      this.dom.hudScore.textContent = String(this.score);
      this.dom.hudKurs.textContent = formatRupiah(this.displayKurs);

      this.dom.hudKurs.classList.remove("kurs-good", "kurs-danger");
      if (isLiquidatedNow || this.displayKurs >= CONFIG.kurs.threshold + 120) {
        this.dom.hudKurs.classList.add("kurs-danger");
      } else if (this.displayKurs <= CONFIG.kurs.threshold - 140) {
        this.dom.hudKurs.classList.add("kurs-good");
      }

      const phaseId = this.activePhase ? this.activePhase.id : "NORMAL";
      this.dom.hudPhaseTag.setAttribute("data-phase", phaseId);
      this.dom.hudPhaseTag.textContent = this.activePhase ? this.activePhase.tag : "PASAR NORMAL";

      const isBull = this.activePhase && this.activePhase.id === "BULL_RUN";
      this.dom.hudMultiplier.classList.toggle("active", Boolean(isBull));
    }

    _announce(message) {
      this.dom.a11yAnnouncer.textContent = "";
      requestAnimationFrame(() => {
        this.dom.a11yAnnouncer.textContent = message;
      });
    }

    _updateEffects(dt) {
      if (this.flashTimer > 0) {
        this.flashTimer = Math.max(0, this.flashTimer - dt);
      }

      if (this.shakeTimer > 0 && !this.reducedMotion) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const mag = this.shakeIntensity * (this.shakeTimer / CONFIG.juice.crashShakeSec);
        this.shakeOffsetX = (Math.random() * 2 - 1) * mag;
        this.shakeOffsetY = (Math.random() * 2 - 1) * mag;
      } else if (
        this.state === STATES.PLAYING &&
        this.activePhase &&
        this.activePhase.ambientShake > 0 &&
        !this.reducedMotion
      ) {
        const mag = this.activePhase.ambientShake;
        this.shakeOffsetX = (Math.random() * 2 - 1) * mag;
        this.shakeOffsetY = (Math.random() * 2 - 1) * mag;
      } else {
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.vrot) p.rot += p.vrot * dt;
        if (p.kind === "shard") {
          p.vy += 420 * dt;
        }
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const p = this.popups[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.popups.splice(i, 1);
          continue;
        }
        p.y += p.vy * dt;
      }
    }

    _step(dt) {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        if (this.flashTimer > 0) {
          this.flashTimer = Math.max(0, this.flashTimer - dt);
        }
        return;
      }

      this._updateEffects(dt);

      if (this.state === STATES.MENU || this.state === STATES.READY) {
        this.gridOffset += CONFIG.market.baseScrollSpeed * 0.45 * dt;
        this.player.updateReady(dt, this.renderer.virtualWidth);
        return;
      }

      if (this.state === STATES.PAUSED || this.state === STATES.LIQUIDATED) {
        return;
      }

      if (this.activePhase) {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          const endedId = this.activePhase.id;
          this.activePhase = null;
          this.phaseTimer = 0;
          this.dom.phaseBanner.classList.add("is-hidden");
          this.audio.playPhaseShift("NORMAL");
          if (endedId === "FLASH_CRASH") {
            this.audio.ensureBgm("bgmGameplay");
          }
          this._syncHud();
        } else {
          const ratio = Math.max(0, this.phaseTimer / CONFIG.events.durationSec);
          this.dom.phaseMeterFill.style.transform = `scaleX(${ratio.toFixed(3)})`;
        }
      }

      const scrollSpeed = this.generator.update(
        dt,
        this.score,
        this.activePhase,
        this.renderer.virtualWidth
      );
      this.gridOffset += scrollSpeed * dt;
      this.player.updatePlaying(dt, scrollSpeed, this.activePhase);
      this._syncHudCoinMode(this.player.getVisualMode(this.state, this.activePhase));

      this.kursTickTimer += dt;
      if (this.kursTickTimer >= 0.16) {
        this.kursTickTimer = 0;
        const thresholdY = CONFIG.virtualHeight * 0.56;
        const altitudeDelta = (this.player.y - thresholdY) / (CONFIG.virtualHeight * 0.4);
        const jitter = (Math.random() * 2 - 1) * 9;
        this.displayKurs = Math.max(
          CONFIG.kurs.minHealthy,
          this.baseKurs + altitudeDelta * 185 + jitter
        );
        this._syncHud(false);
      }

      for (let i = 0; i < this.generator.candles.length; i++) {
        const c = this.generator.candles[i];
        if (!c.passed && c.x + c.width * 0.5 < this.player.x) {
          c.passed = true;
          this._awardPoint(c);
        }
      }

      if (
        this.player.checkBoundsCollision() ||
        this.player.checkCandlesCollision(this.generator)
      ) {
        this._triggerLiquidation();
      }
    }

    _loop(timestamp) {
      const rawDt = (timestamp - this.lastFrameTime) / 1000;
      this.lastFrameTime = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.maxDeltaTime);

      this._step(dt);

      // Skip redundant full-canvas redraws when the scene is completely frozen behind a modal.
      const hasActiveEffects =
        this.flashTimer > 0 ||
        this.shakeTimer > 0 ||
        this.hitStopTimer > 0 ||
        this.particles.length > 0 ||
        this.rings.length > 0 ||
        this.popups.length > 0;
      const isFrozen =
        this.state === STATES.PAUSED ||
        (this.state === STATES.LIQUIDATED && !hasActiveEffects);

      if (!isFrozen || this._needsRender) {
        this._needsRender = false;
        const coinMode = this.player.getVisualMode(this.state, this.activePhase);
        this.renderer.render({
          state: this.state,
          player: this.player,
          coinMode,
          candles: this.generator.candles,
          activePhase: this.activePhase,
          gridOffset: this.gridOffset,
          baseKurs: this.baseKurs,
          particles: this.particles,
          rings: this.rings,
          popups: this.popups,
          flashAlpha: (this.flashTimer / CONFIG.juice.flashSec) * 0.72,
          shakeOffsetX: this.shakeOffsetX,
          shakeOffsetY: this.shakeOffsetY
        });
      }

      requestAnimationFrame(this._boundLoop);
    }
  }

  GR.GrafikRupiahGame = GrafikRupiahGame;

  window.addEventListener("DOMContentLoaded", () => {
    window.__grafikRupiahGame = new GrafikRupiahGame();
  });
})(window.GrafikRupiah = window.GrafikRupiah || {});
