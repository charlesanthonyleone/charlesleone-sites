# Deploy notes (not published yet)

Plain static site, no build step. Every link is relative, so it works on any static host or subpath.

Cloudflare Pages: create a project from this folder (or a repo containing it), framework preset "None", build command empty, output directory `/` (this folder). `404.html` is picked up automatically.

Before going live:
1. `js/config.js`: set the real business email (it's currently `[CONTACT EMAIL]`).
2. `build.py` (one folder up, on the box): set `SITE_URL` to the real domain, then run `python3 build.py`. That fixes the absolute `og:image` URL and the structured data.
3. Prices on /pricing and the home page come from Charles's final price list (Dec 9, 2026).

`demo-kit/` holds the watermark script for client mock-ups. See `demo-kit/README.md`.
