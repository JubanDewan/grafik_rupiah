(function (GR) {
  "use strict";

  const { CONFIG, formatRupiahShort } = GR;

  // Canvas 2D sprite renderer integrating backgrounds, obstacles, player coins, and VFX with procedural fallback.
  class TerminalRenderer {
    constructor(canvas, assets) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.assets = assets;
      this.cssWidth = 800;
      this.cssHeight = 640;
      this.virtualWidth = 800;
      this.scale = 1;
      this.dpr = 1;
      this._moodCache = Object.create(null);
      this._baked = null;
    }

    _invalidateBakedCache() {
      this._baked = {
        mood: Object.create(null),
        grid: null,
        farCandles: null,
        hazardCeiling: null,
        hazardFloor: null,
        trailGradUp: null,
        trailGradDown: null
      };
    }

    resize(width, height) {
      const safeW = Math.max(240, Math.floor(width));
      const safeH = Math.max(200, Math.floor(height));
      this.cssWidth = safeW;
      this.cssHeight = safeH;

      const rawDpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);
      // Cap total backing pixels around 2.5M so integrated GPUs hold 60 FPS on large HiDPI displays.
      const area = safeW * safeH;
      const budgetDpr = area > 0 ? Math.sqrt(2500000 / area) : rawDpr;
      this.dpr = Math.max(1, Math.min(rawDpr, budgetDpr));

      this.canvas.width = Math.round(safeW * this.dpr);
      this.canvas.height = Math.round(safeH * this.dpr);

      this.scale = safeH / CONFIG.virtualHeight;
      this.virtualWidth = safeW / this.scale;
      this._invalidateBakedCache();
    }

    render(world) {
      const ctx = this.ctx;
      const vw = this.virtualWidth;
      const vh = CONFIG.virtualHeight;
      const unit = this.dpr * this.scale;
      const shakePxX = world.shakeOffsetX !== 0 ? Math.round(world.shakeOffsetX * unit) : 0;
      const shakePxY = world.shakeOffsetY !== 0 ? Math.round(world.shakeOffsetY * unit) : 0;

      ctx.save();
      ctx.setTransform(unit, 0, 0, unit, shakePxX, shakePxY);

      this._drawBackgroundLayers(ctx, vw, vh, world.gridOffset, world.activePhase, world.baseKurs, unit, shakePxX, shakePxY);
      this._drawThresholdLine(ctx, vw, vh);
      this._drawCandlesticks(ctx, world.candles);
      this._drawPriceTrail(ctx, world.player);
      this._drawRings(ctx, world.rings);
      this._drawParticles(ctx, world.particles);
      this._drawCoin(ctx, world.player, world.coinMode);
      this._drawHazardBounds(ctx, vw, vh, world.gridOffset, unit, shakePxX, shakePxY);
      this._drawFloatingPopups(ctx, world.popups);

      if (world.flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(243, 244, 246, ${world.flashAlpha.toFixed(3)})`;
        ctx.fillRect(-16, -16, vw + 32, vh + 32);
      }

      ctx.restore();
    }

    _getAmbientBackdrop(bgKey, img) {
      if (this._moodCache[bgKey]) return this._moodCache[bgKey];

      // Sample only the upper atmospheric glow of bg_terminal_*.png in two downscale passes so
      // baked static candles, grid lines, and dashed lines never overlap the live parallax layers.
      const sampleH = Math.max(1, Math.floor(img.naturalHeight * 0.5));
      const mid = document.createElement("canvas");
      mid.width = 96;
      mid.height = 28;
      const mctx = mid.getContext("2d");
      mctx.imageSmoothingEnabled = true;
      mctx.imageSmoothingQuality = "high";
      mctx.drawImage(img, 0, 0, img.naturalWidth, sampleH, 0, 0, 96, 28);

      const off = document.createElement("canvas");
      off.width = 12;
      off.height = 8;
      const octx = off.getContext("2d");
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = "high";
      octx.drawImage(mid, 0, 0, 96, 28, 0, 0, 12, 4);
      octx.save();
      octx.translate(0, 8);
      octx.scale(1, -1);
      octx.drawImage(mid, 0, 0, 96, 28, 0, 0, 12, 4);
      octx.restore();

      this._moodCache[bgKey] = off;
      return off;
    }

    _getBakedMood(bgKey, img, unit) {
      if (!this._baked) this._invalidateBakedCache();
      if (this._baked.mood[bgKey]) return this._baked.mood[bgKey];

      // Pre-bake at 1:1 device pixels once per resize so per-frame blits avoid costly HQ upscaling.
      const bleed = Math.ceil(16 * unit);
      const w = this.canvas.width + bleed * 2;
      const h = this.canvas.height + bleed * 2;
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d", { alpha: false });
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = "low";
      octx.drawImage(this._getAmbientBackdrop(bgKey, img), 0, 0, w, h);

      const entry = { canvas: off, bleed };
      this._baked.mood[bgKey] = entry;
      return entry;
    }

    _getBakedGrid(img, unit, playTop, playHeight) {
      if (!this._baked) this._invalidateBakedCache();
      if (this._baked.grid) return this._baked.grid;

      const tileW = Math.max(1, Math.round(img.naturalWidth * unit));
      const tileH = Math.max(1, Math.round(playHeight * unit));
      const off = document.createElement("canvas");
      off.width = tileW;
      off.height = tileH;
      const octx = off.getContext("2d");
      octx.globalAlpha = 0.62;
      octx.drawImage(img, 0, playTop, img.naturalWidth, playHeight, 0, 0, tileW, tileH);

      const entry = { canvas: off, tileW, tileH };
      this._baked.grid = entry;
      return entry;
    }

    _getBakedFarCandles(img, unit, playHeight) {
      if (!this._baked) this._invalidateBakedCache();
      if (this._baked.farCandles) return this._baked.farCandles;

      // Crop out the empty transparent upper half (y=0..330) to cut fill-rate overdraw by half.
      const srcY = 330;
      const srcH = Math.max(1, img.naturalHeight - srcY);
      const farScale = playHeight / img.naturalHeight;
      const tileW = Math.max(1, Math.round(img.naturalWidth * farScale * unit));
      const tileH = Math.max(1, Math.round(srcH * farScale * unit));
      const off = document.createElement("canvas");
      off.width = tileW;
      off.height = tileH;
      const octx = off.getContext("2d");
      octx.globalAlpha = 0.64;
      octx.drawImage(img, 0, srcY, img.naturalWidth, srcH, 0, 0, tileW, tileH);

      const entry = { canvas: off, tileW, tileH };
      this._baked.farCandles = entry;
      return entry;
    }

    _getBakedHazardStrip(cacheKey, img, heightVirt, unit) {
      if (!this._baked) this._invalidateBakedCache();
      if (this._baked[cacheKey]) return this._baked[cacheKey];

      const bleed = Math.ceil(16 * unit);
      const hPx = Math.max(1, Math.round(heightVirt * unit));
      const tileW = Math.max(1, Math.round((img.naturalWidth / img.naturalHeight) * hPx));
      const stripW = this.canvas.width + bleed * 2 + tileW * 2;
      const off = document.createElement("canvas");
      off.width = stripW;
      off.height = hPx;
      const octx = off.getContext("2d", { alpha: false });
      for (let x = 0; x < stripW; x += tileW) {
        octx.drawImage(img, x, 0, tileW, hPx);
      }

      const entry = { canvas: off, tileW, hPx, bleed };
      this._baked[cacheKey] = entry;
      return entry;
    }

    _drawBackgroundLayers(ctx, vw, vh, gridOffset, activePhase, baseKurs, unit, shakePxX, shakePxY) {
      const playTop = CONFIG.ceilingHeight;
      const playBottom = vh - CONFIG.floorHeight;
      const playHeight = playBottom - playTop;
      const cw = this.canvas.width;
      const bleedPx = Math.ceil(16 * unit);

      let bgKey = "bgMain";
      if (activePhase) {
        if (activePhase.id === "BULL_RUN") bgKey = "bgBull";
        else if (activePhase.id === "FLASH_CRASH") bgKey = "bgFlash";
      }

      const bgImg = this.assets.get(bgKey) || this.assets.get("bgMain");
      const gridOverlay = this.assets.get("bgParallaxGrid");
      const farCandles = this.assets.get("bgParallaxCandles");

      // Draw pre-baked 1:1 device-pixel layers with integer coordinates to avoid per-frame resampling.
      ctx.setTransform(1, 0, 0, 1, shakePxX, shakePxY);
      if (bgImg) {
        const bakedMood = this._getBakedMood(bgKey, bgImg, unit);
        ctx.drawImage(bakedMood.canvas, -bakedMood.bleed, -bakedMood.bleed);
      } else {
        ctx.fillStyle = CONFIG.colors.bg;
        ctx.fillRect(-bleedPx, -bleedPx, cw + bleedPx * 2, this.canvas.height + bleedPx * 2);
      }

      if (activePhase && activePhase.id === "REGULATORY_RESISTANCE") {
        ctx.fillStyle = "rgba(255, 179, 0, 0.065)";
        ctx.fillRect(-bleedPx, -bleedPx, cw + bleedPx * 2, this.canvas.height + bleedPx * 2);
      }

      if (gridOverlay) {
        const bakedGrid = this._getBakedGrid(gridOverlay, unit, playTop, playHeight);
        const shiftPx = Math.floor((((gridOffset * 0.26 * unit) % bakedGrid.tileW) + bakedGrid.tileW) % bakedGrid.tileW);
        const py = Math.round(playTop * unit);
        for (let x = -shiftPx - bakedGrid.tileW; x < cw + bleedPx; x += bakedGrid.tileW) {
          if (x + bakedGrid.tileW < -bleedPx) continue;
          ctx.drawImage(bakedGrid.canvas, x, py);
        }
      }

      if (farCandles) {
        const bakedFar = this._getBakedFarCandles(farCandles, unit, playHeight);
        const shiftPx = Math.floor((((gridOffset * 0.14 * unit) % bakedFar.tileW) + bakedFar.tileW) % bakedFar.tileW);
        const fy = Math.round(playBottom * unit) - bakedFar.tileH;
        for (let x = -shiftPx - bakedFar.tileW; x < cw + bleedPx; x += bakedFar.tileW) {
          if (x + bakedFar.tileW < -bleedPx) continue;
          ctx.drawImage(bakedFar.canvas, x, fy);
        }
      }

      ctx.setTransform(unit, 0, 0, unit, shakePxX, shakePxY);
      if (!gridOverlay) {
        this._drawProceduralGrid(ctx, vw, vh, gridOffset);
      }

      // Align right-margin FX rate labels to the 64px grid lines and clear the Rp18.000 badge zone.
      const cellY = 64;
      const isNarrow = vw < 460;
      ctx.font = isNarrow
        ? '600 10px "Consolas", ui-monospace, monospace'
        : '600 11px "Consolas", ui-monospace, monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = CONFIG.colors.gridAxisText;

      const centerKurs = Math.round(baseKurs / 50) * 50;
      const midY = vh * 0.5;
      const thresholdY = vh * 0.56;
      const labelRightX = vw - (isNarrow ? 5 : 8);
      for (let y = cellY; y < playBottom - 10; y += cellY) {
        if (y <= playTop + 10) continue;
        if (Math.abs(y - thresholdY) < 28) continue;
        const stepsFromMid = Math.round((y - midY) / cellY);
        const axisRate = centerKurs + stepsFromMid * 150;
        ctx.fillText(formatRupiahShort(axisRate), labelRightX, y);
      }
    }

    _drawProceduralGrid(ctx, vw, vh, gridOffset) {
      const cellX = 84;
      const cellY = 64;
      const startX = -((gridOffset * 0.28) % cellX);

      ctx.strokeStyle = CONFIG.colors.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = startX; x <= vw; x += cellX) {
        const px = Math.floor(x) + 0.5;
        ctx.moveTo(px, CONFIG.ceilingHeight);
        ctx.lineTo(px, vh - CONFIG.floorHeight);
      }
      for (let y = CONFIG.ceilingHeight + cellY; y < vh - CONFIG.floorHeight; y += cellY) {
        const py = Math.floor(y) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(vw, py);
      }
      ctx.stroke();
    }

    _drawThresholdLine(ctx, vw, vh) {
      const y = Math.floor(vh * 0.56) + 0.5;
      const badgeImg = this.assets.get("thresholdBadge");

      ctx.save();
      ctx.strokeStyle = CONFIG.colors.thresholdLine;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(-16, y);
      if (badgeImg) {
        // Crop only the chamfered badge box (x=263..507) so baked left dashes never collide with the canvas line.
        const cropX = 263;
        const cropW = 245;
        const badgeH = vw < 460 ? 22 : 28;
        const badgeW = (cropW / badgeImg.naturalHeight) * badgeH;
        const badgeX = Math.max(8, vw - badgeW - 6);
        ctx.lineTo(badgeX - 4, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.drawImage(badgeImg, cropX, 0, cropW, badgeImg.naturalHeight, badgeX, y - badgeH * 0.5, badgeW, badgeH);
      } else {
        ctx.lineTo(vw, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 11px "Consolas", ui-monospace, monospace';
        const label = "Rp18.000 THRESHOLD";
        const boxW = ctx.measureText(label).width + 14;
        const boxX = Math.max(8, vw - boxW - 10);
        ctx.fillStyle = CONFIG.colors.panel;
        ctx.fillRect(boxX, y - 10, boxW, 20);
        ctx.strokeStyle = CONFIG.colors.gold;
        ctx.strokeRect(boxX + 0.5, y - 9.5, boxW - 1, 19);
        ctx.fillStyle = CONFIG.colors.gold;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, boxX + 7, y + 0.5);
      }
      ctx.restore();
    }

    _selectCandleImages(phaseTag) {
      if (phaseTag === "FLASH_CRASH") {
        return {
          top: this.assets.get("candleFlashTop"),
          bottom: this.assets.get("candleFlashBottom"),
          flipTopFromBottom: false,
          useModularTile: false
        };
      }
      if (phaseTag === "REGULATORY_RESISTANCE") {
        return {
          top: this.assets.get("candleRegTop"),
          bottom: this.assets.get("candleRegBottom"),
          flipTopFromBottom: false,
          useModularTile: false
        };
      }
      if (phaseTag === "BULL_RUN") {
        const bull = this.assets.get("candleBullGreen");
        return {
          top: bull,
          bottom: bull,
          flipTopFromBottom: true,
          useModularTile: false
        };
      }
      return {
        top: this.assets.get("candleRedTop"),
        bottom: this.assets.get("candleRedBottom"),
        flipTopFromBottom: false,
        useModularTile: true
      };
    }

    // Renders aspect-accurate candlestick sprites anchored at gap wick tips without stretching caps.
    _drawCandlesticks(ctx, candles) {
      const ceilingY = CONFIG.ceilingHeight;
      const floorY = CONFIG.virtualHeight - CONFIG.floorHeight;
      const bodyTile = this.assets.get("candleBodyTile");
      const wickCapImg = this.assets.get("candleWickCap");

      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        const gapTop = c.gapCenterY - c.gapHeight * 0.5;
        const gapBottom = c.gapCenterY + c.gapHeight * 0.5;
        const topBodyBottom = Math.max(ceilingY + 12, gapTop - c.topWickLen);
        const bottomBodyTop = Math.min(floorY - 12, gapBottom + c.bottomWickLen);

        // Sprite body occupies x=28..99 (72px of 128px); scaling by c.width/72 aligns body edges 1:1 with hitbox.
        const spriteScale = c.width / 72;
        const drawW = 128 * spriteScale;
        const drawX = c.x - 28 * spriteScale;
        const set = this._selectCandleImages(c.phaseTag);

        if (set.top && set.bottom) {
          this._drawTopCandleSprite(
            ctx,
            set.top,
            set.flipTopFromBottom,
            drawX,
            drawW,
            spriteScale,
            ceilingY,
            topBodyBottom,
            gapTop,
            set.useModularTile ? bodyTile : null,
            set.useModularTile ? wickCapImg : null
          );
          this._drawBottomCandleSprite(
            ctx,
            set.bottom,
            drawX,
            drawW,
            spriteScale,
            gapBottom,
            bottomBodyTop,
            floorY,
            set.useModularTile ? bodyTile : null,
            set.useModularTile ? wickCapImg : null
          );
        } else {
          this._drawFallbackCandle(ctx, c, ceilingY, topBodyBottom, gapTop, gapBottom, bottomBodyTop, floorY);
        }
      }
    }

    _drawTopCandleSprite(ctx, img, flipVertical, drawX, drawW, scale, ceilingY, bodyBottom, gapTop, bodyTile, wickCapImg) {
      const bodyH = Math.max(0, bodyBottom - ceilingY);
      const wickH = Math.max(6, gapTop - bodyBottom);
      const maxSingleBodyH = 388 * scale;

      ctx.save();
      if (flipVertical) {
        // candlestick_bull_green.png is oriented bottom-up, so mirror vertically for upper obstacle.
        ctx.translate(drawX + drawW * 0.5, ceilingY + (gapTop - ceilingY) * 0.5);
        ctx.scale(1, -1);
        ctx.translate(-(drawX + drawW * 0.5), -(ceilingY + (gapTop - ceilingY) * 0.5));
        this._drawBottomCandleSprite(ctx, img, drawX, drawW, scale, ceilingY, ceilingY + wickH, gapTop, null, null);
        ctx.restore();
        return;
      }

      const capH = Math.min(wickH, 14 * scale);
      const shaftH = Math.max(0, wickH - capH);
      if (shaftH > 0) {
        ctx.drawImage(img, 0, 392, 128, 98, drawX, bodyBottom, drawW, shaftH + 1);
      }
      if (wickCapImg) {
        ctx.drawImage(wickCapImg, 0, 108, 128, 20, drawX, gapTop - capH, drawW, capH);
      } else {
        ctx.drawImage(img, 0, 490, 128, 16, drawX, gapTop - capH, drawW, capH);
      }

      if (bodyH <= maxSingleBodyH) {
        const srcH = Math.max(8, bodyH / scale);
        ctx.drawImage(img, 0, 388 - srcH, 128, srcH, drawX, ceilingY, drawW, bodyH + 1);
      } else {
        const baseTop = bodyBottom - maxSingleBodyH;
        ctx.drawImage(img, 0, 0, 128, 388, drawX, baseTop, drawW, maxSingleBodyH + 1);
        const tileH = 128 * scale;
        const extImg = bodyTile || img;
        for (let ty = baseTop - tileH; ty > ceilingY - tileH; ty -= tileH) {
          const clipTop = Math.max(ceilingY, ty);
          const visibleH = Math.min(ty + tileH, baseTop) - clipTop;
          if (visibleH <= 0) continue;
          const srcOffsetY = ((clipTop - ty) / tileH) * 128;
          const srcSliceH = (visibleH / tileH) * 128;
          ctx.drawImage(extImg, 0, srcOffsetY, 128, srcSliceH, drawX, clipTop, drawW, visibleH + 1);
        }
      }
      ctx.restore();
    }

    _drawBottomCandleSprite(ctx, img, drawX, drawW, scale, gapBottom, bodyTop, floorY, bodyTile, wickCapImg) {
      const bodyH = Math.max(0, floorY - bodyTop);
      const wickH = Math.max(6, bodyTop - gapBottom);
      const maxSingleBodyH = 388 * scale;

      const capH = Math.min(wickH, 14 * scale);
      const shaftH = Math.max(0, wickH - capH);
      if (wickCapImg) {
        ctx.save();
        ctx.translate(drawX + drawW * 0.5, gapBottom + capH * 0.5);
        ctx.scale(1, -1);
        ctx.drawImage(wickCapImg, 0, 108, 128, 20, -drawW * 0.5, -capH * 0.5, drawW, capH);
        ctx.restore();
      } else {
        ctx.drawImage(img, 0, 6, 128, 16, drawX, gapBottom, drawW, capH);
      }
      if (shaftH > 0) {
        ctx.drawImage(img, 0, 22, 128, 98, drawX, gapBottom + capH - 1, drawW, shaftH + 2);
      }

      if (bodyH <= maxSingleBodyH) {
        const srcH = Math.max(8, bodyH / scale);
        ctx.drawImage(img, 0, 124, 128, srcH, drawX, bodyTop, drawW, bodyH);
      } else {
        ctx.drawImage(img, 0, 124, 128, 388, drawX, bodyTop, drawW, maxSingleBodyH);
        const tileH = 128 * scale;
        const extImg = bodyTile || img;
        const startY = bodyTop + maxSingleBodyH;
        for (let ty = startY; ty < floorY; ty += tileH) {
          const visibleH = Math.min(tileH, floorY - ty);
          const srcSliceH = (visibleH / tileH) * 128;
          ctx.drawImage(extImg, 0, 0, 128, srcSliceH, drawX, ty - 1, drawW, visibleH + 1);
        }
      }
    }

    _drawFallbackCandle(ctx, c, ceilingY, topBodyBottom, gapTop, gapBottom, bottomBodyTop, floorY) {
      const wickX = c.x + (c.width - c.wickWidth) * 0.5;
      ctx.fillStyle = CONFIG.colors.candleWick;
      ctx.fillRect(wickX, topBodyBottom, c.wickWidth, gapTop - topBodyBottom);
      ctx.fillRect(wickX, gapBottom, c.wickWidth, bottomBodyTop - gapBottom);
      ctx.fillStyle = CONFIG.colors.candleFill;
      ctx.fillRect(c.x, ceilingY, c.width, topBodyBottom - ceilingY);
      ctx.fillRect(c.x, bottomBodyTop, c.width, floorY - bottomBodyTop);
    }

    _getTrailGradient(ctx, isRising) {
      if (!this._baked) this._invalidateBakedCache();
      const key = isRising ? "trailGradUp" : "trailGradDown";
      if (!this._baked[key]) {
        const floorY = CONFIG.virtualHeight - CONFIG.floorHeight;
        const grad = ctx.createLinearGradient(0, CONFIG.ceilingHeight, 0, floorY);
        grad.addColorStop(0, isRising ? "rgba(0, 230, 118, 0.14)" : "rgba(255, 59, 48, 0.14)");
        grad.addColorStop(1, "rgba(11, 15, 20, 0)");
        this._baked[key] = grad;
      }
      return this._baked[key];
    }

    _drawPriceTrail(ctx, player) {
      const pts = player.trail;
      if (pts.length < 2) return;

      const floorY = CONFIG.virtualHeight - CONFIG.floorHeight;
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineTo(player.x, player.y);
      ctx.lineTo(player.x, floorY);
      ctx.lineTo(pts[0].x, floorY);
      ctx.closePath();

      ctx.fillStyle = this._getTrailGradient(ctx, player.vy <= 40);
      ctx.fill();

      // Batch consecutive segments by color to avoid dozens of separate stroke() calls per frame.
      ctx.lineWidth = 2.8;
      let activeColor = null;
      let pathOpen = false;

      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const color =
          p1.vy < -55
            ? CONFIG.colors.trailUp
            : p1.vy > 140
            ? CONFIG.colors.trailDown
            : CONFIG.colors.trailFlat;

        if (color !== activeColor) {
          if (pathOpen) {
            ctx.strokeStyle = activeColor;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          activeColor = color;
          pathOpen = true;
        }
        ctx.lineTo(p1.x, p1.y);
      }

      const lastColor =
        player.vy < -30
          ? CONFIG.colors.trailUp
          : player.vy > 140
          ? CONFIG.colors.trailDown
          : CONFIG.colors.trailFlat;
      const last = pts[pts.length - 1];
      if (lastColor !== activeColor) {
        if (pathOpen) {
          ctx.strokeStyle = activeColor;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        activeColor = lastColor;
        pathOpen = true;
      }
      ctx.lineTo(player.x, player.y);
      if (pathOpen) {
        ctx.strokeStyle = activeColor;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawCoin(ctx, player, coinMode) {
      const r = CONFIG.physics.coinRadius;
      const drawSize = r * 2.38;

      const keyMap = {
        idle: { hi: "coinIdle", lo: "coinIdle64" },
        pump: { hi: "coinPump", lo: "coinPump64" },
        dive: { hi: "coinDive", lo: "coinDive64" },
        bull: { hi: "coinBull", lo: "coinBull64" },
        liquidated: { hi: "coinLiquidated", lo: "coinLiquidated64" }
      };
      const spec = keyMap[coinMode] || keyMap.idle;

      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.rotation);

      const img = this.assets.get(spec.hi) || this.assets.get(spec.lo);
      if (img) {
        ctx.drawImage(img, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = coinMode === "liquidated" ? CONFIG.colors.red : CONFIG.colors.gold;
        ctx.fill();
        ctx.fillStyle = CONFIG.colors.coinText;
        ctx.font = '900 15px system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Rp", 0, 1);
      }

      ctx.restore();
    }

    _drawHazardBounds(ctx, vw, vh, gridOffset, unit, shakePxX, shakePxY) {
      const topH = CONFIG.ceilingHeight;
      const botH = CONFIG.floorHeight;
      const botY = vh - botH;

      const ceilImg = this.assets.get("hazardCeiling");
      const floorImg = this.assets.get("hazardFloor");

      if (ceilImg || floorImg) {
        ctx.setTransform(1, 0, 0, 1, shakePxX, shakePxY);
        if (ceilImg) {
          const strip = this._getBakedHazardStrip("hazardCeiling", ceilImg, topH, unit);
          const shiftPx = Math.floor((((gridOffset * 0.9 * unit) % strip.tileW) + strip.tileW) % strip.tileW);
          ctx.drawImage(strip.canvas, -shiftPx - strip.bleed, 0);
        }
        if (floorImg) {
          const strip = this._getBakedHazardStrip("hazardFloor", floorImg, botH, unit);
          const shiftPx = Math.floor((((gridOffset * 0.9 * unit) % strip.tileW) + strip.tileW) % strip.tileW);
          ctx.drawImage(strip.canvas, -shiftPx - strip.bleed, this.canvas.height - strip.hPx);
        }
        ctx.setTransform(unit, 0, 0, unit, shakePxX, shakePxY);
      }

      if (!ceilImg) {
        ctx.fillStyle = CONFIG.colors.hazardBg;
        ctx.fillRect(-16, 0, vw + 32, topH);
        ctx.fillStyle = CONFIG.colors.gold;
        ctx.fillRect(-16, topH - 2, vw + 32, 2);
      }

      if (!floorImg) {
        ctx.fillStyle = CONFIG.colors.hazardBg;
        ctx.fillRect(-16, botY, vw + 32, botH);
        ctx.fillStyle = CONFIG.colors.hazardBorder;
        ctx.fillRect(-16, botY, vw + 32, 2);
      }

      // High-contrast pills keep labels legible against diagonal hazard stripes.
      ctx.font = '700 10px "Consolas", ui-monospace, monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";

      const topLabel = "BATAS INTERVENSI";
      const topW = ctx.measureText(topLabel).width + 12;
      ctx.fillStyle = "rgba(11, 15, 20, 0.88)";
      ctx.fillRect(6, 4, topW, topH - 8);
      ctx.fillStyle = CONFIG.colors.gold;
      ctx.fillText(topLabel, 12, topH * 0.5);

      const botLabel = "ZONA LIKUIDASI";
      const botW = ctx.measureText(botLabel).width + 12;
      ctx.fillStyle = "rgba(11, 15, 20, 0.88)";
      ctx.fillRect(6, botY + 4, botW, botH - 8);
      ctx.fillStyle = CONFIG.colors.white;
      ctx.fillText(botLabel, 12, botY + botH * 0.5);
    }

    _drawRings(ctx, rings) {
      for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        const progress = 1 - r.life / r.maxLife;
        const size = r.startSize + (r.endSize - r.startSize) * progress;
        const alpha = Math.max(0, r.life / r.maxLife);
        const img = this.assets.get(r.assetKey);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(r.x, r.y);
        if (r.rotation) ctx.rotate(r.rotation);
        if (img) {
          ctx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
        } else {
          ctx.strokeStyle = r.fallbackColor;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawParticles(ctx, particles) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const alpha = Math.min(1, Math.max(0, (p.life / p.maxLife) * 1.45));
        const img = p.assetKey ? this.assets.get(p.assetKey) : null;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        if (p.rot) ctx.rotate(p.rot);

        if (img) {
          const drawH = p.size;
          const drawW = (img.naturalWidth / img.naturalHeight) * drawH;
          ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        } else if (p.kind === "text") {
          ctx.font = '800 13px "Consolas", ui-monospace, monospace';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, 0, 0);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.4, -p.size * 0.4, p.size * 0.8, p.size * 0.8);
        }
        ctx.restore();
      }
    }

    _drawFloatingPopups(ctx, popups) {
      for (let i = 0; i < popups.length; i++) {
        const p = popups[i];
        const alpha = Math.min(1, Math.max(0, (p.life / p.maxLife) * 1.35));
        const img = p.assetKey ? this.assets.get(p.assetKey) : null;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        if (img) {
          const drawH = p.size;
          const drawW = (img.naturalWidth / img.naturalHeight) * drawH;
          ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        } else {
          ctx.font = '800 16px "Consolas", ui-monospace, monospace';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, 0, 0);
        }
        ctx.restore();
      }
    }
  }

  GR.TerminalRenderer = TerminalRenderer;
})(window.GrafikRupiah = window.GrafikRupiah || {});
