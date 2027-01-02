// Sunken City: all the artwork, drawn in code in the same ink-and-dots style, under water.
(function () {
  'use strict';
  const INK = '#06222e', DEEP = '#0a4356', SEA = '#0f7f8c', AQUA = '#62cfc6', FOAM = '#eafaf0', SUN = '#ffd23f', CORAL = '#ff7a5c', SAND = '#f0d49a', STONE = '#9cc4b2', BRASS = '#d99a3a', MOSS = '#2f8f6b';
  const ink = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const wrap = (w, h, bg, body, label) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;
  const at = (x, y, s, body, f = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s * f} ${s})">${body}</g>`;
  const dots = (d, o = .5) => `<path d="${d}" fill="url(#dots-ink)" opacity="${o}"/>`;
  const rays = (w, h) => `<g fill="${AQUA}" opacity=".3">${[.12, .38, .66, .9].map((x, i) => `<path d="M${w * x} 0h${w * .09}L${w * x - 60 + i * 20} ${h}h-${w * .12}z"/>`).join('')}</g>`;
  const bubbles = (x, y, n = 6, s = 1) => Array.from({ length: n }, (_, i) => `<circle cx="${x + ((i * 37) % 30 - 15) * s}" cy="${y - i * 24 * s}" r="${(4 + (i * 5) % 8) * s}" fill="${FOAM}" fill-opacity=".45" ${ink(3)}/>`).join('');
  const bed = (w, h, y) => { const d = `M0 ${y}q${w * .2}-36 ${w * .45}-8t${w * .55}-6V${h}H0z`; return `<path d="${d}" fill="${SAND}" ${ink(6)}/>${dots(d, .35)}`; };
  const weed = (x, y, s, c = MOSS) => at(x, y, s, `<path d="M0 0q-20-40 0-80t0-80M0-50q26-12 30-46M0-90q-28-10-30-44" fill="none" ${ink(17)}/><path d="M0 0q-20-40 0-80t0-80M0-50q26-12 30-46M0-90q-28-10-30-44" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`);
  const coral = (x, y, s, c = CORAL) => at(x, y, s, `<path d="M0 0v-54M0-22q-30-4-34-40M0-32q30-2 34-44M-22-38l-14-4M24-46l16-2" fill="none" ${ink(21)}/><path d="M0 0v-54M0-22q-30-4-34-40M0-32q30-2 34-44M-22-38l-14-4M24-46l16-2" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`);
  const fish = (x, y, s, c = CORAL, f = 1) => at(x, y, s, `<path d="M-30 0l-26-18v36z" fill="${c}" ${ink(4)}/><path d="M-36 0q34-40 72 0-38 40-72 0z" fill="${c}" ${ink(4)}/><path d="M4-20q-12 20 0 40" fill="none" ${ink(3)}/><circle cx="20" cy="-5" r="4" fill="${INK}"/>`, f);
  const column = (x, y, h, s = 1, broken) => at(x, y, s, `<path d="M-22 0V-${h}h44V0z" fill="${STONE}" ${ink(5)}/><path d="M-8-6V-${h - 6}M8-6V-${h - 6}" ${ink(3)}/>${broken ? `<path d="M-26-${h}l10-16 14 10 12-20 16 26z" fill="${STONE}" ${ink(5)}/>` : `<path d="M-32-${h}h64v-18h-64z" fill="${STONE}" ${ink(5)}/>`}<path d="M-32 0h64v14h-64z" fill="${STONE}" ${ink(5)}/>`);
  const sub = (x, y, s, f = 1, r = 0, extra = '') => at(x, y, s, `<path d="M-128-8l-34-34v76l34-26z" fill="${CORAL}" ${ink(6)}/><path d="M-20-56v-40h62v40z" fill="${SUN}" ${ink(6)}/><path d="M10-96v-30h26" fill="none" ${ink(15)}/><path d="M10-96v-30h26" fill="none" stroke="${BRASS}" stroke-width="6"/>
    <path d="M-132 0q0-60 92-60H50q92 0 92 60T50 60h-90q-92 0-92-60z" fill="${SUN}" ${ink(7)}/>${dots('M-126 14q130 40 262 0-14 46-86 46h-90q-72 0-86-46z')}
    ${[-66, -4, 58].map(c => `<circle cx="${c}" cy="-4" r="23" fill="${BRASS}" ${ink(5)}/><circle cx="${c}" cy="-4" r="14" fill="${FOAM}" ${ink(4)}/><path d="M${c - 7}-6q2-7 8-7" fill="none" stroke="#fff" stroke-width="4"/>`).join('')}<circle cx="122" cy="10" r="11" fill="${FOAM}" ${ink(5)}/>${extra}`, f, r);
  const beam = (x, y, s, f = 1) => at(x, y, s, `<path d="M0 0l330-90v230z" fill="${SUN}" opacity=".3"/>`, f);
  const whale = (x, y, s, f = 1, r = 0) => at(x, y, s, `<path d="M-100 6q-40-10-58-50 34 2 44 18 2-26 32-36 2 36-4 62z" fill="#5b8fc7" ${ink(6)}/><path d="M-112 10Q-60-66 30-62q84 4 88 62 2 56-88 58Q-60 58-112 10z" fill="#5b8fc7" ${ink(7)}/><path d="M-60 34Q20 44 116 12q-6 44-86 46-50 0-90-24z" fill="${FOAM}" ${ink(5)}/><path d="M-30 42v12M0 46v12M30 46v10M58 42v10" ${ink(3)}/><path d="M6 30q-10 40-44 44 0-34 16-48z" fill="#4577ad" ${ink(5)}/><circle cx="74" cy="-10" r="11" fill="#fff" ${ink(4)}/><circle cx="77" cy="-9" r="5.5" fill="${INK}"/><path d="M84 18q14 6 26-4" fill="none" ${ink(5)}/><circle cx="58" cy="12" r="7" fill="${CORAL}" opacity=".6"/>`, f, r);

  // ---------- People ----------
  const SKIN = ['#8a4b2c', '#f3bf9b', '#c98552', '#e9b592', '#6d3c26', '#dc9668', '#f1cba6', '#a9683f', '#b8794f', '#7a4630'];
  const HAIR = ['#1a1216', '#c8592c', '#2a1a20', '#e9c46a', '#1a1216', '#5b2c1b', '#8b8794', '#2a1a20', '#7c3c8c', '#1a1216'];
  const METAL = [BRASS, CORAL, AQUA, SUN, '#b9a5e0', MOSS, '#ff9fb0', '#5b8fc7', FOAM, '#c98552'];
  const TUFT = [
    c => `<path d="M30 44q-2-20 20-20t20 20q-10-12-20-11-12 0-20 11z" fill="${c}" ${ink(3)}/>`, c => `<path d="M29 46q0-24 24-22 20 2 18 22-4-10-16-14-4 10-26 14z" fill="${c}" ${ink(3)}/>`,
    c => `<path d="M30 64V42q2-18 20-18t20 18v22l-6-6V42q-14-2-20-8-4 6-8 8v16z" fill="${c}" ${ink(3)}/>`, c => `<path d="M30 42l4-14 8 6 8-12 8 12 9-6 3 14q-20-8-40 0z" fill="${c}" ${ink(3)}/>`
  ];
  // A diver: a big round helmet with a face in its window.
  function diver(seat, tense) {
    const m = METAL[seat % 10];
    return `<path d="M8 104q2-24 42-24t42 24z" fill="${m}" ${ink(4)}/><path d="M26 84h48v-10H26z" fill="${BRASS}" ${ink(4)}/><circle cx="50" cy="46" r="38" fill="${m}" ${ink(5)}/><path d="M50 8a38 38 0 0 1 0 76q24-34 0-76z" fill="url(#dots-ink)" opacity=".7"/><path d="M8 36h8v20H8zM84 36h8v20h-8z" fill="${BRASS}" ${ink(3)}/><circle cx="50" cy="48" r="27" fill="${DEEP}" ${ink(5)}/>
      <ellipse cx="50" cy="50" rx="17" ry="19" fill="${SKIN[seat % 10]}" ${ink(3)}/>${TUFT[seat % 4](HAIR[seat % 10])}${tense ? `<path d="M39 45l8-3M61 45l-8-3" ${ink(2.6)}/><ellipse cx="50" cy="61" rx="4" ry="3.6" fill="${INK}"/>` : `<path d="M44 59q6 5 12 0" fill="none" ${ink(2.8)}/>`}<circle cx="43" cy="50" r="2.6" fill="${INK}"/><circle cx="57" cy="50" r="2.6" fill="${INK}"/><path d="M29 42q3-12 13-16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`;
  }
  const avatar = (seat, tense) => `<svg class="face" viewBox="0 0 100 106" aria-hidden="true">${diver(seat, tense)}</svg>`;

  // ---------- Places ----------
  const palace = (x, y, s) => at(x, y, s, `<path d="M-190 0v-130h380V0z" fill="${STONE}" ${ink(7)}/>${dots('M40-130h150V0H40z')}<path d="M-210-130L0-230l210 100z" fill="${SEA}" ${ink(7)}/><path d="M-70-196q0-84 70-84t70 84z" fill="${CORAL}" ${ink(7)}/><path d="M0-280v-34" ${ink(7)}/><circle cy="-318" r="11" fill="${SUN}" ${ink(5)}/>${[-150, -90, 90, 150].map(c => `<path d="M${c - 14} 0v-112h28V0z" fill="${FOAM}" ${ink(5)}/>`).join('')}<path d="M-44 0v-66a44 44 0 0 1 88 0V0z" fill="${INK}"/><path d="M-216 0h432v20h-432z" fill="${STONE}" ${ink(6)}/>`);
  const tower = (x, y, s, r = 0) => at(x, y, s, `<path d="M-34 0v-170h68V0z" fill="${STONE}" ${ink(6)}/>${dots('M4-170h30V0H4z')}<path d="M-44-170q4-64 44-76 40 12 44 76z" fill="${SUN}" ${ink(6)}/><path d="M-12-110a12 12 0 0 1 24 0v34h-24z" fill="${DEEP}" ${ink(4)}/>`, 1, r);
  const gate = (x, y, s, open) => at(x, y, s, `<path d="M-200 200V-30a200 200 0 0 1 400 0v230z" fill="${STONE}" ${ink(8)}/>${dots('M-200 200V-30a200 200 0 0 1 400 0v230z')}<path d="M-140 200V-20a140 140 0 0 1 280 0v220z" fill="${DEEP}" ${ink(7)}/>${open ? `<path d="M-140 200V-20q0-60 40-100l44 60v220zM140 200V-20q0-60-40-100L56-60v220z" fill="${BRASS}" ${ink(7)}/><path d="M-122 20l50 20M-122 90l50 14M122 20L72 40M122 90l-50 14" ${ink(5)}/>` : `<path d="M-140 200V-20a140 140 0 0 1 280 0v220z" fill="${BRASS}" ${ink(7)}/><path d="M0-160v360M-140 40h280M-140 120h280" ${ink(6)}/><circle r="34" cy="10" fill="${SUN}" ${ink(6)}/>`}${[-150, -90, 0, 90, 150].map(a => { const t = a * .5 * Math.PI / 180; return `<circle cx="${(Math.sin(t) * 170).toFixed(0)}" cy="${(-20 - Math.cos(t) * 170).toFixed(0)}" r="12" fill="${SUN}" ${ink(4)}/>`; }).join('')}`);
  const sky = (w, y) => `<path d="M0 0h${w}v${y + 30}H0z" fill="#ffc9a8"/><circle cx="${w * .8}" cy="${y * .55}" r="52" fill="${SUN}" ${ink(5)}/>${[60, 210, 330].map((x, i) => `<path d="M${x} ${50 + i * 24}q20-22 44-8 24-14 40 8 16 2 12 14H${x - 8}q-6-10 8-14z" fill="${FOAM}" ${ink(4)}/>`).join('')}`;
  const sea = (w, h, y) => { const waves = `M0 ${y}${Array.from({ length: 6 }, () => `q${w / 24}-22 ${w / 12} 0t${w / 12} 0`).join('')}V${h}H0z`; return `<path d="${waves}" fill="${SEA}" ${ink(6)}/>${dots(waves, .4)}`; };
  const water = (w, h) => `${dots(`M0 0h${w}v${h}H0z`, .3)}${rays(w, h)}`;

  const PANELS = {
    descend: () => wrap(600, 420, SEA, `${water(600, 420)}<path d="M0 300q90-90 170-20t190 10 240-50v180H0z" fill="${DEEP}" ${ink(6)}/>${beam(380, 226, .8)}${sub(270, 190, 1.05, 1, 14)}${bubbles(108, 130, 6)}${fish(500, 90, .8)}${fish(545, 130, .6)}${fish(80, 330, .7, AQUA)}`, 'A yellow submarine diving into the deep sea'),
    city: () => wrap(600, 420, SEA, `${water(600, 420)}${tower(70, 340, .9, -5)}${tower(520, 344, 1.05, 4)}${palace(300, 340, .78)}${bed(600, 420, 350)}${column(150, 372, 80, .9, 1)}${column(452, 380, 60, .9, 1)}${weed(30, 400, .8)}${coral(566, 404, .8)}${weed(400, 408, .5)}${sub(150, 84, .46)}${beam(206, 90, .5)}${fish(420, 70, .6)}${fish(462, 96, .5)}`, 'A sunken city of towers and a domed palace on the sea floor'),
    trapped: () => wrap(600, 420, STONE, `${dots('M0 0h600v420H0z', .6)}<path d="M90 420V200a210 190 0 0 1 420 0v220z" fill="${DEEP}" ${ink(9)}/><circle cx="300" cy="230" r="170" fill="${AQUA}" opacity=".3"/>${whale(300, 240, 1.35)}${bubbles(430, 150, 4)}<path d="M150 90v330M225 34v386M375 34v386M450 90v330M92 190h416M92 350h416" ${ink(20)}/><path d="M150 90v330M225 34v386M375 34v386M450 90v330M92 190h416M92 350h416" stroke="${BRASS}" stroke-width="10"/>${weed(40, 420, 1)}${coral(560, 418, 1)}`, `Pip the baby whale behind the locked doors of the palace`),
    gate: () => wrap(600, 420, SEA, `${water(600, 420)}${gate(300, 220, .96, 1)}<path d="M30 130q110-40 190 40M10 250q120-20 200 10M590 130q-110-40-190 40M590 250q-120-20-200 10" fill="none" stroke="${FOAM}" stroke-width="9" stroke-linecap="round"/><path d="M200 156l24 16-28 10M190 246l24 14-26 12M400 156l-24 16 28 10M410 246l-24 14 26 12" fill="none" stroke="${FOAM}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>${sub(300, 236, .4)}${bed(600, 420, 384)}`, 'A giant round sea gate with its heavy doors swinging shut'),
    crew: () => wrap(600, 420, CORAL, `${dots('M0 0h600v420H0z', .5)}<path d="M300-60L-80 420h760z" fill="${SUN}" opacity=".5"/>${[0, 1, 2].map(i => at(66 + i * 160, 92, 1.5, diver(i, 1))).join('')}${[3, 4].map(i => at(120 + (i - 3) * 190, 226, 1.9, diver(i, 1))).join('')}`, 'The rescue crew in diving helmets, ready to go'),
    face: seat => wrap(600, 420, CORAL, `${dots('M0 0h600v420H0z', .5)}<circle cx="300" cy="210" r="240" fill="${SUN}" opacity=".5"/>${at(112, 26, 3.75, diver(seat || 0, 1))}`, 'A diver in a round helmet, talking fast'),
    clues: () => wrap(600, 420, DEEP, `${water(600, 420)}<path d="M70 60h460v300H70z" fill="${STONE}" ${ink(8)}/>${dots('M70 60h460v300H70z', .5)}${[4, 0, 7, 5, 1, 2].map((g, i) => `<g transform="translate(${122 + (i % 3) * 138} ${84 + Math.floor(i / 3) * 134}) scale(2)">${mark(g)}</g>`).join('')}${weed(40, 420, .9)}${coral(560, 416, .9)}`, 'Mysterious carvings on a stone wall'),
    safe: () => wrap(600, 420, SEA, `${sky(600, 200)}${whale(430, 170, .9, -1, 22)}<path d="M330 236q-20-30-40-32M540 250q10-26 30-30" fill="none" stroke="${FOAM}" stroke-width="9" stroke-linecap="round"/>${sub(200, 236, .95)}${sea(600, 420, 268)}${whale(470, 352, 1.15, -1)}`, `Pip the baby whale and the submarine, free at the sunny surface`),
    rough: () => wrap(600, 420, SEA, `${sky(600, 200)}${sub(290, 226, 1.05, 1, -13, `<path d="M-60 30l40 24M-20 30l-40 24" ${ink(13)}/><path d="M-60 30l40 24M-20 30l-40 24" stroke="${FOAM}" stroke-width="7"/><path d="M84 30l8 12-10 6 12 12" fill="none" ${ink(5)}/>`)}<path d="M150 130q-16-20 0-36t0-34M186 120q-12-16 0-28" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>${sea(600, 420, 268)}${whale(460, 350, .9, -1)}`, `Pip the baby whale beside a battered, leaking submarine`),
    lost: () => wrap(600, 420, DEEP, `${water(600, 420)}${gate(210, 226, .9, 0)}${bed(600, 420, 376)}<path d="M470 196v-60" ${ink(6)}/><circle cx="470" cy="226" r="50" fill="${SUN}" ${ink(7)}/><circle cx="470" cy="226" r="28" fill="${FOAM}" ${ink(5)}/>${at(447, 200, .46, diver(0, 1))}${bubbles(530, 190, 7)}${weed(570, 410, .9)}`, 'The sea gate shut tight, and a small escape pod floating up')
  };
  const hero = () => wrap(1200, 760, SEA, `${dots('M0 0h1200v760H0z', .3)}${rays(1200, 760)}<path d="M0 560q180-170 400-60t420-50 380-20v330H0z" fill="${DEEP}" ${ink(7)}/>${tower(1120, 640, 1.5, 5)}${tower(560, 640, 1.15, -4)}${palace(850, 640, 1.2)}${bed(1200, 760, 660)}${column(660, 700, 110, 1, 1)}${column(1040, 708, 80, 1, 1)}${weed(480, 740, 1.2)}${coral(1150, 744, 1.3)}${beam(762, 346, 1)}${sub(622, 330, 1.05, 1, 6)}${bubbles(452, 290, 6, 1.2)}${fish(860, 130, 1.1)}${fish(940, 180, .9)}${fish(1010, 120, .8)}${fish(700, 90, .9, AQUA)}`, 'A yellow submarine shining its light on a sunken city');

  // ---------- Carvings ----------
  // Each is about 50 by 50, with its corner on 0,0.
  const MARKS = [
    '<path d="M8 40Q4 8 25 8t17 32zM25 10v30M16 13l-4 27M34 13l4 27"/>', '<path d="M25 46V8M10 10v10q0 10 15 10t15-10V10M19 13l6-7 6 7"/>',
    '<path d="M25 27q4-5 7 1t-7 10q-13-1-12-13t15-13 16 15-12 18"/>', '<path d="M4 25q21-26 42 0-21 26-42 0z"/><circle cx="25" cy="25" r="6"/>',
    '<path d="M4 15v20l12-10zM16 25q14-20 30 0-16 20-30 0z"/><path d="M36 22v1"/>', '<circle cx="25" cy="25" r="9"/><path d="M25 4v6M25 40v6M4 25h6M40 25h6M10 10l4 4M36 36l4 4M40 10l-4 4M14 36l-4 4"/>',
    '<path d="M25 5q17 21 15 29-3 12-15 12T10 34Q8 26 25 5z"/>', '<path d="M8 40V14l10 11 7-17 7 17 10-11v26z"/>'
  ];
  const mark = g => `<g fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">${MARKS[g]}</g>`;
  const glyph = g => `<svg class="glyph" viewBox="0 0 50 50" role="img" aria-label="${City.GLYPHS[g]}">${MARKS[g]}</svg>`;

  // ---------- Tunnels: the signs over the doors, and the map ----------
  const SIGN = [
    `<path d="M13 30L4 36M15 36l-7 8M37 30l9 6M35 36l7 8" ${ink(4)}/><path d="M12 24Q2 18 8 6q2 8 10 6-2 6-2 10zM38 24q10-6 4-18-2 8-10 6 2 6 2 10z" fill="${CORAL}" ${ink(3)}/><ellipse cx="25" cy="30" rx="15" ry="11" fill="${CORAL}" ${ink(3)}/><circle cx="20" cy="27" r="2.6" fill="${INK}"/><circle cx="30" cy="27" r="2.6" fill="${INK}"/>`,
    `<path d="M25 3l6 14 16 1-12 11 4 17-14-9-14 9 4-17L3 18l16-1z" fill="${SUN}" ${ink(3.4)}/><circle cx="21" cy="24" r="2.4" fill="${INK}"/><circle cx="29" cy="24" r="2.4" fill="${INK}"/>`,
    `<path d="M10 14l-6-6M40 14l6-6M10 38l-6 6M40 38l6 6" ${ink(7)}/><circle cx="25" cy="7" r="6" fill="#7fc98f" ${ink(3)}/><ellipse cx="25" cy="27" rx="17" ry="18" fill="${MOSS}" ${ink(3)}/><path d="M25 18l8 5v9l-8 5-8-5v-9zM25 18V9M33 23l8-4M33 32l7 5M17 23l-8-4M17 32l-7 5" fill="none" ${ink(2.4)}/>`,
    `<path d="M13 26q-4 8 0 12t0 9M21 26q-4 8 0 12t0 9M29 26q4 8 0 12t0 9M37 26q4 8 0 12t0 9" fill="none" ${ink(3.4)}/><path d="M6 27Q6 4 25 4t19 23q-5 4-9.5 0-5 4-9.5 0-5 4-9.5 0-5 4-9.5 0z" fill="#c9a6ee" ${ink(3)}/>`,
    `<path d="M25 12v32M14 20h22M6 30q4 15 19 15t19-15" fill="none" ${ink(6)}/><circle cx="25" cy="8" r="5" fill="${FOAM}" ${ink(4)}/>`
  ];
  const sign = g => `<svg viewBox="0 0 50 50" aria-hidden="true">${SIGN[g]}</svg>`;
  // Every fork goes left or right, so the tunnels spread out like a tree until they reach the six rooms.
  function tunnels(doors, turns) {
    const X = (k, i) => 300 + (i - k / 2) * 98, Y = k => 50 + k * 104;
    const line = (k, i, t) => `M${X(k, i)} ${Y(k)}L${X(k + 1, i + t)} ${Y(k + 1)}`;
    const all = doors.flatMap((row, k) => row.flatMap((_, i) => [0, 1].map(t => line(k, i, t)))).join('');
    let i = 0; const mine = turns.map((t, k) => { const l = line(k, i, t); i += t; return l; }).join(''), k = turns.length;
    // Show the doors already taken, and the two at the fork you are at now.
    const here = turns.map((t, a) => [a, turns.slice(0, a).reduce((x, y) => x + y, 0), t, false]);
    if (k < 5) here.push([k, i, 0, true], [k, i, 1, true]);
    return `<svg viewBox="0 0 600 640" role="img" aria-label="Map of the tunnels. ${k ? `You have taken ${k} of 5 turns.` : 'You are at the first fork, at the top.'}"><rect width="600" height="640" fill="${DEEP}"/>${dots('M0 0h600v640H0z', .5)}
      <path d="${all}" fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round"/><path d="${all}" fill="none" stroke="${SEA}" stroke-width="24" stroke-linecap="round"/><path d="${mine || 'M0 0'}" fill="none" stroke="${SUN}" stroke-width="16" stroke-linecap="round"/>
      ${doors.map((row, a) => row.map((_, b) => `<circle cx="${X(a, b)}" cy="${Y(a)}" r="17" fill="${STONE}" ${ink(5)}/>`).join('')).join('')}
      ${[0, 1, 2, 3, 4, 5].map(r => `<path d="M${X(5, r) - 35} 634v-52a35 35 0 0 1 70 0v52z" fill="${k === 5 && i === r ? SUN : STONE}" ${ink(6)}/><text x="${X(5, r)}" y="620" text-anchor="middle" font-family="'Dela Gothic One',Impact,sans-serif" font-size="32" fill="${INK}">${'ABCDEF'[r]}</text>`).join('')}
      ${here.map(([a, b, t, big]) => `<g transform="translate(${X(a, b) + (t ? 1 : -1) * (big ? 46 : 25)} ${Y(a) + 52}) scale(${big ? 1.35 : .9})"><circle r="26" fill="${FOAM}" ${ink(4)}/><g transform="translate(-18 -18) scale(.72)">${SIGN[doors[a][b][t]]}</g></g>`).join('')}
      <text x="${X(0, 0) + 86}" y="58" font-size="26" font-weight="800" font-family="'Shantell Sans',sans-serif" fill="${FOAM}">Start here</text>${k < 5 ? sub(X(k, i), Y(k), .36) : ''}</svg>`;
  }
  const BELL = `<path d="M8 38q6-6 6-16 0-14 11-14t11 14q0 10 6 16z" fill="${SUN}" ${ink(3)}/><circle cx="25" cy="42" r="4.5" fill="${BRASS}" ${ink(3)}/><path d="M25 8V3" ${ink(4)}/>`;

  // ---------- Bells and the tune so far ----------
  const bell = n => `<svg viewBox="0 0 50 52" style="width:${58 - n * 6}px" aria-hidden="true">${BELL}</svg>`;
  function tune(notes) {
    const x = i => 40 + i * 52, y = b => 168 - b * 28;
    return `<svg viewBox="0 0 340 160" role="img" aria-label="${notes.length ? `Your tune so far: bells ${notes.join(', ')}` : 'No notes yet'}"><rect width="340" height="160" fill="${DEEP}"/>${[1, 2, 3, 4, 5].map(b => `<path d="M22 ${y(b)}h310" stroke="${AQUA}" stroke-width="2" opacity=".5"/><text x="10" y="${y(b) + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${FOAM}">${b}</text>`).join('')}
      ${[0, 1, 2, 3, 4, 5].map(i => notes[i] ? '' : `<path d="M${x(i) + 6} 18v124" stroke="${AQUA}" stroke-width="2" stroke-dasharray="4 7" opacity=".6"/>`).join('')}<path d="${notes.map((b, i) => `${i ? 'L' : 'M'}${x(i) + 6} ${y(b)}`).join('')}" fill="none" stroke="${CORAL}" stroke-width="5"/>${notes.map((b, i) => `<circle cx="${x(i) + 6}" cy="${y(b)}" r="13" fill="${SUN}" stroke="${INK}" stroke-width="3"/><text x="${x(i) + 6}" y="${y(b) + 5}" text-anchor="middle" font-size="15" font-weight="800" fill="${INK}">${b}</text>`).join('')}</svg>`;
  }

  // ---------- Things on board ----------
  const CARGO = [
    `<path d="M34 34h32l12 44H22z" fill="${SUN}" ${ink(4)}/><path d="M38 34v-10h24v10M50 24V10M20 78h60v10H20z" fill="${BRASS}" ${ink(4)}/><circle cx="50" cy="58" r="9" fill="${FOAM}" ${ink(3)}/>`,
    `<path d="M14 30h44v26H14z" fill="${CORAL}" ${ink(4)}/><path d="M24 56h16l-4 32H22z" fill="${DEEP}" ${ink(4)}/><path d="M58 34h10v18H58zM68 38l24 5-24 5z" fill="${STONE}" ${ink(4)}/>`,
    `<ellipse cx="50" cy="66" rx="36" ry="18" fill="${SAND}" ${ink(4)}/><ellipse cx="50" cy="52" rx="36" ry="18" fill="${SAND}" ${ink(4)}/><ellipse cx="50" cy="38" rx="36" ry="18" fill="${SAND}" ${ink(4)}/><ellipse cx="50" cy="38" rx="15" ry="7" fill="${DEEP}" ${ink(3)}/><path d="M84 64q12 10 2 24" fill="none" ${ink(8)}/>`,
    `<path d="M20 42h22l38-22v60L42 58H20z" fill="${BRASS}" ${ink(4)}/><path d="M28 58h12l4 24H32z" fill="${CORAL}" ${ink(4)}/><path d="M88 36q8 14 0 28" fill="none" ${ink(4)}/>`,
    `<path d="M26 40h34v44H26z" fill="${AQUA}" ${ink(4)}/><path d="M43 40V16M26 16h34" ${ink(7)}/><path d="M60 54h22v16" fill="none" ${ink(11)}/><path d="M60 54h22v16" fill="none" stroke="${BRASS}" stroke-width="4"/><path d="M82 78q7 9 0 12-7-3 0-12z" fill="#5b8fc7" ${ink(3)}/><path d="M16 84h54v8H16z" fill="${STONE}" ${ink(4)}/>`,
    `<path d="M26 54l-8 36M74 54l8 36" ${ink(7)}/><path d="M20 24h60l12 32H8z" fill="${FOAM}" ${ink(4)}/><path d="M28 46q10-16 22-6t24-8" fill="none" stroke="${CORAL}" stroke-width="5" stroke-dasharray="7 6"/><path d="M66 34l8 8M74 34l-8 8" ${ink(4)}/>`
  ];
  const thing = i => `<svg viewBox="0 0 100 100" aria-hidden="true">${CARGO[i]}</svg>`;

  // The porthole in the corner of the game: the water climbs as the tide turns.
  const gauge = `<svg viewBox="0 0 100 100" aria-hidden="true"><clipPath id="port"><circle cx="50" cy="50" r="34"/></clipPath><circle cx="50" cy="50" r="46" fill="${BRASS}" ${ink(4)}/><circle cx="50" cy="50" r="34" fill="${FOAM}"/><g clip-path="url(#port)"><path id="tide" d="M-60 84q14-9 28 0t28 0 28 0 28 0 28 0 28 0 28 0v110H-60z" fill="${SEA}"/></g><circle cx="50" cy="50" r="34" fill="none" ${ink(4)}/></svg>`;

  window.CityArt = { gauge, hero, avatar, glyph, sign, tunnels, bell, tune, thing, panel: (name, arg) => PANELS[name](arg) };
})();
