<div align="center">

<img src="assets/ui/app_icon_512.png" alt="Ikon Grafik Rupiah" width="104" height="104" />

# GRAFIK RUPIAH: Flappy Candlestick

**Game arcade 2D bertema satir krisis ekonomi di atas layar trading terminal.**  
Nilai tukar menembus ambang psikologis **Rp18.000 / USD**. Pompa likuiditas, lewati rintangan candlestick merah, dan bertahan selama mungkin tanpa terkena likuidasi.

![HTML5 Canvas](https://img.shields.io/badge/HTML5-Canvas%202D-FFB300?style=for-the-badge&logo=html5&logoColor=0B0F14)
![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla%20ES6-00E676?style=for-the-badge&logo=javascript&logoColor=0B0F14)
![Tauri v2](https://img.shields.io/badge/Tauri%20v2-Rust%20Core-24C8DB?style=for-the-badge&logo=tauri&logoColor=0B0F14)
![Android APK](https://img.shields.io/badge/Android-APK%20arm64-3DDC84?style=for-the-badge&logo=android&logoColor=0B0F14)
![Offline Ready](https://img.shields.io/badge/100%25%20Offline-Zero%20Dependencies-1E293B?style=for-the-badge)

<p>
  <a href="https://github.com/JubanDewan/grafik_rupiah/releases/latest">
    <img src="https://img.shields.io/badge/Download_Android_APK-v1.0.0_(12.34_MB)-FF3B30?style=for-the-badge&logo=android&logoColor=FFFFFF" alt="Download Android APK" />
  </a>
</p>

<img src="docs/images/01-menu-desktop.png" alt="Tampilan Menu Utama Grafik Rupiah di Desktop" width="100%" />

</div>

---

## Tentang Game

**Grafik Rupiah** adalah game *score-attack* bergaya *Flappy Bird* yang dibangun murni dengan HTML5 Canvas, CSS, dan Vanilla JavaScript tanpa library eksternal, serta tersedia sebagai **Native Android APK** ringan berbasis **Tauri v2 (Rust Core + Android System WebView)** dengan paritas visual dan fungsional 100% terhadap versi web.

Seluruh aset visual, sprite, UI terminal, dan 26 efek suara `.wav` (termasuk 3 BGM loop) sudah tersedia lokal sehingga game dapat langsung dimainkan secara 100% offline baik di HP Android maupun di browser desktop.

---

## Galeri Gameplay (Desktop)

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/02-gameplay-normal.png" alt="Gameplay Pasar Normal" width="100%" />
      <br />
      <b>Pasar Normal</b><br />
      <sub>Jejak harga dinamis, partikel <code>+Rp</code>, dan garis <code>Rp18.000 THRESHOLD</code></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/03-phase-bull-run.png" alt="Fase Intervensi / Bull Run 2x" width="100%" />
      <br />
      <b>Intervensi / Bull Run (2x)</b><br />
      <sub>Atmosfer hijau, gravitasi ringan, celah lega, dan bonus poin ganda</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/04-phase-flash-crash.png" alt="Fase Flash Crash" width="100%" />
      <br />
      <b>Flash Crash</b><br />
      <sub>Atmosfer merah, kecepatan melonjak 1.24x, dan getaran layar halus</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/05-phase-regulatory.png" alt="Fase Regulatory Resistance" width="100%" />
      <br />
      <b>Regulatory Resistance</b><br />
      <sub>Celah candlestick menyempit namun osilasi sumbu dikunci stabil</sub>
    </td>
  </tr>
</table>

### Layar Liquidated & Rekor All-Time High (ATH)

<div align="center">
  <img src="docs/images/06-liquidated-desktop.png" alt="Layar Liquidated dan Rekor New ATH" width="88%" />
</div>

---

## Tampilan Adaptif HP (Portrait & Landscape)

Tata letak menyesuaikan otomatis untuk layar ponsel portrait, ponsel layar kecil (`320x568`), hingga ponsel landscape (berubah menjadi dashboard modal 2 kolom agar seluruh tombol tetap terlihat tanpa scroll).

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/07-mobile-portrait-menu.png" alt="Menu Utama di HP Portrait" width="260" />
      <br />
      <b>HP Portrait: Menu Utama</b><br />
      <sub>Petunjuk kontrol otomatis berganti ke mode layar sentuh</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/08-mobile-portrait-gameplay.png" alt="Gameplay di HP Portrait" width="260" />
      <br />
      <b>HP Portrait: Gameplay</b><br />
      <sub>Posisi koin adaptif, HUD ringkas <code>USD / IDR</code>, dan badge threshold kompak</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/09-mobile-landscape-menu.png" alt="Menu Utama di HP Landscape" width="100%" />
      <br />
      <b>HP Landscape: Menu 2 Kolom</b><br />
      <sub>Logo &amp; ATH di kiri, tombol aksi di kanan tanpa terpotong</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/10-mobile-landscape-liquidated.png" alt="Layar Liquidated di HP Landscape" width="100%" />
      <br />
      <b>HP Landscape: Liquidated 2 Kolom</b><br />
      <sub>Ringkasan skor &amp; sindiran satir sejajar dengan tombol Coba Lagi</sub>
    </td>
  </tr>
</table>

---

## Galeri Sprite & Elemen Visual

### State Koin Rupiah

| Idle | Pump (Naik) | Dive (Menukik) | Bull Run | Liquidated |
| :---: | :---: | :---: | :---: | :---: |
| <img src="assets/sprites/player/coin_rp_idle.png" alt="Koin Idle" width="76" /> | <img src="assets/sprites/player/coin_rp_pump.png" alt="Koin Pump" width="76" /> | <img src="assets/sprites/player/coin_rp_dive.png" alt="Koin Dive" width="76" /> | <img src="assets/sprites/player/coin_rp_bull.png" alt="Koin Bull Run" width="76" /> | <img src="assets/sprites/player/coin_rp_liquidated.png" alt="Koin Liquidated" width="76" /> |

### Varian Rintangan Candlestick

| Merah Standar | Bull Run (Hijau) | Flash Crash | Regulatory Resistance |
| :---: | :---: | :---: | :---: |
| <img src="assets/sprites/obstacles/candlestick_red_top.png" alt="Candlestick Merah" height="128" /> | <img src="assets/sprites/obstacles/candlestick_bull_green.png" alt="Candlestick Bull Run" height="128" /> | <img src="assets/sprites/obstacles/candlestick_flash_crash_top.png" alt="Candlestick Flash Crash" height="128" /> | <img src="assets/sprites/obstacles/candlestick_regulatory_top.png" alt="Candlestick Regulatory" height="128" /> |

### Banner Fase Pasar Dinamis

Setiap kelipatan **10 poin**, pasar memicu salah satu fase acak selama **6,5 detik**:

| Intervensi / Bull Run | Flash Crash | Regulatory Resistance |
| :---: | :---: | :---: |
| <img src="assets/ui/banner_bull_run.png" alt="Banner Bull Run" width="240" /> | <img src="assets/ui/banner_flash_crash.png" alt="Banner Flash Crash" width="240" /> | <img src="assets/ui/banner_regulatory_resistance.png" alt="Banner Regulatory Resistance" width="240" /> |
| Gravitasi ringan (`0.85x`), celah lebih lega (`+18`), dan **bonus poin 2x**. | Kecepatan melonjak (`1.24x`), getaran layar halus, dan BGM intens. | Celah candlestick menyempit (`-14`), namun osilasi sumbu dikunci stabil. |

---

## Fitur Utama

- **Fisika Presisi & 60 FPS:** Game loop `requestAnimationFrame` berbasis *delta time* (`dt`) dengan pre-bake cache 1:1 per resize dan batching garis *price trail*, sehingga tetap ringan di GPU terintegrasi maupun ponsel.
- **Volatilitas Pasar Dinamis:** Kecepatan gulir bertambah bertahap, celah candlestick menyempit dinamis, dan mulai skor `8` sebagian candlestick berosilasi naik-turun (*oscillating wicks*).
- **Hitbox Adil & Game Feel:** Kotak tabrakan sedikit lebih kecil dari visual sumbu (*forgiving hitbox*), dilengkapi deteksi *near-miss* (`TIPIS!`), partikel `+Rp`, *hit-stop* 80 ms, *screen shake*, dan jeda pengaman 400 ms sebelum restart.
- **Sistem Kurs & All-Time High (ATH):** Indikator kurs simulasi bergerak mengikuti performa terbang, anjlok saat terkena likuidasi, dan menyimpan rekor ATH secara lokal di `localStorage`.
- **26 Aset Audio Lokal:** Mendukung Web Audio API (via HTTP / Android WebView) dengan fallback otomatis `HTMLAudioElement` hemat memori (via `file://`).
- **Native Android APK (Tauri v2 + Rust):** Ukuran APK hanya `12,34 MB` (`arm64-v8a`), dukungan **16KB page size alignment** untuk Android 15+, Status Bar & Navigation Bar gelap senada tema (`#111827` / `#0B0F14`), dukungan *safe-area* notch/cutout, layar tetap menyala saat bermain, serta tombol Back pintar (`PLAYING` -> jeda, `PAUSED`/`LIQUIDATED` -> menu, double-tap Back untuk keluar).
- **Aksesibilitas Lengkap:** Mendukung *keyboard-only*, sentuhan, *reduced motion*, kontrol jeda ticker berita, dan narasi menu opsional (Web Speech API).

---

## Kontrol Permainan

| Aksi | Desktop (Keyboard / Mouse) | HP / Layar Sentuh |
| :--- | :--- | :--- |
| **Pompa Likuiditas (Naik)** | `Spasi`, `Panah Atas`, `W`, atau Klik Kiri | Ketuk layar di mana saja |
| **Jeda / Lanjutkan** | `P` atau `Esc` | Tombol **Jeda** di pojok kanan atas atau tombol **Back** Android |
| **Aktif / Matikan Audio** | `M` | Tombol **Audio** di pojok kanan atas |
| **Mulai Ulang (Saat Liquidated)** | `Spasi`, `Enter`, atau Klik **COBA LAGI** | Ketuk layar atau tombol **COBA LAGI** |
| **Kembali / Keluar (Android APK)** | - | Tombol **Back** (`PAUSED`/`LIQUIDATED` -> Menu, 2x Back di Menu -> Keluar) |

---

## Unduh & Instal Android APK

File APK rilis terbaru tersedia langsung di halaman **[GitHub Releases](https://github.com/JubanDewan/grafik_rupiah/releases/latest)**:

1. Unduh **`GrafikRupiah-v1.0.0-arm64-signed.apk`** (`12,34 MB`, `arm64-v8a`, Android 7.0+ / API 24, siap Android 15+).
2. Buka file APK lewat File Manager di HP Android, izinkan *Install unknown apps* jika diminta, lalu ketuk **Instal**.
3. Mainkan langsung secara 100% offline.

---

## Cara Menjalankan & Build dari Source

### 1. Versi Web: Langsung Buka di Browser (Tanpa Instalasi)
```bash
git clone https://github.com/JubanDewan/grafik_rupiah.git
cd grafik_rupiah
```
Klik dua kali file `index.html` untuk langsung bermain di browser modern (Chrome, Edge, Firefox, Safari).

### 2. Versi Web via Local HTTP Server (Direkomendasikan untuk Web Audio API)
```bash
# Menggunakan Python 3
python -m http.server 8080
```
```bash
# Atau menggunakan Node.js
npx serve .
```
Lalu buka `http://localhost:8080` di browser, atau aktifkan **GitHub Pages** dari branch `main` pada menu *Settings > Pages*.

### 3. Build Android APK / AAB (Tauri v2 + Rust)
Prasyarat: **Rust** (target `aarch64-linux-android`), **Node.js**, **JDK 21**, serta **Android SDK + NDK** (`JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME`).

```bash
# Pasang Tauri CLI v2
npm install

# Build Release APK khusus arm64 (paling ringan, 16KB page-aligned)
npm run android:build

# Atau build Android App Bundle (AAB) untuk Google Play
npm run android:build:aab
```

*(Opsional untuk penandatanganan rilis otomatis: letakkan file keystore dan `key.properties` di `src-tauri/gen/android/`. Keduanya sudah diabaikan di `.gitignore` agar rahasia signing tidak ter-push ke Git.)*

---

## Struktur Proyek

```text
grafik_rupiah/
├── index.html                 # Struktur semantik HUD, kanvas, modal, dan ticker
├── README.md                  # Dokumentasi & galeri visual GitHub
├── package.json               # Script build Tauri v2 & staging web
├── scripts/
│   └── stage-web.mjs          # Staging bersih aset runtime web ke dist-apk/
├── css/
│   └── styles.css             # Styling dark trading terminal & breakpoint adaptif
├── js/
│   ├── config.js              # Konfigurasi terpusat fisika, kesulitan, warna, dan teks satir
│   ├── storage.js             # Penyimpanan ATH & preferensi dengan fallback aman
│   ├── assets.js              # Loader aset visual & komposit logo Grafik Rupiah
│   ├── audio.js               # Adapter audio lokal + narator Web Speech API
│   ├── obstacles.js           # Generator candlestick & hitbox adil
│   ├── physics.js             # Fisika koin Rp, rotasi dinamis, dan price trail
│   ├── renderer.js            # Renderer Canvas 2D dengan pre-bake cache 1:1
│   ├── game.js                # State machine (MENU, READY, PLAYING, PAUSED, LIQUIDATED)
│   └── tauri-bridge.js        # Bridge non-invasif tombol Back Android (aktif hanya di APK)
├── src-tauri/
│   ├── Cargo.toml             # Konfigurasi Rust Core + profil release hemat ukuran
│   ├── build.rs               # Linker flags 16KB page size alignment (Android 15+)
│   ├── tauri.conf.json        # Konfigurasi Tauri v2, CSP offline, dan target Android
│   ├── capabilities/          # Izin least-privilege Tauri v2
│   ├── src/                   # Entry point Rust mobile & IPC commands (lib.rs, main.rs)
│   ├── icons/                 # Ikon multi-platform & adaptif Android
│   └── gen/android/           # Proyek Gradle Android, MainActivity.kt, tema gelap
├── docs/
│   └── images/                # 10 screenshot showcase Desktop, HP Portrait, dan HP Landscape
└── assets/
    ├── backgrounds/           # Latar atmosfer, grid paralaks, siluet candle, hazard, threshold
    ├── sprites/               # Sprite koin Rp (5 state) & rintangan candlestick
    ├── ui/                    # Ikon, tombol grafis, banner fase, badge, panel 9-slice
    ├── vfx/                   # Partikel +Rp, panah naik, pecahan crash, cincin efek
    ├── svg/                   # Ikon vektor pendukung
    └── sound/                 # audio-manager.js + 26 file .wav (SFX & BGM)
```

---

## Pengaturan Kesulitan (`js/config.js`)

| Parameter | Nilai Default | Fungsi |
| :--- | :---: | :--- |
| `CONFIG.physics.gravity` | `1380` | Percepatan jatuh (*tekanan inflasi*) |
| `CONFIG.physics.flapVelocity` | `-445` | Kekuatan dorongan naik saat *pump* |
| `CONFIG.market.baseScrollSpeed` | `196` | Kecepatan awal gulir pasar (px/detik) |
| `CONFIG.market.maxScrollSpeed` | `356` | Batas maksimum kecepatan gulir pasar |
| `CONFIG.market.baseGap` | `176` | Lebar celah awal antar candlestick |
| `CONFIG.market.minGap` | `126` | Batas celah tersempit pada skor tinggi |
| `CONFIG.market.oscillateStartScore` | `8` | Skor mulai munculnya candlestick bergerak |
| `CONFIG.events.triggerEvery` | `10` | Interval skor pemicu fase pasar dinamis |

---

<div align="center">

<sub>Proyek ini adalah game arcade satir ekonomi fiktif untuk hiburan dan tidak merujuk pada tokoh atau entitas nyata.</sub>

</div>
