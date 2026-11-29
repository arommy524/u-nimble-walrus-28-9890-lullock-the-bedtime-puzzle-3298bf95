/* Lullock world: the puzzle itself. Twelve petals drift around a sleeping
   moon. The player turns the dial slowly; each petal settles into its slot
   as it passes home, and the room dims and quiets a little more with each
   one. No score, no timer, no fail state — only the slow turn. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var C = LL.config;
  var U = LL.util;

  var W = LL.world = {
    phase: 'playing', /* playing | breathing | goodnight */
    ringAngle: 0,     /* degrees the player has turned the dial */
    ringVelocity: 0,  /* degrees per second, eased toward rest */
    petals: [],
    lockedCount: 0,
    dim: 0,           /* smoothed 0..1, follows lockedCount */
    dimTarget: 0,
    introAlpha: 1,    /* title overlay, fades after the first turn */
    hasTurned: false,
    seed: 1,
    time: 0
  };

  /* Deal one night: each petal drifts off home by its own amount, all on
     one side, so a single slow turn settles the whole dial. */
  W.newNight = function (seed) {
    var rand = U.mulberry32(seed == null ? (Date.now() % 2147483647) : seed);
    W.seed = seed == null ? 0 : seed;
    var steps = [];
    var i;
    for (i = 0; i < C.petalCount; i++) {
      steps.push(C.driftMinDeg + (C.driftMaxDeg - C.driftMinDeg) * (i / (C.petalCount - 1)));
    }
    U.shuffle(steps, rand);
    W.petals = [];
    for (i = 0; i < C.petalCount; i++) {
      var jitter = (rand() - 0.5) * 10;
      W.petals.push({
        index: i,
        home: i * (360 / C.petalCount),
        drift: steps[i] + jitter,
        locked: false,
        glow: 0,
        chimeNote: i
      });
    }
    W.ringAngle = 0;
    W.ringVelocity = 0;
    W.lockedCount = 0;
    W.dim = 0;
    W.dimTarget = 0;
    W.phase = 'playing';
    W.introAlpha = 1;
    W.hasTurned = false;
  };

  /* A petal's angle on the dial right now. Locked petals sit at home. */
  W.petalAngle = function (p) {
    if (p.locked) return p.home;
    return p.home + p.drift + W.ringAngle;
  };

  /* Turn the dial by delta degrees, capped so the turn stays slow. */
  W.turnBy = function (deltaDeg, dt) {
    if (W.phase !== 'playing') return;
    var cap = C.maxTurnDegPerSec * Math.max(dt, 1 / 240);
    var d = U.clamp(deltaDeg, -cap, cap);
    if (d !== 0) {
      W.hasTurned = true;
      W.introAlpha = Math.max(0, W.introAlpha - Math.abs(d) / 40);
    }
    W.ringAngle += d;
    W.checkLocks();
  };

  /* Ease the dial's momentum after a drag, then let it rest. */
  W.applyVelocity = function (dt) {
    if (W.phase !== 'playing') return;
    if (Math.abs(W.ringVelocity) < 0.01) {
      W.ringVelocity = 0;
      return;
    }
    W.turnBy(W.ringVelocity * dt, dt);
    W.ringVelocity *= Math.pow(0.12, dt);
    if (Math.abs(W.ringVelocity) < 0.2) W.ringVelocity = 0;
  };

  /* A petal settles the moment it passes within tolerance of its slot. */
  W.checkLocks = function () {
    var i, p, diff;
    for (i = 0; i < W.petals.length; i++) {
      p = W.petals[i];
      if (p.locked) continue;
      diff = U.angleDiffDeg(W.petalAngle(p), p.home);
      if (Math.abs(diff) <= C.lockToleranceDeg) {
        p.locked = true;
        p.glow = 1;
        W.lockedCount++;
        W.dimTarget = W.lockedCount / C.petalCount;
        LL.audio.chime(p.chimeNote);
        if (W.lockedCount >= C.petalCount) {
          LL.breath.begin();
        }
      }
    }
  };

  W.update = function (dt) {
    W.time += dt;
    W.applyVelocity(dt);
    W.dim += (W.dimTarget - W.dim) * Math.min(1, dt * 1.2);
    LL.audio.setDim(W.dim);
    var i, p;
    for (i = 0; i < W.petals.length; i++) {
      p = W.petals[i];
      if (p.glow > 0) p.glow = Math.max(0, p.glow - dt * 0.35);
    }
  };

  W.newNight(1);
})();
