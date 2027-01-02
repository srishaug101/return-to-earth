// Builds a whole murder case from one number (the seed): who came, who did it, how, why, and who lied.
// Every crew in a race gets the same seed, so every crew gets the same case.
(function (root) {
  'use strict';
  const STAGES = ['When did the killer strike?', 'Open the study desk', 'Who is lying?', 'Name the killer'];
  const HOST = 'Augustus Thorne';

  // Eight people are on the guest list. Six come to each party.
  const GUESTS = [
    { name: 'Odette', full: 'Odette Marlow', job: 'opera singer', wears: 'red' },
    { name: 'Felix', full: 'Dr. Felix Adeyemi', job: 'family doctor', wears: 'white' },
    { name: 'Beatrix', full: 'Beatrix Lund', job: 'explorer', wears: 'green' },
    { name: 'Hugo', full: 'Hugo Castellane', job: 'art dealer', wears: 'purple' },
    { name: 'Mei', full: 'Mei Tanaka', job: 'chemist', wears: 'blue' },
    { name: 'Winston', full: 'Winston Pike', job: 'butler', wears: 'black' },
    { name: 'Clara', full: 'Clara Voss', job: 'novelist', wears: 'pink' },
    { name: 'Rafael', full: 'Rafael Ortiz', job: 'stage magician', wears: 'yellow' }
  ];
  const ROOMS = ['library', 'greenhouse', 'kitchen', 'ballroom', 'cellar', 'games room', 'chapel', 'map room'];

  // The opening in five scenes: the party, the toast, the attack, the body, and what the crew has to do.
  const ARRIVE = 'Thornfield Hall, late at night. Augustus Thorne has six guests to dinner. A storm has washed out the road, so nobody can leave.';
  const TOAST = 'Thorne lifts his glass. “To old friends,” he says. “Even the ones who want me dead.”';
  const TASK = 'One of these six guests is the murderer. You are the detectives. At midnight the road opens and the killer gets away. Find out who did it before then.';
  const METHODS = {
    glass: {
      title: 'the poisoned glass', place: 'the drinks tray', shout: 'Nobody leaves. One of you poisoned him!',
      story: [
        ARRIVE,
        TOAST,
        'He drinks. His face turns grey, and the glass slips from his hand.',
        'Augustus Thorne is dead. There is poison in his glass. This was murder.',
        TASK
      ],
      deed: 'someone slipped behind the drinks tray', brief: 'The killer went to the drinks tray and poisoned Thorne’s glass, some time before the toast.', did: 'poisoned the glass'
    },
    chandelier: {
      title: 'the falling chandelier', place: 'the chandelier winch', shout: 'Nobody leaves. One of you cut that rope!',
      story: [
        ARRIVE,
        TOAST,
        'Above him, a rope snaps. The chandelier comes down right on top of him.',
        'Augustus Thorne is dead. The rope was cut with a knife. This was murder.',
        TASK
      ],
      deed: 'someone climbed up to the chandelier winch', brief: 'The killer climbed to the winch and cut the chandelier’s rope almost through, some time before the toast.', did: 'cut the chandelier rope'
    },
    dark: {
      title: 'the blackout', place: 'the fuse box', shout: 'Nobody leaves. One of you did this!',
      story: [
        ARRIVE,
        TOAST,
        'Every light goes out. In the dark, somebody lifts a heavy candlestick.',
        'Augustus Thorne is dead. Somebody rigged the lights, then struck him down. This was murder.',
        TASK
      ],
      deed: 'someone crept down to the fuse box', brief: 'The killer rigged the fuse box some time before the toast, then struck when the lights went out.', did: 'rigged the lights and struck in the dark'
    }
  };

  // Why each of the two liars wanted Thorne gone. {n} is their first name.
  const MOTIVES = [
    'Thorne was about to reveal that {n} sold him forged paintings.',
    'Thorne had cut {n} out of his will that very morning.',
    'Thorne had been blackmailing {n} for eleven years.',
    'Thorne took the credit for {n}’s greatest discovery.',
    'Thorne was going to call in every penny {n} owed him.',
    'Thorne had found out that {n} was living under a false name.',
    'Thorne ruined {n}’s brother, and laughed about it at dinner.',
    'Thorne planned to sell the house that {n} was promised.'
  ];
  // What the innocent liar was really up to.
  const SECRETS = [
    'eating the whole top layer of the cake', 'losing a chess game to the parrot', 'phoning home to say goodnight to a cat',
    'practising the saxophone, badly', 'asleep under a pile of coats', 'trying on Thorne’s hats',
    'stealing the good soap', 'crying at the end of a romance novel'
  ];

  // Things a killer leaves behind. Each has a value that matches some people and not others.
  const TRACES = [
    { key: 'print', name: 'the footprint', values: ['a size 6', 'a size 8', 'a size 10', 'a size 12'],
      found: (v, at) => `A muddy footprint by ${at}. It is ${v}.`, fact: (n, v) => `${n}’s boots by the front door are ${v}.`, stale: 'The gardener swears that footprint was already there at breakfast.' },
    { key: 'scent', name: 'the handkerchief', values: ['violets', 'cigars', 'peppermint', 'turpentine'],
      found: (v, at) => `A handkerchief dropped by ${at}. It smells of ${v}.`, fact: (n, v) => `${n} always smells faintly of ${v}.`, stale: 'The maid says that handkerchief has been lying there since last week.' },
    { key: 'thread', name: 'the torn thread', values: ['velvet', 'silk', 'tweed', 'lace'],
      found: (v, at) => `A torn thread caught on ${at}. It is ${v}.`, fact: (n, v) => `${n}’s gloves are made of ${v}.`, stale: 'A photo from last summer shows that same thread hanging there.' },
    { key: 'ink', name: 'the ink stain', values: ['green', 'violet', 'brown', 'red'],
      found: (v, at) => `A smear of ${v} ink on ${at}.`, fact: (n, v) => `${n} signed the guest book in ${v} ink.`, stale: 'Thorne complained about that ink stain a month ago.' },
    { key: 'hand', name: 'the knot', values: ['left', 'right'],
      found: (v, at) => `A string knotted around ${at}, tied by someone ${v}-handed.`, fact: (n, v) => `${n} deals cards ${v}-handed.`, stale: 'The decorators say they tied that knot on Monday.' }
  ];

  // What is on the shelves in Thorne's study. Each kind has some that count and some that do not.
  const SHELVES = [
    { key: 'candle', many: 'candles', rule: 'Only count candles that are burning.' },
    { key: 'book', many: 'books', rule: 'Only count the red books. The rest are for show.' },
    { key: 'rose', many: 'roses', rule: 'Roses only count while they are standing up.' },
    { key: 'frame', many: 'portraits', rule: 'A frame with nobody in it is not a portrait.' },
    { key: 'owl', many: 'owls', rule: 'A sleeping owl does not count.' },
    { key: 'key', many: 'keys', rule: 'Only count gold keys. The dark ones are copies.' }
  ];
  const ORDINAL = ['first', 'second', 'third', 'fourth'];

  const time = m => `${8 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; // minutes after eight o'clock
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const runs = o => o > 0 ? `${o} minutes fast` : `${-o} minutes slow`;

  // Stage 1: work out the true time from clocks that disagree.
  function makeTime(rng, method, guests) {
    const five = (lo, hi) => rng.int(lo / 5, hi / 5) * 5;
    let dinner, wait, music, gap, answer;
    do { dinner = five(25, 50); wait = five(10, 30); music = five(15, 40); gap = five(5, 25); answer = dinner + wait + music + gap; } while (answer < 65 || answer > 145);
    const off = () => rng.pick([-20, -15, -10, 10, 15, 20]);
    const hall = off(); let kitchen; do { kitchen = off(); } while (kitchen === hall);
    const [watch] = rng.shuffle(guests), wrong = answer + rng.pick([-35, -25, 25, 30]);
    return {
      answer,
      cards: rng.shuffle([
        { from: 'Butler’s notebook', text: `Dinner began when the hall clock said ${time(dinner + hall)}.` },
        { from: 'Clockmaker’s bill', text: `The hall clock runs ${runs(hall)}.` },
        { from: 'The pianist', text: `I started playing ${wait} minutes after dinner began.` },
        { from: 'Sheet music', text: `The piece lasts ${music} minutes. It was played once, and then the music stopped.` },
        { from: 'The maid', text: `${cap(method.deed)} ${gap} minutes after the music stopped.` },
        { from: 'The cook', text: `When the music stopped, the kitchen clock said ${time(dinner + wait + music + kitchen)}.` },
        { from: 'Note on the kitchen wall', text: `This clock runs ${runs(kitchen)}.` },
        { from: 'A frightened guest', text: `I saw a shadow go past. ${watch.name}’s watch said ${time(wrong)}.` },
        { from: 'The coat room', text: `${watch.name}’s watch stopped last Tuesday. It has been wrong ever since.` },
        { from: 'Detective’s manual', text: 'A fast clock shows a later time than the real one. A slow clock shows an earlier one.' }
      ]),
      hints: [
        `Find out when the music stopped. The real time was ${time(dinner + wait + music)}.`,
        `Now add the ${gap} minutes the maid told you about.`
      ]
    };
  }

  // Stage 2: count the right things on the shelves to get a four-digit number.
  function makeDesk(rng) {
    const shelf = rng.shuffle([0, 1, 2, 3, 4, 5]).map(k => {
      const good = rng.int(2, 6), bad = rng.int(1, Math.min(3, 8 - good));
      return { kind: k, good, bad, items: rng.shuffle(Array.from({ length: good + bad }, (_, i) => i < good)) };
    });
    const used = rng.shuffle([0, 1, 2, 3, 4, 5]), extraAt = rng.int(0, 3), extra = rng.int(1, 3);
    const count = k => shelf.find(s => s.kind === k).good;
    const code = used.slice(0, 4).map((k, i) => count(k) + (i === extraAt ? extra : 0));
    const word = k => SHELVES[k].many;
    const notes = rng.shuffle(['Thorne’s diary, torn page', 'Note under the lamp', 'Letter to the locksmith', 'Written on a napkin', 'Back of a photograph']);
    return {
      code, shelf,
      cards: rng.shuffle([
        ...used.slice(0, 4).map((k, i) => ({ from: notes[i], text: `The ${ORDINAL[i]} number is how many ${word(k)} I have.` })),
        ...used.slice(0, 4).map(k => ({ from: 'Thorne’s house rules', text: SHELVES[k].rule })),
        { from: notes[4], text: `To fool burglars, I add ${extra} to the ${ORDINAL[extraAt]} number.` },
        { from: 'Letter to his sister', text: `Ignore the ${word(used[4])} and the ${word(used[5])}. I only collect them to annoy you.` }
      ]),
      hints: [
        `The first number is ${code[0]}.`,
        `The last number is ${code[3]}.`
      ]
    };
  }

  // Stage 3: exactly two of the six guests gave an alibi that cannot be true.
  function makeAlibis(rng, guests, T, killer, liar) {
    const rooms = rng.shuffle(ROOMS).slice(0, 6);
    const honest = rng.shuffle([0, 1, 2, 3, 4, 5].filter(g => g !== killer && g !== liar));
    const [a, b, c, d] = honest, name = g => guests[g].name;
    const swap = rng.pick([true, false]), locked = swap ? killer : liar, seen = swap ? liar : killer;
    const said = {};
    said[a] = said[b] = rooms[0]; said[c] = rooms[1]; said[d] = rooms[2]; said[locked] = rooms[3]; said[seen] = rooms[4];
    const five = (lo, hi) => rng.int(lo / 5, hi / 5) * 5;
    const alone = g => rng.pick([`At ${time(T)} I was in the ${said[g]}, all by myself.`, `At ${time(T)}? In the ${said[g]}. Nobody else was there.`, `At ${time(T)} I was alone in the ${said[g]}. I like the quiet.`]);
    const card = (g, text) => ({ from: `${name(g)}’s statement`, text });
    return {
      liars: [killer, liar].sort((x, y) => x - y), said,
      cards: rng.shuffle([
        card(a, `At ${time(T)} I was in the ${rooms[0]} with ${name(b)}.`), card(b, `At ${time(T)} ${name(a)} and I were in the ${rooms[0]} together.`),
        ...[c, d, locked, seen].map(g => card(g, alone(g))),
        { from: 'The housekeeper', text: `The ${rooms[3]} was locked from ${time(T - five(10, 25))} to ${time(T + five(10, 25))}. Nobody was inside.` },
        { from: 'The gardener', text: `At ${time(T)} I looked through the ${rooms[5]} window. The person in there was wearing ${guests[seen].wears}.` },
        { from: 'The maid', text: `At ${time(T)} I brought a candle to the ${rooms[1]}. The person there was wearing ${guests[c].wears}.` },
        { from: 'The cook', text: `At ${time(T)} I took a sandwich to the ${rooms[2]}. The person there was wearing ${guests[d].wears}.` }
      ]),
      hints: [
        `The ${rooms[3]} was locked at ${time(T)}, with nobody inside. Who says they were in there?`,
        `At ${time(T)} the gardener saw someone wearing ${guests[seen].wears} in the ${rooms[5]}. Who wears ${guests[seen].wears}, and where do they say they were?`
      ]
    };
  }

  // Stage 4: one of the two liars is the killer. Of three clues, only one is solid proof.
  function makeAccusation(rng, method, guests, killer, liar) {
    const suspects = rng.shuffle([killer, liar]);
    const [solid, shared, stale] = rng.shuffle(TRACES).slice(0, 3).map(t => ({ t, v: rng.shuffle(t.values) }));
    const K = guests[killer].name, L = guests[liar].name, at = method.place;
    const proofs = rng.shuffle([solid, shared, stale]);
    const found = x => ({ from: `Found by ${at}`, text: x.t.found(x.v[0], at) });
    const fact = (x, n, same) => ({ from: `About ${n}`, text: x.t.fact(n, x.v[same ? 0 : 1]) });
    return {
      suspects, killer, liar,
      proofs: proofs.map(p => p.t.name), solid: proofs.indexOf(solid), shared: proofs.indexOf(shared), stale: proofs.indexOf(stale),
      cards: rng.shuffle([
        found(solid), fact(solid, K, true), fact(solid, L, false),
        found(shared), fact(shared, K, true), fact(shared, L, true),
        found(stale), fact(stale, K, true), fact(stale, L, false),
        { from: 'A late witness', text: stale.t.stale }
      ]),
      hints: ['A clue that fits both suspects proves nothing. Neither does one that was there before the party.']
    };
  }

  function build(seed) {
    const rng = root.Mission.makeRng(seed);
    const key = rng.pick(Object.keys(METHODS)), method = METHODS[key];
    const guests = rng.shuffle(GUESTS.map((g, i) => ({ ...g, look: i }))).slice(0, 6);
    const [killer, liar] = rng.shuffle([0, 1, 2, 3, 4, 5]);
    const [m1, m2] = rng.shuffle(MOTIVES), secret = rng.pick(SECRETS);
    const when = makeTime(rng, method, guests);
    return {
      key, method, guests, killer, liar, secret, when: time(when.answer),
      motive: { [killer]: m1.replace('{n}', guests[killer].name), [liar]: m2.replace('{n}', guests[liar].name) },
      stages: [when, makeDesk(rng), makeAlibis(rng, guests, when.answer, killer, liar), makeAccusation(rng, method, guests, killer, liar)]
    };
  }

  // The crew's single accusation is one number: which suspect, with which clue.
  const accuse = (suspect, proof) => suspect * 3 + proof;
  function result(m, choice) {
    const s = m.stages[3];
    if (s.suspects[Math.floor(choice / 3)] !== m.killer) return 'lost';
    return choice % 3 === s.solid ? 'safe' : 'rough';
  }
  function choiceFor(m, how) {
    for (let c = 0; c < 6; c++) if (result(m, c) === how) return c;
  }

  const api = { build, result, choiceFor, accuse, time, STAGES, GUESTS, METHODS, SHELVES, HOST, TRACES };
  if (typeof module !== 'undefined') module.exports = api;
  root.Case = api;
})(typeof window === 'undefined' ? globalThis : window);
