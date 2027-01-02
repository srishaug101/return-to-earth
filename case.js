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

  // The opening in six scenes: the party, what happened just before the murder, the toast, the attack, the body, and what the crew has to do.
  const ARRIVE = 'Thornfield Hall, late at night. Augustus Thorne has six guests to dinner. A storm has washed out the road, so nobody can leave.';
  const evening = deed => `After dinner, a pianist plays one piece. Then the music stops. Before the toast, ${deed}. Nobody sees who it is.`;
  const TOAST = 'Thorne lifts his glass. “To old friends,” he says. “Even the ones who want me dead.”';
  const TASK = 'One of these six guests is the murderer. You are the detectives. At midnight the road opens and the killer gets away. Find out who did it before then.';
  const METHODS = {
    glass: {
      title: 'the poisoned glass', place: 'the drinks tray', shout: 'Nobody leaves. One of you poisoned him!',
      story: [
        ARRIVE,
        evening('somebody slips behind the drinks tray'),
        TOAST,
        'He drinks. His face turns grey, and the glass slips from his hand.',
        'Augustus Thorne is dead. There is poison in his glass. This was murder.',
        TASK
      ],
      deed: 'someone slipped behind the drinks tray', brief: 'Just before the toast, the killer poisoned his glass.', did: 'poisoned the glass'
    },
    chandelier: {
      title: 'the falling chandelier', place: 'the chandelier winch', shout: 'Nobody leaves. One of you cut that rope!',
      story: [
        ARRIVE,
        evening('somebody climbs up to the chandelier winch'),
        TOAST,
        'Above him, a rope snaps. The chandelier comes down right on top of him.',
        'Augustus Thorne is dead. The rope was cut with a knife. This was murder.',
        TASK
      ],
      deed: 'someone climbed up to the chandelier winch', brief: 'Just before the toast, the killer cut the chandelier’s rope almost through.', did: 'cut the chandelier rope'
    },
    dark: {
      title: 'the blackout', place: 'the fuse box', shout: 'Nobody leaves. One of you did this!',
      story: [
        ARRIVE,
        evening('somebody creeps down to the fuse box'),
        TOAST,
        'Every light goes out. In the dark, somebody lifts a heavy candlestick.',
        'Augustus Thorne is dead. Somebody rigged the lights, then struck him down. This was murder.',
        TASK
      ],
      deed: 'someone crept down to the fuse box', brief: 'Just before the toast, the killer rigged the lights to go out.', did: 'rigged the lights and struck in the dark'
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
      found: (v, at) => `A muddy footprint by ${at}. It is ${v}.`, fact: (n, v) => `${n}’s boots by the front door are ${v}.`, stale: 'Ignore the footprint. It was already there at breakfast.' },
    { key: 'scent', name: 'the handkerchief', values: ['violets', 'cigars', 'peppermint', 'turpentine'],
      found: (v, at) => `A handkerchief dropped by ${at}. It smells of ${v}.`, fact: (n, v) => `${n} always smells faintly of ${v}.`, stale: 'Ignore the handkerchief. It has been lying there since last week.' },
    { key: 'thread', name: 'the torn thread', values: ['velvet', 'silk', 'tweed', 'lace'],
      found: (v, at) => `A torn thread caught on ${at}. It is ${v}.`, fact: (n, v) => `${n}’s gloves are made of ${v}.`, stale: 'Ignore the torn thread. It has hung there since last summer.' },
    { key: 'ink', name: 'the ink stain', values: ['green', 'violet', 'brown', 'red'],
      found: (v, at) => `A smear of ${v} ink on ${at}.`, fact: (n, v) => `${n} signed the guest book in ${v} ink.`, stale: 'Ignore the ink stain. It is a month old.' },
    { key: 'hand', name: 'the knot', values: ['left', 'right'],
      found: (v, at) => `A string knotted around ${at}, tied by someone ${v}-handed.`, fact: (n, v) => `${n} deals cards ${v}-handed.`, stale: 'Ignore the knot. The decorators tied it on Monday.' }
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

  // Stage 1: one clock in the house, and it is wrong. Correct it, then count forward through the evening.
  function makeTime(rng, method) {
    const five = (lo, hi) => rng.int(lo / 5, hi / 5) * 5;
    let dinner, wait, music, gap, answer;
    do { dinner = five(25, 50); wait = five(10, 30); music = five(15, 40); gap = five(5, 25); answer = dinner + wait + music + gap; } while (answer < 65 || answer > 145);
    const off = rng.pick([-20, -10, 10, 20]), { place } = method;
    // The first five are all needed. The rest help everyone follow the evening.
    const needed = [
      { from: 'Butler’s notebook', text: `Dinner began when the hall clock said ${time(dinner + off)}.` },
      { from: 'Clockmaker’s bill', text: `The hall clock is ${Math.abs(off)} minutes ${off > 0 ? 'fast' : 'slow'}. To get the real time, ${off > 0 ? 'take away' : 'add'} ${Math.abs(off)} minutes.` },
      { from: 'The pianist', text: `I started playing ${wait} minutes after dinner began.` },
      { from: 'Sheet music', text: `This piece lasts ${music} minutes. It was played once, and then the music stopped.` },
      { from: 'The maid', text: `${cap(method.deed)} ${gap} minutes after the music stopped. That was the killer.` }
    ];
    const extra = [
      { from: 'Plan of the house', text: 'There is only one clock in the house. It hangs in the hall.' },
      { from: 'Plan for the evening', text: 'First dinner, then one piece on the piano, then Thorne’s toast.' },
      { from: 'The gardener', text: `Nobody went near ${place} until the music had stopped.` },
      { from: 'The footman', text: 'Never trust the hall clock. It has been wrong for years.' },
      { from: 'Detective’s manual', text: 'Start with dinner. Then add the minutes, one step at a time.' }
    ];
    let cards;
    // Nobody may hold all five of the clues that matter.
    do cards = rng.shuffle([...needed, ...extra]); while ([2, 3, 4].some(n => new Set(needed.map(c => cards.indexOf(c) % n)).size < 2));
    return {
      answer, cards,
      hints: [
        `The hall clock was wrong. Dinner really began at ${time(dinner)}.`,
        `The music really stopped at ${time(dinner + wait + music)}.`
      ]
    };
  }

  // Stage 2: count the right things on four shelves to get a four-digit number.
  function makeDesk(rng) {
    const used = rng.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4);  // used[i] is what the number in place i counts
    const shelf = rng.shuffle(used).map(k => {
      const good = rng.int(2, 5), bad = rng.int(1, 2);
      return { kind: k, good, bad, items: rng.shuffle(Array.from({ length: good + bad }, (_, i) => i < good)) };
    });
    const code = used.map(k => shelf.find(s => s.kind === k).good), [told, ...rest] = rng.shuffle([0, 1, 2, 3]);
    const notes = rng.shuffle(['Thorne’s diary, torn page', 'Note under the lamp', 'Written on a napkin', 'Back of a photograph']);
    return {
      code, shelf,
      cards: rng.shuffle([
        ...used.map((k, i) => ({ from: notes[i], text: `The ${ORDINAL[i]} number is how many ${SHELVES[k].many} I have.` })),
        ...used.map(k => ({ from: 'Thorne’s house rules', text: SHELVES[k].rule })),
        { from: 'Scratched under the desk', text: `The ${ORDINAL[told]} number is ${code[told]}.` },
        { from: 'Letter to the locksmith', text: 'Four shelves, four numbers. One shelf for each.' }
      ]),
      hints: rest.slice(0, 2).map(i => `The ${ORDINAL[i]} number is ${code[i]}.`)
    };
  }

  // Stage 3: exactly two of the six guests gave an alibi that cannot be true.
  function makeAlibis(rng, guests, killer, liar) {
    const rooms = rng.shuffle(ROOMS).slice(0, 6);
    const honest = rng.shuffle([0, 1, 2, 3, 4, 5].filter(g => g !== killer && g !== liar));
    const [a, b, c, d] = honest, name = g => guests[g].name;
    const swap = rng.pick([true, false]), locked = swap ? killer : liar, seen = swap ? liar : killer;
    const said = {};
    said[a] = said[b] = rooms[0]; said[c] = rooms[1]; said[d] = rooms[2]; said[locked] = rooms[3]; said[seen] = rooms[4];
    const card = (g, text) => ({ from: `${name(g)}’s statement`, text });
    const lies = [
      card(locked, `I was alone in the ${said[locked]}.`), card(seen, `I was alone in the ${said[seen]}.`),
      { from: 'The housekeeper', text: `The ${rooms[3]} was locked all evening. Nobody was inside.` },
      { from: 'The gardener', text: `I looked through the ${rooms[5]} window. The person in there was wearing ${guests[seen].wears}.` }
    ];
    return {
      liars: [killer, liar].sort((x, y) => x - y), said,
      // Nobody may hold everything about both liars.
      cards: root.Mission.share(rng, [
        ...lies, card(a, `I was in the ${rooms[0]} with ${name(b)}.`), card(b, `${name(a)} and I were in the ${rooms[0]} together.`),
        card(c, `I was alone in the ${said[c]}.`), card(d, `I was alone in the ${said[d]}.`),
        { from: 'The maid', text: `I brought a candle to ${name(c)} in the ${rooms[1]}.` },
        { from: 'The cook', text: `I took a sandwich to ${name(d)} in the ${rooms[2]}.` }
      ], hand => lies.every(x => hand.includes(x))),
      hints: [
        `The ${rooms[3]} was locked. Who says they were in there?`,
        `${name(seen)} was seen in the ${rooms[5]}. Is that where they say they were?`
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
    const key = [found(solid), fact(solid, K, true), fact(solid, L, false)];
    return {
      suspects, killer, liar,
      proofs: proofs.map(p => p.t.name), solid: proofs.indexOf(solid), shared: proofs.indexOf(shared), stale: proofs.indexOf(stale),
      cards: root.Mission.share(rng, [
        ...key,
        found(shared), fact(shared, K, true), fact(shared, L, true),
        found(stale), fact(stale, K, true), fact(stale, L, false),
        { from: 'A late witness', text: stale.t.stale }
      ], hand => key.every(c => hand.includes(c))),
      hints: [`${cap(shared.t.name)} fits both suspects, so it proves nothing.`]
    };
  }

  function build(seed) {
    const rng = root.Mission.makeRng(seed);
    const key = rng.pick(Object.keys(METHODS)), method = METHODS[key];
    const guests = rng.shuffle(GUESTS.map((g, i) => ({ ...g, look: i }))).slice(0, 6);
    const [killer, liar] = rng.shuffle([0, 1, 2, 3, 4, 5]);
    const [m1, m2] = rng.shuffle(MOTIVES), secret = rng.pick(SECRETS);
    const when = makeTime(rng, method);
    return {
      key, method, guests, killer, liar, secret, when: time(when.answer),
      motive: { [killer]: m1.replace('{n}', guests[killer].name), [liar]: m2.replace('{n}', guests[liar].name) },
      stages: [when, makeDesk(rng), makeAlibis(rng, guests, killer, liar), makeAccusation(rng, method, guests, killer, liar)]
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
