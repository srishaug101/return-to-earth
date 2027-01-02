// Builds a whole mission from one number (the seed).
// Every crew in a race gets the same seed, so every crew gets the same mission.
(function (root) {
  'use strict';

  function makeRng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    const pick = list => list[int(0, list.length - 1)];
    const shuffle = list => {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(0, i);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return { int, pick, shuffle };
  }

  // Ship map: 3 decks of 4 compartments, tail on the left, nose on the right.
  const ROOMS = [
    'Radio room', 'Library', 'Telescope', 'Bridge',
    'Garden', 'Crew bunks', 'Med bay', 'Galley',
    'Engine room', 'Water tanks', 'Cargo hold', 'Airlock'
  ];
  const DECKS = ['upper', 'middle', 'lower'];
  const COLUMNS = ['at the tail', 'just forward of the tail', 'just behind the nose', 'in the nose'];
  const GLYPHS = ['ring', 'fork', 'wave', 'ladder', 'bolt', 'eye'];
  const SITES = ['Alder', 'Birch', 'Cedar'];
  const STAGES = ['Find the damage', 'Restart the power', 'Set the course home', 'Choose where to land'];

  const INCIDENTS = {
    breach: {
      title: 'The rock',
      story: [
        'Day 212. Eleven days from home, and nobody has argued about the coffee since Tuesday.',
        'Then a rock the size of a grape goes through the hull at ten kilometres a second.',
        'Air is leaking out. The lights are gone. And everyone is holding a different piece of the answer.'
      ],
      shout: 'We’re losing air. Talk to me, what can you see?',
      find: 'One compartment is leaking air. Work out which, then seal it.',
      sealVerb: 'Seal',
      trace: 'leak',
      power: 'The leak is sealed, but the power tripped. Throw all six breakers in the right order.',
      drift: 'The escaping air pushed the ship off line',
      fatal: 'surface',
      damage: 'The hull patch will not hold in water. If we land at sea, the cabin floods.',
      endings: {
        safe: 'The patch holds all the way down. You step out onto dry ground, and somebody finally complains about the coffee.',
        rough: 'The patch holds and you are down in one piece. It is not the landing anyone would have picked, but everyone walks away.',
        lost: 'You take to the lifeboat before the cabin can fail. The ship is gone. A rescue crew picks you up nine hours later, cold and very talkative.'
      }
    },
    fire: {
      title: 'The smell of smoke',
      story: [
        'Day 212. Eleven days from home. Someone asks who is making toast.',
        'Nobody is making toast. Behind a wall panel, a wire has been glowing for an hour.',
        'Smoke fills the vents and the lights die. Everyone is holding a different piece of the answer.'
      ],
      shout: 'It’s in the walls. Tell me what you know, fast!',
      find: 'The fire is behind the wall of one compartment. Work out which, then smother it.',
      sealVerb: 'Smother',
      trace: 'fire',
      power: 'The fire is out, but the power tripped. Throw all six breakers in the right order.',
      drift: 'The emergency vent pushed the ship off line',
      fatal: 'wind',
      damage: 'The fire scorched our parachutes. They will open in calm air, but a gale would tear them apart.',
      endings: {
        safe: 'The scorched parachutes open into still air. You drift down smelling faintly of toast.',
        rough: 'The parachutes hold and you are down in one piece. It is not the landing anyone would have picked, but everyone walks away.',
        lost: 'You take to the lifeboat before the parachutes can fail. The ship is gone. A rescue crew picks you up nine hours later, sooty and very talkative.'
      }
    },
    flare: {
      title: 'The sun reaches out',
      story: [
        'Day 212. Eleven days from home. The sunrise through the window is unusually beautiful.',
        'It is beautiful because the sun has just thrown a billion tonnes of fire in your direction.',
        'Every screen goes white, then black. Everyone is holding a different piece of the answer.'
      ],
      shout: 'Every screen is dead. Read me whatever you’ve got!',
      find: 'One compartment is overloading and will take the ship with it. Work out which, then cut it off.',
      sealVerb: 'Cut off',
      trace: 'overload',
      power: 'The overload is cut off, but the power tripped. Throw all six breakers in the right order.',
      drift: 'The storm pushed the ship off line',
      fatal: 'rescue',
      damage: 'The storm burned out our radio and beacon. If the rescue team is far away, nobody will ever find us.',
      endings: {
        safe: 'You land with no radio and no beacon, right in front of a rescue team having lunch. They offer you some.',
        rough: 'The rescue team reaches you quickly. It is not the landing anyone would have picked, but everyone walks away.',
        lost: 'You take to the lifeboat, which has the only working beacon. The ship is gone. A rescue crew picks you up nine hours later, sunburned and very talkative.'
      }
    }
  };

  const list = names => names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];

  // Stage 1: which compartment?
  function makeFind(rng, incident) {
    for (;;) {
      const colours = rng.shuffle(['blue', 'blue', 'blue', 'blue', 'red', 'red', 'red', 'red', 'white', 'white', 'white', 'white']);
      const lines = rng.shuffle(['A', 'A', 'A', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'B', 'B']);
      const answer = rng.int(0, 11);
      const deck = Math.floor(answer / 4), col = answer % 4;
      const notDeck = rng.pick([0, 1, 2].filter(d => d !== deck));
      const notCol = rng.pick([0, 1, 2, 3].filter(c => c !== col));
      const byColour = r => colours[r] === colours[answer];
      const byLine = r => lines[r] === lines[answer];
      const byDeck = r => Math.floor(r / 4) !== notDeck;
      const byCol = r => r % 4 !== notCol;
      const count = tests => ROOMS.filter((_, r) => tests.every(t => t(r))).length;
      const others = [byDeck, byCol];
      // The person who saw a safe compartment rules out one last candidate.
      const left = ROOMS.map((_, r) => r).filter(r => [byColour, byLine, byDeck, byCol].every(t => t(r)));
      if (left.length !== 2) continue;
      const safe = left.find(r => r !== answer);
      const bySafe = r => r !== safe;
      if (count([byColour, ...others, bySafe]) < 2 || count([byLine, ...others, bySafe]) < 2) continue;
      const where = v => list(ROOMS.filter((_, r) => colours[r] === v));
      const lineRooms = v => list(ROOMS.filter((_, r) => lines[r] === v));
      const t = incident.trace;
      return {
        answer,
        cards: rng.shuffle([
          { from: 'Ship’s plan, page 4', text: `Blue doors: ${where('blue')}.` },
          { from: 'Ship’s plan, page 5', text: `Red doors: ${where('red')}.` },
          { from: 'Ship’s plan, page 6', text: `White doors: ${where('white')}.` },
          { from: 'Air pipe diagram', text: `Pipe A feeds the ${lineRooms('A')}.` },
          { from: 'Air pipe diagram', text: `Pipe B feeds the ${lineRooms('B')}.` },
          { from: 'Hallway camera', text: `The last clear frame shows the ${t} behind a ${colours[answer]} door.` },
          { from: 'Pressure gauge', text: `The needle for pipe ${lines[answer]} is jumping. The other pipe is steady.` },
          { from: 'Deck sensor', text: `The ${DECKS[notDeck]} deck is reading normal. The ${t} is not there.` },
          { from: 'Hull microphone', text: `All quiet in the compartments ${COLUMNS[notCol]}. The ${t} is not there.` },
          { from: 'What you saw yourself', text: `You came from the ${ROOMS[safe]} a moment ago. It was fine.` }
        ]),
        hints: [
          'Start with the door colour and the air pipe. Together they leave only a few compartments.',
          `It is on the ${DECKS[deck]} deck.`
        ]
      };
    }
  }

  function permutations(items) {
    if (items.length < 2) return [items];
    return items.flatMap((x, i) =>
      permutations(items.filter((_, j) => j !== i)).map(rest => [x, ...rest]));
  }
  const ORDERS = permutations([0, 1, 2, 3, 4, 5]);

  // Stage 2: breaker order. {n} in a clue is replaced by a drawing of symbol n.
  function makePower(rng) {
    const order = rng.shuffle([0, 1, 2, 3, 4, 5]);
    const panel = rng.shuffle([0, 1, 2, 3, 4, 5]);
    const at = (o, g) => o.indexOf(g);
    // Two clues say exactly where a symbol goes, so every crew has somewhere to start.
    const places = rng.shuffle([0, 1, 2, 3, 4, 5]), exact = i => `{${order[i]}} goes on wheel ${i + 1}.`;
    const sure = places.slice(0, 2).map(i => ({ text: exact(i), test: o => o[i] === order[i] }));
    const start = ORDERS.filter(o => sure.every(c => c.test(o)));
    const pool = [];
    for (let a = 0; a < 6; a++) {
      if (at(order, a) > 0 && at(order, a) < 5) pool.push({ text: `{${a}} is neither first nor last.`, test: o => at(o, a) > 0 && at(o, a) < 5 });
      pool.push(at(order, a) < 3
        ? { text: `{${a}} is one of the first three.`, test: o => at(o, a) < 3 }
        : { text: `{${a}} is one of the last three.`, test: o => at(o, a) > 2 });
      for (let b = 0; b < 6; b++) {
        const gap = at(order, b) - at(order, a);
        if (a === b || gap < 1) continue;
        pool.push({ text: `{${a}} comes somewhere before {${b}}.`, test: o => at(o, a) < at(o, b) });
        if (gap === 1) pool.push({ text: `{${b}} comes straight after {${a}}.`, test: o => at(o, b) - at(o, a) === 1 });
        if (gap === 2) pool.push({ text: `Exactly one breaker goes between {${a}} and {${b}}, whichever comes first.`, test: o => Math.abs(at(o, b) - at(o, a)) === 2 });
        if (gap > 1 && a < b) pool.push({ text: `{${a}} and {${b}} are never next to each other.`, test: o => Math.abs(at(o, b) - at(o, a)) > 1 });
      }
    }
    const useful = pool.filter(c => !start.every(c.test)); // leave out anything the two exact clues already say
    for (;;) {
      let left = start;
      const used = sure.slice(), spare = [];
      for (const clue of rng.shuffle(useful)) {
        const after = left.filter(clue.test);
        if (left.length > 1 && after.length < left.length) { used.push(clue); left = after; }
        else spare.push(clue);
      }
      if (used.length > 10) continue;
      const clues = rng.shuffle(used.concat(spare.slice(0, 10 - used.length)));
      // Nobody may solve it from their own clues, and the two exact clues go to different people.
      const fair = [2, 3, 4].every(n => Array.from({ length: n }, (_, k) => clues.filter((_, c) => c % n === k))
        .every(hand => !sure.every(c => hand.includes(c)) && ORDERS.filter(o => hand.every(c => c.test(o))).length > 1));
      if (!fair) continue;
      const sources = ['Scratched on the panel', 'Repair manual, torn page', 'Sticky note', 'Training video, paused', 'Voice memo'];
      return {
        order, panel,
        cards: clues.map((c, i) => ({ from: sources[i % 5], text: c.text })),
        hints: places.slice(2, 4).map(exact) // never one the clues already give
      };
    }
  }

  // Stage 3: heading, burn time and entry angle.
  function makeCourse(rng, incident) {
    const names = rng.shuffle(['Vega', 'Rigel', 'Altair', 'Deneb']);
    const bearings = rng.shuffle([40, 80, 130, 170, 210, 260, 290]).slice(0, 4);
    const star = rng.int(0, 3);
    const drift = rng.pick([10, 20, 30]);
    const late = rng.int(2, 6), burn = rng.int(6, 18), speedBand = rng.int(0, 2);
    const angles = rng.shuffle([3, 5, 7, 9]), SPEEDS = ['slow', 'cruising', 'fast'];
    const heading = (bearings[star] + drift) % 360, chart = k => names.slice(k, k + 2).map((n, i) => `${n} ${bearings[k + i]}°`).join(', ');
    return {
      heading, burn, angle: angles[speedBand],
      cards: rng.shuffle([
        { from: 'Star chart, left half', use: 'heading', text: `Headings: ${chart(0)}.` },
        { from: 'Star chart, right half', use: 'heading', text: `Headings: ${chart(2)}.` },
        { from: 'View from the window', use: 'heading', text: `Earth is right in front of ${names[star]}.` },
        { from: 'Drift gauge', use: 'heading', text: `${incident.drift}. Add ${drift}° to the heading.` },
        { from: 'Fuel gauge', use: 'burn time', text: `There is enough fuel for ${burn + late} seconds.` },
        { from: 'Flight rules', use: 'burn time', text: `Stop ${late} seconds early, to save fuel for landing.` },
        { from: 'Speedometer', use: 'entry angle', text: `Our speed is ${SPEEDS[speedBand]}.` },
        ...SPEEDS.map((w, i) => ({ from: `Pilot’s handbook, page ${i + 1}`, use: 'entry angle', text: `If your speed is ${w}, come down at ${angles[i]}°.` }))
      ]),
      hints: [
        `The heading is ${heading}°.`,
        `The burn time is ${burn} seconds.`,
        `The entry angle is ${angles[speedBand]}°.`
      ]
    };
  }

  // Stage 4: one landing site is good, one is survivable, one is fatal.
  function makeLanding(rng, incident) {
    const sites = rng.shuffle([0, 1, 2]);
    const keys = ['surface', 'wind', 'rescue'];
    const minor = rng.pick(keys.filter(k => k !== incident.fatal));
    const quality = [];
    quality[sites[0]] = 'safe'; quality[sites[1]] = 'rough'; quality[sites[2]] = 'lost';
    const bad = (s, k) => (quality[s] === 'lost' && k === incident.fatal) || (quality[s] === 'rough' && k === minor);
    const words = {
      surface: (s, b) => ({ from: 'Satellite photo', text: b ? `Site ${s} is open sea.` : `Site ${s} is flat, dry land.` }),
      wind: (s, b) => ({ from: 'Weather report', text: b ? `A gale is blowing at site ${s}.` : `The air at site ${s} is calm.` }),
      rescue: (s, b) => ({ from: 'Rescue service log', text: b ? `The nearest rescue team is two days from site ${s}.` : `A rescue team is waiting at site ${s}.` })
    };
    const cards = SITES.flatMap((name, s) => keys.map(k => words[k](name, bad(s, k))));
    cards.push({ from: 'Damage report', text: incident.damage });
    return {
      quality,
      // Nobody can name the safe site alone: not by knowing all about it, nor by knowing what is wrong with the other two.
      cards: share(rng, cards, hand => SITES.filter((_, s) => quality[s] === 'safe' ? keys.every((_, k) => hand.includes(cards[s * 3 + k])) : keys.some((k, i) => bad(s, k) && hand.includes(cards[s * 3 + i])))
        .some((n, _, all) => quality[SITES.indexOf(n)] === 'safe' || all.length > 1)),
      hints: [`There is something wrong with site ${SITES[sites[2]]}.`]
    };
  }

  function build(seed) {
    const rng = makeRng(seed);
    const key = Object.keys(INCIDENTS)[(seed >>> 0) % 3];
    const incident = INCIDENTS[key];
    return {
      key, incident,
      stages: [makeFind(rng, incident), makePower(rng), makeCourse(rng, incident), makeLanding(rng, incident)]
    };
  }

  // Shuffle cards until nobody in a small crew can solve the puzzle from their own hand. (Bigger crews hold fewer cards each.)
  // With a limit, it gives up after that many tries and returns null.
  function share(rng, cards, solves, limit = Infinity) {
    for (let tries = 0; tries < limit; tries++) {
      const mixed = rng.shuffle(cards);
      if ([2, 3, 4].every(n => Array.from({ length: n }, (_, k) => mixed.filter((_, c) => c % n === k)).every(hand => !solves(hand)))) return mixed;
    }
    return null;
  }

  // Deal a stage's cards among the people still playing.
  function deal(cards, seats, seat) {
    const i = seats.indexOf(seat);
    return i < 0 ? [] : cards.filter((_, c) => c % seats.length === i);
  }

  const api = { build, deal, share, makeRng, ROOMS, GLYPHS, SITES, STAGES, INCIDENTS, ORDERS };
  if (typeof module !== 'undefined') module.exports = api;
  root.Mission = api;
})(typeof window === 'undefined' ? globalThis : window);
