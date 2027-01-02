// Sunken City: how its four puzzles look, work and end. The rescues themselves are built in city.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), Art = CityArt, { cap } = City;
  const drawn = text => text.replace(/\{(\d)\}/g, (_, n) => Art.glyph(+n));
  const spoken = text => cap(text.replace(/\{(\d)\}\{(\d)\}/g, (_, a, b) => `${City.GLYPHS[a]} + ${City.GLYPHS[b]}`).replace(/\{(\d)\}/g, (_, n) => `the ${City.GLYPHS[n]}`));
  const names = two => two.map(i => `the ${City.THINGS[i].name}`).join(' and ');

  // ---------- Sounds ----------
  const PITCH = [0, 262, 330, 392, 523, 659];
  Sound.add(({ tone, noise, boom, LONG, clip, bed }) => {
    const deep = (b, vol = .2) => { noise(b, 'lowpass', 300, 300, 0, LONG, vol, 1.2); tone(b, 'sine', 58, 58, 0, LONG, vol * .8, 1.5); };
    const blips = (b, from, to, gap = .9) => { for (let t = from; t < to; t += gap * (.4 + Math.random())) { const f = 300 + Math.random() * 500; tone(b, 'sine', f, f * 2.1, t, .09, .09); } };
    const ping = (b, at, vol = .2) => { tone(b, 'sine', 1180, 1160, at, 1.5, vol, .005); tone(b, 'sine', 1180, 1160, at + .55, 1.3, vol * .3, .005); };
    const ring = (b, f, at, vol = .3) => [1, 2, 3.01, 4.2].forEach((k, i) => tone(b, 'sine', f * k, f * k, at, 1.7 / (i + 1), vol / (i * 1.8 + 1), .005));
    const song = (b, at, vol = .25) => [[240, 420, 1.1], [420, 300, .9], [300, 560, 1.4]].forEach(([f, g, d], i) => tone(b, 'sine', f, g, at + i * 1.15, d, vol, .25));
    const harp = (b, at, list, gap = .12) => list.forEach((f, i) => tone(b, 'triangle', f, f, at + i * gap, 1.1, .17));
    const groan = (b, at) => { tone(b, 'sawtooth', 62, 44, at, 1.8, .3, .2, 240); tone(b, 'sawtooth', 93, 70, at + .1, 1.5, .16, .2, 300); };
    return {
      scenes: {
        // Stacey's recordings (city-sounds.js). The propeller is the submarine, so it runs quietly through the whole story.
        descend() { bed('propeller', .6); },
        city() { bed('propeller', .3); },
        whale(b) { bed('propeller', .12); for (let t = .3; t < LONG * 3; t += 7.5) clip(b, 'whale', t, .45, .2); },
        gate() { bed('propeller', .2); bed('suckers', 1.2, 0, .1); },
        ready(b) { bed('propeller', .6); for (let t = 1.5; t < LONG * 3; t += 11) clip(b, 'whale', t, .14, .2); }
      },
      effects: {
        bell1: b => ring(b, PITCH[1], 0), bell2: b => ring(b, PITCH[2], 0), bell3: b => ring(b, PITCH[3], 0), bell4: b => ring(b, PITCH[4], 0), bell5: b => ring(b, PITCH[5], 0),
        stone: b => { noise(b, 'bandpass', 700, 420, 0, .09, 1, .004, 2); tone(b, 'sine', 210, 120, 0, .09, .4); },
        blip: b => tone(b, 'sine', 420, 940, 0, .09, .3), thud: b => { tone(b, 'sine', 130, 60, 0, .16, .7); noise(b, 'lowpass', 600, 200, 0, .1, .4); },
        gates: b => { groan(b, 0); boom(b, .7); harp(b, 1, [392, 523, 659]); }, found: b => { ping(b, 0, .3); ping(b, .35, .3); harp(b, .8, [440, 554, 659]); },
        freed: b => { [523, 659, 784].forEach((f, i) => ring(b, f, i * .18, .24)); song(b, .7, .16); },
        surface: b => { noise(b, 'bandpass', 500, 3800, 0, 1, .7, .5); harp(b, .7, [262, 330, 392, 523, 659, 784], .13); song(b, 1.3, .14); },
        bumpy: b => { [0, .35, .8].forEach(t => { tone(b, 'sine', 140, 50, t, .2, .7); noise(b, 'bandpass', 900, 400, t, .12, .6); }); noise(b, 'bandpass', 400, 2600, 1, .9, .5, .4); harp(b, 1.7, [330, 311, 392], .22); },
        shut: b => { groan(b, 0); groan(b, .6); boom(b, 1.4); blips(b, 1.9, 4, .3); [262, 233, 196, 147].forEach((f, i) => tone(b, 'triangle', f, f, 1.9 + i * .3, 1, .22)); },
        creak: b => groan(b, 0), drift: b => blips(b, 0, 1.2, .2), far: b => song(b, 0, .07),
        air: b => { groan(b, 0); ping(b, .4, .3); ping(b, .9, .3); }, beep: b => { ping(b, 0, .16); tone(b, 'sine', 80, 40, 0, .25, .5); },
        work: b => { ping(b, 0, .2); harp(b, .1, [196, 294, 392]); }, lost: b => groan(b, 0)
      }
    };
  });

  // ---------- The puzzles ----------
  function task(p) {
    const { n, stage: s, draft, mission: m, state, esc } = p;
    if (n === 0) {
      const set = draft.set || (draft.set = [null, null, null, null]);
      if (draft.at === undefined) draft.at = 0;
      const full = !set.includes(null);
      return `<p><b>The sea gate is shut, and ${m.who.short} is trapped on the other side.</b> The carvings on it are words in the language of Ossira.</p>
        <p class="rule"><b>Every clue shows two carvings and two words, but not which is which.</b> Either carving could be either word.</p>
        <p>The gate opens for anyone who can write this in carvings:</p>
        <p class="ask-for">“${cap(City.WORDS[s.ask[0]])} ${City.WORDS[s.ask[1]]}, ${City.WORDS[s.ask[2]]} ${City.WORDS[s.ask[3]]}”</p>
        <h3>How to work them out</h3>
        <ol class="steps"><li>Find two clues that share a word, such as “${City.WORDS[s.ask[0]]}”.</li><li>The carving that is in both clues must be that word.</li><li>The carving left over in each clue is the other word.</li></ol>
        <div class="slots">${set.map((g, i) => `<button data-slot="${i}" aria-pressed="${draft.at === i}" class="${draft.at === i ? 'on' : ''}">${g === null ? '<span class="blank">?</span>' : Art.glyph(g)}<b>${City.WORDS[s.ask[i]]}</b></button>`).join('')}</div>
        <p>Choose the carving for “<b>${City.WORDS[s.ask[draft.at]]}</b>”:</p>
        <div class="stones">${City.GLYPHS.map((g, i) => `<button data-glyph="${i}">${Art.glyph(i)}<small>${g}</small></button>`).join('')}</div>
        <button class="go" data-send ${full ? '' : 'disabled'}>${full ? 'Press the carvings' : 'Choose four carvings'}</button>`;
    }
    if (n === 1) {
      const turns = draft.turns || (draft.turns = []), k = turns.length, here = k < 5 && s.doors[k][City.room(turns)], who = m.who.short;
      const heard = (key, i) => p.known(s.cards.find(c => c[key] === i));
      const missing = p.live ? 'ask your crew' : 'not heard yet';
      return `<p><b>You are inside the city. ${cap(who)} came through these tunnels and got trapped in one of the six rooms at the bottom.</b> Take the same turns to find out which room.</p>
        <p>The tunnel forks five times. At every fork there are two doors, and ${who} went through the one with something nice coming out of it.</p>
        <div class="trail"><div><h3>What ${who} followed</h3><ol class="steps">${s.lures.map((l, i) => `<li>${cap(City.ORDINAL[i])} fork: ${heard('fork', i) ? `<b>${City.LURES[l]}</b>` : `<i>${missing}</i>`}</li>`).join('')}</ol></div>
        <div><h3>Which doors it comes from</h3><ul class="steps">${City.LURES.map((l, i) => `<li>${cap(l)}: ${heard('lure', i) ? `<b>${City.SIGNS[s.signs[i]]}</b>` : `<i>${missing}</i>`}</li>`).join('')}</ul></div></div>
        <div id="tunnels">${Art.tunnels(s.doors, turns)}</div>
        ${here ? `<p><b>You are at the ${City.ORDINAL[k]} fork.</b> Which door did ${who} take?</p>
        <div class="doors">${here.map((g, t) => `<button data-door="${t}">${Art.sign(g)}<span>${t ? 'Right' : 'Left'}: <b>${City.SIGNS[g]}</b></span></button>`).join('')}</div>` : `<p>Your turns lead to room <b>${City.ROOMS[City.room(turns)]}</b>.</p>`}
        <button data-back ${k ? '' : 'disabled'}>Go back one fork</button>
        <button class="go" data-send ${k === 5 ? '' : 'disabled'}>${k === 5 ? `Search room ${City.ROOMS[City.room(turns)]}` : `${5 - k} ${k === 4 ? 'fork' : 'forks'} to go`}</button>`;
    }
    if (n === 2) {
      const notes = draft.notes || (draft.notes = []);
      const line = i => { const c = s.cards.find(x => x.spot === i); return `<li>${p.known(c) ? `<b>${c.text}</b>` : `<i>${p.live ? 'Ask your crew for the' : 'Not heard yet: the'} ${City.ORDINAL[i]} note</i>`}</li>`; };
      return `<p><b>You found ${m.who.who}, behind locked palace doors.</b> Play the song of the bells to open them. It has six notes.</p>
        <p>Start with the first note. Then count up or down from the note you just played. Bell 1 is the lowest and bell 5 is the highest.</p>
        <ol class="steps">${[0, 1, 2, 3, 4, 5].map(line).join('')}</ol>
        <div id="tune">${Art.tune(notes)}</div>
        <div class="bells">${[1, 2, 3, 4, 5].map(b => `<button data-bell="${b}" aria-label="Bell ${b}" ${notes.length > 5 ? 'disabled' : ''}>${Art.bell(b)}<b>${b}</b></button>`).join('')}</div>
        <div class="turn"><button data-undo ${notes.length ? '' : 'disabled'}>Undo a note</button><button data-hear ${notes.length ? '' : 'disabled'}>Hear it</button></div>
        <button class="go" data-send ${notes.length === 6 ? '' : 'disabled'}>${notes.length === 6 ? 'Play it to the doors' : `${6 - notes.length} ${notes.length === 5 ? 'note' : 'notes'} to go`}</button>`;
    }
    const out = draft.out || (draft.out = []);
    const votes = c => state.players.filter(x => x.vote === c && !x.away).map(x => esc(x.name)).join(', ');
    const need = Math.floor(p.active().length / 2) + 1;
    const cast = City.PAIRS.map((two, c) => votes(c) && `<li><b>${votes(c)}</b>: throw out ${names(two)}</li>`).join('');
    const weight = i => p.known(s.cards.find(c => c.text.includes(`The ${City.THINGS[i].name} weighs`)));
    return `<p><b>${cap(m.who.short)} is free, but now the submarine is too heavy to rise.</b> Throw out exactly two things.</p>
      <ol class="steps"><li>Find out how many kilos you have to lose.</li><li>Find out which three things you need for the way out. Keep those.</li><li>Of the other three, choose the two that are heavy enough together.</li></ol>
      <div class="cargo">${City.THINGS.map((t, i) => `<button data-thing="${i}" aria-pressed="${out.includes(i)}" class="${out.includes(i) ? 'on' : ''}">${Art.thing(i)}<b>${cap(t.name)}</b><small>${weight(i) ? `${s.kilos[i]} kilos` : p.live ? 'Ask your crew' : 'Weight not heard yet'}</small></button>`).join('')}</div>
      <p class="once">You get one try. ${p.live ? `When ${need} of you choose the same two things, it is final.` : 'Your choice is final.'}</p>
      ${cast ? `<ul class="cast">${cast}</ul>` : ''}
      <button class="go" data-send ${out.length === 2 ? '' : 'disabled'}>${out.length === 2 ? `Throw out ${names(out)}` : out.length ? 'Choose one more' : 'Choose two things'}</button>`;
  }

  let playing = [];
  function hear(notes) { playing.forEach(clearTimeout); playing = notes.map((b, i) => setTimeout(() => Sound.play(`bell${b}`), i * 420)); }

  function click(d, { draft }) {
    if (d.slot) draft.at = +d.slot;
    else if (d.glyph) {
      draft.set[draft.at] = +d.glyph;
      const next = [1, 2, 3].map(k => (draft.at + k) % 4).find(i => draft.set[i] === null);
      if (next !== undefined) draft.at = next;
    } else if (d.door) draft.turns.push(+d.door);
    else if ('back' in d) draft.turns.pop();
    else if (d.bell) { draft.notes.push(+d.bell); Game.cues.click[2] = `bell${d.bell}`; }
    else if ('undo' in d) { draft.notes.pop(); Game.cues.click[2] = 'blip'; }
    else if ('hear' in d) { hear(draft.notes); return 'drawn'; }
    else if (d.thing) {
      const i = +d.thing, was = draft.out.indexOf(i);
      if (was >= 0) draft.out.splice(was, 1); else { draft.out.push(i); if (draft.out.length > 2) draft.out.shift(); }
    }
  }

  function send({ n, stage: s, draft, mission: m }) {
    if (n === 0) {
      const right = draft.set.filter((g, i) => g === s.answer[i]).length;
      return { ok: right === 4, body: right === 4 ? 'wrote the words, and the sea gate opened.' : `tried ${draft.set.map(g => City.GLYPHS[g]).join(', ')}. ${right} of 4 ${right === 1 ? 'is' : 'are'} right.` };
    }
    if (n === 1) {
      const at = City.ROOMS[City.room(draft.turns)], miss = draft.turns.findIndex((t, i) => t !== s.turns[i]);
      if (City.room(draft.turns) === s.answer) return { ok: true, body: `found ${m.who.who} in room ${at}.` };
      draft.turns = draft.turns.slice(0, miss); // back to the last fork that was right
      return { ok: false, body: `searched room ${at}. Nobody there but an eel. ${miss ? `The first ${miss === 1 ? 'turn is' : `${miss} turns are`} right.` : 'The first turn is wrong.'}` };
    }
    if (n === 2) {
      const miss = draft.notes.findIndex((b, i) => b !== s.song[i]), ok = miss < 0;
      const body = ok ? `played the song: ${s.song.join(', ')}. The palace doors opened.` : `played ${draft.notes.join(', ')}. ${miss ? `The first ${miss === 1 ? 'note is' : `${miss} notes are`} right.` : 'The first note is wrong.'}`;
      if (!ok) draft.notes = draft.notes.slice(0, miss); // keep the part that was right
      return { ok, body };
    }
    return { vote: City.pairNo(draft.out) };
  }

  function ending(m, choice, how, late) {
    const s = m.stages[3], best = City.PAIRS[s.answer], two = late ? [] : City.PAIRS[choice], kilos = two.reduce((t, i) => t + s.kilos[i], 0);
    const shut = `The sea gate slams shut. You get out in the escape pod, but ${m.who.short} has to wait inside. It takes a bigger crew nine days to dig the gate open.`;
    const missed = two.filter(i => s.need.includes(i));
    return {
      art: Art.panel(how), title: late ? 'The tide has turned' : Game.outcome[how],
      text: late ? `You ran out of time. ${shut}` : how === 'lost' ? `The submarine rises a little, then sinks again. ${shut}` : how === 'safe' ? `The Marigold lifts off the sea floor and slips through the gate before the tide turns. ${m.who.safe}`
        : `You all get out, ${m.who.short} too, but it is a rough ride. ${missed.map(i => City.THINGS[i].rough).join(' ')}`,
      choice: late ? 'Nothing' : two.map(i => cap(City.THINGS[i].name)).join(', '),
      why: how === 'safe' ? [] : [
        ...(!late && how === 'lost' ? [`You threw out ${kilos} kilos. The submarine had to lose at least ${s.target}.`] : []),
        `The best choice was ${names(best)}: ${s.kilos[best[0]]} + ${s.kilos[best[1]]} = ${s.target} kilos, and you needed neither for the way out.`
      ]
    };
  }

  window.Game = {
    id: 'sunken-city', art: Art, dragging: false, drawn, spoken,
    build: City.build, deal: Mission.deal, result: City.result, choiceFor: City.choiceFor,
    stages: City.STAGES, parts: ['Gate', 'Trail', 'Song', 'Way out'],
    outcome: { safe: 'Everyone home', rough: 'A rough ride', lost: 'Gate shut' },
    bots: ['Marlowe', 'Ines'],
    crewNames: ['The Deep Enders', 'Snorkel Squad', 'Sea Legs', 'The Barnacles', 'Octopus Hugs', 'Submarine Sandwich', 'The Sofishticated', 'Current Affairs', 'Whale Done', 'The Bubble Club', 'Kelp Wanted', 'Salty Dogs', 'The Deep Thinkers', 'Shell Yeah', 'Seas the Day', 'Crab Walkers'],
    words: {
      mission: 'rescue', board: 'crew board', aboard: 'You are aboard the Marigold', ready: 'ready to dive', begin: 'Start the rescue',
      wrong: 'Wrong. 45 seconds closer to the tide.', hint: 'Get a hint for 1 minute', left: 'until the tide', choice: 'thrown out', ranOut: 'Ran out of time',
      allDone: 'The rescue is over', underWay: 'The rescue is under way', nobodyWon: '<h2>The gate shut on everyone</h2><p>Compare notes. Who came closest?</p>',
      order: 'Crews that got everyone home come first, then rough rides. Ties go to the fastest time, including penalties.',
      playing: 'still under water', people: 'people aboard', race: 'The race against the tide', who: 'Who’s aboard'
    },
    levels: [[.5, '', '', null], [.25, 'thin', '', 'Half your time is gone.'], [.1, 'low', '', 'The tide is turning soon.'], [0, 'low', '', 'The gate is closing. Decide now!']],
    meter(share, left) {
      $('tide').setAttribute('transform', `translate(0 ${-(1 - share) * 64})`);
      const mins = Math.ceil(left / 60);
      $('airState').textContent = `turns in ${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
    },
    how: [
      ['trapped', 'Pip, a baby whale, is trapped in a sunken city. Your crew has come to rescue her.'],
      ['face', 'Everyone holds different clues on their own screen. The only way through is to talk.'],
      ['clues', 'Read the carvings, follow the trail through the tunnels and play the song that opens the palace.'],
      ['safe', 'Choose what to throw out so the submarine can rise. You get one try, and there are three ways it can end.']
    ],
    cues: { right: ['gates', 'found', 'freed'], click: ['stone', 'drift', 'blip', 'thud'], end: { safe: 'surface', rough: 'bumpy', lost: 'shut' } },
    // Every minute or so, the sea reminds you it is there.
    mood() {
      const now = Date.now();
      if (!this.next) this.next = now + 20000;
      if (now < this.next) return;
      this.next = now + 40000 + Math.random() * 35000;
      Sound.play(['creak', 'drift', 'far'][Math.floor(Math.random() * 3)]);
    },
    scenes: 5,
    scene(m, page) {
      const [sound, move] = [['descend', 'still'], ['city', 'still'], ['whale', 'still'], ['gate', 'hit'], ['ready', 'alarm']][page];
      return { sound, move, at: '.1s', art: Art.panel(['descend', 'city', 'trapped', 'gate', 'crew'][page]), caption: m.story[page], shout: page === 2 && m.who.shout };
    },
    task, click, send, ending
  };
})();
