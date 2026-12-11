# Delivery Address Printer

An offline-first, mobile-first Progressive Web App (PWA) for small food-delivery restaurants operating inside large housing villages. Store customer addresses once in IndexedDB, search instantaneously without spaces, and print large, high-contrast Thai delivery slips via a Bluetooth Low Energy (BLE) thermal printer.

## Features

- **100% Free & Offline-First**: Runs entirely on the user's device using IndexedDB (`idb`) and a Workbox service worker (`vite-plugin-pwa`).
- **Thai Thermal Printing via Raster Bitmaps**: Renders slips on an HTML5 `<canvas>` (`384px` for 58mm or `576px` for 80mm) using `Noto Sans Thai` and `Intl.Segmenter` word wrapping, thresholds to 1-bit monochrome, and sends ESC/POS `GS v 0` raster commands in chunked BLE writes—avoiding broken Thai printer code pages.
- **Fast Search**: Instant space-insensitive partial matching across customer name, address, phone number, and notes—built to handle thousands of records smoothly.
- **Backup & Restore**: Export/share JSON or UTF-8 BOM CSV (Excel-ready) via the Web Share API or download, plus validated Merge/Replace restore.
- **Graceful Fallback**: When Web Bluetooth is unavailable (e.g., iOS Safari) or disconnected, offers system print (`window.print()`) and PNG image share/save.

## Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in Chrome or Edge.

## Building for Production

```bash
npm run build
npm run preview
```

## Installing on Android as a PWA

1. Serve the production build over HTTPS (or localhost during testing).
2. Open the app in **Google Chrome on Android**.
3. Tap the **ติดตั้งแอป (Install App)** button in the app header or Settings (or open Chrome's menu `⋮` → **Add to Home screen / Install app**).
4. Once installed, the app launches standalone and works offline after the first load.

## Connecting a BLE Thermal Printer

1. Turn on your Bluetooth thermal printer (BLE-capable models such as Xprinter, PeriPage, HPRT, Gprinter, etc.) and enable Bluetooth + Location permissions on Android if prompted.
2. In the app, tap **เชื่อมต่อ (Connect)** in the top bar or go to **ตั้งค่า (Settings)** → **เลือก / เชื่อมต่อเครื่องพิมพ์บลูทูธ**.
3. Choose your printer from the browser's Bluetooth chooser.
4. Tap **ทดสอบพิมพ์ (Test Print)** to verify paper width (`58mm` or `80mm`) and font scale.

> **Note:** Web Bluetooth requires Chrome/Edge/Opera on Android, Windows, macOS, or ChromeOS over HTTPS. On iPhone/iPad (Safari), use the built-in **แชร์ / บันทึกเป็นรูปภาพ (PNG)** or **พิมพ์ผ่านระบบ / PDF** fallback.
