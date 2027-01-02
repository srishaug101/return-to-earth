// Return to Earth: how its four puzzles look, work and end. The puzzles themselves are built in mission.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const drawn = text => text.replace(/\{(\d)\}/g, (_, n) => Art.glyph(+n));

  // How to work out each dial, in one line.
  const HOW = { heading: 'The star behind Earth, plus the drift.', burn: 'The fuel you have, minus the seconds to save.', angle: 'Find your speed in the pilot’s handbook.' };
  const DIALS = [['heading', 'Heading', '°', 0, 350, 10, 0], ['burn', 'Burn time', ' seconds', 0, 30, 1, 0], ['angle', 'Entry angle', '°', 0, 15, 1, 0]];
  // Dials already proved right by the crew's last try, with their values.
  function proven(p) {
    const last = p.state.log.filter(l => l.kind === 'wrong' && /^tried \d+°,/.test(l.body)).pop();
    if (!last) return {};
    const tried = last.body.match(/\d+/g).map(Number), good = last.body.split('Correct so far:')[1] || '';
    return Object.fromEntries(DIALS.map(([k, label], i) => [k, good.includes(label.toLowerCase()) ? tried[i] : null]));
  }
  const dialText = ([k, label, unit], p) => `${label}: ${p.draft[k] || 0}${unit}${proven(p)[k] === (p.draft[k] || 0) ? ' (correct)' : ''}`;

  // The six breaker wheels turn independently, like the numbers on a lock.
  const wheelFace = g => [g + 5, g, g + 1].map(x => Art.glyph(x % 6)).join('');
  const wheelName = (i, g) => `Wheel ${i + 1} shows the ${Mission.GLYPHS[g]}`;
  function checkWheels(p) {
    const twice = new Set(p.draft.order).size < 6;
    $('breakers').disabled = twice;
    $('breakers').textContent = twice ? 'A symbol is showing twice' : 'Throw the breakers';
  }
  function turnWheel(p, i, by) {
    p.draft.order[i] = (p.draft.order[i] + by + 6) % 6;
    const el = $('task').querySelector(`[data-wheel="${i}"]`);
    el.innerHTML = wheelFace(p.draft.order[i]);
    el.setAttribute('aria-label', wheelName(i, p.draft.order[i]));
    $('task').shown = null;
    checkWheels(p);
    Sound.play('tick');
  }

  // Compartments the crew has crossed off. Everyone sees the same marks: they travel as short notes that the crew board leaves out.
  const MARK = /^(Crossed off|Put back) the (.+)\.$/;
  const markOf = body => { const m = body.match(MARK), room = m ? Mission.ROOMS.indexOf(m[2]) : -1; return room < 0 ? null : { room, out: m[1] === 'Crossed off' }; };
  let marks = { of: null, seen: new Map() }; // kept here because the server only sends the newest notes
  function crossed(p) {
    if (marks.of !== p.mission) marks = { of: p.mission, seen: new Map() };
    for (const l of p.state.log) { const m = l.kind === 'say' && markOf(l.body); if (m) marks.seen.set(l.id, m); }
    const out = [];
    [...marks.seen.keys()].sort((a, b) => a - b).forEach(id => { const m = marks.seen.get(id); out[m.room] = m.out; });
    // My own newest marks show at once, until the crew's notes catch up.
    for (const [room, w] of Object.entries(p.draft.sent || {})) {
      if ([...marks.seen].some(([id, m]) => id > w.after && m.room === +room)) delete p.draft.sent[room]; else out[room] = w.out;
    }
    return out;
  }
  function cross(p, room) {
    const out = !crossed(p)[room], sent = p.draft.sent || (p.draft.sent = {}), mine = sent[room] = { out, after: Math.max(0, ...p.state.log.map(l => l.id)) };
    if (out && p.draft.room === room) delete p.draft.room;
    Promise.resolve(p.share(`${out ? 'Crossed off' : 'Put back'} the ${Mission.ROOMS[room]}.`)).catch(e => { if (sent[room] === mine) delete sent[room]; p.oops(e); });
  }

  function task(p) {
    const { n, stage, draft, state, esc } = p, inc = p.mission.incident;
    if (n === 0) {
      const tried = state.log.filter(l => l.kind === 'wrong').map(l => l.body);
      const out = crossed(p), crossing = draft.mode === 'cross';
      const gone = i => out[i] || tried.some(t => t.includes(`the ${Mission.ROOMS[i]}.`));
      return `<p>${inc.find}</p>
        <div class="modes"><button data-mode="pick" aria-pressed="${!crossing}" class="${crossing ? '' : 'on'}">Choose</button><button data-mode="cross" aria-pressed="${crossing}" class="${crossing ? 'on' : ''}">Cross off</button></div>
        <p>${crossing ? `Tap the compartments you have ruled out. Tap one again to put it back.${p.live ? ' Your whole crew sees this.' : ''}` : 'Tap the compartment you think it is. Use <b>Cross off</b> to rule others out.'}</p>
        <div id="map" class="${crossing ? 'crossing' : ''}">${Mission.ROOMS.map((r, i) => `<button data-room="${i}" aria-pressed="${crossing ? Boolean(gone(i)) : draft.room === i}" ${gone(i) ? `aria-label="${r}, crossed off"` : ''} class="${draft.room === i ? 'on' : ''}${gone(i) ? ' no' : ''}">${r}</button>`).join('')}</div>
        <div class="ends"><span>Tail</span><span>Nose</span></div>
        <button class="go" data-send ${draft.room === undefined ? 'disabled' : ''}>${draft.room === undefined ? 'Tap a compartment' : `${inc.sealVerb} the ${Mission.ROOMS[draft.room]}`}</button>`;
    }
    if (n === 1) {
      if (!draft.order) {
        draft.order = stage.panel.slice();
        if (draft.order.join() === stage.order.join()) draft.order.reverse(); // never start solved
      }
      return `<p>${inc.power}</p><p>Turn each wheel until the symbols read first to last. Every symbol is used once.</p>
        <p><b>Start here:</b> two clues in your crew say exactly which wheel a symbol goes on. Set those first, then work out the rest.</p>
        <div class="lock">${draft.order.map((g, i) => `<div><button data-turn="${i}" data-by="-1" id="dial-up${i}" aria-label="Wheel ${i + 1} up"><svg viewBox="0 0 20 12"><path d="M3 10l7-7 7 7"/></svg></button>
          <div class="wheel" data-wheel="${i}" role="img" aria-label="${wheelName(i, g)}">${wheelFace(g)}</div>
          <button data-turn="${i}" data-by="1" id="dial-down${i}" aria-label="Wheel ${i + 1} down"><svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7"/></svg></button><b>${i + 1}</b></div>`).join('')}</div>
        <button class="go" id="breakers" data-send>Throw the breakers</button>`;
    }
    if (n === 2) {
      return `<p><b>Set the three dials, then fire the engine.</b> If a try is wrong, you’ll see which dials were right.</p>
        <div class="duo dials"><div>${DIALS.map(([k, label, unit, lo, hi, step]) => `<div class="dial"><output id="out-${k}">${dialText([k, label, unit], p)}</output><p>${HOW[k]}</p><button data-dial="${k}" data-by="-${step}" aria-label="${label} down">−</button><input type="range" id="dial-${k}" aria-label="${label}" min="${lo}" max="${hi}" step="${step}" value="${draft[k] || 0}"><button data-dial="${k}" data-by="${step}" aria-label="${label} up">+</button></div>`).join('')}</div>
        <div><div id="cockpit">${Art.compass(draft.heading || 0, draft.angle || 0)}</div><p class="ends"><span>Heading</span><span>Entry angle</span></p></div></div>
        <button class="go" data-send>Fire the engine</button>`;
    }
    const voters = s => state.players.filter(x => x.vote === s && !x.away).map(x => esc(x.name)).join(', ');
    const need = Math.floor(p.active().length / 2) + 1;
    return `<p><b>Find the site with nothing wrong with it.</b> Of the other two, one will hurt and one will destroy the ship.</p>
      <p class="once">You get one try. ${p.live ? `When ${need} of you vote for the same site, it is final.` : 'Your choice is final.'}</p>
      <div class="sites">${Mission.SITES.map((s, i) => `<button data-site="${i}" aria-pressed="${draft.site === i}" class="${draft.site === i ? 'on' : ''}"><h3>${s}</h3><small>${voters(i) || 'No votes'}</small></button>`).join('')}</div>
      <button class="go" data-send ${draft.site === undefined ? 'disabled' : ''}>${draft.site === undefined ? 'Tap a landing site' : `${p.live ? 'Vote to land' : 'Land'} at ${Mission.SITES[draft.site]}`}</button>`;
  }

  function click(d, p) {
    if (d.mode) p.draft.mode = d.mode;
    else if (d.room) { if (p.draft.mode === 'cross') cross(p, +d.room); else p.draft.room = +d.room; }
    else if (d.turn) { turnWheel(p, +d.turn, +d.by); return 'drawn'; }
    else if (d.site) p.draft.site = +d.site;
    else if (d.dial) {
      const [, , , lo, hi, step] = DIALS.find(x => x[0] === d.dial);
      const span = hi - lo + step, v = (p.draft[d.dial] || 0) + +d.by;
      p.draft[d.dial] = d.dial === 'heading' ? (v + span) % span : Math.min(hi, Math.max(lo, v));
    }
  }

  function send({ n, stage: s, draft }) {
    if (n === 0) {
      const ok = draft.room === s.answer, name = Mission.ROOMS[draft.room];
      return { ok, clear: true, body: ok ? `found it: the ${name}.` : `tried the ${name}. It was fine.` };
    }
    if (n === 1) {
      const right = draft.order.filter((g, i) => g === s.order[i]).length;
      return { ok: right === 6, body: right === 6 ? 'threw the breakers. The lights are back.' : `tried ${draft.order.map(g => Mission.GLYPHS[g]).join(', ')}. ${right} of 6 in the right place.` };
    }
    if (n === 2) {
      const good = DIALS.filter(([k]) => (draft[k] || 0) === s[k]).map(x => x[1].toLowerCase());
      const tried = `${draft.heading || 0}°, ${draft.burn || 0} seconds, ${draft.angle || 0}°`;
      return { ok: good.length === 3, body: good.length === 3 ? 'set the course. Earth is dead ahead.' : `tried ${tried}. ${good.length ? `Correct so far: ${good.join(' and ')}.` : 'None of the three is right.'}` };
    }
    return { vote: draft.site };
  }

  function mount(el, puzzle) {
    let grip = null; // which wheel is being dragged, and from where
    // Dragging a dial must not redraw the dial being dragged.
    el.addEventListener('input', e => {
      const k = e.target.id.replace('dial-', ''), d = DIALS.find(x => x[0] === k);
      if (!d) return;
      const p = puzzle();
      p.draft[k] = +e.target.value;
      $(`out-${k}`).textContent = dialText(d, p);
      $('cockpit').innerHTML = Art.compass(p.draft.heading || 0, p.draft.angle || 0);
      el.shown = null;
    });
    el.addEventListener('pointerdown', e => {
      const wheel = e.target.dataset.wheel;
      grip = wheel === undefined ? null : { i: +wheel, y: e.clientY };
      Game.dragging = e.target.type === 'range' || Boolean(grip);
    });
    addEventListener('pointermove', e => {
      if (!grip) return;
      const steps = Math.trunc((grip.y - e.clientY) / 30);
      if (!steps || !$('breakers')) return;
      turnWheel(puzzle(), grip.i, steps % 6);
      grip.y -= steps * 30;
    });
    for (const done of ['pointerup', 'pointercancel']) addEventListener(done, () => { Game.dragging = false; grip = null; });
  }

  window.Game = {
    id: 'return-to-earth', art: Art, dragging: false,
    build: Mission.build, deal: Mission.deal,
    stages: Mission.STAGES, parts: ['Damage', 'Power', 'Course', 'Landing'],
    outcome: { safe: 'Home safe', rough: 'Rough landing', lost: 'Ship lost' },
    result: (m, choice) => m.stages[3].quality[choice],
    choiceFor: (m, how) => m.stages[3].quality.indexOf(how),
    bots: ['Reyes', 'Lindqvist'],
    crewNames: ['The Night Owls', 'Zero Gravity Club', 'Orbit Happens', 'Space Cadets', 'The Loose Screws', 'Meteor Dodgers', 'Snack Module', 'The Spare Parts', 'Moon Shift', 'Cosmic Interns', 'Duct Tape Heroes', 'Last Known Signal', 'Airlock Holmes', 'The Soft Landings', 'Planet of the Snacks', 'Oxygen Optional'],
    words: {
      mission: 'mission', board: 'crew board', aboard: 'You are aboard', ready: 'ready for launch', begin: 'Get to work',
      wrong: 'Wrong. 45 seconds of air gone.', hint: 'Get a hint for 1 minute of air', left: 'air left', choice: 'landing site', ranOut: 'Ran out of air',
      allDone: 'Everyone is down', underWay: 'The mission is under way', nobodyWon: '<h2>No ship made it home</h2><p>Every crew is safe in a lifeboat.</p>',
      order: 'Safe landings come first, then rough ones. Ties go to the fastest time, including penalties.',
      playing: 'still flying', people: 'people aboard', race: 'The race home', who: 'Who’s aboard'
    },
    levels: [
      [.5, '', 'steady', null],
      [.25, 'thin', 'getting thin', 'Half your oxygen is gone.'],
      [.1, 'low', 'low', 'Only a quarter of your oxygen left.'],
      [0, 'low', 'critical', 'Oxygen critical. Decide now!']
    ],
    meter(share, left, word) {
      $('needle').style.transform = `rotate(${share * 180 - 90}deg)`;
      $('airState').textContent = `${Math.ceil(share * 100)}%, ${word}`;
    },
    how: [
      ['breach', 'Something goes wrong. It could be a rock, a fire or a solar storm.'],
      ['face', 'Everyone sees different clues on their own screen. The only way through is to talk.'],
      ['cruise', 'Find the damage, restart the power and set a course before the air runs out.'],
      ['safe', 'Choose where to land. You get one try, and there are three ways it can end.']
    ],
    drawn, spoken: text => text.replace(/\{(\d)\}/g, (_, n) => `the ${Mission.GLYPHS[n]}`).replace(/^the /, 'The '),
    scene: (m, page) => ({
      sound: ['cruise', m.key, 'alert'][page], at: '.05s', // the shake lands with the blast
      art: page === 0 ? Art.panel('cruise') : page === 1 ? Art.panel(m.key) : Art.panel('face', 1),
      caption: m.incident.story[page], shout: page === 2 && m.incident.shout
    }),
    quiet: body => Boolean(markOf(body)),
    task, click, send, mount, drew: p => { if (p.n === 1) checkWheels(p); },
    ending(m, choice, how, late) {
      const inc = m.incident;
      return {
        art: Art.panel(how), title: late ? 'Out of air' : this.outcome[how],
        text: late ? 'The air ran out before you could land. You take to the lifeboat and leave the ship behind. A rescue crew finds you nine hours later, with plenty to discuss.' : inc.endings[how],
        choice: late ? 'None' : Mission.SITES[choice],
        why: !late && how !== 'safe' ? [`The safe site was ${Mission.SITES[m.stages[3].quality.indexOf('safe')]}. ${inc.damage}`] : []
      };
    }
  };
})();
