(function (GR) {
  "use strict";

  const { CONFIG, STATES } = GR;

  // Physics controller for the Rupiah coin, sprite animation state, price trail, and forgiving collisions.
  class PlayerPhysics {
    constructor() {
      this.x = 160;
      this.y = CONFIG.virtualHeight * 0.48;
      this.vy = 0;
      this.rotation = 0;
      this.bobTime = 0;
      this.pumpTimer = 0;
      this.trail = [];
      this.trailTimer = 0;
    }

    anchorX(virtualWidth) {
      // Shift anchor slightly left on narrow mobile portrait viewports to increase reaction lookahead.
      if (virtualWidth < 480) {
        return Math.max(58, Math.round(virtualWidth * 0.21));
      }
      return Math.max(92, Math.min(230, virtualWidth * 0.26));
    }

    reset(virtualWidth) {
      this.x = this.anchorX(virtualWidth);
      this.y = CONFIG.virtualHeight * 0.48;
      this.vy = 0;
      this.rotation = 0;
      this.bobTime = 0;
      this.pumpTimer = 0;
      this.trail = [{ x: this.x, y: this.y, vy: 0 }];
      this.trailTimer = 0;
    }

    pump() {
      this.vy = CONFIG.physics.flapVelocity;
      this.rotation = CONFIG.physics.upPitchRad;
      this.pumpTimer = CONFIG.physics.pumpAnimSec;
    }

    getVisualMode(gameState, activePhase) {
      if (gameState === STATES.LIQUIDATED) return "liquidated";
      if (activePhase && activePhase.id === "BULL_RUN") return "bull";
      if (gameState === STATES.PLAYING) {
        if (this.pumpTimer > 0 || this.vy < -150) return "pump";
        if (this.vy > 210) return "dive";
      }
      return "idle";
    }

    updateReady(dt, virtualWidth) {
      this.x = this.anchorX(virtualWidth);
      this.bobTime += dt * CONFIG.physics.readyBobSpeed;
      this.y = CONFIG.virtualHeight * 0.48 + Math.sin(this.bobTime) * CONFIG.physics.readyBobAmplitude;
      this.rotation = Math.cos(this.bobTime) * 0.08;
      this._advanceTrail(dt, CONFIG.market.baseScrollSpeed * 0.55);
    }

    updatePlaying(dt, scrollSpeed, activePhase) {
      if (this.pumpTimer > 0) {
        this.pumpTimer = Math.max(0, this.pumpTimer - dt);
      }

      const gravScale = activePhase ? activePhase.gravityScale : 1;
      this.vy += CONFIG.physics.gravity * gravScale * dt;
      if (this.vy > CONFIG.physics.maxFallSpeed) this.vy = CONFIG.physics.maxFallSpeed;
      if (this.vy < CONFIG.physics.maxRiseSpeed) this.vy = CONFIG.physics.maxRiseSpeed;

      this.y += this.vy * dt;

      const targetPitch =
        this.vy < 0
          ? CONFIG.physics.upPitchRad
          : Math.min(
              CONFIG.physics.maxDownPitchRad,
              (this.vy / CONFIG.physics.maxFallSpeed) * CONFIG.physics.maxDownPitchRad
            );
      const lerpRate = this.vy < 0 ? 18 : 6.5;
      this.rotation += (targetPitch - this.rotation) * Math.min(1, lerpRate * dt);

      this._advanceTrail(dt, scrollSpeed);
    }

    _advanceTrail(dt, scrollSpeed) {
      for (let i = 0; i < this.trail.length; i++) {
        this.trail[i].x -= scrollSpeed * dt;
      }
      this.trailTimer += dt;
      if (this.trailTimer >= CONFIG.juice.trailSampleInterval) {
        this.trailTimer = 0;
        this.trail.push({ x: this.x, y: this.y, vy: this.vy });
        if (this.trail.length > CONFIG.juice.maxTrailPoints) {
          this.trail.shift();
        }
      }
      while (this.trail.length > 2 && this.trail[0].x < -40) {
        this.trail.shift();
      }
    }

    checkBoundsCollision() {
      const r = CONFIG.physics.coinRadius * CONFIG.physics.hitboxScale;
      const ceilingY = CONFIG.ceilingHeight;
      const floorY = CONFIG.virtualHeight - CONFIG.floorHeight;
      if (this.y - r <= ceilingY) {
        this.y = ceilingY + r;
        return true;
      }
      if (this.y + r >= floorY) {
        this.y = floorY - r;
        return true;
      }
      return false;
    }

    checkCandlesCollision(generator) {
      const r = CONFIG.physics.coinRadius * CONFIG.physics.hitboxScale;
      const rSq = r * r;

      for (let i = 0; i < generator.candles.length; i++) {
        const c = generator.candles[i];
        if (this.x + r < c.x || this.x - r > c.x + c.width) continue;

        const rects = generator.getCollisionRects(c);
        for (let j = 0; j < rects.length; j++) {
          const rect = rects[j];
          if (rect.w <= 0 || rect.h <= 0) continue;
          const closestX = Math.max(rect.x, Math.min(this.x, rect.x + rect.w));
          const closestY = Math.max(rect.y, Math.min(this.y, rect.y + rect.h));
          const dx = this.x - closestX;
          const dy = this.y - closestY;
          if (dx * dx + dy * dy < rSq) {
            return true;
          }
        }
      }
      return false;
    }
  }

  GR.PlayerPhysics = PlayerPhysics;
})(window.GrafikRupiah = window.GrafikRupiah || {});
