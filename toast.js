// The Last Toast: how its four puzzles look, work and end. The cases themselves are built in case.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), Art = ToastArt;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const both = (a, b) => `${a} and ${b}`;
  const LAST = 235; // the clock turns from 8:00 to 11:55

  // ---------- Sounds ----------
  Sound.add(({ tone, noise, boom, LONG, clip, bed }) => {
    const rain = (b, vol = .12) => { noise(b, 'lowpass', 900, 900, 0, LONG, vol, 1.2); noise(b, 'highpass', 4200, 4200, 0, LONG, vol * .22, 1.2); };
    const thunder = (b, at, vol = .7) => { noise(b, 'lowpass', 260, 50, at, 3.4, vol, .12); tone(b, 'sine', 62, 30, at, 2.6, vol * .6, .1); };
    const bell = (b, f, at, vol = .3) => [1, 2.01, 2.76, 5.4].forEach((k, i) => tone(b, 'sine', f * k, f * k, at, 3 / (i + 1), vol / (i + 1.4), .005));
    const clockwork = (b, from = 0, vol = .16) => { for (let t = from; t < LONG; t += 1) { noise(b, 'bandpass', 2600, 2300, t, .03, vol, .002, 5); noise(b, 'bandpass', 1700, 1500, t + .5, .03, vol, .002, 5); } };
    const strings = (b, at, vol = .07) => [233, 247, 349, 370].forEach((f, i) => tone(b, 'sawtooth', f, f * 1.02, at + i * .04, 1.5, vol, .02, 1800));
    const smash = (b, at) => { noise(b, 'highpass', 3500, 6000, at, .3, .5); for (let i = 0; i < 9; i++) { const f = 1900 + Math.random() * 2800; tone(b, 'triangle', f, f, at + i * .045, .3, .13); } };
    const gasp = (b, at) => { for (let i = 0; i < 4; i++) noise(b, 'bandpass', 500 + i * 170, 1500 + i * 120, at + i * .05, .42, .22, .25, 3); };
    return {
      scenes: {
        // Stacey's recordings (toast-sounds.js). The storm runs through the whole story, the music box until the accident.
        party() { bed('storm', .9); bed('musicbox', .9, 0, .3); },
        // Thorne speaks, so the storm and the music box drop back.
        toast(b) { bed('storm', .35); bed('musicbox', .35); clip(b, 'speech', .9, 2); },
        // One accident for each method. Each lands at .45 s, when the picture shakes.
        glass(b) { bed('storm', .6); clip(b, 'glass', .45, 1.5); },
        chandelier(b) { bed('storm', .6); clip(b, 'pipe', .45, 1.1); clip(b, 'glass', .5, 1.5); },
        dark(b) { bed('storm', .6); clip(b, 'pipe', .45, 1.3); },
        body(b) { bed('storm', .8); clip(b, 'scream', .2, .3); },
        // The music box comes back where it swells.
        accuse() { bed('storm', .5); bed('musicbox', .7, 26, .6); }
      },
      effects: {
        // Controls: a ratcheting clock, a lock dial, a page turning.
        ratchet: b => [0, .045].forEach(t => { noise(b, 'bandpass', 3000, 2400, t, .035, 1.6, .002, 4); tone(b, 'square', 240, 160, t, .035, .16); }),
        dial: b => { noise(b, 'bandpass', 4200, 3600, 0, .03, 1.8, .002, 5); tone(b, 'triangle', 1500, 1100, .01, .05, .24); },
        page: b => noise(b, 'bandpass', 900, 3600, 0, .18, .5, .06, 1.4),
        // Breakthroughs: the clock strikes, the drawer creaks open, the room gasps.
        strikes: b => { [0, .55, 1.1].forEach(t => bell(b, 330, t, .3)); [392, 523].forEach((f, i) => tone(b, 'triangle', f, f, 1.2 + i * .14, .6, .2)); },
        drawer: b => { noise(b, 'bandpass', 3200, 2600, 0, .04, .8, .002, 6); tone(b, 'square', 180, 90, .03, .06, .2, .005, 900); for (let i = 0; i < 14; i++) tone(b, 'sawtooth', 150 + i * 13, 160 + i * 14, .22 + i * .045, .05, .09, .008, 1300); noise(b, 'lowpass', 500, 220, .85, .25, .5); [392, 523, 659].forEach((f, i) => tone(b, 'triangle', f, f, 1 + i * .13, .5, .2)); },
        gasps: b => { gasp(b, 0); gasp(b, .25); strings(b, .3, .1); tone(b, 'sine', 90, 40, .3, .8, .7); [294, 370, 494].forEach((f, i) => tone(b, 'triangle', f, f, 1 + i * .15, .6, .2)); },
        // Endings: a police siren, footsteps in the rain, a car leaving.
        closed: b => { for (let i = 0; i < 4; i++) { tone(b, 'triangle', 660, 660, i * .8, .4, .1, .04, 1800); tone(b, 'triangle', 495, 495, i * .8 + .4, .4, .1, .04, 1800); } bell(b, 262, .1, .25); [262, 330, 392, 523, 659].forEach((f, i) => tone(b, 'triangle', f, f, 1 + i * .17, 1.1, .24)); },
        walked: b => { noise(b, 'lowpass', 900, 900, 0, 4.4, .2, .5); for (let i = 0; i < 6; i++) { tone(b, 'sine', 130, 60, .4 + i * .52, .12, .5 - i * .06); noise(b, 'bandpass', 1300, 500, .4 + i * .52, .07, .3 - i * .04, .004, 2); } noise(b, 'bandpass', 500, 2600, .1, .22, .5, .12, 2); [330, 311, 294, 277].forEach((f, i) => tone(b, 'triangle', f, f, 1 + i * .5, .8, .16)); bell(b, 196, 3.2, .3); },
        away: b => { [0, .8, 1.6].forEach(t => bell(b, 196, t, .3)); [0, .12, .24].forEach(t => tone(b, 'sawtooth', 48, 60, .5 + t, .1, .4, .01, 400)); tone(b, 'sawtooth', 52, 130, .9, 2.6, .34, .2, 420); noise(b, 'lowpass', 300, 1200, .9, 2.8, .3, .6); thunder(b, 2.6, .7); [262, 247, 208, 131].forEach((f, i) => tone(b, 'triangle', f, f, 1.6 + i * .3, 1.1, .22)); },
        // The house at night, heard now and then while the crew works.
        far: b => thunder(b, 0, .22),
        creak: b => { for (let i = 0; i < 10; i++) tone(b, 'sawtooth', 120 + (i % 5) * 17, 130 + (i % 5) * 19, i * .07, .06, .08, .01, 900); },
        gust: b => noise(b, 'bandpass', 320, 700, 0, 3.4, .5, 1.4, 5),
        air: b => { bell(b, 262, 0, .4); bell(b, 196, .7, .4); },
        beep: b => { noise(b, 'bandpass', 2600, 2300, 0, .04, .5, .002, 5); noise(b, 'bandpass', 1700, 1500, .5, .04, .5, .002, 5); tone(b, 'sine', 80, 40, 0, .25, .5); },
        work: b => { bell(b, 294, 0, .3); [147, 175, 220].forEach((f, i) => tone(b, 'triangle', f, f, .05 + i * .12, .9, .2)); },
        lost: b => { [262, 247, 208, 131].forEach((f, i) => tone(b, 'triangle', f, f, i * .3, 1.1, .3)); thunder(b, .9, .5); }
      }
    };
  });

  // ---------- The puzzles ----------
  const suspect = (m, g, more = '') => { const x = m.guests[g]; return `${Art.guest(x.look)}<b>${x.name}</b><small>${x.job}, wears ${x.wears}</small>${more}`; };

  function task(p) {
    const { n, mission: m, draft, state, esc } = p;
    if (n === 0) {
      if (draft.t === undefined) draft.t = 60;
      return `<p><b>Augustus Thorne has been murdered.</b> ${m.method.brief}</p>
        <p>Work out exactly when, then set the clock. You will need the time to check everyone’s alibi. The clocks in this house do not agree with each other.</p>
        <div id="dialClock">${Art.clockFace(480 + draft.t)}</div><output id="setTime">${Case.time(draft.t)}</output>
        <div class="turn"><button data-shift="-60">1 hour back</button><button data-shift="60">1 hour on</button><button data-shift="-5">5 minutes back</button><button data-shift="5">5 minutes on</button></div>
        <p>You can also drag the long hand around the clock.</p>
        <button class="go" data-send>The killer struck at ${Case.time(draft.t)}</button>`;
    }
    if (n === 1) {
      if (!draft.code) draft.code = [0, 0, 0, 0];
      return `<p>Who wanted Thorne dead? He kept his guests’ secrets in a locked desk. The four numbers are hidden on his shelves. Your crew’s notes say what to count, and what not to.</p>
        <div id="shelves">${Art.shelves(p.stage.shelf)}</div>
        <div class="lock four">${draft.code.map((d, i) => `<div><button data-digit="${i}" data-by="1" aria-label="Number ${i + 1} up"><svg viewBox="0 0 20 12"><path d="M3 10l7-7 7 7"/></svg></button><output class="digit" aria-label="Number ${i + 1}">${d}</output><button data-digit="${i}" data-by="9" aria-label="Number ${i + 1} down"><svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7"/></svg></button><b>${i + 1}</b></div>`).join('')}</div>
        <button class="go" data-send>Try the lock</button>`;
    }
    if (n === 2) {
      const on = draft.liars || (draft.liars = []);
      // A guest's room is filled in once this player holds the statement or someone has put it on the case board.
      const heard = g => { const c = p.stage.cards.find(x => x.from === `${m.guests[g].name}’s statement`); return p.known(c); };
      return `<p>The killer struck at <b>${m.when}</b>. Each guest says where they were at that moment. <b>Exactly two of them are lying, and one of those two is the murderer.</b></p>
        <h3>How to catch a liar</h3>
        <ol class="steps"><li>Find out which room each guest says they were in.</li><li>Was that room locked at ${m.when}? Then that guest is lying.</li><li>Did a witness see that guest’s color in a different room at ${m.when}? Then that guest is lying too.</li></ol>
        <p>You can also clear people. Two guests vouch for each other, and a guest who was seen where they said they were is telling the truth.</p>
        <div class="suspects">${m.guests.map((_, g) => `<button data-guest="${g}" aria-pressed="${on.includes(g)}" class="${on.includes(g) ? 'on' : ''}">${suspect(m, g, `<span>${heard(g) ? `Says: ${p.stage.said[g]}` : p.live ? 'Ask your crew' : 'Not heard yet'}</span>`)}</button>`).join('')}</div>
        <button class="go" data-send ${on.length === 2 ? '' : 'disabled'}>${on.length === 2 ? `${both(...on.map(g => m.guests[g].name))} are lying` : on.length ? 'Pick one more' : 'Pick two guests'}</button>`;
    }
    const s = p.stage, name = i => m.guests[s.suspects[i]].name;
    const votes = c => state.players.filter(x => x.vote === c && !x.away).map(x => esc(x.name)).join(', ');
    const need = Math.floor(p.active().length / 2) + 1;
    const cast = [0, 1, 2, 3, 4, 5].filter(votes).map(c => `<li><b>${votes(c)}</b>: ${name(Math.floor(c / 3))}, because of ${s.proofs[c % 3]}</li>`).join('');
    const ready = draft.who !== undefined && draft.proof !== undefined;
    return `<p>Both of them lied, and both had a reason to want Thorne dead. Only one murdered him. The other was just hiding something embarrassing.</p>
      <div class="suspects two">${[0, 1].map(i => `<button data-who="${i}" aria-pressed="${draft.who === i}" class="${draft.who === i ? 'on' : ''}">${suspect(m, s.suspects[i], `<span>${m.motive[s.suspects[i]]}</span>`)}</button>`).join('')}</div>
      <h3>Which clue proves it?</h3><p>Solid proof fits the killer and nobody else, and it was left tonight.</p>
      <div class="proofs">${s.proofs.map((t, i) => `<button data-proof="${i}" aria-pressed="${draft.proof === i}" class="${draft.proof === i ? 'on' : ''}">${cap(t)}</button>`).join('')}</div>
      <p class="once">You get one accusation. ${p.live ? `When ${need} of you choose the same person and the same clue, it is final.` : 'Your choice is final.'}</p>
      ${cast ? `<ul class="cast">${cast}</ul>` : ''}
      <button class="go" data-send ${ready ? '' : 'disabled'}>${ready ? `Accuse ${name(draft.who)}` : draft.who === undefined ? 'Choose a suspect' : 'Choose a clue'}</button>`;
  }

  function click(d, { draft }) {
    if (d.shift) draft.t = Math.min(LAST, Math.max(0, draft.t + +d.shift));
    else if (d.digit) draft.code[+d.digit] = (draft.code[+d.digit] + +d.by) % 10;
    else if (d.guest) {
      const g = +d.guest, at = draft.liars.indexOf(g);
      if (at >= 0) draft.liars.splice(at, 1);
      else { draft.liars.push(g); if (draft.liars.length > 2) draft.liars.shift(); }
    } else if (d.who) draft.who = +d.who;
    else if (d.proof) draft.proof = +d.proof;
  }

  function send({ n, stage: s, draft, mission: m }) {
    if (n === 0) {
      const ok = draft.t === s.answer, t = Case.time(draft.t);
      return { ok, body: ok ? `worked out when the killer struck: ${t}.` : `tried ${t}. It was ${s.answer < draft.t ? 'earlier' : 'later'} than that.` };
    }
    if (n === 1) {
      const right = draft.code.filter((d, i) => d === s.code[i]).length;
      return { ok: right === 4, body: right === 4 ? `opened the desk with ${s.code.join('')}. Inside is a list of people with a reason to kill.` : `tried ${draft.code.join('')}. ${right} of 4 numbers ${right === 1 ? 'is' : 'are'} right.` };
    }
    if (n === 2) {
      const hits = draft.liars.filter(g => s.liars.includes(g)).length, names = both(...draft.liars.map(g => m.guests[g].name));
      return { ok: hits === 2, clear: true, body: hits === 2 ? `broke two alibis: ${names} both lied.` : `accused ${names} of lying. ${hits ? 'One of them is.' : 'Both are telling the truth.'}` };
    }
    return { vote: Case.accuse(draft.who, draft.proof) };
  }

  // Dragging the long hand turns the clock, and the short hand follows.
  function mount(el, puzzle) {
    const angle = e => { const r = $('dialClock').getBoundingClientRect(); return (Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 30 / Math.PI + 60) % 60; };
    el.addEventListener('pointerdown', e => {
      if (!e.target.closest('#dialClock')) return;
      Game.dragging = true; turn(e);
    });
    function turn(e) {
      const p = puzzle(), now = p.draft.t % 60;
      let by = angle(e) - now; if (by > 30) by -= 60; if (by < -30) by += 60;
      const t = Math.min(LAST, Math.max(0, p.draft.t + Math.round(by / 5) * 5));
      if (t === p.draft.t) return;
      p.draft.t = t; Sound.play('ratchet');
      $('dialClock').innerHTML = Art.clockFace(480 + t); $('setTime').textContent = Case.time(t);
      el.querySelector('.go').textContent = `The killer struck at ${Case.time(t)}`; el.shown = null;
    }
    addEventListener('pointermove', e => { if (Game.dragging && $('dialClock')) turn(e); });
    for (const done of ['pointerup', 'pointercancel']) addEventListener(done, () => { Game.dragging = false; });
  }

  // ---------- Endings ----------
  function ending(m, choice, how, late) {
    const s = m.stages[3], K = m.guests[m.killer], L = m.guests[m.liar], did = m.method.did, solid = s.proofs[s.solid];
    const picked = late ? null : m.guests[s.suspects[Math.floor(choice / 3)]], clue = late ? '' : s.proofs[choice % 3];
    const text = late ? 'The clock strikes twelve and the road opens. One by one the cars roll down the hill, and Thorne’s murderer is in one of them.'
      : how === 'safe' ? `“It was you, ${K.name}.” You hold up ${clue}, and the whole room goes quiet. ${K.full} confesses to the murder before the police car has even stopped.`
      : how === 'rough' ? `“It was you, ${K.name}.” You are right, but ${clue} proves nothing. ${K.name} laughs, takes an umbrella and strolls out into the rain.`
      : `“It was you, ${picked.name}.” It was not. While ${picked.name} explains about ${SHY}, the real killer drives away.`.replace(SHY, m.secret);
    const why = [
      `<b>${K.full}</b> ${did} at ${m.when}. ${m.motive[m.killer]}`,
      `The solid proof was ${solid}. ${cap(s.proofs[s.shared])} fits both suspects, and ${s.proofs[s.stale]} was there before the party.`,
      `${L.name} lied too. The truth: ${L.name} was ${m.secret}.`
    ];
    return { art: Art.panel(how), title: late ? 'Midnight strikes' : Game.outcome[how], text, choice: picked ? picked.name : 'Nobody', why };
  }
  const SHY = '{secret}';

  // Playing alone again never brings back a killer or a method from the last game.
  function newSeed() {
    let past = null;
    try { past = JSON.parse(sessionStorage.getItem('toast-last')); } catch (e) { /* first game */ }
    let seed, m;
    do { seed = Math.floor(Math.random() * 4294967296); m = Case.build(seed); } while (past && (m.key === past.key || m.guests[m.killer].name === past.killer));
    try { sessionStorage.setItem('toast-last', JSON.stringify({ key: m.key, killer: m.guests[m.killer].name })); } catch (e) { /* private browsing */ }
    return seed;
  }

  window.Game = {
    id: 'last-toast', art: Art, dragging: false, newSeed,
    build: Case.build, deal: Mission.deal, result: Case.result, choiceFor: Case.choiceFor,
    stages: Case.STAGES, parts: ['Time', 'Desk', 'Alibis', 'Accusation'],
    outcome: { safe: 'Case closed', rough: 'Walked free', lost: 'Got away' },
    bots: ['Halloran', 'Sato'],
    crewNames: ['The Night Shift', 'Usual Suspects', 'Clue Crew', 'The Alibis', 'Cold Case Club', 'Gut Feelings', 'The Magnifiers', 'Red Herrings', 'Case Crackers', 'The Butler Did It', 'Trench Coats', 'Sherlock Homies', 'Plot Twisters', 'The Fine Print', 'Motive Force', 'Dead Ringers'],
    words: {
      mission: 'case', board: 'case board', aboard: 'You are on the case', ready: 'ready to investigate', begin: 'Start investigating',
      wrong: 'Wrong. 45 seconds closer to midnight.', hint: 'Get a hint for 1 minute', left: 'to midnight', choice: 'accused', ranOut: 'Ran out of time',
      allDone: 'The case is over', underWay: 'The investigation is on', nobodyWon: '<h2>The killer got away from everyone</h2><p>Compare notes. Who came closest?</p>',
      order: 'Closed cases come first, then killers who walked free. Ties go to the fastest time, including penalties.',
      playing: 'still investigating', people: 'people on the case', race: 'The race to midnight', who: 'Who’s here'
    },
    levels: [[.5, '', '', null], [.25, 'thin', '', 'Half your time is gone.'], [.1, 'low', '', 'Midnight is getting close.'], [0, 'low', '', 'The road is about to open. Decide now!']],
    meter(share, left) {
      const m = 720 - left / 60;
      $('hourHand').setAttribute('transform', `rotate(${(m / 2) % 360} 100 100)`);
      $('minuteHand').setAttribute('transform', `rotate(${(m % 60) * 6} 100 100)`);
      const mins = Math.ceil(left / 60);
      $('airState').textContent = `in ${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
    },
    how: [
      ['dark', 'The host is murdered at his own party. It could be the glass, the chandelier or something in the dark.'],
      ['face', 'Everyone holds different clues on their own screen. The only way through is to talk.'],
      ['study', 'Work out the time, open the locked desk and catch two guests in a lie.'],
      ['safe', 'Name the killer before midnight. You get one try, and there are three ways it can end.']
    ],
    cues: {
      right: ['strikes', 'drawer', 'gasps'], click: ['ratchet', 'dial', 'page', 'page'],
      end: { safe: 'closed', rough: 'walked', lost: 'away' }
    },
    // Every minute or so, the house reminds you it is there.
    mood() {
      const now = Date.now();
      if (!this.next) this.next = now + 20000;
      if (now < this.next) return;
      this.next = now + 40000 + Math.random() * 35000;
      Sound.play(['far', 'creak', 'gust'][Math.floor(Math.random() * 3)]);
    },
    scenes: 5,
    scene(m, page) {
      const four = m.guests.slice(0, 4).map(g => g.look);
      const [sound, art, move] = [
        ['party', () => Art.panel('party'), 'still'], ['toast', () => Art.panel('toast'), 'still'], [m.key, () => Art.panel(m.key, four), 'hit'],
        ['body', () => Art.panel('body', [m.key, four]), 'still'], ['accuse', () => Art.panel('lineup', m.guests.map(g => g.look)), 'alarm']
      ][page];
      return {
        sound, move, art: art(), at: '.45s',
        caption: m.method.story[page], shout: page === 3 ? 'Murder!' : page === 4 && m.method.shout
      };
    },
    task, click, send, mount, ending
  };
})();
