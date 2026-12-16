(function (GR) {
  "use strict";

  // Loads every sprite, background, and VFX image with non-blocking readiness tracking.
  class AssetManager {
    constructor(manifestMap, onStatusChange, onLogoLoaded) {
      this.images = Object.create(null);
      this.total = 0;
      this.loaded = 0;
      this.failed = [];
      this.onStatusChange = onStatusChange;
      this.onLogoLoaded = onLogoLoaded;

      this._loadAll(manifestMap);
    }

    _loadAll(manifestMap) {
      const entries = Object.entries(manifestMap);
      this.total = entries.length;

      entries.forEach(([key, src]) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          this.loaded += 1;
          if (key === "logoSource" && this.onLogoLoaded) {
            this.onLogoLoaded(img);
          }
          if (this.onStatusChange) this.onStatusChange(this.getStatus());
        };
        img.onerror = () => {
          this.loaded += 1;
          this.failed.push(src);
          if (key === "logoSource" && this.onLogoLoaded) {
            this.onLogoLoaded(null);
          }
          if (this.onStatusChange) this.onStatusChange(this.getStatus());
        };
        img.src = src;
        this.images[key] = img;
      });
    }

    get(key) {
      const img = this.images[key];
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    }

    getStatus() {
      return {
        loaded: this.loaded,
        total: this.total,
        done: this.loaded >= this.total,
        failedCount: this.failed.length
      };
    }
  }

  // Composites assets/ui/logo_save_rupiah.png into a GRAFIK RUPIAH lockup without mutating disk files.
  function renderBrandLogo(canvas, logoImg) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.drawImage(logoImg, 0, 0, w, h);
      // Clear only the isolated SAVE word region while leaving the green trend arrow and RUPIAH untouched.
      ctx.clearRect(416, 70, 322, 105);

      ctx.save();
      ctx.font = '900 104px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.miterLimit = 2;
      ctx.lineWidth = 16;
      ctx.strokeStyle = "#0F172A";
      ctx.strokeText("GRAFIK", 578, 128);
      ctx.fillStyle = "#F1F5F9";
      ctx.fillText("GRAFIK", 578, 128);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '900 104px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = "#F3F4F6";
    ctx.fillText("GRAFIK", w * 0.5, 132);
    ctx.font = '900 132px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = "#FFB300";
    ctx.fillText("RUPIAH", w * 0.5, 286);
    ctx.restore();
  }

  GR.AssetManager = AssetManager;
  GR.renderBrandLogo = renderBrandLogo;
})(window.GrafikRupiah = window.GrafikRupiah || {});
