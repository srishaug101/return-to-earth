// Builds a whole heist from one number (the seed): the torn plan, the gallery floor, the riddles and the six crowns.
// Every crew in a race gets the same seed, so every crew gets the same heist. The story never changes, only the puzzles.
(function (root) {
  'use strict';
  const STAGES = ['Put the vault plan together', 'Cross the gallery', 'Answer the riddles', 'Take the real crown'];
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const STORY = [
    'The Comet Crown belongs to the town of Marrow Bay. Every child there gets to wear it once, on their tenth birthday.',
    'Last week it was stolen. The thief is Silas Crane, the richest man in town. He has locked it in a vault under his mansion.',
    'There is one chance to get it back. At midnight, Crane’s guards all stop for pizza.',
    'You are the heist crew. Each of you is a specialist, and each of you holds a different part of the vault plan. Nobody has all of it.',
    'Your job: get into the vault, take back the real crown and get out before the guards finish their pizza.'
  ];

  // Everyone in a crew has a specialty and a job that helps the team. Seats are numbered from 0.
  const ROLES = [
    { name: 'Safecracker', job: 'Before anyone sends an answer, ask the whole crew if they agree.' },
    { name: 'Hacker', job: 'Put the important clues on the crew board so nobody forgets them.' },
    { name: 'Lookout', job: 'Watch the time. Call out when half of it is gone.' },
    { name: 'Getaway Driver', job: 'Keep things moving. If the crew gets stuck, ask what you still need to find out.' },
    { name: 'Acrobat', job: 'Check each answer a second time, before it is sent.' },
    { name: 'Master of Disguise', job: 'Make sure everyone gets a turn to talk.' },
    { name: 'Inventor', job: 'When nobody knows what to do, suggest something to try.' },
    { name: 'Dog Whisperer', job: 'Listen for clues that got missed, and ask for them again.' },
    { name: 'Tunneler', job: 'Say back what the crew has worked out so far.' },
    { name: 'Pickpocket', job: 'Ask the quietest person what they have.' }
  ];

  // ---------- Stage 1: a plan torn into nine pieces. Where two pieces meet, both have half of the same mark. ----------
  const ROOMS = ['Kitchen', 'Library', 'Garage', 'Ballroom', 'Cellar', 'Pantry', 'Office', 'Attic', 'Vault'];
  const SHAPES = ['star', 'circle', 'square', 'diamond'], COLORS = ['red', 'blue', 'yellow'], SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  const EDGE = 'edge of the plan';
  function makePlan(rng) {
    const marks = rng.shuffle(COLORS.flatMap(c => SHAPES.map(s => `${c} ${s}`)));  // twelve tears, twelve different marks
    const across = (r, c) => marks[r * 2 + c], down = (r, c) => marks[6 + r * 3 + c];
    const order = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);  // order[place] is the room on the piece that goes there
    const pieces = [];
    order.forEach((room, at) => {
      const r = Math.floor(at / 3), c = at % 3;
      pieces[room] = [r ? down(r - 1, c) : EDGE, c < 2 ? across(r, c) : EDGE, r < 2 ? down(r, c) : EDGE, c ? across(r, c - 1) : EDGE];
    });
    return {
      order, pieces, given: [0, 4],  // two pieces are in place from the start: the top left corner and the middle
      cards: rng.shuffle([
        ...pieces.map((p, room) => ({ from: 'Piece of the plan', room, text: `${ROOMS[room]} piece. ${SIDES.map((s, i) => `${s}: ${p[i]}.`).join(' ')}` })),
        { from: 'What you remember', text: `The ${ROOMS[order[8]]} goes in the bottom right corner.` }
      ]),
      hints: [`The top row is ${order.slice(0, 3).map(r => ROOMS[r]).join(', ')}.`, `The middle row is ${order.slice(3, 6).map(r => ROOMS[r]).join(', ')}.`]
    };
  }

  // ---------- Stage 2: the gallery floor, five squares by five. One safe way from A5 to E1. ----------
  const START = 20, VAULT = 4;
  const square = c => 'ABCDE'[c % 5] + (Math.floor(c / 5) + 1);
  const near = c => [c > 4 && c - 5, c < 20 && c + 5, c % 5 > 0 && c - 1, c % 5 < 4 && c + 1].filter(x => x !== false);
  const THINGS = ['statue', 'fern', 'globe', 'drum', 'vase'];
  const TRAPS = [
    s => `A camera is pointed at ${s}.`, s => `Laser beams cross ${s}.`, s => `The floor squeaks at ${s}.`,
    s => `A guard dog is asleep at ${s}.`, s => `There is an alarm under the carpet at ${s}.`, s => `The floor was just polished at ${s}. You would slip.`
  ];
  // How many ways across there are if only these squares are avoided. It stops counting at two.
  function ways(avoid) {
    let n = 0;
    (function go(path) {
      const here = path[path.length - 1];
      if (here === VAULT) { n++; return; }
      for (const c of near(here)) if (n < 2 && !avoid.includes(c) && !path.includes(c)) go([...path, c]);
    })([START]);
    return n;
  }
  function makeFloor(rng) {
    let path;
    do {
      path = [START];
      while (path[path.length - 1] !== VAULT) {
        const here = path[path.length - 1];
        // Never step beside an earlier square, so the safe path has no shortcuts.
        const next = near(here).filter(c => !path.includes(c) && near(c).filter(n => path.includes(n)).length === 1);
        if (!next.length) break;
        path.push(rng.pick(next));
      }
    } while (path[path.length - 1] !== VAULT || path.length < 11 || path.length > 15);  // longer paths leave too few traps for the clues
    const danger = rng.shuffle(Array.from({ length: 25 }, (_, c) => c).filter(c => !path.includes(c)));
    const things = rng.shuffle(THINGS), at = {};
    const marked = danger.slice(0, 3), rest = danger.slice(3), safe = rng.pick(path.slice(1, -1));
    marked.concat(safe).forEach((c, i) => { at[c] = things[i]; });
    const told = rest.slice(0, 6), shown = rest.slice(6);  // one trap for each clue; any others are marked on the floor from the start
    // Nobody may see the whole way across from their own clues. Some floors give too much away, so then a new one is made.
    const cards = root.Mission.share(rng, [
        { from: 'Night cleaner', text: `The ${at[marked[0]]} has a motion sensor inside. Keep off that square.`, trap: marked[0] },
        { from: 'Mansion tour guide', text: `The ${at[marked[1]]} falls over if you go near it. Keep off that square.`, trap: marked[1] },
        { from: 'Crane’s butler', text: `The ${at[marked[2]]} is standing on a trapdoor. Keep off that square.`, trap: marked[2] },
        { from: 'Old friend on the inside', text: `The ${at[safe]} is safe. I switched off that alarm myself.` },
        ...rng.shuffle(TRAPS).map((t, i) => ({ from: ['Security plan', 'Alarm company’s bill', 'Your own scouting'][i % 3], trap: told[i], text: t(square(told[i])) }))
      ], hand => ways(shown.concat(hand.map(c => c.trap).filter(c => c !== undefined))) < 2, 40);
    return !cards ? makeFloor(rng) : {
      path, danger, shown, things: at, cards,
      hints: [`The safe path starts ${path.slice(0, 4).map(square).join(', ')}.`, `It ends ${path.slice(-4).map(square).join(', ')}.`]
    };
  }
  const trip = (s, route) => route.findIndex(c => s.danger.includes(c));

  // ---------- Stage 3: five riddles in colored envelopes, and clues to their order. ----------
  // Every password shares its letters with other words, so the answers alone are not enough: the crew needs the order too.
  const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth'], ENVELOPES = ['red', 'blue', 'green', 'yellow', 'purple'];
  // Each riddle has two lines. The answer's first letter is the one that counts.
  const RIDDLES = {
    A: ['anchor', 'You throw me out when you need me.', 'You pull me back in when you want to sail away.'],
    A2: ['apple', 'I am red or green, and I grow on a tree.', 'They say one of me a day keeps the doctor away.'],
    B: ['book', 'I have a spine, but no bones.', 'I am full of words, but I never speak.'],
    C: ['clock', 'I have a face, but no eyes.', 'I have two hands, but I cannot clap.'],
    D: ['drum', 'The harder you hit me, the louder I am.', 'I keep the beat for the whole band.'],
    E: ['egg', 'You have to break me before you can use me.', 'I have something golden inside, but no lid.'],
    E2: ['envelope', 'I carry your words, but I never read them.', 'Lick me and I shut my mouth.'],
    G: ['glove', 'I have a thumb and four fingers, but I am not alive.', 'I keep you warm, and I always have a twin.'],
    I: ['iceberg', 'I am a mountain that floats.', 'Most of me hides under the sea.'],
    K: ['kite', 'I fly, but I have no wings.', 'If you let go of my string, I am gone.'],
    L: ['ladder', 'I have lots of steps, but I never walk.', 'Lean me on a wall and I will help you up.'],
    M: ['mirror', 'I show you someone you know very well.', 'When you lift your left hand, I seem to lift my right.'],
    N: ['needle', 'I have one eye, but I cannot see.', 'I pull a long thread behind me.'],
    O: ['onion', 'I have many layers, but I am not a cake.', 'Cut me, and you are the one who cries.'],
    P: ['piano', 'I have 88 keys, but I cannot open a door.', 'My teeth are black and white, and I make music.'],
    R: ['rainbow', 'I have seven colors, but nobody painted me.', 'I come out when the sun meets the rain.'],
    S: ['stamp', 'I go all around the world, but I stay in one corner.', 'Without me, your letter stays at home.'],
    S2: ['snowman', 'I have a carrot in the middle of my face.', 'I love the cold, and the sun makes me disappear.'],
    T: ['towel', 'The more I dry, the wetter I get.', 'You reach for me when you step out of the bath.'],
    T2: ['teapot', 'I have a spout and a handle.', 'I am full of something hot, and I tip over to share it.'],
    U: ['umbrella', 'I go up when the rain comes down.', 'Open me indoors, and some people say it is bad luck.']
  };
  // Each line is one set of letters that makes several words.
  const PASSWORDS = [
    ['STEAL', 'LEAST', 'STALE', 'SLATE', 'TALES'], ['STONE', 'NOTES', 'TONES', 'ONSET'], ['BREAD', 'BEARD', 'BARED'], ['PLANE', 'PANEL', 'PENAL'],
    ['PEARL', 'PALER'], ['GRAPE', 'PAGER'], ['LEMON', 'MELON'], ['SMILE', 'MILES', 'LIMES', 'SLIME'], ['PARTS', 'TRAPS', 'STRAP'], ['PLATE', 'PETAL', 'PLEAT'],
    ['ANGEL', 'ANGLE', 'GLEAN'], ['OCEAN', 'CANOE'], ['MANGO', 'AMONG'], ['CLOUD', 'COULD'], ['ROUTE', 'OUTER'], ['CRATE', 'TRACE', 'REACT'], ['TABLE', 'BLEAT']
  ];
  const first = id => RIDDLES[id][0][0].toUpperCase();
  function makeRiddles(rng) {
    const word = rng.pick(rng.pick(PASSWORDS)), ids = Object.keys(RIDDLES);
    const choose = l => rng.pick(ids.filter(id => first(id) === l));
    const others = rng.shuffle([...new Set(ids.map(first))].filter(l => !word.includes(l))).slice(0, 3).map(choose);
    const answers = [...word].map(choose), order = rng.shuffle([0, 1, 2, 3, 4]);  // order[place] is the envelope that goes there
    const name = k => `${ENVELOPES[order[k]]} riddle`, sure = rng.shuffle([0, 1, 2, 3, 4]).slice(0, 3);
    // Three riddles have their place given outright. The other two sit next to one whose place can be found.
    const says = [0, 1, 2, 3, 4].map(k => {
      if (sure.includes(k)) return { about: [order[k]], text: `The ${name(k)} is the ${ORDINAL[k]} one.` };
      const by = [k - 1, k + 1].find(i => sure.includes(i)) ?? (k < 2 ? k + 1 : k - 1);
      return { about: [order[k], order[by]], text: `The ${name(k)} comes right ${by < k ? 'after' : 'before'} the ${name(by)}.` };
    });
    // Cards are dealt in turn, so riddles first and order clues second gives five people one of each.
    // Nobody's order clue is about the riddle dealt along with it.
    let held, told;
    do { held = rng.shuffle([0, 1, 2, 3, 4]); told = rng.shuffle(says); } while (held.some((e, i) => told[i].about.includes(e)));
    const answerOf = e => answers[order.indexOf(e)];
    return {
      word, order, answers, wall: rng.shuffle(answers.concat(others)),
      cards: [
        ...held.map(e => ({ from: `Note in the ${ENVELOPES[e]} envelope`, envelope: e, text: `${cap(ENVELOPES[e])} riddle: ${RIDDLES[answerOf(e)].slice(1).join(' ')}` })),
        ...told.map(t => ({ from: 'The order of the riddles', text: t.text }))
      ],
      hints: [`The ${name(0)} is first. Its answer is the ${RIDDLES[answers[0]][0]}.`, `The ${name(4)} is last. Its answer is the ${RIDDLES[answers[4]][0]}.`]
    };
  }

  // ---------- Stage 4: six crowns, one real. Its history says what it looks like today. ----------
  const TRAITS = [
    { key: 'metal', values: ['gold', 'silver', 'copper'], first: (y, v) => `In ${y} the crown was made out of ${v}.`, later: (y, v) => `In ${y} the crown was covered in ${v}.`, wired: v => `in ${v}`, from: ['Maker’s notebook', 'Bill from a metalworker', 'Town newspaper'] },
    { key: 'stone', values: ['red', 'blue', 'green'], first: (y, v) => `In ${y} the crown was given a ${v} stone.`, later: (y, v) => `In ${y} the stone was swapped for a ${v} one.`, wired: v => `with a ${v} stone`, from: ['Jeweler’s receipt', 'Mayor’s diary', 'Letter in a drawer'] },
    { key: 'picture', values: ['star', 'moon', 'sun'], first: (y, v) => `In ${y} a ${v} was carved on the band.`, later: (y, v) => `In ${y} the carving was changed to a ${v}.`, wired: v => `with a ${v} on the band`, from: ['Carver’s sketch', 'Town hall records', 'Old postcard'] }
  ];
  function makeChoice(rng) {
    const order = TRAITS.map(() => rng.shuffle([0, 1, 2])), real = order.map(o => o[2]);  // oldest look first, today's last
    const but = (...changes) => real.map((v, t) => { const c = changes.find(x => x[0] === t); return c ? c[1] : v; });
    const [a, b, c] = rng.shuffle([0, 1, 2]), old = t => order[t].slice(0, 2);
    const wire = [a, rng.pick(old(a))], calm = old(a).find(v => v !== wire[1]);
    // Two fakes are wired to the alarm. For every trait, some fake is wrong in that trait alone.
    const fakes = [but(wire), but(wire, [b, rng.pick(old(b))]), but([b, rng.pick(old(b))]), but([c, rng.pick(old(c))]), but([a, calm], [c, rng.pick(old(c))])];
    const shown = rng.shuffle([real, ...fakes]);
    const years = TRAITS.map(() => [rng.int(1791, 1839), rng.int(1852, 1908), rng.int(1921, 1984)]);
    const wireText = TRAITS[wire[0]].wired(TRAITS[wire[0]].values[wire[1]]);
    return {
      shown, order, years, wireText, real: shown.indexOf(real), wired: shown.map(s => s[wire[0]] === wire[1]),
      // Nobody may hold all three of today's looks.
      cards: root.Mission.share(rng, [
        ...TRAITS.flatMap((t, i) => { const from = rng.shuffle(t.from); return order[i].map((v, k) => ({ from: from[k], use: t.key, year: years[i][k], look: t.values[v], text: (k ? t.later : t.first)(years[i][k], t.values[v]) + (k > 1 ? ' It still looks like that today.' : ''), last: k > 1 })); }),
        { from: 'Electrician’s bill', text: `Every crown ${wireText} is wired to the alarm. Touch one and you are caught.` }
      ], hand => hand.filter(c => c.last).length > 2),
      hints: [`The metal last changed in ${years[0][2]}, and the stone last changed in ${years[1][2]}.`, `The real crown has a ${TRAITS[2].values[real[2]]} on the band.`]
    };
  }
  const looks = s => `${cap(TRAITS[0].values[s[0]])}, ${TRAITS[1].values[s[1]]} stone, ${TRAITS[2].values[s[2]]}`;

  function build(seed) {
    const rng = root.Mission.makeRng(seed);
    return { story: STORY, stages: [makePlan(rng), makeFloor(rng), makeRiddles(rng), makeChoice(rng)] };
  }
  // The crew's single choice is one number: which crown to take.
  const result = (m, c) => c === m.stages[3].real ? 'safe' : m.stages[3].wired[c] ? 'lost' : 'rough';
  const choiceFor = (m, how) => [0, 1, 2, 3, 4, 5].find(c => result(m, c) === how);

  const api = { build, result, choiceFor, STAGES, ROLES, ROOMS, SHAPES, COLORS, SIDES, EDGE, TRAITS, START, VAULT, ORDINAL, ENVELOPES, RIDDLES, PASSWORDS, first, square, near, trip, looks, cap };
  if (typeof module !== 'undefined') module.exports = api;
  root.Heist = api;
})(typeof window === 'undefined' ? globalThis : window);
