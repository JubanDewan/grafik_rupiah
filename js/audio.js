(function (GR) {
  "use strict";

  const { CONFIG } = GR;

  // Adapter over assets/sound/audio-manager.js driving all 26 local WAV SFX and BGM loops.
  class GrafikRupiahAudio {
    constructor(initialEnabled) {
      this.enabled = Boolean(initialEnabled);
      this.unlocked = false;
      this.lastHoverAt = 0;
      this.engine =
        typeof window !== "undefined" && typeof window.LocalSaveRupiahAudio === "function"
          ? new window.LocalSaveRupiahAudio(this.enabled, CONFIG.audio.basePath)
          : null;
    }

    unlock() {
      this.unlocked = true;
      if (!this.engine || !this.enabled) return;
      this.engine.unlock();
    }

    setEnabled(nextEnabled, currentBgmKey) {
      const next = Boolean(nextEnabled);
      this.enabled = next;
      if (!this.engine) return;

      if (next) {
        this.unlocked = true;
        this.engine.enabled = true;
        this.engine.unlock();
        this.engine.playToggle(true);
        if (currentBgmKey) {
          this.ensureBgm(currentBgmKey);
        }
      } else {
        this.engine.stopBgm(false);
        if (this.unlocked) {
          this.engine.playToggle(false);
        }
        this.engine.enabled = false;
      }
    }

    ensureBgm(key) {
      if (!this.engine || !key) return;
      const alreadyPlaying =
        this.engine.activeBgmKey === key &&
        (Boolean(this.engine.activeBgmSource) ||
          Boolean(this.engine.activeBgmAudio && !this.engine.activeBgmAudio.paused));
      if (alreadyPlaying) return;
      if (!this.enabled || !this.unlocked) {
        this.engine.activeBgmKey = key;
        return;
      }
      this.engine.playBgm(key);
    }

    stopBgm(clearKey = true) {
      if (!this.engine) return;
      this.engine.stopBgm(clearKey);
    }

    playFlap() {
      if (!this.engine || !this.enabled) return;
      this.engine.playFlap();
    }

    playScore(isDouble) {
      if (!this.engine || !this.enabled) return;
      this.engine.playScore(Boolean(isDouble));
    }

    playMilestone() {
      if (!this.engine || !this.enabled) return;
      this.engine.playMilestone();
    }

    playNearMiss() {
      if (!this.engine || !this.enabled) return;
      this.engine.playNearMiss();
    }

    playPhaseShift(phaseId) {
      if (!this.engine || !this.enabled) return;
      this.engine.playPhaseShift(phaseId);
    }

    playLiquidated() {
      if (!this.engine || !this.enabled) return;
      this.engine.playLiquidated();
    }

    playCoinCrack() {
      if (!this.engine || !this.enabled) return;
      this.engine.playCoinCrack();
    }

    playNewAth() {
      if (!this.engine || !this.enabled) return;
      this.engine.playNewAth();
    }

    playSessionOpen() {
      if (!this.engine || !this.enabled) return;
      this.engine.playSessionOpen();
    }

    playUiClick() {
      if (!this.engine || !this.enabled) return;
      this.engine.playUiClick();
    }

    playUiHover() {
      if (!this.engine || !this.enabled || !this.unlocked) return;
      const now = performance.now();
      if (now - this.lastHoverAt < 65) return;
      this.lastHoverAt = now;
      this.engine.playKey("uiHover", { volume: 0.42 });
    }

    playPause() {
      if (!this.engine || !this.enabled) return;
      this.engine.playPause();
    }

    playResume() {
      if (!this.engine || !this.enabled) return;
      this.engine.playResume();
    }

    playToggle(isOn) {
      if (!this.engine || !this.enabled) return;
      this.engine.playToggle(Boolean(isOn));
    }

    playRetryUnlock() {
      if (!this.engine || !this.enabled) return;
      this.engine.playRetryUnlock();
    }

    getStatus() {
      if (!this.engine) {
        return { available: false, total: 0, decoded: 0, htmlPools: 0, activeBgmKey: null };
      }
      return {
        available: true,
        basePath: this.engine.basePath,
        total: Object.keys(this.engine.manifest).length,
        decoded: this.engine.buffers.size,
        htmlPools: this.engine.htmlPools.size,
        activeBgmKey: this.engine.activeBgmKey
      };
    }
  }

  // Optional menu and liquidation narration via Web Speech API with safe fallback.
  class SpeechNarrator {
    constructor(initialEnabled) {
      this.supported =
        typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof window.SpeechSynthesisUtterance !== "undefined";
      this.enabled = this.supported ? Boolean(initialEnabled) : false;
    }

    isSupported() {
      return this.supported;
    }

    setEnabled(enabled) {
      if (!this.supported) {
        this.enabled = false;
        return;
      }
      this.enabled = Boolean(enabled);
      if (!this.enabled) {
        this.stop();
      }
    }

    stop() {
      if (!this.supported) return;
      try {
        window.speechSynthesis.cancel();
      } catch (_err) {}
    }

    speak(text) {
      if (!this.supported || !this.enabled || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new window.SpeechSynthesisUtterance(text);
        utterance.lang = "id-ID";
        utterance.rate = 1.04;
        const voices = window.speechSynthesis.getVoices();
        const idVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("id"));
        if (idVoice) utterance.voice = idVoice;
        window.speechSynthesis.speak(utterance);
      } catch (_err) {}
    }
  }

  GR.GrafikRupiahAudio = GrafikRupiahAudio;
  GR.SpeechNarrator = SpeechNarrator;
})(window.GrafikRupiah = window.GrafikRupiah || {});
