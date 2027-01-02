// The Last Toast: all the artwork, drawn in code in the same ink-and-dots style, but by candlelight.
(function () {
  'use strict';
  const INK = '#06040b', NIGHT = '#120e1d', WALL = '#2a1d3d', WINE = '#8c1f3a', CANDLE = '#f0a437', GLOW = '#ffdf94', MOSS = '#1f514c', BONE = '#f2e2c0', RUST = '#6b2f2c', FOG = '#4b4468';
  const ink = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const wrap = (w, h, bg, body, label) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;
  const dots = (w, h, o = .8) => `<path d="M0 0h${w}v${h}H0z" fill="url(#dots-ink)" opacity="${o}"/>`;
  const rain = (w, h, n = 40) => `<g stroke="${FOG}" stroke-width="3" stroke-linecap="round">${Array.from({ length: n }, (_, i) => { const x = (i * 211.7) % (w + 60), y = (i * 137.3) % h; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-9 34"/>`; }).join('')}</g>`;
  // Light spreads in flat rings, like ink on paper.
  const glow = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CANDLE}" opacity=".13"/><circle cx="${x}" cy="${y}" r="${r * .66}" fill="${CANDLE}" opacity=".17"/><circle cx="${x}" cy="${y}" r="${r * .36}" fill="${GLOW}" opacity=".3"/>`;
  const flame = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0c-13 0-15-14-8-25 4-6 8-10 8-18 8 9 16 20 14 31C13-4 8 0 0 0z" fill="${CANDLE}" ${ink(3)}/><path d="M0-3c-6 0-7-7-3-13l4-7c4 6 7 11 6 15-1 3-4 5-7 5z" fill="${GLOW}"/></g>`;
  const candle = (x, y, h = 60, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0v-${h}q9-6 18 0V0z" fill="${BONE}" ${ink(4)}/><path d="M-5-${h}v14q3 5 5 0" fill="none" ${ink(2)}/>${flame(0, -h - 5)}</g>`;
  const bolt = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M30 0L0 74h26L8 150 74 52H42L62 0z" fill="${GLOW}" ${ink(5)}/>`;

  // ---------- The guests ----------
  const SKIN = ['#dc9668', '#7a4630', '#f3bf9b', '#b8794f', '#f1cba6', '#e9b592', '#8a4b2c', '#c98552'];
  const COAT = ['#b3263f', '#e9e4ee', '#2f7a55', '#6f3f9c', '#3a6db5', '#23202c', '#d9799f', '#dda62d'];
  const HAIR = ['#2a1020', '#17121c', '#8a3c1c', '#c9c4d0', '#17121c', '#8b8794', '#e0b25a', '#241318'];
  // Lit from one side: half of every face is in shadow.
  const head = (skin, body, extra, mood) => `${body}
    <path d="M42 66h16v16q-8 6-16 0z" fill="${skin}" ${ink(3)}/><path d="M28 46q0-24 22-24t22 24q0 28-22 30-22-2-22-30z" fill="${skin}" ${ink(4)}/>
    <path d="M52 23q20 1 20 23 0 28-21 30 12-24 1-53z" fill="${INK}" opacity=".34"/>
    <path d="${mood === 'tense' ? 'M35 42l10 4M65 42l-10 4' : 'M35 43q5-3 10 0M55 43q5-3 10 0'}" fill="none" ${ink(3)}/><circle cx="41" cy="50" r="2.8" fill="${INK}"/><circle cx="59" cy="50" r="2.8" fill="${INK}"/>
    <path d="M50 50l-3 9h5" fill="none" ${ink(2.2)}/>${mood === 'tense' ? `<ellipse cx="50" cy="67" rx="5" ry="4" fill="${INK}"/>` : `<path d="M43 66q7 3 14-1" fill="none" ${ink(3)}/>`}${extra}`;
  const coat = (c, extra = '') => `<path d="M4 104c2-22 20-28 46-28s44 6 46 28z" fill="${c}" ${ink(4)}/>${extra}`;
  const lapel = (a, b) => `<path d="M38 77l12 24 12-24z" fill="${a}" ${ink(3)}/><path d="M46 84l4 4 4-4-1 12h-6z" fill="${b}" ${ink(2)}/>`;
  const PEOPLE = [
    // Odette: piled hair, long earrings
    m => head(SKIN[0], `<circle cx="50" cy="16" r="15" fill="${HAIR[0]}" ${ink(4)}/>` + coat(COAT[0], `<path d="M28 78q22 22 44 0" fill="none" stroke="${GLOW}" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round"/>`), `<path d="M26 48c-4-34 52-34 48 0-4-14-14-18-24-18s-20 4-24 18z" fill="${HAIR[0]}" ${ink(3)}/><path d="M27 58v10M73 58v10" stroke="${CANDLE}" stroke-width="5" stroke-linecap="round"/><path d="M44 66q6 5 12 0-6-4-12 0z" fill="${WINE}"/>`, m),
    // Felix: beard, round glasses
    m => head(SKIN[1], coat(COAT[1], lapel('#8fb3c9', INK)), `<path d="M28 54q1 25 22 27 21-2 22-27-3 8-9 9-13-6-26 0-6-1-9-9z" fill="${HAIR[1]}" ${ink(3)}/><path d="M29 38q4-18 21-18t21 18q-8-8-21-8t-21 8z" fill="${HAIR[1]}"/><circle cx="41" cy="50" r="8" fill="none" stroke="${GLOW}" stroke-width="3"/><circle cx="59" cy="50" r="8" fill="none" stroke="${GLOW}" stroke-width="3"/><path d="M43 67q7 4 14 0" fill="none" stroke="${BONE}" stroke-width="3"/>`, m),
    // Beatrix: wide-brimmed hat, braid
    m => head(SKIN[2], `<path d="M70 40q18 24 8 48" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M70 40q18 24 8 48" fill="none" stroke="${HAIR[2]}" stroke-width="9" stroke-linecap="round"/>` + coat(COAT[2], lapel(CANDLE, WINE)), `<path d="M27 44q4-14 23-14t23 14V32H27z" fill="${HAIR[2]}"/><path d="M6 34q44-18 88 0-44 10-88 0z" fill="#a9763c" ${ink(4)}/><path d="M30 29q0-24 20-24t20 24q-20-6-40 0z" fill="#a9763c" ${ink(4)}/><path d="M30 27q20-6 40 0" fill="none" stroke="${WINE}" stroke-width="5"/>`, m),
    // Hugo: slick silver hair, waxed moustache, monocle
    m => head(SKIN[3], coat(COAT[3], lapel(BONE, CANDLE)), `<path d="M27 44q-2-26 23-26t23 26q-4-14-22-16-6 8-24 16z" fill="${HAIR[3]}" ${ink(3)}/><path d="M50 60q-8-3-18 3 10 5 18-1 8 6 18 1-10-6-18-3z" fill="${HAIR[3]}" ${ink(2.4)}/><circle cx="59" cy="50" r="9" fill="none" stroke="${CANDLE}" stroke-width="3"/><path d="M66 56q6 14 2 26" fill="none" stroke="${CANDLE}" stroke-width="2"/>`, m),
    // Mei: sharp bob, goggles pushed up
    m => head(SKIN[4], `<path d="M22 72V42q2-28 28-28t28 28v30z" fill="${HAIR[4]}" ${ink(4)}/>` + coat(COAT[4], lapel(BONE, INK)), `<path d="M27 46V32q23-12 46 0v14q-6-8-23-8t-23 8z" fill="${HAIR[4]}"/><circle cx="40" cy="25" r="9" fill="${MOSS}" stroke="${CANDLE}" stroke-width="4"/><circle cx="60" cy="25" r="9" fill="${MOSS}" stroke="${CANDLE}" stroke-width="4"/>`, m),
    // Winston: bald, long face, bow tie
    m => head(SKIN[5], coat(COAT[5], `<path d="M38 77l12 26 12-26z" fill="${BONE}" ${ink(3)}/><path d="M50 84l-12-6v12zM50 84l12-6v12z" fill="${WINE}" ${ink(2.5)}/>`), `<path d="M27 54q-4-14 2-20 2 8 2 20zM73 54q4-14-2-20-2 8-2 20z" fill="${HAIR[5]}" ${ink(2.5)}/><path d="M40 33q10-3 20 0" fill="none" ${ink(2)}/><path d="M38 58h7M55 58h7" ${ink(2)}/>`, m),
    // Clara: big fair curls, pen behind the ear
    m => head(SKIN[6], `<g fill="${HAIR[6]}" ${ink(4)}><circle cx="24" cy="42" r="14"/><circle cx="76" cy="42" r="14"/><circle cx="30" cy="24" r="14"/><circle cx="70" cy="24" r="14"/><circle cx="50" cy="16" r="15"/><circle cx="22" cy="60" r="12"/><circle cx="78" cy="60" r="12"/></g>` + coat(COAT[6], `<path d="M34 78q16 14 32 0" fill="none" stroke="${BONE}" stroke-width="6"/>`), `<path d="M29 40q6-12 21-12t21 12q-10-4-21-4t-21 4z" fill="${HAIR[6]}"/><path d="M66 46l22-20" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M66 46l22-20" stroke="${BONE}" stroke-width="4" stroke-linecap="round"/>`, m),
    // Rafael: top hat, pointed beard
    m => head(SKIN[7], coat(COAT[7], lapel(INK, WINE)), `<path d="M29 34q21-8 42 0v8q-21-8-42 0z" fill="${HAIR[7]}"/><path d="M42 61q8-5 16 0 4 2 6 0M58 61q-8-5-16 0-4 2-6 0" fill="none" ${ink(3)}/><path d="M44 72h12l-6 14z" fill="${HAIR[7]}" ${ink(2)}/><path d="M18 31q32-10 64 0-32 8-64 0z" fill="${INK}" ${ink(4)}/><path d="M31 27l-3-32h44l-3 32q-19-5-38 0z" fill="#1c1828" ${ink(4)}/><path d="M30 20q20-5 40 0" fill="none" stroke="${WINE}" stroke-width="7"/>`, m)
  ];
  const guest = (look, mood) => `<svg class="mug" viewBox="0 -8 100 112" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect y="-8" width="100" height="112" fill="${WALL}"/><circle cx="26" cy="30" r="46" fill="${CANDLE}" opacity=".22"/><path d="M0-8h100v112H0z" fill="url(#dots-ink)" opacity=".5"/>${PEOPLE[look](mood)}</svg>`;

  // ---------- The players: detectives in hats ----------
  const HATS = [
    c => `<path d="M10 36q40-16 80 0-40 10-80 0z" fill="${c}" ${ink(4)}/><path d="M28 31l4-22q18-6 36 0l4 22q-22-6-44 0z" fill="${c}" ${ink(4)}/><path d="M28 28q22-6 44 0" fill="none" stroke="${INK}" stroke-width="6"/>`,
    c => `<path d="M22 36q0-28 28-28t28 28q-28-8-56 0z" fill="${c}" ${ink(4)}/><path d="M50 8v24M36 12q-6 10-4 22M64 12q6 10 4 22" fill="none" ${ink(2.4)}/><path d="M22 36l-12 6q10-12 14-10M78 36l12 6q-10-12-14-10" fill="${c}" ${ink(4)}/>`,
    c => `<path d="M20 36q-4-22 26-26 34-2 34 24-10-6-30-4-20 0-30 6z" fill="${c}" ${ink(4)}/><circle cx="50" cy="8" r="4" fill="${INK}"/>`,
    c => `<path d="M24 38q-2-30 26-30t26 30q-26-10-52 0z" fill="${c}" ${ink(4)}/><path d="M24 36q26-10 52 0" fill="none" stroke="${CANDLE}" stroke-width="5"/>`
  ];
  function detective(seat, mood) {
    const c = [WINE, MOSS, CANDLE, FOG, '#3a6db5'][seat % 5];
    return head(SKIN[(seat * 3 + 1) % 8], coat(['#3b2f4d', RUST, '#27394a', '#4a3a2a'][seat % 4], `<path d="M30 78l12 24 8-14 8 14 12-24-6-6-14 12-14-12z" fill="${['#54456c', '#8a4a3f', '#3d566c', '#6b563f'][seat % 4]}" ${ink(3)}/>`), HATS[(seat * 3) % 4](c) + (seat % 3 === 1 ? `<path d="M40 61q10-5 20 0-10 4-20 0z" fill="${INK}"/>` : ''), mood);
  }
  const avatar = (seat, mood) => `<svg class="face" viewBox="0 0 100 104" aria-hidden="true">${detective(seat, mood)}</svg>`;

  // ---------- Places ----------
  const win = (x, y, w, h, lit) => `<path d="M${x} ${y + h}v-${h - w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}z" fill="${lit ? CANDLE : NIGHT}" ${ink(4)}/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h * .55}h${w}" ${ink(3)}/>`;
  // The house, about 560 wide, standing on 0,0.
  const house = (x, y, s, lights = 1) => {
    const L = i => lights && (lights > 1 || i % 3 !== 1);
    return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-280 0v-150h110v-70h340v70h110V0z" fill="${WALL}" ${ink(7)}/><path d="M60-220h110v70h110V0H60z" fill="url(#dots-ink)"/>
    <path d="M-300-150l75-86 75 86zM150-150l75-86 75 86z" fill="${RUST}" ${ink(7)}/><path d="M-190-220L-130-310h260l60 90z" fill="${RUST}" ${ink(7)}/><path d="M20-310h110l60 90H20z" fill="url(#dots-ink)"/>
    <path d="M-34-220v-150h68v150z" fill="${WALL}" ${ink(7)}/><path d="M-50-370L0-470l50 100z" fill="${RUST}" ${ink(7)}/><circle cx="0" cy="-326" r="23" fill="${GLOW}" ${ink(5)}/><path d="M0-326v-15M0-326l-7-9" ${ink(4)}/>
    <path d="M-110-310v-56h30v56M84-310v-70h30v70" fill="${WALL}" ${ink(6)}/>
    ${[-262, -206, 182, 238].map((a, i) => win(a, -118, 30, 64, L(i))).join('')}${[-140, -88, 58, 110].map((a, i) => win(a, -196, 32, 62, L(i + 1))).join('')}${[-140, -88, 58, 110].map((a, i) => win(a, -98, 32, 66, L(i + 2))).join('')}
    <path d="M-30 0v-76a30 30 0 0 1 60 0V0z" fill="${WINE}" ${ink(6)}/><path d="M-44 0h88v12h-88zM-56 12H56v12H-56z" fill="${FOG}" ${ink(4)}/></g>`;
  };
  const tree = (x, y, s, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><path d="M-14 0q8-90-2-150-34-20-52-64M-14-120q-40 0-66-30M-2-150q8-50 44-76M-8-90q40-14 58-52M42-226q-4-20 8-36M-50-196q-18-4-30-24" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/></g>`;
  const hills = (w, h, y) => `<path d="M0 ${y}q${w * .3}-50 ${w * .5}-20t${w * .5} 0V${h}H0z" fill="${MOSS}" ${ink(6)}/><path d="M0 ${y}q${w * .3}-50 ${w * .5}-20t${w * .5} 0V${h}H0z" fill="url(#dots-ink)"/>`;
  const glass = (x, y, s, tilt = 0, fill = WINE) => `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${s})"><path d="M-30-70h60q4 60-30 64-34-4-30-64z" fill="${BONE}" opacity=".9" ${ink(5)}/><path d="M-27-44h54q-2 34-27 36-25-2-27-36z" fill="${fill}"/><path d="M0-6v50M-24 46h48" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M0-6v50M-22 46h44" fill="none" stroke="${BONE}" stroke-width="5" stroke-linecap="round"/><path d="M-18-62v16" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;
  const crowd = (y, looks, gap, x0, s, mood) => looks.map((l, i) => `<g transform="translate(${x0 + i * gap} ${y}) scale(${s})">${PEOPLE[l](mood)}</g>`).join('');
  const chandelier = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-120 0q120 70 240 0-20 60-120 66Q-100 60-120 0z" fill="${CANDLE}" ${ink(6)}/><path d="M-70-6Q0 26 70-6M0-70v72" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-70-6Q0 26 70-6M0-70v72" fill="none" stroke="${CANDLE}" stroke-width="5"/>${[-110, -58, 0, 58, 110].map(a => candle(a, a ? 6 - Math.abs(a) * .06 + 6 : 24, 34, .9)).join('')}<path d="M-60 50v22M-20 64v24M20 64v24M60 50v22" stroke="${GLOW}" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 11"/></g>`;
  const curtain = (h, w = 600) => `<path d="M0 0h110Q90 ${h * .5} 40 ${h}H0zM${w} 0h-110q20 ${h * .5} 70 ${h}h40z" fill="${WINE}" ${ink(6)}/><path d="M0 0h110Q90 ${h * .5} 40 ${h}H0zM${w} 0h-110q20 ${h * .5} 70 ${h}h40z" fill="url(#dots-ink)"/>`;
  const car = (x, y, s, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><path d="M120-20l280-60v120z" fill="${GLOW}" opacity=".35"/><path d="M-130 0v-34q0-10 12-12l44-6 24-40h84l30 42 50 8q14 4 14 18V0z" fill="${INK}" stroke="${FOG}" stroke-width="5" stroke-linejoin="round"/><path d="M-60-52l18-30h26v30zM-6-52v-30h34l20 30z" fill="${WALL}" stroke="${FOG}" stroke-width="4"/><circle cx="-80" cy="2" r="22" fill="${INK}" stroke="${FOG}" stroke-width="7"/><circle cx="82" cy="2" r="22" fill="${INK}" stroke="${FOG}" stroke-width="7"/><circle cx="122" cy="-24" r="8" fill="${GLOW}"/></g>`;

  // Augustus Thorne, the host: white mane, big side whiskers, wine-red dinner jacket.
  const thorne = head('#e9b592', `<path d="M25 46Q20 11 50 11t25 35z" fill="#d9d4de" ${ink(4)}/>` + coat(WINE, lapel(BONE, INK)),
    `<path d="M27 42q0-22 23-22t23 22q-10-14-26-12-14 2-20 12z" fill="#d9d4de" ${ink(3)}/><path d="M27 48q-4 24 12 30-4-12-4-26zM73 48q4 24-12 30 4-12 4-26z" fill="#d9d4de" ${ink(3)}/><path d="M50 60q-9-3-16 4 9 3 16-1 7 4 16 1-7-7-16-4z" fill="#d9d4de" ${ink(2.4)}/>`);
  // What was left beside the body.
  const ROPE = `<path d="M300 0q-6 20 4 44" fill="none" stroke="${INK}" stroke-width="15"/><path d="M300 0q-6 20 4 44" fill="none" stroke="${BONE}" stroke-width="7"/><path d="M304 42l-12 16M304 42l2 20M304 42l14 14" stroke="${BONE}" stroke-width="4" stroke-linecap="round"/>`;
  const WEAPON = {
    glass: () => `<g transform="translate(74 348) rotate(96)">${glass(0, 0, .95)}</g><path d="M128 366q40-12 66 4 10 14-30 14-44 0-36-18z" fill="${MOSS}" ${ink(4)}/><path d="M150 350q-14-18 0-32t0-30M176 352q-10-16 2-28" fill="none" stroke="${MOSS}" stroke-width="6" stroke-linecap="round"/>`,
    chandelier: () => `<g transform="translate(440 300) rotate(17) scale(.85)"><path d="M-120 0q120 70 240 0-20 60-120 66Q-100 60-120 0z" fill="${CANDLE}" ${ink(6)}/><path d="M-70-6Q0 26 70-6M0-50v62" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-70-6Q0 26 70-6M0-50v62" fill="none" stroke="${CANDLE}" stroke-width="5"/></g>`,
    dark: () => `<g transform="translate(110 362) rotate(78)"><path d="M-9 26v-96h18v96zM-26-70h52l-8 18h-36zM-22 26h44v14h-44z" fill="${CANDLE}" ${ink(5)}/></g>`
  };
  const PANELS = {
    toast: () => wrap(600, 420, NIGHT, `${glow(300, 190, 330)}${dots(600, 420, .5)}${curtain(420)}${candle(118, 400, 90, 1.2)}${candle(500, 400, 70, 1.2)}<g transform="translate(0 26)"><path d="M400 420q30-90 42-190" fill="none" stroke="${INK}" stroke-width="58" stroke-linecap="round"/><path d="M400 420q30-90 42-190" fill="none" stroke="${WINE}" stroke-width="46" stroke-linecap="round"/></g><g transform="translate(118 42) scale(3.64)">${thorne}</g><g transform="translate(0 26)">${glass(448, 122, 1.15, 6)}<path d="M418 190q0-24 26-24t30 22q0 30-28 30t-28-28z" fill="#e9b592" ${ink(5)}/><path d="M424 184h34M426 198h32" ${ink(3.5)}/></g>`, 'Augustus Thorne, a white-haired man in a wine-red jacket, raising his glass'),
    body: ([how, looks]) => wrap(600, 420, WALL, `${glow(300, 130, 300)}${dots(600, 420, .5)}${curtain(420)}${crowd(74, looks, 112, 88, 1.15, 'tense')}<path d="M0 216h600v204H0z" fill="${RUST}" ${ink(6)}/><path d="M0 216h600v204H0z" fill="url(#dots-ink)"/>
      ${how === 'chandelier' ? ROPE : ''}<g transform="translate(24 -66)"><path d="M150 372q160 24 372-2l-10 14q-180 22-352 4z" fill="${INK}" opacity=".5"/>
      <path d="M226 352q-36-4-62 4" fill="none" stroke="${INK}" stroke-width="32" stroke-linecap="round"/><path d="M226 352q-20-4-38 0" fill="none" stroke="${WINE}" stroke-width="22" stroke-linecap="round"/><path d="M176 346q-22-4-34 6-4 10 10 12 16 2 26-4z" fill="#e9b592" ${ink(4)}/>
      <path d="M206 372q-6-60 44-66 40-4 60 14 50-12 104-2 40-2 62-26 26 0 30 30 4 30 20 50-160 26-320 0z" fill="${BONE}" ${ink(6)}/><path d="M310 320q-10 30-4 56M414 318q8 30 0 60M476 296q-8 40 2 78M250 322q-14 24-10 50" fill="none" ${ink(3)}/><path d="M476 292q26 0 30 30 4 30 20 50-60 10-120 10 60-20 70-90z" fill="${INK}" opacity=".18"/>${WEAPON[how]()}</g>`, 'The guests stare in horror at a body on the floor, covered with a white sheet, one hand showing'),
    lineup: looks => wrap(600, 420, WINE, `${dots(600, 420, .8)}<path d="M300-40L-60 420h720z" fill="${CANDLE}" opacity=".28"/>${crowd(84, looks.slice(0, 3), 176, 54, 1.45, 'tense')}<path d="M0 226h600v194H0z" fill="${INK}" opacity=".35"/>${crowd(226, looks.slice(3), 176, 54, 1.45, 'tense')}`, 'The six suspects, lined up under a harsh light'),
    music: () => wrap(600, 420, WALL, `${dots(600, 420, .5)}${glow(190, 170, 250)}<path d="M400 60h140v290H400z" fill="${NIGHT}" ${ink(8)}/><path d="M400 60h140v290H400z" fill="${CANDLE}" opacity=".4"/>
      <path d="M0 350h600v70H0z" fill="${RUST}" ${ink(6)}/><path d="M0 350h600v70H0z" fill="url(#dots-ink)"/>
      <path d="M452 366q-10-110 16-146-16-36 18-54 36 8 20 54 32 30 22 146z" fill="${INK}" stroke="${CANDLE}" stroke-width="3"/><path d="M506 236q30 10 46 44" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M460 366q-90 20-170 24h130l90-18z" fill="${INK}" opacity=".6"/>
      <path d="M70 226q60-130 260-120l-20 120z" fill="${INK}" stroke="${FOG}" stroke-width="5" stroke-linejoin="round"/><path d="M318 110l8 116" stroke="${BONE}" stroke-width="5"/>
      <path d="M60 226h280v46H60z" fill="${INK}" stroke="${FOG}" stroke-width="5"/><path d="M84 272v84M316 272v84" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M84 272v84M316 272v84" stroke="${FOG}" stroke-width="5" stroke-linecap="round"/>
      <path d="M130 240h150v24H130z" fill="${BONE}" ${ink(4)}/><path d="M145 240v24M160 240v24M175 240v24M190 240v24M205 240v24M220 240v24M235 240v24M250 240v24M265 240v24" ${ink(3)}/>
      ${candle(96, 226, 50)}<path d="M176 356v-50h56v50M160 306h88" fill="none" ${ink(12)}/><path d="M160 306q-4-94 44-100 48 6 44 100z" fill="${WINE}" ${ink(5)}/><circle cx="204" cy="184" r="27" fill="#8b8794" ${ink(5)}/>`, 'A pianist at a grand piano, seen from behind, while a dark figure slips out through a door'),
    party: () => wrap(600, 420, NIGHT, `${rain(600, 330)}${bolt(470, 14, .9)}${hills(600, 420, 330)}${glow(300, 250, 230)}${house(300, 334, .66)}${tree(66, 372, .95)}${tree(548, 380, .8, -1)}<path d="M264 350q-20 40-90 70h230q-60-36-68-70z" fill="${FOG}" ${ink(5)}/>`, 'A dark mansion on a hill in a thunderstorm, its windows lit by candles'),
    glass: () => wrap(600, 420, NIGHT, `${glow(300, 170, 330)}${dots(600, 420, .5)}${curtain(420)}<path d="M0 330h600v90H0z" fill="${RUST}" ${ink(6)}/><path d="M0 330h600v90H0z" fill="url(#dots-ink)"/>${candle(150, 338, 80, 1.1)}${candle(462, 338, 60, 1.1)}<g transform="rotate(-24 300 240)">${glass(300, 210, 1.75)}</g><g fill="none" stroke="${MOSS}" stroke-width="7" stroke-linecap="round"><path d="M286 96q-18-22 0-40t0-40M326 110q-14-20 2-36t2-34"/></g>`, 'A wine glass tipping over by candlelight, with green smoke rising from it'),
    chandelier: (looks = [0, 3, 5, 6]) => wrap(600, 420, NIGHT, `${glow(300, 210, 320)}${dots(600, 420, .5)}${curtain(420)}<path d="M296 0l8 60" stroke="${INK}" stroke-width="14"/><path d="M296 0l8 60" stroke="${BONE}" stroke-width="6"/><path d="M290 62l-10 16M304 62l2 20M314 60l14 14" stroke="${BONE}" stroke-width="5" stroke-linecap="round"/><path d="M190 60l-16-40M250 44l-8-36M360 44l10-38M420 62l18-40" stroke="${GLOW}" stroke-width="6" stroke-linecap="round"/>${chandelier(300, 210, 1.35, -13)}${crowd(326, looks, 118, 74, 1.05, 'tense')}`, 'A burning chandelier falling from the ceiling towards the startled guests'),
    dark: () => wrap(600, 420, INK, `<path d="M600 0L330 0 60 420h330z" fill="${FOG}" opacity=".55"/><path d="M600 0L330 0 60 420h330z" fill="url(#dots-ink)"/><path d="M400 0h120v210H400z" fill="${GLOW}" opacity=".85" ${ink(7)}/><path d="M460 0v210M400 110h120" ${ink(7)}/><path d="M250 420q-6-150 40-176-26-44 12-72 42-14 56 26 6 30-14 48 60 30 60 174z" fill="${INK}" stroke="${FOG}" stroke-width="4"/><path d="M366 262q60-40 74-124" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><g transform="translate(438 140) rotate(24)"><path d="M-9 26v-96h18v96zM-26-70h52l-8 18h-36zM-22 26h44v14h-44z" fill="${CANDLE}" ${ink(5)}/></g>`, 'A black figure in a flash of lightning, holding a candlestick'),
    face: seat => wrap(600, 420, WINE, `${dots(600, 420, .8)}<path d="M0 420L190 0h60L120 420zM600 420L470 0h-60l80 420z" fill="${INK}"/><circle cx="190" cy="190" r="200" fill="${CANDLE}" opacity=".3"/><g transform="translate(10 40) scale(3.7)">${detective(seat, 'tense')}</g>`, 'A detective, alarmed, lit from below'),
    study: () => wrap(600, 420, WALL, `${dots(600, 420, .5)}<path d="M40 40h200v300H40zM360 40h200v300H360z" fill="${RUST}" ${ink(7)}/><path d="M40 138h200M40 238h200M360 138h200M360 238h200" ${ink(8)}/>${[60, 160, 260].map((y, r) => Array.from({ length: 7 }, (_, i) => `<path d="M${54 + i * 25} ${y + 74}v-${44 + (i * 17 + r * 9) % 24}h20v${44 + (i * 17 + r * 9) % 24}z M${374 + i * 25} ${y + 74}v-${40 + (i * 13 + r * 7) % 28}h20v${40 + (i * 13 + r * 7) % 28}z" fill="${[WINE, MOSS, FOG, CANDLE][(i + r) % 4]}" ${ink(4)}/>`).join('')).join('')}${glow(300, 200, 190)}<path d="M0 340h600v80H0z" fill="${NIGHT}" ${ink(6)}/><path d="M190 260h220v110H190z" fill="${RUST}" ${ink(7)}/><path d="M170 246h260v22H170z" fill="${CANDLE}" ${ink(6)}/><circle cx="300" cy="316" r="24" fill="${CANDLE}" ${ink(5)}/><path d="M300 308v18" ${ink(8)}/>${candle(222, 248, 54)}${candle(382, 248, 40)}`, 'A locked desk between tall bookshelves, lit by two candles'),
    safe: () => wrap(600, 420, NIGHT, `${rain(600, 300, 22)}${hills(600, 420, 320)}${house(410, 330, .54, 2)}<path d="M0 330q300 30 600-6v96H0z" fill="${FOG}" ${ink(6)}/><path d="M0 330q300 30 600-6v96H0z" fill="url(#dots-ink)"/><circle cx="120" cy="230" r="120" fill="#3a6db5" opacity=".28"/><circle cx="250" cy="226" r="100" fill="#d8404f" opacity=".26"/>${car(180, 384, 1.15)}<path d="M136 270h34v-20h-34z" fill="#3a6db5" ${ink(4)}/><path d="M172 270h34v-20h-34z" fill="#d8404f" ${ink(4)}/><g transform="translate(380 262) scale(1.4)">${detective(0)}</g><g transform="translate(476 270) scale(1.3)">${detective(1)}</g>`, 'A police car outside the mansion, with two detectives watching it leave'),
    rough: () => wrap(600, 420, WALL, `${dots(600, 420, .5)}<path d="M150 0h300v360H150z" fill="${NIGHT}" ${ink(9)}/><g transform="translate(150 0)">${rain(300, 330, 22)}</g>${glow(300, 250, 170)}<path d="M0 360h600v60H0z" fill="${RUST}" ${ink(6)}/><path d="M250 360q-14-120 28-150-20-40 22-52 42 10 24 52 42 30 28 150z" fill="${INK}" stroke="${CANDLE}" stroke-width="4"/><path d="M180 170q120-120 240 0-30-16-60 0-30-16-60 0-30-16-60 0-30-16-60 0z" fill="${WINE}" ${ink(6)}/><path d="M300 90v120" ${ink(7)}/><path d="M344 236q30 4 40-24" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M0 0h70v360H0zM530 0h70v360h-70z" fill="${WINE}" ${ink(6)}/>`, 'The killer strolling out of the front door under an umbrella'),
    lost: () => wrap(600, 420, INK, `<circle cx="470" cy="96" r="58" fill="${GLOW}" ${ink(5)}/><circle cx="470" cy="96" r="58" fill="url(#dots-ink)" opacity=".5"/>${hills(600, 420, 270)}${house(130, 276, .42, 0)}<path d="M600 300Q300 290 210 340T0 420h600z" fill="${FOG}" ${ink(6)}/><path d="M600 300Q300 290 210 340T0 420h600z" fill="url(#dots-ink)"/>${car(400, 366, 1.05)}${tree(40, 400, .9)}`, 'A car driving away from the dark mansion under a full moon')
  };

  const hero = () => wrap(1200, 760, NIGHT, `${rain(1200, 620, 90)}<circle cx="980" cy="140" r="92" fill="${GLOW}"/><circle cx="980" cy="140" r="92" fill="url(#dots-ink)" opacity=".6"/><path d="M820 190q60-44 120-14 60-40 120 4 70-20 110 24H800q-10-10 20-14z" fill="${WALL}" ${ink(5)}/>${bolt(560, 20, 1.5)}${hills(1200, 760, 590)}${glow(800, 430, 380)}${house(800, 600, 1.16)}${tree(1130, 690, 1.5, -1)}${tree(420, 680, 1.25)}<g transform="translate(330 560)">${glass(0, 40, 2.1, -16)}</g>`, 'A mansion on a hill under a stormy moon, with a tipped glass of red wine in front');

  // ---------- The study shelves: everything there is to count ----------
  const ITEM = [
    on => `<path d="M-9 40V-6q9-6 18 0v46z" fill="${BONE}" ${ink(4)}/><path d="M-20 40h40v8h-40z" fill="${CANDLE}" ${ink(4)}/>${on ? flame(0, -10, .95) : `<path d="M0-8q-6-10 2-16" fill="none" stroke="${FOG}" stroke-width="4" stroke-linecap="round"/>`}`,
    on => `<path d="M-15 48v-84h30v84z" fill="${on ? '#c02c49' : MOSS}" ${ink(5)}/><path d="M-15-20h30M-15 32h30" stroke="${GLOW}" stroke-width="4"/>${on ? '' : `<path d="M-6 0h12M-6 10h12" stroke="${GLOW}" stroke-width="3"/>`}`,
    on => on ? `<path d="M0 48V-6" stroke="#4aa37a" stroke-width="6"/><path d="M0 22q16-14 20 0-10 10-20 0zM0 32q-16-14-20 0 10 10 20 0z" fill="#4aa37a" ${ink(3)}/><circle cy="-18" r="18" fill="#c02c49" ${ink(4)}/><path d="M-8-20q8-12 16 0-2 12-10 10-6-4 0-8" fill="none" ${ink(3)}/>`
      : `<g transform="translate(0 38) rotate(82) scale(.9)"><path d="M0 26V-10" stroke="#7a6a3a" stroke-width="6"/><circle cy="-22" r="17" fill="#6d3b3b" ${ink(4)}/><path d="M-8-22q8-12 16 0-2 12-10 10" fill="none" ${ink(3)}/></g>`,
    on => `<path d="M-26-34h52v80h-52z" fill="${CANDLE}" ${ink(5)}/><path d="M-17-25h34v62h-34z" fill="${NIGHT}" ${ink(3)}/>${on ? `<path d="M-15 36q0-22 15-22t15 22z" fill="${MOSS}"/><circle cy="4" r="10" fill="#f3bf9b" ${ink(3)}/><path d="M-9 0q9-12 18 0" fill="none" ${ink(5)}/>` : ''}`,
    on => `<path d="M-20 46q-8-60 0-74l9 9h22l9-9q8 14 0 74z" fill="#9a6a3c" ${ink(5)}/><path d="M-10 20q10 10 20 0v22q-10 8-20 0z" fill="${BONE}" ${ink(3)}/>${on ? `<circle cx="-9" cy="-5" r="9" fill="${GLOW}" ${ink(3)}/><circle cx="9" cy="-5" r="9" fill="${GLOW}" ${ink(3)}/><circle cx="-9" cy="-5" r="3.4" fill="${INK}"/><circle cx="9" cy="-5" r="3.4" fill="${INK}"/>` : `<path d="M-17-5q8 8 15 0M2-5q8 8 15 0" fill="none" ${ink(4)}/>`}<path d="M-4 6h8l-4 8z" fill="${CANDLE}" ${ink(2)}/>`,
    on => { const c = on ? '#ffbe3d' : '#5b5470'; return `<path d="M0-6v50M0 30h14M0 42h12" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><circle cy="-20" r="17" fill="none" stroke="${INK}" stroke-width="17"/><path d="M0-6v50M0 30h14M0 42h12" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><circle cy="-20" r="17" fill="none" stroke="${c}" stroke-width="8"/>`; }
  ];
  const WORDS = [['burning candle', 'unlit candle'], ['red book', 'green book'], ['standing rose', 'fallen rose'], ['portrait', 'empty frame'], ['owl that is awake', 'sleeping owl'], ['gold key', 'dark key']];
  const plural = (n, w) => `${n} ${n === 1 ? w : w.replace(/^(owl)/, '$1s').replace(/(candle|book|rose|portrait|frame|key|sleeping owl)$/, '$1s')}`;
  function shelves(shelf) {
    const said = shelf.map(s => `${plural(s.good, WORDS[s.kind][0])} and ${plural(s.bad, WORDS[s.kind][1])}`).join('; ');
    const H = shelf.length * 119 + 6;
    return `<svg viewBox="0 0 620 ${H}" role="img" aria-label="Thorne’s shelves, from top to bottom: ${said}."><rect width="620" height="${H}" fill="${RUST}"/><path d="M0 0h620v${H}H0z" fill="url(#dots-ink)" opacity=".5"/>
      ${shelf.map((s, r) => `<g transform="translate(0 ${r * 119})"><path d="M14 10h592v94H14z" fill="${NIGHT}"/>${s.kind ? '' : glow(300, 40, 100)}<path d="M4 102h612v14H4z" fill="#8a4a3f" ${ink(4)}/>${s.items.map((on, i) => `<g transform="translate(${310 + (i - (s.items.length - 1) / 2) * 73} 56)">${ITEM[s.kind](on)}</g>`).join('')}</g>`).join('')}
      <path d="M4 4h612v${H - 8}H4z" fill="none" stroke="${INK}" stroke-width="9"/></svg>`;
  }

  // ---------- Clocks ----------
  const hand = (deg, len, w, c, id = '') => `<g ${id ? `id="${id}"` : ''} transform="rotate(${deg} 100 100)"><path d="M100 112V${100 - len}" stroke="${INK}" stroke-width="${w + 6}" stroke-linecap="round"/><path d="M100 112V${100 - len}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/></g>`;
  const dial = (m, hour, minute) => `<circle cx="100" cy="100" r="94" fill="${CANDLE}" ${ink(5)}/><circle cx="100" cy="100" r="80" fill="${BONE}" ${ink(4)}/><circle cx="100" cy="100" r="80" fill="url(#dots-ink)" opacity=".22"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, n = i || 12; return `<text x="${(100 + 62 * Math.sin(a)).toFixed(1)}" y="${(107 - 62 * Math.cos(a)).toFixed(1)}" text-anchor="middle" font-family="'Dela Gothic One',Impact,sans-serif" font-size="19" fill="${INK}">${n}</text>`; }).join('')}
    ${hand((m / 2) % 360, 38, 9, WINE, hour)}${hand((m % 60) * 6, 58, 5, WINE, minute)}<circle cx="100" cy="100" r="7" fill="${INK}"/>`;
  // m is minutes after midnight or noon.
  const clockFace = m => `<svg id="face" viewBox="0 0 200 200" aria-hidden="true">${dial(m)}</svg>`;
  // The small clock in the corner of the game, creeping up on midnight.
  const gauge = `<svg viewBox="0 0 200 200" aria-hidden="true">${dial(690, 'hourHand', 'minuteHand')}</svg>`;

  window.ToastArt = { gauge, hero, avatar, guest, shelves, clockFace, panel: (name, arg) => PANELS[name](arg) };
})();
