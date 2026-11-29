/* Lullock configuration: every tunable number of the session in one place. */
(function () {
  'use strict';

  var LL = window.LL || (window.LL = {});

  LL.config = {
    /* Canvas playfield. */
    width: 1280,
    height: 720,
    dialX: 640,
    dialY: 372,
    dialRadius: 208,
    moonRadius: 66,

    /* The puzzle: twelve petals, one slow turn. */
    petalCount: 12,
    petalLength: 52,
    petalWidth: 30,
    lockToleranceDeg: 1.4,
    maxTurnDegPerSec: 26,
    dragDegPerPx: 0.32,
    keyTurnDegPerSec: 16,
    /* Drifts are all on one side of home, so one slow turn settles every petal. */
    driftMinDeg: -168,
    driftMaxDeg: -12,

    /* Dimming: the room darkens as petals settle. */
    dimStart: 0.10,
    dimEnd: 0.62,
    starFade: 0.55,

    /* Sound quiets with the light. */
    masterGainStart: 0.9,
    masterGainEnd: 0.36,

    /* The closing breathing cue: 4 s in, 6 s out, three breaths. */
    breathInSec: 4,
    breathOutSec: 6,
    breathCount: 3,
    breathCircleMin: 72,
    breathCircleMax: 168,
    settlePauseSec: 1.6,

    /* Palette: low-contrast night colours, readable as the room darkens. */
    skyTop: '#131638',
    skyBottom: '#070818',
    moon: '#f4ead5',
    moonSoft: '#e8d9b0',
    text: '#cfd3ee',
    textDim: '#9aa0c4',
    petalPastels: ['#b8c4e8', '#c9b8de', '#a9cbb8', '#e3c9b8', '#b3d0dd', '#d8c2a8']
  };
})();
