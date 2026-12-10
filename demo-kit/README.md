# Demo kit: preview watermark

Use this on every free client mock-up. Remove it when the client buys the site.

## Use

Copy `watermark.js` into the mock-up's folder and add one line before `</body>`:

```html
<script src="watermark.js"
        data-label="PREVIEW — Charles Leone"
        data-badge="Mock-up by Charles Leone · Not for publication"></script>
```

Optional attributes: `data-opacity` (default `0.13`) and `data-color` (default `#888`).

## What it does

- Repeating diagonal "PREVIEW — Charles Leone" mark over the whole page (it doesn't block clicks or scrolling).
- Corner badge: "Mock-up by Charles Leone · Not for publication".
- Blocks right-click, image dragging, text selection, and Ctrl/Cmd + S, U, P, C, A, plus the common dev-tools shortcuts.
- Copying puts the badge text on the clipboard instead of the page text.
- Printing shows only a "cannot be printed" notice.
- Puts the marks back if someone deletes them in dev tools.

## Limits (be honest with clients)

These only deter casual copying. Anyone technical can still get around them, for example by turning off JavaScript or taking a screenshot. Never send a client the finished files until they've paid. Host the mock-up yourself and send a link.

`example.html` shows it on a sample bakery mock-up (a made-up business, labeled as such).
