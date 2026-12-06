// Sleep on it: optional background music for the whole suite.
// A slow, quiet tune generated in the browser with WebAudio: soft chords, a low note, and a few bell notes.
// It is off until the player turns it on (on the landing page); the choice is kept in localStorage
// under "sleep.music". Browsers start sound only after a tap, so the music begins with the first tap
// or key press on each page, fades in, and fades out for good after 30 minutes of listening.
// tools/build.py adds this script to every page.
//
//   sleepMusic.on              true when the player has turned the music on
//   sleepMusic.set(true|false) turn it on or off (call it from a tap to start at once)
//   sleepMusic.pause()         games that play their own sound call this when it starts
//   sleepMusic.resume()        ... and this when it stops
(function () {
  "use strict";
  var KEY = "sleep.music", START_KEY = "sleep.music.started", LIMIT = 30 * 60 * 1000;
  var VOLUME = 0.35, BEAT = 60 / 54;                       // about 54 beats a minute
  var on = false;
  try { on = localStorage.getItem(KEY) === "on"; } catch (e) {}

  var ctx = null, master = null, wet = null, timer = null, nextBeat = 0, beat = 0, paused = 0, endTimer = null;
  var lastNote = 2;

  // D major, voiced low and open. Each chord lasts 8 beats (about 9 seconds).
  var CHORDS = [
    [50, 57, 62, 66, 69],   // D
    [47, 54, 59, 62, 66],   // Bm
    [43, 50, 55, 59, 62],   // G
    [45, 52, 57, 61, 64],   // A
    [50, 57, 62, 64, 69],   // Dadd9
    [42, 54, 57, 61, 66],   // F#m
    [43, 50, 55, 59, 64],   // Gadd9
    [45, 52, 57, 62, 64],   // Asus
  ];
  var BELLS = [74, 76, 78, 81, 83, 86, 88];                 // D major pentatonic, upper octave
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function startedAt() {
    var t = 0;
    try { t = Number(sessionStorage.getItem(START_KEY)) || 0; } catch (e) {}
    return t;
  }
  function remaining() {
    var t = startedAt();
    return t ? LIMIT - (Date.now() - t) : LIMIT;
  }

  function build() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    // a soft echo gives the bells some room
    var delay = ctx.createDelay(2), fb = ctx.createGain(), tone = ctx.createBiquadFilter();
    delay.delayTime.value = BEAT * 0.75; fb.gain.value = 0.32;
    tone.type = "lowpass"; tone.frequency.value = 1800;
    wet = ctx.createGain(); wet.gain.value = 0.5;
    wet.connect(delay); delay.connect(tone); tone.connect(fb); fb.connect(delay); tone.connect(master);
    return true;
  }

  function pad(notes, t, len) {
    var f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 700; f.Q.value = 0.3;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 3);
    g.gain.setValueAtTime(0.16, t + len - 2);
    g.gain.linearRampToValueAtTime(0, t + len + 3);
    f.connect(g); g.connect(master);
    notes.slice(1).forEach(function (m, i) {
      [-4, 4].forEach(function (cents) {
        var o = ctx.createOscillator();
        o.type = i % 2 ? "sine" : "triangle";
        o.frequency.value = hz(m); o.detune.value = cents;
        var v = ctx.createGain(); v.gain.value = 0.09;
        o.connect(v); v.connect(f);
        o.start(t); o.stop(t + len + 3.2);
      });
    });
    var b = ctx.createOscillator(), bg = ctx.createGain();     // the low note
    b.type = "sine"; b.frequency.value = hz(notes[0] - 12);
    bg.gain.setValueAtTime(0, t);
    bg.gain.linearRampToValueAtTime(0.22, t + 1.5);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + len + 2);
    b.connect(bg); bg.connect(master);
    b.start(t); b.stop(t + len + 2.2);
  }

  function bell(m, t, level) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    g.connect(master); g.connect(wet);
    [[1, 1], [2.76, 0.18], [5.4, 0.05]].forEach(function (p) {
      var o = ctx.createOscillator(), v = ctx.createGain();
      o.type = "sine"; o.frequency.value = hz(m) * p[0]; v.gain.value = p[1];
      o.connect(v); v.connect(g);
      o.start(t); o.stop(t + 4.1);
    });
  }

  function schedule() {
    if (!ctx) return;
    while (nextBeat < ctx.currentTime + 0.6) {
      var bar = Math.floor(beat / 8) % CHORDS.length, inBar = beat % 8;
      if (inBar === 0) pad(CHORDS[bar], nextBeat, 8 * BEAT);
      // a few bell notes, mostly on strong beats, moving by small steps
      var chance = inBar % 2 === 0 ? 0.42 : 0.12;
      if (inBar !== 7 && Math.random() < chance) {
        var step = [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
        lastNote = Math.max(0, Math.min(BELLS.length - 1, lastNote + step));
        bell(BELLS[lastNote], nextBeat + (Math.random() - 0.5) * 0.04, 0.05 + Math.random() * 0.03);
      }
      nextBeat += BEAT; beat++;
    }
  }

  function fadeTo(v, secs) {
    if (!ctx) return;
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(v, now + secs);
  }

  function start() {
    if (!on || paused || remaining() <= 0) return;
    if (!ctx && !build()) return;
    if (ctx.state === "suspended") ctx.resume();
    if (!startedAt()) try { sessionStorage.setItem(START_KEY, String(Date.now())); } catch (e) {}
    if (!timer) {
      nextBeat = ctx.currentTime + 0.1;
      timer = setInterval(schedule, 200);
      schedule();
    }
    fadeTo(VOLUME, 4);
    clearTimeout(endTimer);
    endTimer = setTimeout(function () { fadeTo(0, 20); setTimeout(stop, 21000); }, Math.max(0, remaining()));
  }

  function stop() {
    clearInterval(timer); timer = null;
    clearTimeout(endTimer);
    if (ctx) { var c = ctx; ctx = null; fadeOut(c); }
  }
  function fadeOut(c) {
    try {
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.setValueAtTime(master.gain.value, c.currentTime);
      master.gain.linearRampToValueAtTime(0, c.currentTime + 1.5);
    } catch (e) {}
    setTimeout(function () { try { c.close(); } catch (e) {} }, 1700);
  }

  function firstGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest("[data-music]")) return;  // the music buttons decide
    removeEventListener("pointerdown", firstGesture, true);
    removeEventListener("keydown", firstGesture, true);
    start();
  }
  function listen() {
    addEventListener("pointerdown", firstGesture, true);
    addEventListener("keydown", firstGesture, true);
  }

  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on && !paused) ctx.resume();
  });

  function refreshButtons() {
    var buttons = document.querySelectorAll("[data-music]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-pressed", String((buttons[i].getAttribute("data-music") === "on") === on));
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-music]");
    if (b) window.sleepMusic.set(b.getAttribute("data-music") === "on");
  });

  window.sleepMusic = {
    get on() { return on; },
    set: function (v) {
      on = !!v;
      try { if (on) localStorage.setItem(KEY, "on"); else localStorage.removeItem(KEY); } catch (e) {}
      try { sessionStorage.removeItem(START_KEY); } catch (e) {}   // turning it on starts a fresh 30 minutes
      refreshButtons();
      if (on) start(); else stop();
    },
    pause: function () { paused++; if (ctx) fadeTo(0, 0.8); },
    resume: function () { paused = Math.max(0, paused - 1); if (!paused && on) start(); },
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refreshButtons);
  else refreshButtons();
  if (on) listen();
})();
