/* Lullock utilities: small pure helpers shared by the rest of the game. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var U = LL.util = {};

  U.clamp = function (v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  };

  U.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  /* Ease in and out, for fades that never jump. */
  U.smooth = function (t) {
    t = U.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };

  U.deg2rad = function (d) {
    return d * Math.PI / 180;
  };

  U.rad2deg = function (r) {
    return r * 180 / Math.PI;
  };

  /* Wrap an angle to (-180, 180]. */
  U.wrapDeg = function (d) {
    d = d % 360;
    if (d <= -180) d += 360;
    if (d > 180) d -= 360;
    return d;
  };

  U.angleDiffDeg = function (a, b) {
    return U.wrapDeg(a - b);
  };

  /* Deterministic random stream, so a seed always deals the same night. */
  U.mulberry32 = function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  U.shuffle = function (arr, rand) {
    var i, j, tmp;
    for (i = arr.length - 1; i > 0; i--) {
      j = Math.floor(rand() * (i + 1));
      tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  };

  /* Read a query value, e.g. ?shot=mid&seed=7. */
  U.query = function (name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(window.location.search || '');
    return m ? decodeURIComponent(m[1]) : null;
  };
})();
