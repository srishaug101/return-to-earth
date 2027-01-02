// Sounds are made in code, except for the recordings a game brings with Sound.clips (see the -sounds.js files).
//   Sound.play(name)  - a short effect
//   Sound.scene(name) - an intro scene, which keeps going until the next one or Sound.stop()
(function () {
  'use strict';
  let ctx, master, hiss, scene = null, muted = false;
  try { muted = localStorage.getItem('rte-muted') === 'true'; } catch (e) { /* private browsing */ }

  let ran = false, idle = 0, clockWas = -1; // has this sound system ever played, and how many checks in a row its clock has stood still
  // tap: this is a real tap, the only moment a phone lets a sound system start.
  function wake(tap) {
    // After a phone call, a locked screen or a switch to another app, a phone can leave the old one silent for good. Start a new one.
    if (tap && ctx && ran && (ctx.state !== 'running' || idle > 1)) renew();
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      const squash = ctx.createDynamicsCompressor();
      squash.threshold.value = -14; squash.ratio.value = 8;
      const level = ctx.createGain();
      level.gain.value = .62; // headroom, so the big impacts do not distort
      master.connect(squash).connect(level).connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    Object.values(clips).forEach(unpack);
  }
  function renew() {
    const old = ctx;
    scene = null; Object.keys(beds).forEach(k => delete beds[k]);
    ctx = null; ran = false; idle = 0; clockWas = -1;
    if (old) { try { old.suspend().catch(() => {}); } catch (e) { /* already gone */ } setTimeout(() => { try { old.close().catch(() => {}); } catch (e) { /* already gone */ } }, 5000); }
  }
  setInterval(() => {
    if (!ctx) return;
    const moving = ctx.state === 'running' && ctx.currentTime !== clockWas;
    clockWas = ctx.currentTime; idle = moving ? 0 : idle + 1; ran = ran || moving;
  }, 200);
  // Phones only allow sound after a tap, so every tap makes sure it is on.
  // iPhones and iPads count the end of the tap, not the start.
  ['pointerdown', 'touchend', 'click'].forEach(kind => addEventListener(kind, () => { try { wake(kind === 'click'); } catch (e) { /* no audio here */ } }, true));

  function shape(node, bus, at, dur, vol, attack) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + attack);
    if (dur > 6) g.gain.setValueAtTime(vol, at + dur - 1); // backgrounds hold steady
    g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    node.connect(g).connect(bus);
  }
  function tone(bus, type, from, to, at, dur, vol, attack = .01, cut = 0) {
    const o = ctx.createOscillator(), t = ctx.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    let out = o;
    if (cut) { out = ctx.createBiquadFilter(); out.frequency.value = cut; o.connect(out); }
    shape(out, bus, t, dur, vol, attack);
    o.start(t); o.stop(t + dur + .05);
  }
  function noise(bus, filter, from, to, at, dur, vol, attack = .01, q = 1) {
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at;
    n.buffer = hiss; n.loop = true;
    f.type = filter; f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    n.connect(f);
    shape(f, bus, t, dur, vol, attack);
    n.start(t, Math.random()); n.stop(t + dur + .05);
  }
  // Recorded sounds: { name: { mp3: base64, loop: [from, to] in seconds } }. Unpacked on the first tap, so they start on time.
  const clips = {}, waiting = {};
  // The recordings can still be downloading when a story starts, so wait for the one that is needed.
  const fetched = name => clips[name] ? Promise.resolve(clips[name]) : new Promise(go => (waiting[name] = waiting[name] || []).push(go));
  const unpack = c => c.ready || (c.ready = ctx.decodeAudioData(Uint8Array.from(atob(c.mp3), x => x.charCodeAt(0)).buffer));
  function clip(bus, name, at, vol, fade = .01) {
    const due = ctx.currentTime + at;
    fetched(name).then(c => unpack(c).then(sound => {
      if (bus !== scene) return; // the player has moved on
      const n = ctx.createBufferSource(), g = ctx.createGain(), t = Math.max(due, ctx.currentTime);
      n.buffer = sound;
      if (c.loop) { n.loop = true; [n.loopStart, n.loopEnd] = c.loop; }
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + fade);
      n.connect(g).connect(bus); n.start(t); bus.clips.push(n);
    })).catch(() => { /* sound is optional */ });
  }
  // A background that carries on without a break while each new scene asks for it. from = where in the recording to begin.
  const beds = {};
  let wanted = {};
  function bed(name, vol, from = 0, fade = 1.2) {
    wanted[name] = true;
    const t = ctx.currentTime, old = beds[name];
    if (old) { old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(vol, t, .4); return old; }
    const g = beds[name] = ctx.createGain();
    g.gain.value = 0; g.gain.setTargetAtTime(vol, t, fade / 3); g.connect(master);
    fetched(name).then(c => unpack(c).then(sound => {
      if (beds[name] !== g) return;
      const n = g.from = ctx.createBufferSource();
      n.buffer = sound; n.loop = true; [n.loopStart, n.loopEnd] = c.loop;
      n.connect(g); n.start(0, c.loop[0] + from);
    })).catch(() => { /* sound is optional */ });
    return g;
  }
  function clearBeds(keep) {
    Object.keys(beds).filter(k => !keep[k]).forEach(k => {
      const g = beds[k], t = ctx.currentTime; delete beds[k];
      g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .12);
      setTimeout(() => { if (g.from) g.from.stop(); g.disconnect(); }, 900);
    });
  }
  const LONG = 40; // seconds of background in each scene
  const powerDown = (b, at) => { tone(b, 'sawtooth', 420, 28, at, 1.6, .2, .02, 900); tone(b, 'triangle', 840, 40, at, 1.4, .14); };
  const siren = (b, at, vol) => { for (let t = at; t < LONG; t += 1.1) { tone(b, 'square', 640, 660, t, .5, vol, .03, 1500); tone(b, 'square', 455, 440, t + .55, .5, vol, .03, 1500); } };
  const boom = (b, at) => { tone(b, 'sine', 150, 28, at, 2, .95); noise(b, 'lowpass', 3500, 70, at, 1.6, .8); };

  const SCENES = {
    // Quiet: engine hum, a slow chord, a blinking console.
    cruise(b) {
      tone(b, 'sawtooth', 55, 55, 0, LONG, .3, 1.2, 190); tone(b, 'sawtooth', 82.8, 82.8, 0, LONG, .2, 1.6, 230);
      noise(b, 'lowpass', 420, 420, 0, LONG, .1, 1.5);
      for (let t = .3; t < LONG; t += 8) [[220, 277.2, 329.6], [196, 246.9, 293.7]].forEach((c, i) => c.forEach(f => tone(b, 'triangle', f, f, t + i * 4, 4.6, .055, 1.6)));
      for (let t = 1; t < LONG; t += 2.6) { tone(b, 'sine', 1320, 1320, t, .16, .07); tone(b, 'sine', 1320, 1320, t + .22, .5, .025); }
    },
    // Whoosh, impact, ringing metal, then air screaming out.
    breach(b) {
      noise(b, 'bandpass', 260, 4200, 0, .62, .75, .5, 1.4); boom(b, .58);
      [311, 487, 733, 1171].forEach((f, i) => tone(b, 'square', f, f * .985, .6 + i * .03, 1.5 - i * .2, .09));
      [.95, 1.2, 1.32, 1.7, 1.95].forEach((t, i) => tone(b, 'triangle', 1500 - i * 190, 900 - i * 90, t, .12, .16));
      noise(b, 'highpass', 2600, 1700, .9, LONG, .2, .5); noise(b, 'bandpass', 1500, 900, .9, LONG, .16, .5, 6);
      powerDown(b, 1.7); siren(b, 3.2, .06);
    },
    // Fizzing wires, a whoomp, then crackling.
    fire(b) {
      [0, .13, .2, .42, .5].forEach(t => { noise(b, 'highpass', 3000, 5000, t, .06, .4); tone(b, 'sawtooth', 110, 90, t, .07, .22); });
      noise(b, 'lowpass', 120, 1500, .55, .5, .8, .35); boom(b, .95);
      noise(b, 'lowpass', 340, 260, 1.1, LONG, .34, .6);
      for (let t = 1.1; t < LONG; t += .05 + Math.random() * .22) noise(b, 'bandpass', 900 + Math.random() * 3600, 700, t, .025 + Math.random() * .05, .16 + Math.random() * .4, .003, 2);
      powerDown(b, 2); siren(b, 3.4, .055);
    },
    // A rising shimmer, the wave hits, static and dying screens.
    flare(b) {
      [196, 247, 294, 392].forEach(f => tone(b, 'sine', f, f * 5, 0, 1.75, .13, 1.4));
      noise(b, 'bandpass', 300, 6500, 0, 1.75, .5, 1.6, 2); boom(b, 1.7);
      for (let i = 0; i < 9; i++) { const t = 1.75 + i * .13 + Math.random() * .06; tone(b, 'sawtooth', 1900 - i * 150, 90, t, .09, .2); noise(b, 'highpass', 2500, 5000, t, .07, .32); }
      powerDown(b, 2.5);
      tone(b, 'sawtooth', 50, 50, 3, LONG, .16, .5, 300);
      for (let t = 3; t < LONG; t += .2 + Math.random() * .7) noise(b, 'bandpass', 2400, 1500, t, .05 + Math.random() * .25, .2, .01, 1.5);
      siren(b, 4.2, .05);
    },
    // Siren, heartbeat and a voice breaking up over the radio.
    alert(b) {
      noise(b, 'bandpass', 1800, 1500, 0, .3, .4, .01, 2);
      for (let i = 0; i < 9; i++) { const f = 190 + Math.random() * 130; tone(b, 'sawtooth', f, f * (.75 + Math.random() * .5), .3 + i * .16, .15, .3, .02, 1100); }
      noise(b, 'bandpass', 1800, 1500, 1.8, .22, .35, .01, 2);
      siren(b, 0, .13);
      for (let t = .2; t < LONG; t += 1.1) { tone(b, 'sine', 95, 42, t, .24, .75); tone(b, 'sine', 80, 38, t + .25, .22, .5); }
      tone(b, 'sawtooth', 41, 41, 0, LONG, .3, .8, 160);
    }
  };

  const EFFECTS = {
    // A puzzle is solved: the recording, or the made-up chime if it has not loaded.
    solved: b => {
      if (!clips.success) return EFFECTS.right(b);
      unpack(clips.success).then(sound => {
        const n = ctx.createBufferSource(), g = ctx.createGain();
        n.buffer = sound; g.gain.value = .5; n.connect(g).connect(b); n.start();
      }).catch(() => { /* sound is optional */ });
    },
    right: b => [392, 523, 784].forEach((f, i) => tone(b, 'triangle', f, f, i * .13, .4, .3)),
    wrong: b => { tone(b, 'sawtooth', 160, 70, 0, .55, .4, .01, 900); noise(b, 'lowpass', 900, 100, 0, .4, .4); },
    tick: b => { tone(b, 'square', 900, 500, 0, .03, .1); noise(b, 'highpass', 3000, 3000, 0, .02, .12); },
    work: b => { tone(b, 'sine', 120, 34, 0, 1, .8); [196, 294, 392].forEach((f, i) => tone(b, 'triangle', f, f, .05 + i * .1, .7, .22)); },
    // An uneasy breath through a mask, then a warning tone.
    air: b => { noise(b, 'bandpass', 500, 1400, 0, .7, .5, .4, 2); noise(b, 'bandpass', 1100, 350, .8, .9, .4, .3, 2); [0, .25, .5].forEach(t => tone(b, 'square', 880, 880, t, .13, .16, .01, 2000)); },
    beep: b => { tone(b, 'square', 990, 990, 0, .09, .1, .01, 2000); tone(b, 'sine', 80, 40, 0, .25, .6); },
    home: b => [392, 494, 587, 784].forEach((f, i) => tone(b, 'triangle', f, f, i * .16, .9, .28)),
    lost: b => [294, 277, 220, 147].forEach((f, i) => tone(b, 'triangle', f, f, i * .28, 1, .3))
  };

  function stop() {
    if (!scene) return;
    const old = scene, t = ctx.currentTime;
    scene = null;
    old.gain.setValueAtTime(old.gain.value, t);
    old.gain.linearRampToValueAtTime(0, t + .3);
    setTimeout(() => { old.clips.forEach(n => n.stop()); old.disconnect(); }, 400);
  }

  window.Sound = {
    play(name) { try { wake(); EFFECTS[name](master); } catch (e) { /* sound is optional */ } },
    scene(name) {
      try {
        wake(); stop();
        scene = ctx.createGain(); scene.clips = [];
        scene.connect(master);
        wanted = {};
        SCENES[name](scene);
        clearBeds(wanted);
      } catch (e) { /* sound is optional */ }
    },
    // A game can bring its own scenes and effects, made from the same parts.
    add(make) { const more = make({ tone, noise, boom, powerDown, siren, LONG, clip, bed }); Object.assign(SCENES, more.scenes); Object.assign(EFFECTS, more.effects); },
    clips(more) {
      Object.assign(clips, more);
      if (ctx) Object.values(more).forEach(unpack);
      Object.keys(more).forEach(k => { (waiting[k] || []).forEach(go => go(more[k])); delete waiting[k]; });
    },
    stop() { try { stop(); if (ctx) clearBeds({}); } catch (e) { /* sound is optional */ } },
    get muted() { return muted; },
    // True while the browser is holding the sound back until the player taps something.
    get blocked() { return !muted && !!ctx && idle > 1; },
    // Call from a tap: throws away a sound system that may have gone silent while the phone was waiting.
    fresh() { try { if (ctx) renew(); wake(); } catch (e) { /* sound is optional */ } },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('rte-muted', muted); } catch (e) { /* private browsing */ }
      if (master) master.gain.value = muted ? 0 : 1;
    }
  };
})();
