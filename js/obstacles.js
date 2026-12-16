(function (GR) {
  "use strict";

  const { CONFIG } = GR;

  // Candlestick obstacle generator with distance-based spacing and forgiving body/wick hitboxes.
  class CandlestickGenerator {
    constructor() {
      this.reset();
    }

    reset() {
      this.candles = [];
      this.lastGapCenterY = CONFIG.virtualHeight * 0.5;
    }

    getScrollSpeed(score, activePhase) {
      const ramped = Math.min(
        CONFIG.market.maxScrollSpeed,
        CONFIG.market.baseScrollSpeed + score * CONFIG.market.speedRampPerPoint
      );
      const mult = activePhase ? activePhase.speedMultiplier : 1;
      return ramped * mult;
    }

    getSpawnSpacing(scrollSpeed) {
      const extra = Math.max(0, scrollSpeed - CONFIG.market.baseScrollSpeed) * 0.26;
      return Math.min(330, Math.max(260, CONFIG.market.spawnDistance + extra));
    }

    spawnInitial(playerX, virtualWidth, score, activePhase) {
      this.reset();
      const firstX = Math.max(playerX + 320, virtualWidth * 0.72);
      this.candles.push(this._createPair(firstX, score, activePhase));
    }

    _createPair(x, score, activePhase) {
      const ceilingY = CONFIG.ceilingHeight;
      const floorY = CONFIG.virtualHeight - CONFIG.floorHeight;

      const baseShrink = score * CONFIG.market.gapShrinkPerPoint;
      const jitter = (Math.random() * 2 - 1) * CONFIG.market.gapJitter;
      const phaseOffset = activePhase ? activePhase.gapOffset : 0;
      const gapHeight = Math.max(
        CONFIG.market.minGap,
        Math.min(200, CONFIG.market.baseGap - baseShrink + jitter + phaseOffset)
      );

      const safeMargin = 66;
      const minCenter = ceilingY + safeMargin + gapHeight * 0.5;
      const maxCenter = floorY - safeMargin - gapHeight * 0.5;

      const stepLimit = CONFIG.market.maxGapStepY;
      const lo = Math.max(minCenter, this.lastGapCenterY - stepLimit);
      const hi = Math.min(maxCenter, this.lastGapCenterY + stepLimit);
      const baseCenterY = lo + Math.random() * Math.max(1, hi - lo);
      this.lastGapCenterY = baseCenterY;

      const allowOsc = activePhase ? activePhase.allowOscillation : true;
      let oscAmp = 0;
      let oscSpeed = 0;
      if (allowOsc && score >= CONFIG.market.oscillateStartScore) {
        const difficultyRatio = Math.min(1, (score - CONFIG.market.oscillateStartScore) / 22);
        const oscChance = 0.28 + difficultyRatio * 0.48;
        if (Math.random() < oscChance) {
          const rawAmp = 18 + difficultyRatio * (CONFIG.market.oscillateMaxAmp - 18);
          const roomAbove = baseCenterY - minCenter;
          const roomBelow = maxCenter - baseCenterY;
          oscAmp = Math.max(0, Math.min(rawAmp, roomAbove, roomBelow));
          oscSpeed = CONFIG.market.oscillateBaseSpeed + difficultyRatio * 1.15;
        }
      }

      const topWickLen =
        CONFIG.market.wickMinLen +
        Math.random() * (CONFIG.market.wickMaxLen - CONFIG.market.wickMinLen);
      const bottomWickLen =
        CONFIG.market.wickMinLen +
        Math.random() * (CONFIG.market.wickMaxLen - CONFIG.market.wickMinLen);

      return {
        x,
        width: CONFIG.market.candleBodyWidth,
        wickWidth: CONFIG.market.wickWidth,
        baseCenterY,
        gapCenterY: baseCenterY,
        gapHeight,
        topWickLen,
        bottomWickLen,
        oscAmp,
        oscSpeed,
        oscPhase: Math.random() * Math.PI * 2,
        passed: false,
        phaseTag: activePhase ? activePhase.id : "NORMAL"
      };
    }

    update(dt, score, activePhase, virtualWidth) {
      const scrollSpeed = this.getScrollSpeed(score, activePhase);

      for (let i = 0; i < this.candles.length; i++) {
        const c = this.candles[i];
        c.x -= scrollSpeed * dt;
        if (c.oscAmp > 0) {
          c.oscPhase += c.oscSpeed * dt;
          c.gapCenterY = c.baseCenterY + Math.sin(c.oscPhase) * c.oscAmp;
        }
      }

      while (this.candles.length > 0 && this.candles[0].x + this.candles[0].width < -60) {
        this.candles.shift();
      }

      const spacing = this.getSpawnSpacing(scrollSpeed);
      const spawnEdge = virtualWidth + 80;
      while (
        this.candles.length === 0 ||
        this.candles[this.candles.length - 1].x <= spawnEdge - spacing
      ) {
        const prevX =
          this.candles.length > 0
            ? this.candles[this.candles.length - 1].x
            : spawnEdge;
        this.candles.push(this._createPair(prevX + spacing, score, activePhase));
      }

      return scrollSpeed;
    }

    // Separate body and wick rectangles prevent unfair collisions in the empty air beside thin wicks.
    getCollisionRects(c) {
      const ceilingY = CONFIG.ceilingHeight;
      const floorY = CONFIG.virtualHeight - CONFIG.floorHeight;
      const gapTop = c.gapCenterY - c.gapHeight * 0.5;
      const gapBottom = c.gapCenterY + c.gapHeight * 0.5;
      const bodyInset = CONFIG.market.bodyHitboxInset;
      const wickInset = CONFIG.market.wickHitboxInset;
      const tipInset = CONFIG.market.wickTipInset;

      const topBodyBottom = Math.max(ceilingY + 12, gapTop - c.topWickLen);
      const bottomBodyTop = Math.min(floorY - 12, gapBottom + c.bottomWickLen);
      const wickX = c.x + (c.width - c.wickWidth) * 0.5;

      return [
        {
          x: c.x + bodyInset,
          y: ceilingY,
          w: c.width - bodyInset * 2,
          h: Math.max(0, topBodyBottom - ceilingY - 2)
        },
        {
          x: wickX + wickInset,
          y: topBodyBottom,
          w: Math.max(4, c.wickWidth - wickInset * 2),
          h: Math.max(0, gapTop - topBodyBottom - tipInset)
        },
        {
          x: wickX + wickInset,
          y: gapBottom + tipInset,
          w: Math.max(4, c.wickWidth - wickInset * 2),
          h: Math.max(0, bottomBodyTop - gapBottom - tipInset)
        },
        {
          x: c.x + bodyInset,
          y: bottomBodyTop + 2,
          w: c.width - bodyInset * 2,
          h: Math.max(0, floorY - bottomBodyTop - 2)
        }
      ];
    }
  }

  GR.CandlestickGenerator = CandlestickGenerator;
})(window.GrafikRupiah = window.GrafikRupiah || {});
