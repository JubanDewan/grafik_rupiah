(function (GR) {
  "use strict";

  // Centralized configuration for physics, difficulty scaling, assets, colors, and satire copy.
  const CONFIG = {
    gameName: "Grafik Rupiah",
    virtualHeight: 640,
    ceilingHeight: 26,
    floorHeight: 26,
    maxDeltaTime: 0.05,
    maxDpr: 2.5,

    physics: {
      gravity: 1380,
      bullRunGravityScale: 0.85,
      flapVelocity: -445,
      maxFallSpeed: 620,
      maxRiseSpeed: -490,
      coinRadius: 19,
      hitboxScale: 0.83,
      readyBobAmplitude: 8,
      readyBobSpeed: 3.8,
      upPitchRad: -0.44,
      maxDownPitchRad: 1.18,
      pumpAnimSec: 0.18
    },

    market: {
      baseScrollSpeed: 196,
      maxScrollSpeed: 356,
      speedRampPerPoint: 3.1,
      baseGap: 176,
      minGap: 126,
      gapShrinkPerPoint: 1.15,
      gapJitter: 14,
      maxGapStepY: 168,
      spawnDistance: 264,
      candleBodyWidth: 54,
      wickWidth: 16,
      wickMinLen: 34,
      wickMaxLen: 56,
      bodyHitboxInset: 4,
      wickHitboxInset: 3,
      wickTipInset: 4,
      oscillateStartScore: 8,
      oscillateMaxAmp: 46,
      oscillateBaseSpeed: 1.55
    },

    events: {
      triggerEvery: 10,
      durationSec: 6.5,
      phases: {
        FLASH_CRASH: {
          id: "FLASH_CRASH",
          tag: "FLASH CRASH",
          title: "FLASH CRASH",
          desc: "Kecepatan melonjak dan volatilitas brutal",
          bannerSrc: "assets/ui/banner_flash_crash.png",
          speedMultiplier: 1.24,
          gapOffset: -4,
          gravityScale: 1.04,
          scoreMultiplier: 1,
          allowOscillation: true,
          ambientShake: 2.4
        },
        BULL_RUN: {
          id: "BULL_RUN",
          tag: "BULL RUN 2x",
          title: "INTERVENSI / BULL RUN",
          desc: "Gravitasi lebih ringan dan bonus poin 2x",
          bannerSrc: "assets/ui/banner_bull_run.png",
          speedMultiplier: 0.96,
          gapOffset: 18,
          gravityScale: 0.85,
          scoreMultiplier: 2,
          allowOscillation: true,
          ambientShake: 0
        },
        REGULATORY_RESISTANCE: {
          id: "REGULATORY_RESISTANCE",
          tag: "REGULATORY RES.",
          title: "REGULATORY RESISTANCE",
          desc: "Celah candlestick menyempit tetapi stabil",
          bannerSrc: "assets/ui/banner_regulatory_resistance.png",
          speedMultiplier: 1.02,
          gapOffset: -14,
          gravityScale: 1.0,
          scoreMultiplier: 1,
          allowOscillation: false,
          ambientShake: 0
        }
      }
    },

    kurs: {
      threshold: 18000,
      minHealthy: 13800,
      improvePerPoint: 36,
      improveBullBonus: 24,
      crashSpikeBase: 2150,
      crashSpikeMaxExtra: 2600
    },

    juice: {
      hitStopSec: 0.08,
      flashSec: 0.12,
      crashShakeSec: 0.30,
      crashShakeIntensity: 11,
      modalDelayMs: 210,
      restartLockMs: 400,
      coinCrackDelayMs: 45,
      nearMissThreshold: 18,
      maxTrailPoints: 58,
      trailSampleInterval: 0.014
    },

    audio: {
      basePath: "assets/sound/"
    },

    storageKeys: {
      ath: "grafik_rupiah_ath_v1",
      legacyAth: "save_rupiah_ath_v1",
      audio: "grafik_rupiah_audio_v1",
      speech: "grafik_rupiah_speech_v1"
    },

    assets: {
      bgMain: "assets/backgrounds/bg_terminal_main.png",
      bgBull: "assets/backgrounds/bg_terminal_bull_run.png",
      bgFlash: "assets/backgrounds/bg_terminal_flash_crash.png",
      bgParallaxCandles: "assets/backgrounds/bg_parallax_candles_far.png",
      bgParallaxGrid: "assets/backgrounds/bg_parallax_grid_overlay.png",
      hazardCeiling: "assets/backgrounds/hazard_ceiling_tile.png",
      hazardFloor: "assets/backgrounds/hazard_floor_tile.png",
      thresholdBadge: "assets/backgrounds/threshold_line_badge.png",

      coinIdle: "assets/sprites/player/coin_rp_idle.png",
      coinPump: "assets/sprites/player/coin_rp_pump.png",
      coinDive: "assets/sprites/player/coin_rp_dive.png",
      coinBull: "assets/sprites/player/coin_rp_bull.png",
      coinLiquidated: "assets/sprites/player/coin_rp_liquidated.png",
      coinIdle64: "assets/sprites/player/coin_rp_idle_64px.png",
      coinPump64: "assets/sprites/player/coin_rp_pump_64px.png",
      coinDive64: "assets/sprites/player/coin_rp_dive_64px.png",
      coinBull64: "assets/sprites/player/coin_rp_bull_64px.png",
      coinLiquidated64: "assets/sprites/player/coin_rp_liquidated_64px.png",

      candleRedTop: "assets/sprites/obstacles/candlestick_red_top.png",
      candleRedBottom: "assets/sprites/obstacles/candlestick_red_bottom.png",
      candleFlashTop: "assets/sprites/obstacles/candlestick_flash_crash_top.png",
      candleFlashBottom: "assets/sprites/obstacles/candlestick_flash_crash_bottom.png",
      candleRegTop: "assets/sprites/obstacles/candlestick_regulatory_top.png",
      candleRegBottom: "assets/sprites/obstacles/candlestick_regulatory_bottom.png",
      candleBullGreen: "assets/sprites/obstacles/candlestick_bull_green.png",
      candleBodyTile: "assets/sprites/obstacles/candlestick_red_body_tile.png",
      candleWickCap: "assets/sprites/obstacles/candlestick_red_wick_cap.png",

      vfxPlusRp: "assets/vfx/particle_plus_rp.png",
      vfxPlus1: "assets/vfx/particle_plus_1.png",
      vfxPlus2Bull: "assets/vfx/particle_plus_2_bull.png",
      vfxArrowGreen: "assets/vfx/particle_arrow_up_green.png",
      vfxArrowGold: "assets/vfx/particle_arrow_up_gold.png",
      vfxShardRed: "assets/vfx/particle_shard_red.png",
      vfxShardGold: "assets/vfx/particle_shard_gold.png",
      vfxPumpRing: "assets/vfx/vfx_pump_ring.png",
      vfxLiquidationBurst: "assets/vfx/vfx_liquidation_burst.png",

      logoSource: "assets/ui/logo_save_rupiah.png",
      iconAudioOn: "assets/ui/icon_audio_on.png",
      iconAudioOff: "assets/ui/icon_audio_off.png",
      iconPause: "assets/ui/icon_pause.png",
      iconPlay: "assets/ui/icon_play.png"
    },

    colors: {
      bg: "#0B0F14",
      panel: "#111827",
      gridLine: "rgba(124, 141, 166, 0.14)",
      gridAxisText: "rgba(176, 184, 196, 0.78)",
      thresholdLine: "rgba(255, 179, 0, 0.82)",
      hazardBg: "#161B22",
      hazardBorder: "#FF3B30",
      candleFill: "#FF3B30",
      candleDark: "#B91C1C",
      candleHighlight: "#FF7870",
      candleWick: "#FF5A52",
      coinFaceLight: "#FFD54F",
      coinFaceMid: "#FFB300",
      coinFaceDark: "#C77D00",
      coinText: "#0B0F14",
      trailUp: "#00E676",
      trailFlat: "#FFB300",
      trailDown: "#FF3B30",
      green: "#00E676",
      red: "#FF3B30",
      gold: "#FFB300",
      white: "#F3F4F6"
    },

    satire: {
      tier0to2: [
        "Baru buka sesi langsung kena auto-reject bawah. Dompet belum sempat hangat, margin sudah habis.",
        "Likuidasi kilat di detik pembuka. Bahkan kopi pagi di meja trader belum sempat diseruput.",
        "Terjun bebas terlalu cepat. Rasanya seperti salah pencet tombol jual seluruh portofolio."
      ],
      tier3to9: [
        "Lumayan bertahan beberapa candle, lalu panik saat sumbu merah memanjang. Inflasi tidak menunggu aba-aba.",
        "Gaji baru numpang lewat, kurs sudah terbang duluan. Grafik pasar memang jarang ramah pada jantung lemah.",
        "Sempat terlihat stabil sampai tekanan jual datang bertubi-tubi. Risiko masuk pasar tanpa sabuk pengaman."
      ],
      tier10to24: [
        "Cukup tangguh melewati badai regulasi dan volatilitas. Sayangnya cadangan napas habis tepat sebelum penutupan.",
        "Manuver solid di tengah pasar yang gelisah. Analis meja sebelah mulai melirik layar kamu dengan serius.",
        "Bukan pemain amatir. Kamu bertahan lebih lama daripada kebanyakan proyeksi ekonomi akhir pekan."
      ],
      tier25PlusOrAth: [
        "Rekor baru tercatat. Buletin riset fiktif malam ini menyebut jarimu sebagai jangkar stabilitas moneter sementara.",
        "Performa disiplin di tengah grafik brutal. Desk valuta asing mempertimbangkan kursi kehormatan untukmu.",
        "Melampaui ekspektasi konsensus pasar. Dengan ritme ketukan seperti ini, volatilitas ekstrem hanya jadi pemanasan."
      ]
    },

    tickerHeadlines: [
      "GRAFIK RUPIAH SPOT: Kurs menembus ambang psikologis Rp18.000 per USD, pelaku pasar berburu kalkulator baru.",
      "KOMODITAS: Harga cabai dan kopi kemasan ikut memantau grafik valas dengan cemas.",
      "BELANJA AGRESIF: Survei fiktif mencatat lonjakan pembelian mi instan kemasan dus menjelang akhir bulan.",
      "VOLATILITAS: Sumbu merah memanjang tanpa aba-aba, trader ritel memilih menutup aplikasi dan tarik napas.",
      "LIKUIDITAS: Pompa darurat disiapkan di meja perdagangan, ketuk ritmis disarankan untuk menjaga ketinggian.",
      "REGULASI: Batas resistensi baru mempersempit ruang gerak grafik, hanya refleks tenang yang lolos.",
      "ANALISIS SINGKAT: Jika grafik miring tajam ke bawah, memiringkan monitor bukan solusi resmi."
    ]
  };

  const STATES = Object.freeze({
    MENU: "MENU",
    READY: "READY",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LIQUIDATED: "LIQUIDATED"
  });

  function formatRupiah(amount) {
    const rounded = Math.round(amount);
    return "Rp" + rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function formatRupiahShort(amount) {
    const rounded = Math.round(amount);
    return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function pickRandom(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  GR.CONFIG = CONFIG;
  GR.STATES = STATES;
  GR.formatRupiah = formatRupiah;
  GR.formatRupiahShort = formatRupiahShort;
  GR.pickRandom = pickRandom;
})(window.GrafikRupiah = window.GrafikRupiah || {});
