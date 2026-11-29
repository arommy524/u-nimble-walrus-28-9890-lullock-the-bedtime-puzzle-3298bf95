/* Lullock input: drag the dial, or nudge it with the arrow keys.
   The turn is always slow — a fast drag only banks a gentle delta that the
   dial works through at its own pace. No clicking, no tapping targets. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var C = LL.config;

  var I = LL.input = {
    dragging: false,
    lastX: 0,
    lastY: 0,
    pendingDelta: 0,
    keyLeft: false,
    keyRight: false
  };

  function angleOf(x, y) {
    var dx = x - C.dialX;
    var dy = y - C.dialY;
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }

  function canvasPos(e) {
    var rect = LL.game.canvas.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (C.width / rect.width);
    var y = (e.clientY - rect.top) * (C.height / rect.height);
    return { x: x, y: y };
  }

  function onDown(e) {
    LL.audio.unlock();
    if (LL.world.phase === 'goodnight') {
      LL.game.restart();
      return;
    }
    var p = canvasPos(e);
    I.dragging = true;
    I.lastX = p.x;
    I.lastY = p.y;
    LL.game.canvas.classList.add('dragging');
    e.preventDefault();
  }

  function onMove(e) {
    if (!I.dragging) return;
    var p = canvasPos(e);
    var a0 = angleOf(I.lastX, I.lastY);
    var a1 = angleOf(p.x, p.y);
    var d = a1 - a0;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    /* Dragging around the dial turns it; dragging across the middle is
       ignored, so a stray swipe never spins the room. */
    var r = Math.hypot(p.x - C.dialX, p.y - C.dialY);
    if (r > C.moonRadius + 30) {
      I.pendingDelta += d;
    }
    I.lastX = p.x;
    I.lastY = p.y;
    e.preventDefault();
  }

  function onUp() {
    I.dragging = false;
    LL.game.canvas.classList.remove('dragging');
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') {
      I.keyLeft = true;
      LL.audio.unlock();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' || e.key === 'd') {
      I.keyRight = true;
      LL.audio.unlock();
      e.preventDefault();
    } else if (e.key === ' ' || e.key === 'Enter') {
      LL.audio.unlock();
      if (LL.world.phase === 'goodnight') LL.game.restart();
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a') I.keyLeft = false;
    if (e.key === 'ArrowRight' || e.key === 'd') I.keyRight = false;
  }

  /* Called once per frame: feed the banked turn into the world. */
  I.update = function (dt) {
    if (I.keyLeft) I.pendingDelta -= C.keyTurnDegPerSec * dt;
    if (I.keyRight) I.pendingDelta += C.keyTurnDegPerSec * dt;
    if (I.pendingDelta !== 0) {
      LL.world.turnBy(I.pendingDelta, dt);
      I.pendingDelta = 0;
    }
  };

  I.attach = function () {
    var cv = LL.game.canvas;
    cv.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  };
})();
