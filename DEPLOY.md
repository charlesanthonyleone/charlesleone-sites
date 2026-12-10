# Deploy notes

Plain static site, no build step. Page links are relative, so the site works at a domain root or a subpath.
The generator is `build.py`, one folder up on the build box.

## Current: GitHub Pages
- Repo: `charlesanthonyleone/charlesleone-sites` (public), branch `main`, folder `/`.
- Live: https://charlesanthonyleone.github.io/charlesleone-sites/
- To update: rebuild with `python3 build.py`, commit inside `site/`, `git push origin main`. Pages redeploys in about a minute.
- `404.html` is picked up automatically by GitHub Pages.

## Later: Cloudflare Pages (once Charles signs in)
- Connect the same GitHub repo in Cloudflare Pages: framework preset "None", build command empty, output directory `/`.
- Then set `SITE_URL` in `build.py` to the Cloudflare URL (or custom domain) and rebuild. `SITE_URL` feeds the absolute `og:image`, the structured data, and the 404 page's own links.
- If the Cloudflare site is served from a domain root, the 404 links become `/...`, which is correct there.

## Contact email switch (one line)
`js/config.js`:
```js
window.SITE_CONFIG = { email: '' };
```
- Empty (`''`): the /start form keeps all its fields, and on submit it shows an inline "Inquiries open shortly" note. No email opens.
- With an email (`{ email: 'name@example.com' }`): submitting opens the visitor's email app with the request filled in, as before.
- Set it in `build.py` (the `js/config.js` line near the bottom), not only in the file, because `python3 build.py` rewrites `js/config.js`.

Prices on /pricing and the home page come from Charles's final price list (Dec 9, 2026).

`demo-kit/` holds the watermark script for client mock-ups. See `demo-kit/README.md`.
