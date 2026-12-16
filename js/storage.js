(function (GR) {
  "use strict";

  // Safe localStorage wrapper with session-memory fallback for restricted browsers.
  const StorageService = (() => {
    let available = true;
    const memoryFallback = Object.create(null);

    try {
      const probeKey = "__grafik_rupiah_probe__";
      window.localStorage.setItem(probeKey, "1");
      window.localStorage.removeItem(probeKey);
    } catch (_err) {
      available = false;
    }

    return {
      isAvailable() {
        return available;
      },
      get(key, fallback) {
        if (available) {
          try {
            const raw = window.localStorage.getItem(key);
            return raw === null ? fallback : raw;
          } catch (_err) {
            available = false;
          }
        }
        return Object.prototype.hasOwnProperty.call(memoryFallback, key)
          ? memoryFallback[key]
          : fallback;
      },
      set(key, value) {
        const strVal = String(value);
        memoryFallback[key] = strVal;
        if (available) {
          try {
            window.localStorage.setItem(key, strVal);
          } catch (_err) {
            available = false;
          }
        }
      }
    };
  })();

  GR.StorageService = StorageService;
})(window.GrafikRupiah = window.GrafikRupiah || {});
