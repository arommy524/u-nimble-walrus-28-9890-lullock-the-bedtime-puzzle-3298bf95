/* Lullock sound: everything is synthesised in the browser, no audio files.
   A soft pad hums underneath, a bell chimes when a petal settles, and the
   whole room quiets as the session dims. Sound only starts after the
   player's first gesture, as browsers require. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});
  var C = LL.config;
  var A = LL.audio = {
    ctx: null,
    master: null,
    padGain: null,
    breathGain: null,
    started: false,
    dim: 0
  };

  function ensureContext() {
    if (A.ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    A.ctx = new AC();
    A.master = A.ctx.createGain();
    A.master.gain.value = C.masterGainStart;
    A.master.connect(A.ctx.destination);
    A.padGain = A.ctx.createGain();
    A.padGain.gain.value = 0;
    A.padGain.connect(A.master);
    A.breathGain = A.ctx.createGain();
    A.breathGain.gain.value = 0;
    A.breathGain.connect(A.master);
    return true;
  }

  function startPad() {
    /* Three low sines, slightly detuned, through a slow-breathing filter. */
    var ctx = A.ctx;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.4;
    filter.connect(A.padGain);
    var freqs = [110.0, 164.81, 220.0];
    var gains = [0.05, 0.035, 0.02];
    var i, osc, g;
    for (i = 0; i < freqs.length; i++) {
      osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freqs[i];
      osc.detune.value = (i - 1) * 3;
      g = ctx.createGain();
      g.gain.value = gains[i];
      osc.connect(g);
      g.connect(filter);
      osc.start();
    }
    var lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.05;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    A.padGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 4);
  }

  function startBreathTone() {
    /* One very low sine that swells with each breath. */
    var ctx = A.ctx;
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 55;
    var g = ctx.createGain();
    g.gain.value = 0.5;
    osc.connect(g);
    g.connect(A.breathGain);
    osc.start();
  }

  /* Begin the room's sound. Safe to call on every gesture; starts once. */
  A.unlock = function () {
    if (A.started) {
      if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume();
      return;
    }
    if (!ensureContext()) return;
    if (A.ctx.state === 'suspended') A.ctx.resume();
    startPad();
    startBreathTone();
    A.started = true;
  };

  /* The room quiets smoothly as petals settle; dim is 0..1. */
  A.setDim = function (dim) {
    A.dim = dim;
    if (!A.ctx || !A.master) return;
    var target = C.masterGainStart + (C.masterGainEnd - C.masterGainStart) * dim;
    A.master.gain.setTargetAtTime(target, A.ctx.currentTime, 0.8);
  };

  /* A soft bell when a petal settles home. Never loud, never sharp. */
  A.chime = function (index) {
    if (!A.ctx || !A.started) return;
    var ctx = A.ctx;
    var t = ctx.currentTime;
    var base = 659.25 * Math.pow(2, (index % 12) / 24);
    var partials = [[1, 0.10], [2.76, 0.035], [5.4, 0.012]];
    var i, osc, g;
    for (i = 0; i < partials.length; i++) {
      osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * partials[i][0];
      g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(partials[i][1], t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      osc.connect(g);
      g.connect(A.master);
      osc.start(t);
      osc.stop(t + 3);
    }
  };

  /* Follow the breathing circle: 0 at the breath's edge, 1 at its fullest. */
  A.setBreath = function (swell) {
    if (!A.ctx || !A.breathGain) return;
    A.breathGain.gain.setTargetAtTime(0.10 + 0.35 * swell, A.ctx.currentTime, 0.4);
  };
})();
