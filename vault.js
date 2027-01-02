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
        together: b => { noise(b, 'bandpass', 2400, 3600, 0, .3, .3, .1); run(b, .15, [392, 494, 587, 784]); },
        across: b => { [0, .1, .2, .3].forEach(t => tone(b, 'sine', 240 + t * 500, 160, t, .07, .25)); run(b, .45, [440, 554, 659]); },
        opened: b => { clunk(b, 0); clunk(b, .25); noise(b, 'lowpass', 500, 180, .5, 1.1, .5, .3); boom(b, 1.3); run(b, 1.4, [523, 659, 784]); },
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
  const role = p => { const r = Heist.ROLES[seatOf(p) % 10]; return p.live ? `<p class="role-note"><b>You are the ${r.name}.</b> ${r.job}</p>` : ''; };

  function planTask(p) {
    const { stage: s, draft } = p, set = draft.set || (draft.set = Array(9).fill(null));
    // Only your own pieces are pictured. A crewmate's stays a question mark even after they describe it, so the crew has to listen.
    const mine = Mission.deal(s.cards, p.active(), seatOf(p)), have = room => mine.some(c => c.room === room);
    const face = room => have(room) ? Art.piece(room, s.pieces[room]) : Art.blank(room);
    const tray = Heist.ROOMS.map((_, r) => r).filter(r => !set.includes(r)), full = !tray.length, held = draft.held;
    return `<p><b>Before you go in, you need the vault plan.</b> It was torn into nine pieces so that nobody could steal it, and your crew has all of them. You can only see your own. Crewmates have to describe theirs.</p>
      <p class="rule"><b>Every tear goes through a colored mark.</b> Two pieces belong side by side when they share the same mark, such as a red star. No mark is used twice.</p>
      <h3>How to do it</h3>
      <ol class="steps"><li>Start at the top left. That piece says “${Heist.EDGE}” for both its top and its left.</li><li>Look at the mark on its right side. Ask who has a piece with that mark on its <b>left</b>.</li><li>Keep going to the end of the row. To start the next row, match <b>bottom</b> to <b>top</b>.</li></ol>
      <p>${held !== undefined ? `Now tap a space for the <b>${Heist.ROOMS[held]}</b> piece.` : full ? 'Every piece has a place. Tap a piece to take it back.' : 'Tap a piece below, then tap the space where it goes.'}</p>
      <div class="plan">${set.map((r, i) => `<button data-place="${i}" aria-label="Row ${Math.floor(i / 3) + 1}, space ${i % 3 + 1}: ${r === null ? 'empty' : Heist.ROOMS[r]}">${r === null ? '<span>?</span>' : face(r)}</button>`).join('')}</div>
      ${tray.length ? `<div class="tray">${tray.map(r => `<button data-piece="${r}" aria-pressed="${held === r}" class="${held === r ? 'on' : ''}">${face(r)}<b>${Heist.ROOMS[r]}</b>${have(r) ? '' : `<small>A crewmate has it</small>`}</button>`).join('')}</div>` : ''}
      <button class="go" data-send ${full ? '' : 'disabled'}>${full ? 'Tape it together' : `${tray.length} ${tray.length === 1 ? 'piece' : 'pieces'} to go`}</button>`;
  }

  function floorTask(p) {
    const { stage: s, draft } = p;
    const marks = draft.marks || (draft.marks = []), path = draft.path || (draft.path = [Heist.START]);
    const mode = draft.mode || (draft.mode = 'mark'), here = path[path.length - 1], there = here === Heist.VAULT;
    const tile = c => {
      const step = path.indexOf(c), bad = marks.includes(c), thing = s.things[c];
      return `<button data-square="${c}" class="${step >= 0 ? 'walked' : bad ? 'bad' : ''}${c === here ? ' here' : ''}" aria-label="${square(c)}${thing ? `, ${thing}` : ''}${c === Heist.START ? ', the way in' : c === Heist.VAULT ? ', the vault' : ''}${step >= 0 ? ', on your route' : bad ? ', marked as a trap' : ''}">${
        c === Heist.VAULT ? Art.door : thing ? Art.thing(thing) : ''}<small>${c === Heist.START ? 'Way in' : c === Heist.VAULT ? 'Vault' : thing || ''}</small>${bad && step < 0 ? '<i>✕</i>' : ''}${step >= 0 ? `<em>${step + 1}</em>` : ''}</button>`;
    };
    return `<p><b>The vault is on the far side of Crane’s art gallery, and the floor is full of traps.</b> Get from the way in (A5) to the vault (E1).</p>
      <p class="rule"><b>Every trap is in somebody’s clues.</b> If nobody has a clue about a square, it is safe. Only one safe route gets you all the way across.</p>
      <ol class="steps"><li>Read out your clues. Squares go by letter, then number: C2 is column C, row 2. Other clues name a thing on the floor, such as the ${Object.values(s.things).sort()[0]}.</li><li>Mark every trap.</li><li>Walk to the vault on the squares that are left. You can go up, down, left or right, but not diagonally.</li></ol>
      <div class="modes"><button data-mode="mark" aria-pressed="${mode === 'mark'}" class="${mode === 'mark' ? 'on' : ''}">Mark traps</button><button data-mode="walk" aria-pressed="${mode === 'walk'}" class="${mode === 'walk' ? 'on' : ''}">Walk</button></div>
      <p>${draft.note || (mode === 'mark' ? 'Tap a square to mark it as a trap. Tap again to clear it.' : there ? 'You have reached the vault door.' : `You are on ${square(here)}. Tap a square next to it to step there.`)}</p>
      <div class="floor"><span></span>${[...'ABCDE'].map(l => `<b>${l}</b>`).join('')}${[0, 1, 2, 3, 4].map(r => `<b>${r + 1}</b>${[0, 1, 2, 3, 4].map(c => tile(r * 5 + c)).join('')}`).join('')}</div>
      <button data-restart ${path.length > 1 ? '' : 'disabled'}>Start the walk again</button>
      <button class="go" data-send ${there ? '' : 'disabled'}>${there ? 'Cross the gallery' : 'Walk to the vault first'}</button>`;
  }

  function riddleTask(p) {
    const { stage: s, draft } = p, set = draft.set || (draft.set = Array(5).fill(null)), row = draft.row || (draft.row = Array(5).fill(null));
    if (draft.at === undefined) draft.at = 0;
    const mine = Mission.deal(s.cards, p.active(), seatOf(p)), name = l => Heist.RIDDLES[l][0], color = e => Heist.ENVELOPES[e];
    const answered = !set.includes(null), ordered = !row.includes(null), full = answered && ordered, letter = e => set[e] ? Heist.first(set[e]) : '?';
    const words = e => { const c = mine.find(x => x.envelope === e); return c ? c.text.replace(/^\w+ riddle: /, '') : '<i>A crewmate has this one. Ask them to read it out.</i>'; };
    return `<p><b>You made it to the vault door, and it wants a password.</b> Crane keeps forgetting it, so he hid it in five riddles.</p>
      <p class="rule"><b>The first letters of the five answers spell the password, but only in the right order.</b> The same letters make more than one word, so you need the order clues too.</p>
      <ol class="steps"><li>Read out your riddles and your order clues. Your crew has the rest.</li><li>Tap a riddle, then tap the picture that answers it.</li><li>Use the order clues to put the five riddles in order.</li></ol>
      <h3>The riddles</h3>
      <div class="riddles">${set.map((l, e) => `<button data-riddle="${e}" aria-pressed="${draft.at === e}" class="${draft.at === e ? 'on' : ''}">${Art.envelope(e, letter(e))}<span><b>${cap(color(e))} riddle${l ? `: ${name(l)}` : ''}</b><span>${words(e)}</span></span></button>`).join('')}</div>
      <p>Choose the answer to the <b>${color(draft.at)} riddle</b>:</p>
      <div class="wall">${s.wall.map(l => `<button data-answer="${l}" class="${set.includes(l) ? 'used' : ''}">${Art.object(l)}<b>${name(l)}</b></button>`).join('')}</div>
      <h3>The order</h3>
      <p>${ordered ? 'Tap a riddle to take it out of the row.' : 'Tap the riddles below in order, from first to last. Tap one in the row to take it out.'}</p>
      <div class="order">${row.map((e, i) => `<button data-spot="${i}" ${e === null ? 'disabled' : ''} aria-label="${cap(Heist.ORDINAL[i])}: ${e === null ? 'empty' : `${color(e)} riddle`}">${e === null ? '<span>?</span>' : Art.envelope(e, letter(e))}<small>${Heist.ORDINAL[i]}</small></button>`).join('')}</div>
      ${ordered ? '' : `<div class="order loose">${[0, 1, 2, 3, 4].filter(e => !row.includes(e)).map(e => `<button data-next="${e}">${Art.envelope(e, letter(e))}<small>${color(e)}</small></button>`).join('')}</div>`}
      <button class="go" data-send ${full ? '' : 'disabled'}>${full ? `Say “${row.map(letter).join('')}”` : answered ? 'Put the riddles in order' : 'Answer all five riddles'}</button>`;
  }

  function crownTask(p) {
    const { stage: s, draft, state, esc } = p, pick = draft.pick;
    const votes = c => state.players.filter(x => x.vote === c && !x.away).map(x => esc(x.name)).join(', ');
    const need = Math.floor(p.active().length / 2) + 1;
    const cast = s.shown.map((_, c) => votes(c) && `<li><b>${votes(c)}</b>: crown ${c + 1}</li>`).join('');
    const facts = Heist.TRAITS.map((t, i) => {
      const all = s.cards.filter(c => c.use === t.key), got = all.filter(p.known);
      return `<div><h3>${['Metal', 'Stone', 'Picture on the band'][i]}</h3><ul>${got.map(c => `<li>${c.year}: <b>${c.look}</b></li>`).join('')}${got.length < all.length ? `<li><i>${all.length - got.length} more to find</i></li>` : ''}</ul></div>`;
    }).join('');
    return `<p><b>You are inside the vault, and there are six crowns. Only one is real.</b> The others are fakes, made to fool anyone who breaks in. You have only ever seen the crown in an old brown photo, so you need its history.</p>
      <p class="rule"><b>The real crown has been changed over the years.</b> Its metal, its stone and the picture on its band each changed twice. Only the latest change shows how it looks today.</p>
      <ol class="steps"><li>Put together the history of each part, and find its latest year.</li><li>Find the one crown that matches all three.</li><li>Watch out: two of the fakes set off the alarm.</li></ol>
      <div class="past">${facts}</div>
      <div class="crowns">${s.shown.map((x, i) => `<button data-crown="${i}" aria-pressed="${pick === i}" class="${pick === i ? 'on' : ''}">${Art.crown(x)}<b>Crown ${i + 1}</b><small>${Heist.looks(x)}</small></button>`).join('')}</div>
      <p class="once">You get one try. ${p.live ? `When ${need} of you choose the same crown, it is final.` : 'Your choice is final.'}</p>
      ${cast ? `<ul class="cast">${cast}</ul>` : ''}
      <button class="go" data-send ${pick === undefined ? 'disabled' : ''}>${pick === undefined ? 'Choose a crown' : `Take crown ${pick + 1}`}</button>`;
  }
  const task = p => role(p) + [planTask, floorTask, riddleTask, crownTask][p.n](p);

  function click(d, { draft }) {
    if (d.piece) draft.held = draft.held === +d.piece ? undefined : +d.piece;
    else if (d.place) {
      const i = +d.place;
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
    cues: { right: ['together', 'across', 'opened'], click: ['paper', 'step', 'click', 'gem'], end: { safe: 'home', rough: 'fake', lost: 'caught' } },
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
