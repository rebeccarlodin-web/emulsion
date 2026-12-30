# Emulsion

A photo editor that keeps your photos on your own device. No account. Two versions, built from the same code:

| Version | Where | How to use it |
| --- | --- | --- |
| Laptop | [`laptop/Emulsion.html`](laptop/Emulsion.html), one file | Open that link, press the download button (Download raw file), then open the saved file in Chrome or Edge. Nothing to install. |
| Android | <https://rebeccarlodin-web.github.io/emulsion/> | Open the address in Chrome on the phone and choose Install app from the menu. |

The two libraries are separate. Photos and edits do not sync between devices.

## Put the Android version online

1. In this repository, open Settings, then Pages.
2. Under Build and deployment, choose Deploy from a branch, then `main` and `/docs`. Save.
3. After a minute or two the address appears there. Open it in Chrome on the phone.
4. Install it, then choose Save for offline use (61 MB). After that it needs no connection.

## What it does

- Opens RAW, JPEG, PNG, HEIC, TIFF, WebP and AVIF, one photo or many
- Filters including HDR, Drama and a one-button Enhance, plus saved looks for bulk use
- Separate adjustments for sky, subject and background
- Removes people and objects, and removes backgrounds
- Levelling, cropping, text, pens and shapes
- Albums suggested from place and date
- Makes videos with music, posters and memes
- Repaints a photo stroke by stroke in the manner of 24 artists, or of your own style images

## Build it

You need Python 3 and nothing else:

    python3 build.py

This writes the laptop file to `laptop/Emulsion.html` (about 82 MB) and refreshes the Android app in `docs/`.

## What is where

| Path | Contents |
| --- | --- |
| `src/` | The app's own code, shared by both versions |
| `src/cv.worker.js` | People removal, outlines, the painter and other vision code |
| `src/app.js`, `src/sw.js` | Installing, offline use, sharing and the back button |
| `laptop/` | The built laptop version, one file |
| `docs/` | The built Android app. `docs/assets/` holds the compressed libraries and models used by both versions |
| `vendor/` | Fonts and the list of parts |
| `build.py` | Builds both versions |

## Known limits

- Nikon High Efficiency NEF files open as the full-size JPEG stored inside them, not as RAW.
- The Android version has only been tested in a simulated phone.
- The trending memes list is the only feature that uses the internet, and only when you press the button. It contacts Wikipedia and sends no photos.

## Licences

Third-party parts keep their own licences. See `THIRD_PARTY.md`.
