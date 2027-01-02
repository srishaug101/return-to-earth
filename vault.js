// The Midnight Heist: how its four puzzles look, work and end. The heists themselves are built in heist.js.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), Art = HeistArt, { cap, square } = Heist;
  const PIECE = /^(\w+) piece\. Top: (.+?)\. Right: (.+?)\. Bottom: (.+?)\. Left: (.+?)\.$/;
  // A piece of the plan is shown as a picture, with its marks in words beside it.
  const drawn = text => {
    const p = text.match(PIECE);
    return p ? `<span class="scrap">${Art.piece(Heist.ROOMS.indexOf(p[1]), p.slice(2))}<span><b>${p[1]} piece</b>${Heist.SIDES.map((s, i) => `<span>${s}: ${Art.mark(p[i + 2])}${p[i + 2]}</span>`).join('')}</span></span>` : text;
  };

  // ---------- Sounds ----------
  Sound.add(({ tone, noise, boom, siren, LONG, clip, bed }) => {
    const pluck = (b, f, at, vol = .3) => { tone(b, 'triangle', f, f * .99, at, .28, vol, .004); tone(b, 'sine', f / 2, f / 2, at, .32, vol * .8, .004); };
    // A tiptoe bass line that keeps going under the story.
    const sneak = (b, from = 0, vol = .26, step = .34) => { const line = [110, 0, 131, 0, 147, 156, 147, 0, 131, 0, 110, 0, 98, 104, 110, 0]; for (let t = from, i = 0; t < LONG; t += step, i++) if (line[i % 16]) pluck(b, line[i % 16], t, vol); for (let t = from + step; t < LONG; t += step * 2) noise(b, 'highpass', 7000, 7000, t, .04, vol * .35); };
    const bell = (b, f, at, vol = .25) => [1, 2, 3.01].forEach((k, i) => tone(b, 'sine', f * k, f * k, at, 1.9 / (i + 1), vol / (i * 2 + 1), .005));
    const run = (b, at, list, gap = .09, vol = .2) => list.forEach((f, i) => tone(b, 'triangle', f, f, at + i * gap, .5, vol));
    const clunk = (b, at, vol = .7) => { tone(b, 'sine', 170, 60, at, .16, vol); noise(b, 'bandpass', 1600, 700, at, .07, vol * .7, .003, 2); };
    return {
      scenes: {
        // Stacey's recordings (heist-sounds.js), and the heist music in between.
        town(b) { clip(b, 'crowned', .3, 1.1); clip(b, 'crowd', 1.9, 1.5, .5); },
        theft(b) { clip(b, 'sneaking', .2, 1); sneak(b, 5, .2); },
        midnight(b) { clip(b, 'pizza', .5, 1.4); sneak(b, .2, .09); },
        crew(b) { clip(b, 'sneaking', .2, 1); sneak(b, 5, .32, .28); },
        vault(b) { sneak(b, 0, .32, .28); }
      },
      effects: {
        paper: b => noise(b, 'bandpass', 3200, 1800, 0, .13, .35, .02, .8), step: b => { tone(b, 'sine', 210, 110, 0, .08, .35); noise(b, 'lowpass', 900, 300, 0, .05, .3); },
        click: b => { clunk(b, 0, .3); }, gem: b => tone(b, 'sine', 1180, 1560, 0, .16, .16),
        home: b => { run(b, 0, [392, 523, 659, 784, 1047], .13, .24); [523, 659, 784].forEach(f => tone(b, 'triangle', f, f, .8, 1.6, .15)); for (let i = 0; i < 12; i++) noise(b, 'bandpass', 1500 + Math.random() * 1500, 1400, .9 + i * .1, .05, .25, .003, 1.5); },
        fake: b => { run(b, 0, [392, 523, 659], .13); run(b, .75, [622, 587, 554, 523], .22, .2); }, caught: b => { siren(b, 0, .05); boom(b, .1); run(b, .6, [294, 277, 262, 196], .3, .22); },
        creak: b => tone(b, 'sawtooth', 190, 250, 0, .5, .05, .2, 700), owl: b => { tone(b, 'sine', 400, 370, 0, .22, .07, .05); tone(b, 'sine', 400, 350, .4, .5, .07, .08); }, munch: b => [0, .22, .44].forEach(t => noise(b, 'bandpass', 1300, 600, t, .09, .14, .01, 1.5)),
        air: b => { bell(b, 523, 0); bell(b, 523, .4); }, beep: b => { tone(b, 'square', 880, 880, 0, .07, .07, .01, 2000); tone(b, 'sine', 80, 40, 0, .25, .5); },
        work: b => { clunk(b, 0, .4); run(b, .1, [220, 262, 330]); }, lost: b => run(b, 0, [294, 277, 262, 196], .3)
      }
    };
  });

  // ---------- The puzzles ----------
  const seatOf = p => p.state.me ? p.state.me.seat : 0;
  const role = p => { const r = Heist.ROLES[seatOf(p) % 10]; return p.live ? `<p class="role-note"><b>You’re the ${r.name}:</b> ${r.job}</p>` : ''; };

  function planTask(p) {
    const { stage: s, draft } = p, set = draft.set || (draft.set = Array.from({ length: 9 }, (_, i) => s.given.includes(i) ? s.order[i] : null));
    // Only your own pieces are pictured. A crewmate's stays a question mark even after they describe it, so the crew has to listen.
    const mine = Mission.deal(s.cards, p.active(), seatOf(p)), have = room => mine.some(c => c.room === room);
    const face = room => have(room) ? Art.piece(room, s.pieces[room]) : Art.blank(room);
    const tray = Heist.ROOMS.map((_, r) => r).filter(r => !set.includes(r)), full = !tray.length, held = draft.held;
    return `<p><b>Put the torn vault plan back together.</b> Two pieces belong side by side when they share the same mark, such as a red star. Describe your pieces to each other.</p>
      <div class="duo"><div class="plan">${set.map((r, i) => `<button data-place="${i}" ${s.given.includes(i) ? 'disabled' : ''} aria-label="Row ${Math.floor(i / 3) + 1}, space ${i % 3 + 1}: ${r === null ? 'empty' : Heist.ROOMS[r]}">${r === null ? '<span>?</span>' : face(r)}</button>`).join('')}</div>
      <div class="pick"><p>${held !== undefined ? `Now tap a space for the <b>${Heist.ROOMS[held]}</b>.` : full ? 'Tap a piece to take it back.' : 'Tap a piece, then the space where it goes.'}</p>
      ${tray.length ? `<div class="tray">${tray.map(r => `<button data-piece="${r}" aria-pressed="${held === r}" aria-label="${Heist.ROOMS[r]}${have(r) ? '' : ', a crewmate has it'}" class="${held === r ? 'on' : ''}">${have(r) ? face(r) : '<span>?</span>'}<b>${Heist.ROOMS[r]}</b></button>`).join('')}</div>` : ''}
      <button class="go" data-send ${full ? '' : 'disabled'}>${full ? 'Tape it together' : `${tray.length} ${tray.length === 1 ? 'piece' : 'pieces'} to go`}</button></div></div>`;
  }

  function floorTask(p) {
    const { stage: s, draft } = p;
    const marks = draft.marks || (draft.marks = s.shown.slice()), path = draft.path || (draft.path = [Heist.START]);
    const mode = draft.mode || (draft.mode = 'mark'), here = path[path.length - 1], there = here === Heist.VAULT;
    const tile = c => {
      const step = path.indexOf(c), bad = marks.includes(c), thing = s.things[c];
      return `<button data-square="${c}" class="${step >= 0 ? 'walked' : bad ? 'bad' : ''}${c === here ? ' here' : ''}" aria-label="${square(c)}${thing ? `, ${thing}` : ''}${c === Heist.START ? ', the way in' : c === Heist.VAULT ? ', the vault' : ''}${step >= 0 ? ', on your route' : bad ? ', marked as a trap' : ''}">${
        c === Heist.VAULT ? Art.door : thing ? Art.thing(thing) : ''}<small>${c === Heist.START ? 'Start' : c === Heist.VAULT ? 'Vault' : thing || ''}</small>${bad && step < 0 ? '<i>✕</i>' : ''}${step >= 0 ? `<em>${step + 1}</em>` : ''}</button>`;
    };
    return `<p><b>Walk from the way in (A5) to the vault (E1) without touching a trap.</b> Mark every trap in your crew’s clues. Any square that is left is safe.</p>
      <div class="duo"><div class="floor"><span></span>${[...'ABCDE'].map(l => `<b>${l}</b>`).join('')}${[0, 1, 2, 3, 4].map(r => `<b>${r + 1}</b>${[0, 1, 2, 3, 4].map(c => tile(r * 5 + c)).join('')}`).join('')}</div>
      <div class="pick"><div class="modes"><button data-mode="mark" aria-pressed="${mode === 'mark'}" class="${mode === 'mark' ? 'on' : ''}">Mark traps</button><button data-mode="walk" aria-pressed="${mode === 'walk'}" class="${mode === 'walk' ? 'on' : ''}">Walk</button></div>
      <p>${draft.note || (mode === 'mark' ? 'Tap a square to mark a trap. Tap again to clear it.' : there ? 'You have reached the vault door.' : `You are on ${square(here)}. Tap a square next to it. No diagonal steps.`)}</p>
      <button data-restart ${path.length > 1 ? '' : 'disabled'}>Start the walk again</button>
      <button class="go" data-send ${there ? '' : 'disabled'}>${there ? 'Cross the gallery' : 'Walk to the vault first'}</button></div></div>`;
  }

  function riddleTask(p) {
    const { stage: s, draft } = p, set = draft.set || (draft.set = Array(5).fill(null)), row = draft.row || (draft.row = Array(5).fill(null));
    if (draft.at === undefined) draft.at = 0;
    const mine = Mission.deal(s.cards, p.active(), seatOf(p)), name = l => Heist.RIDDLES[l][0], color = e => Heist.ENVELOPES[e];
    const answered = !set.includes(null), ordered = !row.includes(null), full = answered && ordered, letter = e => set[e] ? Heist.first(set[e]) : '?';
    return `<p><b>Answer the five riddles and put them in order.</b> The first letter of each answer spells the password for the vault.</p>
      <div class="order riddles">${set.map((l, e) => `<button data-riddle="${e}" aria-pressed="${draft.at === e}" class="${draft.at === e ? 'on' : ''}">${Art.envelope(e, letter(e))}<small>${l ? name(l) : color(e)}</small></button>`).join('')}</div>
      <div class="duo"><div class="pick"><p>Answer to the <b>${color(draft.at)} riddle</b>:</p>
      <div class="wall">${s.wall.map(l => `<button data-answer="${l}" class="${set.includes(l) ? 'used' : ''}">${Art.object(l)}<b>${name(l)}</b></button>`).join('')}</div></div>
      <div class="pick"><p>${ordered ? 'Tap a riddle to take it out.' : 'Tap the riddles below in order:'}</p>
      <div class="order row">${row.map((e, i) => `<button data-spot="${i}" ${e === null ? 'disabled' : ''} aria-label="${cap(Heist.ORDINAL[i])}: ${e === null ? 'empty' : `${color(e)} riddle`}">${e === null ? `<span>${i + 1}</span>` : Art.envelope(e, letter(e))}</button>`).join('')}</div>
      ${ordered ? '' : `<div class="order loose">${[0, 1, 2, 3, 4].filter(e => !row.includes(e)).map(e => `<button data-next="${e}" aria-label="${color(e)} riddle">${Art.envelope(e, letter(e))}</button>`).join('')}</div>`}
      <button class="go" data-send ${full ? '' : 'disabled'}>${full ? `Say “${row.map(letter).join('')}”` : answered ? 'Put the riddles in order' : 'Answer all five riddles'}</button></div></div>`;
  }

  function crownTask(p) {
    const { stage: s, draft, state, esc } = p, pick = draft.pick;
    const votes = c => state.players.filter(x => x.vote === c && !x.away).map(x => esc(x.name)).join(', ');
    const need = Math.floor(p.active().length / 2) + 1;
    const cast = s.shown.map((_, c) => votes(c) && `<li><b>${votes(c)}</b>: crown ${c + 1}</li>`).join('');
    return `<p><b>Only one of these crowns is real.</b> Its metal, its stone and the picture on its band have all changed over the years. Find out how each looks today. Two of the fakes set off the alarm.</p>
      <div class="crowns">${s.shown.map((x, i) => `<button data-crown="${i}" aria-pressed="${pick === i}" class="${pick === i ? 'on' : ''}">${Art.crown(x)}<b>Crown ${i + 1}</b><small>${Heist.looks(x)}</small></button>`).join('')}</div>
      <p class="once">You get one try. ${p.live ? `When ${need} of you choose the same crown, it is final.` : 'Your choice is final.'}</p>
      ${cast ? `<ul class="cast">${cast}</ul>` : ''}
      <button class="go" data-send ${pick === undefined ? 'disabled' : ''}>${pick === undefined ? 'Choose a crown' : `Take crown ${pick + 1}`}</button>`;
  }
  const task = p => role(p) + [planTask, floorTask, riddleTask, crownTask][p.n](p);

  function click(d, { draft, stage }) {
    if (d.piece) draft.held = draft.held === +d.piece ? undefined : +d.piece;
    else if (d.place) {
      const i = +d.place;
      if (stage.given.includes(i)) return;
      if (draft.held !== undefined) { draft.set[i] = draft.held; draft.held = undefined; }
      else if (draft.set[i] !== null) { draft.held = draft.set[i]; draft.set[i] = null; }
    } else if (d.mode) { draft.mode = d.mode; draft.note = ''; }
    else if ('restart' in d) { draft.path = [Heist.START]; draft.note = ''; draft.mode = 'walk'; }
    else if (d.square) {
      const c = +d.square, path = draft.path, here = path[path.length - 1];
      draft.note = '';
      if (draft.mode === 'mark') {
        if (c === Heist.START || c === Heist.VAULT) draft.note = `${square(c)} is always safe.`;
        else if (path.includes(c)) draft.note = `${square(c)} is on your route. Step back first if it is a trap.`;
        else if (draft.marks.includes(c)) draft.marks = draft.marks.filter(x => x !== c);
        else draft.marks.push(c);
      } else if (c === here) { if (path.length > 1) path.pop(); }
      else if (path.includes(c)) draft.path = path.slice(0, path.indexOf(c) + 1);
      else if (!Heist.near(here).includes(c)) draft.note = `You are on ${square(here)}. You can only step to a square right next to it.`;
      else if (draft.marks.includes(c)) draft.note = `You marked ${square(c)} as a trap. Clear the mark first if you think it is safe.`;
      else path.push(c);
    } else if (d.riddle) draft.at = +d.riddle;
    else if (d.answer) {
      const was = draft.set.indexOf(d.answer);
      if (was >= 0) draft.set[was] = null; // each picture answers one riddle at most
      draft.set[draft.at] = d.answer;
      const next = [1, 2, 3, 4].map(k => (draft.at + k) % 5).find(i => draft.set[i] === null);
      if (next !== undefined) draft.at = next;
    } else if (d.next) draft.row[draft.row.indexOf(null)] = +d.next;
    else if (d.spot) draft.row[+d.spot] = null;
    else if (d.crown) draft.pick = +d.crown;
  }

  function send({ n, stage: s, draft }) {
    if (n === 0) {
      const right = draft.set.filter((r, i) => r === s.order[i]).length;
      return { ok: right === 9, body: right === 9 ? 'taped the vault plan back together.' : `tried to put the plan together. ${right} of 9 pieces ${right === 1 ? 'is' : 'are'} in the right place.` };
    }
    if (n === 1) {
      const miss = Heist.trip(s, draft.path);
      if (miss < 0) return { ok: true, body: `crossed the gallery: ${draft.path.map(square).join(', ')}.` };
      const c = draft.path[miss];
      draft.path = draft.path.slice(0, miss); draft.marks.push(c); draft.note = `${square(c)} is a trap. Everything before it is safe.`;
      return { ok: false, body: `stepped on ${square(c)} and hit a trap. ${miss === 1 ? 'That was the very first step.' : `The route is safe up to ${square(draft.path[miss - 1])}.`}` };
    }
    if (n === 2) {
      const word = draft.row.map(e => Heist.first(draft.set[e])).join('');
      if (word === s.word) return { ok: true, body: `said “${word}”, and the vault swung open.` };
      const right = draft.set.filter((l, e) => l === s.answers[s.order.indexOf(e)]).length, placed = draft.row.filter((e, i) => e === s.order[i]).length;
      return { ok: false, body: `said “${word}”. ${right} of 5 answers ${right === 1 ? 'is' : 'are'} right, and ${placed} of 5 riddles ${placed === 1 ? 'is' : 'are'} in the right place.` };
    }
    return { vote: draft.pick };
  }

  function ending(m, choice, how, late) {
    const s = m.stages[3], took = late ? null : s.shown[choice];
    const wrong = took ? Heist.TRAITS.map((t, i) => took[i] !== s.shown[s.real][i] && `the ${['metal', 'stone', 'picture'][i]} last changed in ${s.years[i][2]}, to ${i === 2 ? 'a ' : ''}${t.values[s.shown[s.real][i]]}`).filter(Boolean) : [];
    return {
      art: Art.panel(how, how === 'lost' ? null : took || s.shown[s.real]), title: late ? 'The pizza is gone' : Game.outcome[how],
      text: late ? 'You ran out of time. The guards come back, still wiping their fingers, and find you in the mansion. You all get away over the garden wall, but the crown stays with Crane.'
        : how === 'safe' ? 'You carry the Comet Crown home to Marrow Bay before the last slice is eaten. In the morning a ten-year-old tries it on, and it is far too big, just as it always was.'
        : how === 'lost' ? 'The alarm screams the moment you touch it. The guards come running, pizza still in hand. You all get away over the garden wall, but with empty hands.'
        : 'Nobody sees you leave. Then it starts to rain, and the paint runs off your crown. It is a fake. At least Crane has to explain to the police why he owns so many copies of a stolen crown.',
      choice: late ? 'Nothing' : `Crown ${choice + 1}`,
      why: how === 'safe' ? [] : [
        ...(!late && how === 'lost' ? [`Every crown ${s.wireText} was wired to the alarm.`] : []),
        `The real one was crown ${s.real + 1}: ${Heist.looks(s.shown[s.real]).toLowerCase()}.${wrong.length ? ` ${cap(wrong.join(', and '))}.` : ''}`
      ]
    };
  }

  window.Game = {
    id: 'midnight-heist', art: Art, dragging: false, drawn,
    build: Heist.build, deal: Mission.deal, result: Heist.result, choiceFor: Heist.choiceFor,
    stages: Heist.STAGES, parts: ['Plan', 'Gallery', 'Riddles', 'Crown'],
    outcome: { safe: 'You got the crown', rough: 'You took a fake', lost: 'Nearly caught' },
    bots: ['Dot', 'Ziggy'],
    crewNames: ['The Cat Burglars', 'Tiptoe Club', 'Ocean’s Several', 'The Soft Shoes', 'Vault Disney', 'The Quiet Ones', 'Sneaky Peas', 'Crown Jewels', 'The Night Owls', 'Smooth Operators', 'Safe Crackers', 'The Sock Masks', 'Lightly Armed', 'The Usual Friends', 'Steal Magnolias', 'Extra Cheese'],
    words: {
      mission: 'heist', board: 'crew board', aboard: 'You are in the getaway van', ready: 'ready to sneak in', begin: 'Start the heist',
      wrong: 'Wrong. The guards eat for 45 seconds.', hint: 'Get a hint for 1 minute', left: 'of pizza left', choice: 'taken from the vault', ranOut: 'Ran out of time',
      allDone: 'The heist is over', underWay: 'The heist is under way', nobodyWon: '<h2>Nobody got the crown</h2><p>Compare notes. Who came closest?</p>',
      order: 'Crews with the real crown come first, then crews with a fake. Ties go to the fastest time, including penalties.',
      playing: 'still inside', people: 'people in the van', race: 'The race for the crown', who: 'Who’s in the van'
    },
    levels: [[.5, '', '', null], [.25, 'thin', '', 'Half the pizza is gone.'], [.1, 'low', '', 'Only two slices left.'], [0, 'low', '', 'Last slice. Decide now!']],
    meter(share, left) {
      const mins = Math.ceil(left / 60);
      for (let i = 0; i < 8; i++) $(`slice${i}`).style.display = share * 8 > i ? '' : 'none';
      $('airState').textContent = `gone in ${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
    },
    how: [
      ['theft', 'Silas Crane has stolen the Comet Crown. Your crew has come to take it back.'],
      ['face', 'Each of you is a specialist, with different clues on your own screen. The only way in is to talk.'],
      ['clues', 'Piece together the torn vault plan, cross the trapped gallery and answer the riddles at the vault door.'],
      ['safe', 'Choose the real crown from six. You get one try, and there are three ways it can end.']
    ],
    cues: { click: ['paper', 'step', 'click', 'gem'], end: { safe: 'home', rough: 'fake', lost: 'caught' } },
    // Every minute or so, the sleeping house makes a noise.
    mood() {
      const now = Date.now();
      if (!this.next) this.next = now + 20000;
      if (now < this.next) return;
      this.next = now + 40000 + Math.random() * 35000;
      Sound.play(['creak', 'owl', 'munch'][Math.floor(Math.random() * 3)]);
    },
    scenes: 5,
    scene(m, page) {
      const [sound, move] = [['town', 'still'], ['theft', 'still'], ['midnight', 'still'], ['crew', 'still'], ['vault', 'alarm']][page];
      return { sound, move, art: Art.panel(['crown', 'theft', 'pizza', 'crew', 'vault'][page]), caption: m.story[page], shout: page === 2 && 'Pizza break!' };
    },
    task, click, send, ending
  };
})();
