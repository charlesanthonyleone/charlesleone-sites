/*!
 * Preview watermark kit — Charles Leone
 * Drop into any client mock-up:
 *   <script src="watermark.js" data-label="PREVIEW — Charles Leone" data-badge="Mock-up by Charles Leone · Not for publication"></script>
 * Remove the script tag when the client buys the site.
 * Deterrents only: nothing in a browser can make a page truly uncopyable.
 */
(function () {
  var me = document.currentScript || {};
  var ds = me.dataset || {};
  var LABEL = ds.label || 'PREVIEW — Charles Leone';
  var BADGE = ds.badge || 'Mock-up by Charles Leone · Not for publication';
  var OPACITY = parseFloat(ds.opacity || '0.13');
  var COLOR = ds.color || '#888';

  function svgTile() {
    var esc = LABEL.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260">' +
      '<text x="210" y="130" text-anchor="middle" dominant-baseline="middle" transform="rotate(-28 210 130)" ' +
      'font-family="Georgia,serif" font-size="26" letter-spacing="3" fill="' + COLOR + '" fill-opacity="' + OPACITY + '">' + esc + '</text></svg>';
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s) + '")';
  }

  var css = '' +
    '.cl-wm{position:fixed;inset:0;z-index:2147483646;pointer-events:none;background-image:' + svgTile() + ';background-repeat:repeat;mix-blend-mode:difference;animation:cl-drift 90s linear infinite}' +
    '@keyframes cl-drift{to{background-position:420px 260px}}@media (prefers-reduced-motion:reduce){.cl-wm{animation:none}}' +
    '.cl-wm-badge{position:fixed;right:14px;bottom:14px;z-index:2147483647;pointer-events:none;font:600 12px/1.3 system-ui,sans-serif;letter-spacing:.06em;' +
      'color:#fff;background:rgba(10,10,10,.82);padding:9px 13px;border-left:3px solid #d8b26a;text-transform:uppercase;max-width:70vw}' +
    'html.cl-protect, html.cl-protect *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important}' +
    'html.cl-protect img{-webkit-user-drag:none;user-drag:none;pointer-events:none}' +
    'html.cl-protect input, html.cl-protect textarea{-webkit-user-select:text!important;user-select:text!important}' +
    '@media print{body>*:not(.cl-wm-print){display:none!important}.cl-wm-print{display:block!important;font:24px Georgia,serif;padding:40px}}' +
    '.cl-wm-print{display:none}';

  function add() {
    if (!document.getElementById('cl-wm-style')) {
      var st = document.createElement('style'); st.id = 'cl-wm-style'; st.textContent = css; document.head.appendChild(st);
    }
    if (!document.querySelector('.cl-wm')) { var w = document.createElement('div'); w.className = 'cl-wm'; w.setAttribute('aria-hidden', 'true'); document.body.appendChild(w); }
    if (!document.querySelector('.cl-wm-badge')) { var b = document.createElement('div'); b.className = 'cl-wm-badge'; b.textContent = BADGE; document.body.appendChild(b); }
    if (!document.querySelector('.cl-wm-print')) { var p = document.createElement('div'); p.className = 'cl-wm-print'; p.textContent = BADGE + '. This preview cannot be printed.'; document.body.appendChild(p); }
    document.documentElement.classList.add('cl-protect');
  }

  function block(e) { e.preventDefault(); return false; }

  function init() {
    add();
    document.addEventListener('contextmenu', block);
    document.addEventListener('dragstart', block);
    document.addEventListener('copy', function (e) { if (e.clipboardData) { e.clipboardData.setData('text/plain', BADGE); e.preventDefault(); } });
    document.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if ((mod && ['s', 'u', 'p', 'c', 'a'].indexOf(k) > -1 && !(e.target.closest && e.target.closest('input,textarea'))) ||
          (mod && e.shiftKey && ['i', 'j', 'c'].indexOf(k) > -1) || k === 'f12') block(e);
    });
    // put the marks back if someone deletes them in dev tools
    new MutationObserver(function () {
      if (!document.querySelector('.cl-wm') || !document.querySelector('.cl-wm-badge') || !document.getElementById('cl-wm-style')) add();
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
