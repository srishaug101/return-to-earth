// All the artwork: flat ink-and-colour SVG drawn in code, so there are no image files.
(function () {
  'use strict';
  const INK = '#1c0b2b', PLUM = '#3a1457', ORCHID = '#8d2c80', CORAL = '#ff6350', MINT = '#a6ead3', WHITE = '#fff', PEACH = '#ffc1a6', TEAL = '#17756f';
  const ink = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

  function stars(w, h, n = 34) {
    let out = '';
    for (let i = 1; i <= n; i++) {
      const x = (i * 197.3) % w, y = (i * 131.7) % h, r = i % 7 === 0 ? 3.2 : i % 3 === 0 ? 2 : 1.2;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${WHITE}"/>`;
    }
    return out;
  }

  const earth = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 50})">
    <circle r="50" fill="${TEAL}" ${ink(5)}/>
    <path d="M-40-20c14-18 30-16 36-6s-8 14-4 24-14 16-22 8-16-14-10-26zM12 2c12-8 30-4 34 6-2 16-14 32-26 34-8-10 2-16-4-24s-8-12-4-16z" fill="${MINT}" ${ink(3)}/>
    <path d="M6-49A50 50 0 0 1 10 49 62 62 0 0 0 6-49z" fill="url(#dots-ink)"/></g>`;

  const burst = (x, y, r, a = CORAL, b = WHITE) => {
    const star = (R, q) => Array.from({ length: 24 }, (_, i) => {
      const k = i % 2 ? R * q : R * (i % 4 ? .82 : 1), t = i * Math.PI / 12;
      return `${(x + k * Math.cos(t)).toFixed(1)},${(y + k * Math.sin(t)).toFixed(1)}`;
    }).join(' ');
    return `<polygon points="${star(r, .55)}" fill="${a}" ${ink(5)}/><polygon points="${star(r * .55, .5)}" fill="${b}"/>`;
  };

  const flame = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0c-26 0-34-20-26-38 4 8 8 8 10 4-6-22 8-40 20-50-2 16 8 22 16 34 4-4 4-8 4-14 14 20 16 64-24 64z" fill="${CORAL}" ${ink(5)}/>
    <path d="M0-4c-12 0-16-10-10-20 4 4 6 0 8-10 10 8 18 30 2 30z" fill="${PEACH}"/></g>`;

  // The ship, nose to the right, about 460 wide, centred on 0,0.
  const ship = (x, y, s, mood = '') => `<g transform="translate(${x} ${y}) scale(${s})">
    ${mood === 'dead' ? '' : `<path d="M-222-22l-86 8 40 14-54 12 100 14z" fill="${CORAL}" ${ink(5)}/><path d="M-222-10l-44 10 44 12z" fill="${WHITE}"/>`}
    <path d="M-150-52l-58-58h64l70 52zM-150 52l-58 58h64l70-52z" fill="${CORAL}" ${ink(6)}/>
    <path d="M-226-34h30v68h-30z" fill="${ORCHID}" ${ink(6)}/>
    <path d="M-200-56H70C150-56 210-24 232 0 210 24 150 56 70 56h-270z" fill="${WHITE}" ${ink(7)}/>
    <path d="M-200 14H214C188 34 134 56 70 56h-270z" fill="url(#dots-plum)"/>
    <path d="M-120-56v112M40-56v112" fill="none" ${ink(4)}/>
    <path d="M122-46c34 8 62 22 82 38-30 6-62 4-86-4z" fill="${mood === 'dead' ? PLUM : MINT}" ${ink(5)}/>
    ${[-86, -40, 6].map(c => `<circle cx="${c}" cy="-10" r="15" fill="${mood === 'dead' ? PLUM : MINT}" ${ink(5)}/>`).join('')}
    <path d="M-190-30h48M-190-14h34" fill="none" ${ink(4)}/></g>`;

  const SKIN = ['#8a4b2c', '#f3bf9b', '#7d452b', '#dc9668', '#f8d3b8', '#a9643c'];
  const SUIT = [CORAL, MINT, ORCHID, WHITE, TEAL];
  // Head and shoulders in a helmet. Ten recognisably different people.
  function face(seat, mood = 'calm') {
    const skin = SKIN[seat % 6], suit = SUIT[seat % 5], hair = [INK, '#7a2b16', '#d8d2dd', INK, '#e08a4a', PLUM][(seat * 5 + 1) % 6];
    const styles = [
      `<path d="M27 47c-2-24 46-28 46 0-8-10-34-12-46 0z" fill="${hair}"/>`,
      `<path d="M26 66c-6-42 54-46 48 0-4-6-4-16-8-22-10 4-22 4-32 0-4 6-4 16-8 22z" fill="${hair}"/>`,
      `<path d="M30 40c4-8 8-4 12-8 6 2 10-2 14 1 6-1 8 5 14 7-10 2-28 2-40 0z" fill="${hair}"/>`,
      `<circle cx="34" cy="37" r="9" fill="${hair}"/><circle cx="50" cy="32" r="10" fill="${hair}"/><circle cx="66" cy="37" r="9" fill="${hair}"/>`,
      `<path d="M28 48c0-20 26-24 44-10-14 0-30 0-44 10z" fill="${hair}"/>`
    ];
    const brow = mood === 'tense' ? 'M37 46l9 4M63 46l-9 4' : 'M37 47h8M55 47h8';
    const mouth = mood === 'tense' ? '<ellipse cx="50" cy="67" rx="6" ry="5" fill="#1c0b2b"/>' : `<path d="M43 65q7 6 14 0" fill="none" ${ink(3)}/>`;
    return `<path d="M8 100c2-20 18-24 42-24s40 4 42 24z" fill="${suit}" ${ink(4)}/>
      <circle cx="50" cy="48" r="37" fill="${WHITE}" ${ink(4)}/><circle cx="50" cy="50" r="28" fill="${PLUM}" ${ink(3)}/>
      <ellipse cx="50" cy="55" rx="20" ry="22" fill="${skin}"/>${styles[(seat * 3) % 5]}
      <circle cx="42" cy="54" r="2.8" fill="${INK}"/><circle cx="58" cy="54" r="2.8" fill="${INK}"/>
      <path d="${brow}" fill="none" ${ink(2.6)}/>${mouth}
      ${seat % 4 === 2 ? `<circle cx="42" cy="54" r="7" fill="none" ${ink(2)}/><circle cx="58" cy="54" r="7" fill="none" ${ink(2)}/>` : ''}
      <path d="M27 38q6-11 16-14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
  }
  const avatar = (seat, mood) => `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">${face(seat, mood)}</svg>`;

  const wrap = (w, h, bg, body, label, fit = 'xMidYMid slice') =>
    `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="${fit}" role="img" aria-label="${label}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;

  const PANELS = {
    cruise: () => wrap(600, 420, PLUM, `<circle cx="80" cy="390" r="210" fill="${ORCHID}"/><circle cx="80" cy="390" r="210" fill="url(#dots-ink)"/>${stars(600, 240)}${earth(505, 88, 40)}${ship(320, 235, .86)}`, 'The ship heading for a small, distant Earth'),
    breach: () => wrap(600, 420, CORAL, `<path d="M0 0h600v420H0z" fill="url(#dots-ink)" opacity=".5"/><path d="M600-20L330 190M600 40L340 200M540-20L322 180" stroke="${WHITE}" stroke-width="9"/>${ship(250, 250, .95, 'dead')}${burst(318, 204, 92, MINT)}<path d="M296 192l18-16 26 8 6 24-22 16-24-8z" fill="${INK}"/><path d="M322 176c10-60 44-90 90-130M300 176c-20-50-10-90-30-140" fill="none" stroke="${WHITE}" stroke-width="7" stroke-dasharray="2 20" stroke-linecap="round"/>`, 'A small rock tearing a hole in the hull'),
    fire: () => wrap(600, 420, ORCHID, `<path d="M0 0h600v420H0z" fill="url(#dots-ink)" opacity=".5"/><g fill="${INK}"><circle cx="180" cy="80" r="62"/><circle cx="260" cy="48" r="76"/><circle cx="352" cy="82" r="56"/><circle cx="110" cy="30" r="58"/><circle cx="230" cy="130" r="42"/></g>${flame(196, 214, 1.1)}${flame(262, 206, 1.6)}${flame(326, 214, 1)}${ship(300, 275, .95, 'dead')}`, 'Flames and smoke pouring from the ship'),
    flare: () => wrap(600, 420, PLUM, `${stars(600, 420)}<circle cx="20" cy="210" r="230" fill="${CORAL}" ${ink(6)}/><circle cx="20" cy="210" r="160" fill="${PEACH}"/><circle cx="20" cy="210" r="230" fill="url(#dots-ink)" opacity=".5"/><path d="M190 60c150-60 240 20 200 110s-130 60-170 20M214 300c90 70 170 60 190 10" fill="none" stroke="${CORAL}" stroke-width="26" stroke-linecap="round"/><path d="M190 60c150-60 240 20 200 110" fill="none" stroke="${WHITE}" stroke-width="6" stroke-linecap="round"/>${ship(440, 270, .56, 'dead')}`, 'A loop of fire from the sun reaching for the ship'),
    face: seat => wrap(600, 420, CORAL, `<path d="M0 0h600v420H0z" fill="url(#dots-ink)" opacity=".5"/><path d="M0 420L170 0h70L110 420zM600 420L470 0h-60l110 420z" fill="${PLUM}"/><g transform="translate(-30 70) scale(3.7)">${face(seat, 'tense')}</g>`, 'A crew member, alarmed, lit in red'),
    safe: () => wrap(600, 420, MINT, `<circle cx="450" cy="150" r="84" fill="${CORAL}"/><path d="M0 300l120-70 110 50 140-90 230 100v130H0z" fill="${TEAL}" ${ink(6)}/><path d="M0 340q300-60 600 10v70H0z" fill="${WHITE}" ${ink(6)}/><path d="M0 380q300-50 600 0v40H0z" fill="url(#dots-plum)"/><path d="M40 210q150-150 260-20-40-16-62 8-30-24-62 6-34-20-62 14-32-20-74-8z" fill="${CORAL}" ${ink(6)}/><path d="M42 210l168 80M176 204l42 82M300 190l-60 98" fill="none" ${ink(3)}/><path d="M176 356l22-74h56l22 74q-50 20-100 0z" fill="${WHITE}" ${ink(6)}/><circle cx="226" cy="314" r="14" fill="${PLUM}" ${ink(4)}/><g transform="translate(330 270) scale(1.1)">${face(0)}</g><g transform="translate(424 282) scale(1.1)">${face(1)}</g>`, 'The capsule safe on the ground at sunrise, with the crew outside'),
    rough: () => wrap(600, 420, PEACH, `<path d="M0 0h600v420H0z" fill="url(#dots-coral)"/><g fill="${PLUM}"><circle cx="360" cy="90" r="46"/><circle cx="410" cy="50" r="58"/><circle cx="330" cy="150" r="34"/><circle cx="480" cy="40" r="50"/></g><path d="M0 310q300-50 600 20v90H0z" fill="${ORCHID}" ${ink(6)}/><path d="M0 330l250 6 50 60-300 24z" fill="${INK}"/><g transform="rotate(28 300 300)"><path d="M240 360l26-120h84l26 120q-70 24-136 0z" fill="${WHITE}" ${ink(7)}/><circle cx="308" cy="290" r="18" fill="${MINT}" ${ink(5)}/><path d="M256 330l40-8 14 14 50-8" fill="none" ${ink(5)}/></g><g transform="translate(420 260) scale(1.2)">${face(3)}</g>`, 'The capsule tilted in the dirt, smoking, with a crew member beside it'),
    lost: () => wrap(600, 420, INK, `${stars(600, 420, 60)}<circle cx="300" cy="640" r="380" fill="${TEAL}" ${ink(6)}/><circle cx="300" cy="640" r="380" fill="url(#dots-ink)"/><path d="M600 20L330 190l-10 60z" fill="${MINT}" opacity=".45"/><path d="M190 200q-6-60 70-62h70q50 6 54 54t-54 60h-80q-56-4-60-52z" fill="${CORAL}" ${ink(6)}/><circle cx="262" cy="196" r="24" fill="${MINT}" ${ink(5)}/><circle cx="326" cy="196" r="24" fill="${MINT}" ${ink(5)}/><path d="M294 138v-34" ${ink(5)}/><circle cx="294" cy="98" r="11" fill="${WHITE}"/><path d="M60 90l40 20 20-26M520 300l24 12 8 30" fill="none" stroke="${WHITE}" stroke-width="8"/>`, 'A small lifeboat drifting above Earth as a rescue light finds it')
  };

  const hero = () => wrap(1200, 760, PLUM, `
    <circle cx="980" cy="800" r="520" fill="${ORCHID}"/><circle cx="980" cy="800" r="520" fill="url(#dots-ink)"/>
    ${stars(1200, 520, 70)}${earth(1010, 150, 82)}
    <path d="M1200 300L720 470" stroke="${WHITE}" stroke-width="10"/><path d="M1200 350L740 486" stroke="${WHITE}" stroke-width="4"/>
    <g transform="rotate(-12 700 480)">${ship(690, 500, 1.5, 'dead')}</g>
    ${burst(706, 436, 122)}<path d="M678 424l24-22 34 10 8 32-30 22-32-10z" fill="${INK}"/>
    <g fill="${WHITE}" ${ink(5)}><path d="M640 280l40-12 10 30-34 14zM820 330l26 8-6 26-30-6zM560 330l20-18 18 22-22 14z"/><path d="M760 250l18-10 10 18-16 10z" fill="${CORAL}"/></g>`,
    'A damaged spaceship tumbling through space, with Earth far away', 'xMidYMid slice');

  const GLYPH = [
    '<circle cx="20" cy="20" r="11"/>',
    '<path d="M20 34V20M8 7v7q0 6 6 6h12q6 0 6-6V7M20 7v13"/>',
    '<path d="M4 15q8-10 16 0t16 0M4 27q8-10 16 0t16 0"/>',
    '<path d="M12 5v30M28 5v30M12 12h16M12 20h16M12 28h16"/>',
    '<path d="M24 4L10 22h10l-4 14 14-18H20z"/>',
    '<path d="M3 20q17-22 34 0-17 22-34 0z"/><circle cx="20" cy="20" r="4"/>'
  ];
  const glyph = n => `<svg class="glyph" viewBox="0 0 40 40" role="img" aria-label="${Mission.GLYPHS[n]} symbol">${GLYPH[n]}</svg>`;

  const compass = (deg, angle) => `<svg viewBox="0 0 300 200" role="img" aria-label="Heading ${deg} degrees, entry angle ${angle} degrees">
    <rect width="300" height="200" fill="${PLUM}"/>${stars(300, 200, 22)}
    <circle cx="96" cy="100" r="78" fill="${WHITE}" ${ink(6)}/><circle cx="96" cy="100" r="54" fill="${MINT}" ${ink(4)}/>
    ${Array.from({ length: 36 }, (_, i) => `<path d="M96 ${i % 9 ? 26 : 26}v${i % 9 ? 7 : 15}" transform="rotate(${i * 10} 96 100)" ${ink(i % 9 ? 2 : 5)}/>`).join('')}
    <g transform="rotate(${deg} 96 100)"><path d="M96 34l17 66-17 14-17-14z" fill="${CORAL}" ${ink(5)}/></g><circle cx="96" cy="100" r="7" fill="${INK}"/>
    <path d="M176 200q70-60 124-52v52z" fill="${TEAL}" ${ink(5)}/>
    <g transform="translate(236 156) rotate(${angle * 3.2})"><path d="M-66 0H0" stroke="${CORAL}" stroke-width="6" stroke-dasharray="10 8"/><path d="M-70-10l26 10-26 10z" fill="${WHITE}" ${ink(3)}/></g></svg>`;

  // Oxygen dial: the needle sweeps from full (right) to empty (left).
  const gauge = `<svg viewBox="0 0 100 64" aria-hidden="true"><path d="M8 58a42 42 0 0 1 84 0z" fill="${WHITE}"/>
    ${[[180, 225, CORAL], [225, 270, PEACH], [270, 360, MINT]].map(([a, b, c]) => {
      const at = (d, r) => `${(50 + r * Math.cos(d * Math.PI / 180)).toFixed(1)} ${(58 + r * Math.sin(d * Math.PI / 180)).toFixed(1)}`;
      return `<path d="M${at(a, 40)}A40 40 0 0 1 ${at(b, 40)}L${at(b, 25)}A25 25 0 0 0 ${at(a, 25)}z" fill="${c}" ${ink(2)}/>`;
    }).join('')}
    <g id="needle"><path d="M46 58L50 20l4 38z" fill="${INK}"/></g><circle cx="50" cy="58" r="6" fill="${INK}"/></svg>`;

  window.Art = { gauge, panel: (name, arg) => PANELS[name](arg), hero, avatar, glyph, compass };
})();
