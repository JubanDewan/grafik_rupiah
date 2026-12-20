(function (GR) {
  "use strict";

  // Non-invasive runtime bridge active only inside Tauri WebView; regular web builds remain untouched.
  const isTauri = typeof window !== "undefined" && Boolean(window.__TAURI_INTERNALS__);
  if (!isTauri) return;

  document.documentElement.setAttribute("data-runtime", "tauri");

  const EXIT_WINDOW_MS = 2000;
  let lastBackAt = 0;
  let toastTimerId = null;
  let toastEl = null;

  function invokeTauri(cmd, args) {
    try {
      const api = window.__TAURI__ && window.__TAURI__.core;
      if (api && typeof api.invoke === "function") {
        return api.invoke(cmd, args);
      }
      if (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === "function") {
        return window.__TAURI_INTERNALS__.invoke(cmd, args);
      }
    } catch (_err) {}
    return Promise.resolve(null);
  }

  function showExitToast(message) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "android-back-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    if (toastTimerId !== null) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      if (toastEl) toastEl.classList.remove("is-visible");
      toastTimerId = null;
    }, EXIT_WINDOW_MS);
  }

  window.__grafikRupiahOnAndroidBack = function () {
    const game = window.__grafikRupiahGame;
    const STATES = GR.STATES || {
      MENU: "MENU",
      READY: "READY",
      PLAYING: "PLAYING",
      PAUSED: "PAUSED",
      LIQUIDATED: "LIQUIDATED"
    };

    if (!game) {
      invokeTauri("exit_app");
      return;
    }

    if (game.state === STATES.PLAYING || game.state === STATES.READY) {
      game.pauseGame(false);
      return;
    }

    if (game.state === STATES.PAUSED || game.state === STATES.LIQUIDATED) {
      game._enterMenu(false);
      return;
    }

    const now = Date.now();
    if (now - lastBackAt <= EXIT_WINDOW_MS) {
      invokeTauri("exit_app");
    } else {
      lastBackAt = now;
      showExitToast("Tekan kembali sekali lagi untuk keluar");
    }
  };

  window.addEventListener("DOMContentLoaded", () => {
    const stage = document.getElementById("gameStage");
    if (stage) {
      stage.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    invokeTauri("app_runtime_info").then((info) => {
      if (info && info.mobile) {
        document.documentElement.setAttribute("data-runtime", "tauri-android");
      }
    });
  });
})(window.GrafikRupiah = window.GrafikRupiah || {});
