/* Lullock game loop: one slow session, from the first turn to good night.
   Also exposes a small read-only view of the session for playtests. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var C = LL.config;
  var U = LL.util;

  var G = LL.game = {
    canvas: null,
    ctx: null,
    lastT: 0,
    running: false
  };

  G.restart = function () {
    var seed = (Date.now() % 2147483647) || 1;
    LL.world.newNight(seed);
    LL.breath.active = false;
    LL.breath.elapsed = 0;
    LL.breath.breathsDone = 0;
    LL.breath.fade = 0;
    LL.world.phase = 'playing';
  };

  function frame(t) {
    if (!G.running) return;
    var dt = Math.min(0.05, (t - G.lastT) / 1000 || 0.016);
    G.lastT = t;
    LL.input.update(dt);
    LL.world.update(dt);
    if (LL.world.phase !== 'playing') LL.breath.update(dt);
    LL.draw.render(G.ctx, t / 1000);
    requestAnimationFrame(frame);
  }

  G.start = function () {
    G.canvas = document.getElementById('game');
    G.ctx = G.canvas.getContext('2d');
    if (!G.ctx) {
      document.getElementById('fallback').style.display = 'block';
      return;
    }
    var seedParam = U.query('seed');
    var seed = seedParam == null ? 1 : (parseInt(seedParam, 10) || 1);
    LL.world.newNight(seed);
    LL.input.attach();
    G.running = true;
    G.lastT = performance.now();
    requestAnimationFrame(frame);
    LL.shot.stage();
  };

  /* Read-only session view for playtests and screenshots. */
  window.__lullock = {
    state: function () {
      var W = LL.world;
      return {
        phase: W.phase,
        locked: W.lockedCount,
        total: C.petalCount,
        dim: Math.round(W.dim * 1000) / 1000,
        ringAngle: Math.round(W.ringAngle * 10) / 10,
        breaths: LL.breath.breathsDone,
        seed: W.seed
      };
    },
    /* Turn the dial exactly as a drag would, for playtests. */
    turn: function (deg) {
      LL.world.turnBy(deg, 1 / 60);
      return window.__lullock.state();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', G.start);
  } else {
    G.start();
  }
})();
