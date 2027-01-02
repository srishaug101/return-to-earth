// Builds a whole rescue from one number (the seed): the carvings, the trail, the song and the way out.
// Every crew in a race gets the same seed, so every crew gets the same rescue.
(function (root) {
  'use strict';
  const STAGES = ['Open the sea gate', 'Follow the trail', 'Play the song of the bells', 'Get everyone out'];
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const ARRIVE = 'Your submarine, the Marigold, has picked up a call for help from the very bottom of the sea.';
  const FOUND = 'The call leads you to Ossira, a city that sank three thousand years ago. Nobody has ever found it until today.';
  const TIDE = 'There is only one way in or out: the great sea gate. When the tide turns, it slams shut with everyone inside.';
  const task = (who, them) => `You are the rescue crew. Open the gate, find ${who}, set ${them} free and get out before the tide turns.`;
  // Who is trapped: always Pip. "who" is used in the middle of a sentence.
  const PIP = {
    who: 'Pip the baby whale', short: 'Pip', them: 'her', shout: 'Oooo-eeee-ooooo!',
    trapped: 'Somebody is trapped in the palace. It is Pip, a baby whale. She followed a shiny fish inside, and the doors closed behind her.',
    safe: 'Pip shoots out through the gate and straight to her mother. The two of them sing to you all the way to the surface.'
  };

  // ---------- Stage 1: carvings. Two carvings make a phrase, in either order, so phrases have to be compared. ----------
  const GLYPHS = ['shell', 'trident', 'spiral', 'eye', 'fish', 'sun', 'drop', 'crown'];
  const HOW = ['old', 'golden', 'sleeping', 'singing'], WHO = ['king', 'whale', 'moon', 'city'];
  const WORDS = HOW.concat(WHO);
  function makeCarvings(rng) {
    const sign = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7]);  // sign[word] is the carving for that word
    const all = HOW.flatMap((_, h) => WHO.map((_, w) => [h, w + 4]));
    let used, ask;
    for (;;) {
      const mixed = rng.shuffle(all);
      used = mixed.slice(0, 10);
      const count = w => used.filter(p => p.includes(w)).length;
      if (WORDS.some((_, w) => count(w) < 2)) continue;   // so every word can be found by comparing two phrases
      const [h1, h2] = rng.shuffle([0, 1, 2, 3]), [w1, w2] = rng.shuffle([4, 5, 6, 7]);
      ask = [h1, w1, h2, w2];
      const given = (a, b) => used.some(p => p[0] === a && p[1] === b);
      if (!given(h1, w1) && !given(h2, w2)) break;        // the gate never asks for a phrase somebody already holds
    }
    const places = rng.shuffle(['Carved on a wall', 'Carved on a pillar', 'Under a statue', 'On a broken pot', 'On a floor tile', 'Above a doorway', 'On an old coin', 'On a stone bench', 'Around a fountain', 'On a bronze shield']);
    return {
      ask, sign, answer: ask.map(w => sign[w]),
      cards: used.map((p, i) => { const [a, b] = rng.shuffle(p); return { from: places[i], text: `{${sign[a]}}{${sign[b]}} mean “${WORDS[p[0]]}” and “${WORDS[p[1]]}”.` }; }),
      hints: [`“${cap(WORDS[ask[0]])}” is {${sign[ask[0]]}}.`, `“${cap(WORDS[ask[3]])}” is {${sign[ask[3]]}}.`]
    };
  }

  // ---------- Stage 2: tunnels that fork five times. One card says what was followed at a fork, another says which doors it comes from. ----------
  const SIGNS = ['crab', 'starfish', 'turtle', 'jellyfish', 'anchor'];
  const LURES = ['the music', 'the warm water', 'the bubbles', 'the green glow', 'the smell of lunch'];
  const FORKS = 5, ROOMS = 'ABCDEF', ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
  const room = turns => turns.reduce((a, b) => a + b, 0);  // each right turn ends one room further along
  function makeTrail(rng, who) {
    const lures = rng.shuffle([0, 1, 2, 3, 4]), signs = rng.shuffle([0, 1, 2, 3, 4]);  // signs[lure] is the sign on its doors
    let turns;
    do turns = Array.from({ length: FORKS }, () => rng.int(0, 1)); while (room(turns) < 1 || room(turns) > 4);
    // doors[level][place] holds the signs on the left and right doors of that fork.
    const doors = Array.from({ length: FORKS }, (_, k) => Array.from({ length: k + 1 }, () => rng.shuffle([0, 1, 2, 3, 4]).slice(0, 2)));
    let place = 0;
    turns.forEach((t, k) => {
      const right = signs[lures[k]], other = rng.pick([0, 1, 2, 3, 4].filter(x => x !== right));
      doors[k][place] = t ? [other, right] : [right, other];
      place += t;
    });
    const saw = rng.shuffle(['Seahorse who saw it all', 'Clam with one eye open', 'Shy lobster', 'Very old turtle', 'Eel in a doorway']);
    const notes = rng.shuffle(['Tunnel guide', 'Painted on a wall', 'City handbook', 'Cleaner’s notes', 'Helpful octopus']);
    return {
      turns, doors, lures, signs, answer: room(turns),
      cards: rng.shuffle([
        ...lures.map((l, k) => ({ from: saw[k], fork: k, text: `At the ${ORDINAL[k]} fork, ${who.short} followed ${LURES[l]}.` })),
        ...signs.map((g, l) => ({ from: notes[l], lure: l, text: `${cap(LURES[l])} always ${l === 2 ? 'come' : 'comes'} from doors with ${'aeiou'.includes(SIGNS[g][0]) ? 'an' : 'a'} ${SIGNS[g]} on them.` }))
      ]),
      hints: [0, 4].map(k => `At the ${ORDINAL[k]} fork, take the ${SIGNS[signs[lures[k]]]} door.`)
    };
  }

  // ---------- Stage 3: a tune on five bells. Each step says how far to move from the note before. ----------
  function makeSong(rng) {
    for (;;) {
      const song = [rng.int(1, 5)];
      while (song.length < 6) song.push(rng.pick([1, 2, 3, 4, 5].filter(b => Math.abs(b - song[song.length - 1]) < 4)));
      const steps = song.slice(1).map((b, i) => b - song[i]);
      if (steps.filter(s => s === 0).length > 1 || new Set(song).size < 3) continue;
      const count = b => song.filter(x => x === b).length, times = n => ['never', 'once', 'twice', 'three times', 'four times'][n];
      // Extra facts let the crew check the tune before they play it.
      const facts = rng.shuffle([1, 2, 3, 4, 5]).slice(0, 3).map(b => `Bell ${b} rings ${times(count(b))} in the song.`);
      const say = s => s === 0 ? 'ring the same bell again' : `go ${s > 0 ? 'up' : 'down'} ${Math.abs(s)} ${Math.abs(s) === 1 ? 'bell' : 'bells'}`;
      const singers = rng.shuffle(['A humming clam', 'Seahorse choir', 'Carved on the bell tower', 'Dolphin, whistling', 'Scrap of sheet music']);
      const checks = rng.shuffle(['Crab who knows the tune', 'Worn paint on the bells', 'Bell ringer’s diary']);
      return {
        song, steps,
        cards: rng.shuffle([
          { from: 'Bell ringer’s stool', spot: 0, text: `The first note is bell ${song[0]}.` },
          ...steps.map((s, i) => ({ from: singers[i], spot: i + 1, text: `For the ${ORDINAL[i + 1]} note, ${say(s)}.` })),
          ...facts.map((f, i) => ({ from: checks[i], text: f })),
          { from: 'Last page of the songbook', text: `The song ends on bell ${song[5]}.` }
        ]),
        hints: [`The song starts ${song.slice(0, 3).join(', ')}.`, `The fourth note is bell ${song[3]}.`]
      };
    }
  }

  // ---------- Stage 4: the submarine is too heavy. Two of six things have to go. ----------
  const THINGS = [
    { name: 'lamp', keep: () => 'The tunnel out is pitch dark. We must keep the lamp.', drop: () => 'Glowing jellyfish light up the whole tunnel. We can do without the lamp.', from: 'Lookout', rough: 'Without the lamp you find the way out by bumping into it, eleven times.' },
    { name: 'drill', keep: () => 'A fallen rock blocks the tunnel. We must keep the drill.', drop: () => 'The tunnel is clear from end to end. We can do without the drill.', from: 'Sonar', rough: 'Without the drill you have to push the fallen rock aside with the front of the submarine.' },
    { name: 'rope', keep: s => `The Marigold has to tow ${s} out. We must keep the rope.`, drop: s => `There is no need to tow ${s} out. We can do without the rope.`, from: 'Rescue plan', rough: 'Without the rope you tow with eight belts and a scarf, tied together.' },
    { name: 'horn', keep: () => 'Fishing boats are right above us. We must keep the horn to warn them.', drop: () => 'The sea above us is empty. We can do without the horn.', from: 'Radio', rough: 'Without the horn you come up under a very surprised fishing boat.' },
    { name: 'pump', keep: () => 'Water is dripping in through the roof. We must keep the pump.', drop: () => 'The submarine is bone dry. We can do without the pump.', from: 'Engineer', rough: 'Without the pump you reach the surface with water up to your knees.' },
    { name: 'map table', keep: () => 'The tunnel splits nine ways. We must keep the map table.', drop: () => 'There is only one tunnel and it runs straight. We can do without the map table.', from: 'Navigator', rough: 'Without the map table you take eight wrong turns before the right one.' }
  ];
  const PAIRS = [0, 1, 2, 3, 4, 5].flatMap(a => [0, 1, 2, 3, 4, 5].filter(b => b > a).map(b => [a, b]));
  const pairNo = two => PAIRS.findIndex(p => p[0] === Math.min(...two) && p[1] === Math.max(...two));
  function makeLoad(rng, who) {
    const mixed = rng.shuffle([0, 1, 2, 3, 4, 5]), spare = mixed.slice(0, 3), need = mixed.slice(3).sort();
    const [a, b] = rng.shuffle([30, 40, 50]), kilos = [];
    kilos[spare[0]] = a; kilos[spare[1]] = b; kilos[spare[2]] = rng.pick([10, 20]);
    rng.shuffle([60, rng.pick([40, 50]), rng.pick([20, 30])]).forEach((k, i) => { kilos[need[i]] = k; });
    const target = a + b, order = rng.shuffle([0, 1, 2, 3, 4, 5]);
    const weighs = i => `The ${THINGS[i].name} weighs ${kilos[i]} kilos.`;
    return {
      kilos, need, target, answer: pairNo(spare.slice(0, 2)),
      cards: rng.shuffle([
        ...[0, 2, 4].map((k, i) => ({ from: `Cargo list, page ${i + 1}`, text: `${weighs(order[k])} ${weighs(order[k + 1])}` })),
        ...THINGS.map((t, i) => ({ from: t.from, text: (need.includes(i) ? t.keep : t.drop)(who.short) })),
        { from: 'Depth gauge', text: `To rise in time, the submarine has to lose at least ${target} kilos.` }
      ]),
      hints: [`You must keep the ${need.slice(0, 2).map(i => THINGS[i].name).join(' and the ')}.`]
    };
  }

  function build(seed) {
    const rng = root.Mission.makeRng(seed);
    const who = PIP;
    return {
      who, story: [ARRIVE, FOUND, who.trapped, TIDE, task(who.who, who.them)],
      stages: [makeCarvings(rng), makeTrail(rng, who), makeSong(rng), makeLoad(rng, who)]
    };
  }
  // The crew's single choice is one number: which pair of things to throw out.
  function result(m, choice) {
    const s = m.stages[3], two = PAIRS[choice];
    if (s.kilos[two[0]] + s.kilos[two[1]] < s.target) return 'lost';
    return two.some(i => s.need.includes(i)) ? 'rough' : 'safe';
  }
  const choiceFor = (m, how) => PAIRS.findIndex((_, c) => result(m, c) === how);

  const api = { build, result, choiceFor, STAGES, GLYPHS, WORDS, THINGS, PAIRS, pairNo, SIGNS, LURES, FORKS, ROOMS, room, ORDINAL, cap };
  if (typeof module !== 'undefined') module.exports = api;
  root.City = api;
})(typeof window === 'undefined' ? globalThis : window);
