/* Lullock breathing cue: after the last petal settles, the dial rests and
   a soft circle breathes in and out — four seconds in, six seconds out,
   three breaths — then the night says good night. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var C = LL.config;
  var U = LL.util;
  var W = LL.world;

  var B = LL.breath = {
    active: false,
    elapsed: 0,      /* seconds since the cue began */
    breathsDone: 0,
    fade: 0          /* 0..1, the cue fading in over the dial */
  };

  var CYCLE = C.breathInSec + C.breathOutSec;

  B.begin = function () {
    W.phase = 'breathing';
    B.active = true;
    B.elapsed = 0;
    B.breathsDone = 0;
    B.fade = 0;
  };

  /* 0..1 swell of the circle within the current breath, and its phase. */
  B.state = function () {
    var inCycle = B.elapsed % CYCLE;
    if (inCycle < C.breathInSec) {
      return { phase: 'in', t: inCycle / C.breathInSec };
    }
    return { phase: 'out', t: (inCycle - C.breathInSec) / C.breathOutSec };
  };

  B.update = function (dt) {
    if (!B.active) return;
    B.elapsed += dt;
    B.fade = Math.min(1, B.fade + dt * 0.5);
    var done = Math.floor(B.elapsed / CYCLE);
    if (done !== B.breathsDone) {
      B.breathsDone = done;
      if (B.breathsDone >= C.breathCount) {
        B.active = false;
        W.phase = 'goodnight';
      }
    }
    var s = B.state();
    var swell = s.phase === 'in' ? U.smooth(s.t) : 1 - U.smooth(s.t);
    LL.audio.setBreath(swell);
  };

  B.render = function (ctx, t) {
    if (W.phase !== 'breathing' && W.phase !== 'goodnight') return;
    var cx = C.width / 2;
    var cy = C.height / 2 - 10;
    ctx.save();
    if (W.phase === 'goodnight') {
      /* The dial is asleep: a small moon, a soft line, nothing more. */
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = C.moon;
      ctx.beginPath();
      ctx.arc(cx, cy - 40, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5a5470';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx - 11, cy - 46, 5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 11, cy - 46, 5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = C.text;
      ctx.font = 'italic 30px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.fillText('good night', cx, cy + 56);
      ctx.fillStyle = C.textDim;
      ctx.font = 'italic 19px Georgia, "Times New Roman", serif';
      ctx.fillText('the dial is asleep — click to begin another quiet night', cx, cy + 92);
      ctx.restore();
      return;
    }
    var s = B.state();
    var swell = s.phase === 'in' ? U.smooth(s.t) : 1 - U.smooth(s.t);
    var r = C.breathCircleMin + (C.breathCircleMax - C.breathCircleMin) * swell;
    /* Let the dial rest behind a veil, so the breath is the only thing to watch. */
    ctx.globalAlpha = 0.55 * B.fade;
    ctx.fillStyle = '#040512';
    ctx.fillRect(0, 0, C.width, C.height);
    ctx.globalAlpha = 0.9 * B.fade;
    var g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.15);
    g.addColorStop(0, 'rgba(244, 234, 213, 0.20)');
    g.addColorStop(0.7, 'rgba(184, 196, 232, 0.10)');
    g.addColorStop(1, 'rgba(184, 196, 232, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(207, 211, 238, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = C.text;
    ctx.font = 'italic 30px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.phase === 'in' ? 'breathe in…' : 'breathe out…', cx, cy + 10);
    /* Three soft dots mark the breaths, the cue's only count. */
    var i, dotX;
    for (i = 0; i < C.breathCount; i++) {
      dotX = cx + (i - 1) * 30;
      ctx.beginPath();
      ctx.arc(dotX, cy + 84, 5, 0, Math.PI * 2);
      if (i < B.breathsDone) {
        ctx.fillStyle = 'rgba(244, 234, 213, 0.9)';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(207, 211, 238, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.restore();
  };
})();
