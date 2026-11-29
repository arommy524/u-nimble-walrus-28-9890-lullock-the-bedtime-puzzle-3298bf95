/* Lullock drawing: a quiet night sky, a sleeping moon, and twelve petals
   finding their way home. Everything is drawn on one canvas, in soft
   low-contrast colours that stay readable as the room dims. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var C = LL.config;
  var U = LL.util;
  var W = LL.world;

  var D = LL.draw = {};

  var stars = [];
  (function () {
    var rand = U.mulberry32(20261129);
    var i;
    for (i = 0; i < 130; i++) {
      stars.push({
        x: rand() * C.width,
        y: rand() * C.height * 0.9,
        r: 0.6 + rand() * 1.5,
        tw: rand() * Math.PI * 2,
        sp: 0.2 + rand() * 0.5
      });
    }
  })();

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* A petal: a soft leaf shape pointing outward from the dial. */
  function drawPetal(ctx, angleDeg, fill, alpha, glow) {
    var a = U.deg2rad(angleDeg);
    ctx.save();
    ctx.translate(C.dialX + Math.cos(a) * C.dialRadius, C.dialY + Math.sin(a) * C.dialRadius);
    ctx.rotate(a + Math.PI / 2);
    if (glow > 0) {
      ctx.shadowColor = 'rgba(255, 233, 168, 0.9)';
      ctx.shadowBlur = 18 * glow;
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, -C.petalLength / 2);
    ctx.bezierCurveTo(C.petalWidth / 2, -C.petalLength / 4, C.petalWidth / 2, C.petalLength / 4, 0, C.petalLength / 2);
    ctx.bezierCurveTo(-C.petalWidth / 2, C.petalLength / 4, -C.petalWidth / 2, -C.petalLength / 4, 0, -C.petalLength / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = alpha * 0.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -C.petalLength / 2 + 6);
    ctx.lineTo(0, C.petalLength / 2 - 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawSlot(ctx, angleDeg, dim) {
    var a = U.deg2rad(angleDeg);
    var x = C.dialX + Math.cos(a) * C.dialRadius;
    var y = C.dialY + Math.sin(a) * C.dialRadius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.globalAlpha = 0.28 - 0.12 * dim;
    ctx.strokeStyle = '#8d93b8';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(0, -C.petalLength / 2);
    ctx.bezierCurveTo(C.petalWidth / 2, -C.petalLength / 4, C.petalWidth / 2, C.petalLength / 4, 0, C.petalLength / 2);
    ctx.bezierCurveTo(-C.petalWidth / 2, C.petalLength / 4, -C.petalWidth / 2, -C.petalLength / 4, 0, -C.petalLength / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawMoon(ctx, dim, t) {
    var breathe = 1 + Math.sin(t * 0.5) * 0.015;
    ctx.save();
    ctx.translate(C.dialX, C.dialY);
    ctx.scale(breathe, breathe);
    var g = ctx.createRadialGradient(0, 0, C.moonRadius * 0.2, 0, 0, C.moonRadius * 2.1);
    g.addColorStop(0, 'rgba(244, 234, 213, ' + (0.30 - 0.14 * dim) + ')');
    g.addColorStop(1, 'rgba(244, 234, 213, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, C.moonRadius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.moon;
    ctx.globalAlpha = 0.96 - 0.25 * dim;
    ctx.beginPath();
    ctx.arc(0, 0, C.moonRadius, 0, Math.PI * 2);
    ctx.fill();
    /* The moon is asleep: two closed eyes and a small smile. */
    ctx.globalAlpha = 0.85 - 0.2 * dim;
    ctx.strokeStyle = '#5a5470';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-22, -8, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(22, -8, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 16, 14, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  }

  function drawSky(ctx, dim, t) {
    var g = ctx.createLinearGradient(0, 0, 0, C.height);
    g.addColorStop(0, C.skyTop);
    g.addColorStop(1, C.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, C.width, C.height);
    var i, s, tw;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      tw = 0.45 + 0.55 * Math.sin(t * s.sp + s.tw);
      ctx.globalAlpha = tw * (1 - C.starFade * dim) * 0.8;
      ctx.fillStyle = '#dfe4ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawDialRing(ctx, dim) {
    ctx.save();
    ctx.globalAlpha = 0.35 - 0.12 * dim;
    ctx.strokeStyle = '#7d82a8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(C.dialX, C.dialY, C.dialRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.16 - 0.05 * dim;
    ctx.beginPath();
    ctx.arc(C.dialX, C.dialY, C.dialRadius + 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawHint(ctx, dim) {
    var alpha = (0.75 - 0.25 * dim) * (W.hasTurned ? 0.55 : 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = C.text;
    ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    var msg = W.phase === 'playing'
      ? (W.hasTurned ? 'slowly… let each petal find its place' : 'drag the dial — slowly — or use the arrow keys')
      : '';
    if (msg) ctx.fillText(msg, C.width / 2, C.height - 34);
    ctx.restore();
  }

  function drawTitle(ctx) {
    if (W.introAlpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = W.introAlpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = C.moon;
    ctx.font = '64px Georgia, "Times New Roman", serif';
    ctx.fillText('Lullock', C.width / 2, 108);
    ctx.fillStyle = C.text;
    ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
    ctx.fillText('a slow puzzle for switching off', C.width / 2, 144);
    ctx.restore();
  }

  function drawDimVeil(ctx, dim) {
    var a = C.dimStart + (C.dimEnd - C.dimStart) * dim;
    ctx.fillStyle = 'rgba(4, 5, 18, ' + a.toFixed(3) + ')';
    ctx.fillRect(0, 0, C.width, C.height);
  }

  D.render = function (ctx, t) {
    var dim = W.dim;
    drawSky(ctx, dim, t);
    drawDialRing(ctx, dim);
    var i, p;
    for (i = 0; i < W.petals.length; i++) {
      p = W.petals[i];
      if (!p.locked) drawSlot(ctx, p.home, dim);
    }
    for (i = 0; i < W.petals.length; i++) {
      p = W.petals[i];
      var fill = C.petalPastels[p.index % C.petalPastels.length];
      var alpha = p.locked ? 0.95 - 0.15 * dim : 0.82 - 0.25 * dim;
      drawPetal(ctx, W.petalAngle(p), fill, alpha, p.glow);
    }
    drawMoon(ctx, dim, t);
    drawTitle(ctx);
    drawHint(ctx, dim);
    drawDimVeil(ctx, dim);
    if (W.phase !== 'playing') {
      LL.breath.render(ctx, t);
    }
  };
})();
