/* One download per clip file: when two videos on a page use the same file (a hero and a showcase, or a hero and a pinned frame),
   fetch it once and hand both the same blob URL. */
(function () {
  var cache = {};
  window.vshare = function (v, url) {
    var abs = new URL(url, location.href).href, n = 0;
    document.querySelectorAll('video').forEach(function (o) {
      [o.dataset.src, o.dataset.srcSm].forEach(function (u) { if (u && new URL(u, location.href).href === abs) n++; });
    });
    if (n < 2 || !window.fetch || !window.URL || !URL.createObjectURL) { v.src = url; return; }
    if (!cache[abs]) cache[abs] = fetch(abs).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return URL.createObjectURL(b); });
    cache[abs].then(function (u) { if (v.getAttribute('src') !== u) v.src = u; }, function () { v.src = url; });
  };
})();
