/* Lullock shot staging: ?shot=start|mid|dim|breathe sets the session to a
   fixed moment, so each screenshot shows the session as it goes — the
   brighter opening, the dimming middle, and the closing breathing cue.
   Sets window.__shotReady once the scene has settled. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var U = LL.util;
  var W = LL.world;

  var S = LL.shot = {};

  /* Lock a chosen number of petals by turning the dial through their slots. */
  function lockCount(n) {
    var target = n;
    var guard = 0;
    while (W.lockedCount < target && guard < 4000) {
      W.turnBy(0.5, 1 / 60);
      guard++;
    }
  }

  S.stage = function () {
    var shot = U.query('shot');
    if (!shot) {
      window.__shotReady = true;
      return;
    }
    var settleMs = 350;
    if (shot === 'start') {
      W.introAlpha = 1;
    } else if (shot === 'mid') {
      W.introAlpha = 0;
      W.hasTurned = true;
      lockCount(5);
      W.dim = W.dimTarget;
    } else if (shot === 'dim') {
      W.introAlpha = 0;
      W.hasTurned = true;
      lockCount(11);
      W.dim = W.dimTarget;
      settleMs = 600;
    } else if (shot === 'breathe') {
      W.introAlpha = 0;
      W.hasTurned = true;
      lockCount(12);
      W.dim = W.dimTarget;
      /* Settle halfway into the first slow breath. */
      LL.breath.elapsed = 2.0;
      LL.breath.fade = 1;
      settleMs = 600;
    }
    setTimeout(function () {
      window.__shotReady = true;
    }, settleMs);
  };
})();
