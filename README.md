# CorruptAFile

A tiny Electron app. Drop a PDF, get a corrupted copy. Original file is never touched — a new `*_corrupted.pdf` is written next to it.

## Run locally

```bash
npm install
npm start
```

## Build installers

```bash
# macOS (.dmg, universal x64 + arm64)
npm run build:mac

# Windows (NSIS installer, x64) — run on Windows, or with wine on macOS
npm run build:win

# Both for the current host
npm run build
```

Output goes to `dist/`.

## Severity

- **Light** — ~0.5% of bytes randomized. Usually still opens with warnings.
- **Medium** — ~3% of bytes randomized. Most viewers refuse.
- **Heavy** — ~12% randomized + a zeroed-out span. Definitely broken.

The first 8 bytes (the `%PDF-x.y` magic) are preserved so the file still looks like a PDF to the OS.
