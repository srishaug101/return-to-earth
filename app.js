{
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const put = (id, html) => { const el = $(id); if (el.shown !== html) { el.shown = html; el.innerHTML = html; } };
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private browsing */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* nothing to remove */ } }
  };

  let hosting = false;  // this organizer is running the current room
  let game = null;      // the backend for the mission in progress
  let state = null;     // the last state it sent
  let mission = null;   // the mission built from the state's seed
  let receivedAt = 0;   // when it arrived, so the clock can run between updates
  let storySeen = false, page = 0, drawnStage = -1, lastLog = 0, sending = false;
  let dragging = false; // a finger is on one of the dials or wheels
  let grip = null;      // which wheel is being dragged, and from where
  let draft = {};       // what this player has picked but not sent

  function show(view) {
    const now = $(view);
    if (!now.hidden) return;
    document.querySelectorAll('.view').forEach(v => { v.hidden = v !== now; });
    scrollTo(0, 0);
  }

  // ---------- Sound ----------
  const sound = name => Sound.play(name);
  const muteButtons = document.querySelectorAll('[data-mute]');
  const drawMute = () => muteButtons.forEach(b => { b.textContent = Sound.muted ? 'Unmute' : 'Mute'; });
  muteButtons.forEach(b => { b.onclick = () => { Sound.toggle(); drawMute(); }; });
  drawMute();

  let toastTimer;
  function toast(text, kind) {
    const t = $('toast');
    t.hidden = true; void t.offsetWidth;
    t.textContent = text; t.className = kind; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // ---------- Shared pieces ----------
  const crewOf = s => s.race.find(c => c.number === game.crew);
  const elapsed = () => state.elapsed === null ? 0 : state.elapsed + (Date.now() - receivedAt) / 1000;
  const airLeft = c => state.minutes * 60 - elapsed() - c.penalty;
  const isOver = c => c.finished !== null || airLeft(c) <= 0;
  const active = () => state.players.filter(p => !p.away).map(p => p.seat);
  const OUTCOME = { safe: 'Home safe', rough: 'Rough landing', lost: 'Ship lost' };
  const result = c => c.finished === null ? 'lost' : mission.stages[3].quality[c.choice];

  const crewName = c => c.name || `Crew ${c.number}`;
  // Final order: best landing, then fastest time. During the race: furthest along, then quickest there.
  function ranked(rows) {
    const rank = { safe: 0, rough: 1, lost: 2 }, over = rows.every(isOver);
    const score = c => over ? [rank[result(c)], c.finished === null ? 1e9 : c.finished + c.penalty]
      : [-c.stage, (c.finished !== null ? c.finished : c.splits[c.stage - 1] || 0) + c.penalty];
    return rows.map(c => [score(c), c]).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1] || a[1].number - b[1].number).map(x => x[1]);
  }
  function track(rows) {
    const list = rows.filter(c => c.size);
    return (list.every(isOver) ? ranked(list) : list).map(c =>
      `<div class="lane${c.number === game.crew ? ' me' : ''}"><b>${esc(crewName(c))}</b><span>${isOver(c) ? OUTCOME[result(c)] : clock(airLeft(c))}</span><div class="bar"><i style="width:${c.stage * 25}%"></i></div></div>`).join('');
  }

  const drawn = text => esc(text).replace(/\{(\d)\}/g, (_, n) => Art.glyph(+n));
  const spoken = text => text.replace(/\{(\d)\}/g, (_, n) => `the ${Mission.GLYPHS[n]}`).replace(/^the /, 'The ');

  // ---------- State arrives ----------
  function receive(next, error) {
    if (error || !next) {
      if (!next && !error) { leave(); $('joinErr').textContent = 'That room has closed. Ask your host for a new code.'; return; }
      $(game.host ? 'hostMsg' : 'gameErr').textContent = error.message;
      return;
    }
    $('gameErr').textContent = ''; $('hostMsg').textContent = '';
    receivedAt = Date.now();
    if (!mission || state.seed !== next.seed) mission = Mission.build(next.seed);
    state = next;
    if (state.me) {
      if (game.crew !== null && state.me.crew !== game.crew && state.me.crew) sound('right');
      if (state.me.crew !== game.crew && game.live) store.set('rte-seat', Object.assign(store.get('rte-seat'), { crew: state.me.crew }));
      game.crew = state.me.crew; game.seat = state.me.seat;
    }
    render();
  }

  function render() {
    if (game.host) return drawHost();
    if (!game.crew || state.elapsed === null) return drawLobby();
    const crew = crewOf(state);
    if (isOver(crew)) return drawEnd(crew);
    if (!storySeen) return drawStory();
    drawGame(crew);
  }

  // Before the mission: first everyone waits together, then each crew sets itself up.
  function drawLobby() {
    const crew = crewOf(state), n = state.players.length;
    const picking = !crew && state.mode === 'pick';
    $('lobbyHead').textContent = !crew ? (picking ? 'Which breakout room are you in?' : 'You are aboard') : crew.name ? `${crew.name}, ready for launch` : game.live ? `You are in Crew ${crew.number}` : 'Meet your crew';
    $('lobbyDo').textContent = picking ? 'Look at the room name in Teams, then tap the same number here.'
      : !crew ? `${n} ${n === 1 ? 'person is' : 'people are'} here. Your host will split everyone into crews soon. Your crew number will appear on this screen.`
      : !game.live ? 'With a real team, you would be in your own breakout room now. Choose a crew name together, then start.'
      : state.mode === 'pick' ? 'Say hello, then choose a crew name together.' : `Join breakout room ${crew.number} in Teams. Say hello, then choose a crew name together.`;
    put('lobbyRooms', picking ? state.race.map(c => `<button data-pick="${c.number}" ${c.size > 9 ? 'disabled' : ''}>Room ${c.number}<small>${c.size > 9 ? 'Full' : `${c.size} here`}</small></button>`).join('') : '');
    put('lobbyFolk', picking ? '' : state.players.map(p => `<li>${Art.avatar(p.seat)}${esc(p.name)}</li>`).join(''));
    $('lobbyFolk').className = n > 12 ? 'folk many' : 'folk';
    $('lobbyNaming').hidden = !crew;
    $('lobbyWait').textContent = crew && game.live ? (crew.name ? 'Your host can see that you’re ready and will start the mission for everyone. Keep this page open.' : 'Saving a name tells your host that you’re ready.') : '';
    $('lobbyGo').hidden = game.live;
    show('lobby');
  }
  $('lobbyRooms').onclick = e => {
    const b = e.target.closest('[data-pick]');
    if (b) act(() => game.pick(+b.dataset.pick));
  };
  $('suggest').onclick = () => {
    const names = window.CREW_NAMES.filter(x => x !== $('lobbyName').value);
    $('lobbyName').value = names[Math.floor(Math.random() * names.length)];
  };
  $('lobbyGo').onclick = () => game.begin();

  let played = -1; // the scene whose sound is playing
  function drawStory() {
    const inc = mission.incident;
    if ($('story').hidden) { page = 0; played = -1; }
    if (played !== page) {
      played = page;
      Sound.scene(['cruise', mission.key, 'alert'][page]);
      const frame = $('storyFrame');
      frame.style.setProperty('--at', { breach: '.55s', fire: '.92s', flare: '1.67s' }[mission.key]); // lands with the boom
      frame.className = 'frame'; void frame.offsetWidth;
      frame.className = `frame ${['', 'hit', 'alarm'][page]}`;
    }
    put('storyArt', page === 0 ? Art.panel('cruise') : page === 1 ? Art.panel(mission.key) : Art.panel('face', 1));
    $('storyShout').hidden = page !== 2;
    $('storyShout').textContent = inc.shout;
    $('storyCap').textContent = inc.story[page];
    $('storyNext').textContent = page === 2 ? 'Get to work' : 'Next';
    show('story');
  }
  function endStory() {
    storySeen = true;
    Sound.stop(); sound('work');
    if (game.live) store.set(`rte-story-${game.code}`, true);
    if (game.begin) game.begin(); else render();
  }
  $('storyNext').onclick = () => { if (page < 2) { page++; drawStory(); } else endStory(); };
  $('storySkip').onclick = endStory;

  // ---------- The mission ----------
  function drawGame(crew) {
    show('game');
    if (drawnStage !== crew.stage) { drawnStage = crew.stage; draft = {}; scrollTo(0, 0); }
    const fresh = state.log.filter(l => l.id > lastLog);
    if (lastLog || fresh.length < 3) for (const l of fresh) {
      if (l.kind === 'right') { toast('Got it!', 'right'); sound('right'); }
      if (l.kind === 'wrong') { toast('Wrong. 45 seconds of air gone.', 'wrong'); sound('wrong'); }
    }
    if (state.log.length) lastLog = state.log[state.log.length - 1].id;
    if (!dragging || $('task').querySelector('h2')?.textContent !== Mission.STAGES[crew.stage]) drawTask(crew);
    drawCards(crew); drawLog();
    $('raceBox').hidden = state.race.filter(c => c.size).length < 2;
    put('raceTrack', track(state.race));
    $('crewBox').hidden = !game.live;
    put('crewList', state.players.map(p => `<li class="${p.away ? 'away' : ''}">${Art.avatar(p.seat)}<span>${esc(p.name)}${p.seat === game.seat ? ' (you)' : ''}</span>${
      p.seat === game.seat && !p.away ? '' : `<button class="plain" data-away="${p.seat}" data-to="${p.away ? '' : 1}">${p.away ? 'Back again' : 'Dropped out'}</button>`}</li>`).join(''));
    tick();
  }

  function drawCards(crew) {
    const stage = mission.stages[crew.stage];
    const card = c => `<div class="card"><small>${esc(c.from)}${c.use ? `, for the <b>${c.use}</b>` : ''}</small>${drawn(c.text)}</div>`;
    const mine = Mission.deal(stage.cards, active(), game.seat);
    const bots = game.live ? [] : state.players.filter(p => p.bot && Mission.deal(stage.cards, active(), p.seat).some(c => !state.log.some(l => l.name === p.name && l.body === spoken(c.text))));
    put('mine', `<h3>Only you can see this</h3>${mine.length ? '<p>Read it out. Your crew has the rest.</p>' : `<p>${
      active().includes(game.seat) ? 'You have no clues this time. Keep track of what everyone says.' : 'Your crew marked you as dropped out. Press “Back again” below to get your clues.'}</p>`}
      <div class="cards">${mine.map(card).join('')}</div>${bots.length ? `<p>Ask a crewmate. Their answer goes on the crew board.</p><div class="ask">${bots.map(p => `<button data-ask="${p.seat}">${Art.avatar(p.seat)}Ask ${p.name}</button>`).join('')}</div>` : ''}`);
  }

  function drawLog() {
    const el = $('log'), atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    put('log', state.log.length ? state.log.map(l => `<li class="${l.kind}"><b>${esc(l.name)}</b>${l.kind === 'say' ? ':' : ''} ${esc(l.body)}</li>`).join('') : '<li>Ideas and answers appear here with the name of whoever shared them.</li>');
    if (atEnd) el.scrollTop = el.scrollHeight;
  }

  // What each dial means and how to work it out from the crew's clues.
  const RECIPES = {
    heading: ['Which way to point the ship.', 'Find the star behind Earth. Look up its heading. Add the drift.'],
    burn: ['How long to fire the engine.', 'Take the fuel in the tank. Subtract what you must keep. Divide by what the engine burns each second.'],
    angle: ['How steeply to come down.', 'Find your speed. Is that slow, cruising or fast? Look up its angle. Add the extra from the damage report.']
  };
  // Dials already proved right by the crew's last try, with their values.
  function proven() {
    const last = state.log.filter(l => l.kind === 'wrong' && /^tried \d+°,/.test(l.body)).pop();
    if (!last) return {};
    const tried = last.body.match(/\d+/g).map(Number), good = last.body.split('Correct so far:')[1] || '';
    return Object.fromEntries(DIALS.map(([k, label], i) => [k, good.includes(label.toLowerCase()) ? tried[i] : null]));
  }
  const dialText = ([k, label, unit]) => `${label}: ${draft[k] || 0}${unit}${proven()[k] === (draft[k] || 0) ? ' (correct)' : ''}`;

  const DIALS = [['heading', 'Heading', '°', 0, 350, 10, 0], ['burn', 'Burn time', ' seconds', 0, 30, 1, 0], ['angle', 'Entry angle', '°', 0, 15, 1, 0]];

  // The six breaker wheels turn independently, like the numbers on a lock.
  const wheelFace = g => [g + 5, g, g + 1].map(x => Art.glyph(x % 6)).join('');
  const wheelName = (i, g) => `Wheel ${i + 1} shows the ${Mission.GLYPHS[g]}`;
  function checkWheels() {
    const twice = new Set(draft.order).size < 6;
    $('breakers').disabled = twice;
    $('breakers').textContent = twice ? 'A symbol is showing twice' : 'Throw the breakers';
  }
  function turnWheel(i, by) {
    draft.order[i] = (draft.order[i] + by + 6) % 6;
    const el = $('task').querySelector(`[data-wheel="${i}"]`);
    el.innerHTML = wheelFace(draft.order[i]);
    el.setAttribute('aria-label', wheelName(i, draft.order[i]));
    $('task').shown = null;
    checkWheels();
    sound('tick');
  }

  function drawTask(crew) {
    const n = crew.stage, stage = mission.stages[n], inc = mission.incident;
    let body = '';
    if (n === 0) {
      const tried = state.log.filter(l => l.kind === 'wrong').map(l => l.body);
      body = `<p>${inc.find}</p><div id="map">${Mission.ROOMS.map((r, i) => `<button data-room="${i}" aria-pressed="${draft.room === i}" class="${draft.room === i ? 'on' : tried.some(t => t.includes(`the ${r}.`)) ? 'no' : ''}">${r}</button>`).join('')}</div>
        <div class="ends"><span>Tail</span><span>Nose</span></div>
        <button class="go" data-send ${draft.room === undefined ? 'disabled' : ''}>${draft.room === undefined ? 'Tap a compartment' : `${inc.sealVerb} the ${Mission.ROOMS[draft.room]}`}</button>`;
    } else if (n === 1) {
      if (!draft.order) {
        draft.order = stage.panel.slice();
        if (draft.order.join() === stage.order.join()) draft.order.reverse(); // never start solved
      }
      body = `<p>${inc.power}</p><p>Turn each wheel until the symbols read first to last. Every symbol is used once.</p>
        <div class="lock">${draft.order.map((g, i) => `<div><button data-turn="${i}" data-by="-1" id="dial-up${i}" aria-label="Wheel ${i + 1} up"><svg viewBox="0 0 20 12"><path d="M3 10l7-7 7 7"/></svg></button>
          <div class="wheel" data-wheel="${i}" role="img" aria-label="${wheelName(i, g)}">${wheelFace(g)}</div>
          <button data-turn="${i}" data-by="1" id="dial-down${i}" aria-label="Wheel ${i + 1} down"><svg viewBox="0 0 20 12"><path d="M3 2l7 7 7-7"/></svg></button><b>${i + 1}</b></div>`).join('')}</div>
        <button class="go" id="breakers" data-send>Throw the breakers</button>`;
    } else if (n === 2) {
      body = `<p><b>Your job: set the three dials below, then fire the engine.</b> Each dial has one right number. Your crew’s clues tell you what it is, and each clue says which dial it is for.</p>
        <p>Work on one dial at a time. If a try is wrong, you’ll see which dials were right.</p>
        ${DIALS.map(([k, label, unit, lo, hi, step]) => `<div class="dial"><output id="out-${k}">${dialText([k, label, unit])}</output><p>${RECIPES[k][0]} <span>${RECIPES[k][1]}</span></p><button data-dial="${k}" data-by="-${step}" aria-label="${label} down">−</button><input type="range" id="dial-${k}" aria-label="${label}" min="${lo}" max="${hi}" step="${step}" value="${draft[k] || 0}"><button data-dial="${k}" data-by="${step}" aria-label="${label} up">+</button></div>`).join('')}
        <div id="cockpit">${Art.compass(draft.heading || 0, draft.angle || 0)}</div><p class="ends"><span>Heading</span><span>Entry angle</span></p>
        <button class="go" data-send>Fire the engine</button>`;
    } else {
      const voters = s => state.players.filter(p => p.vote === s && !p.away).map(p => esc(p.name)).join(', ');
      const need = Math.floor(active().length / 2) + 1;
      body = `<p>Three places to land. One is safe, one will hurt, and one will destroy the ship.</p>
        <p class="once">You only get one landing. ${game.live ? `When ${need} of you vote for the same site, it is final.` : 'Your choice is final.'}</p>
        <div class="sites">${Mission.SITES.map((s, i) => `<button data-site="${i}" aria-pressed="${draft.site === i}" class="${draft.site === i ? 'on' : ''}"><h3>${s}</h3><small>${voters(i) || 'No votes'}</small></button>`).join('')}</div>
        <button class="go" data-send ${draft.site === undefined ? 'disabled' : ''}>${draft.site === undefined ? 'Tap a landing site' : `${game.live ? 'Vote to land' : 'Land'} at ${Mission.SITES[draft.site]}`}</button>`;
    }
    const hints = stage.hints.slice(0, crew.hints).map(h => `<p class="hint">Hint: ${drawn(h)}</p>`).join('');
    const more = crew.hints < stage.hints.length ? '<button class="plain" data-hint style="justify-self:start">Get a hint for 1 minute of air</button>' : '';
    const focus = document.activeElement && document.activeElement.id;
    put('task', `<h2>${Mission.STAGES[n]}</h2>${body}${hints}${more}`);
    if (n === 1) checkWheels();
    if (focus && focus.startsWith('dial-') && $(focus)) $(focus).focus();
  }

  // Dragging a dial must not redraw the dial being dragged.
  $('task').addEventListener('input', e => {
    const k = e.target.id.replace('dial-', '');
    const d = DIALS.find(x => x[0] === k);
    if (!d) return;
    draft[k] = +e.target.value;
    $(`out-${k}`).textContent = dialText(d);
    $('cockpit').innerHTML = Art.compass(draft.heading || 0, draft.angle || 0);
    $('task').shown = null;
  });
  $('task').addEventListener('pointerdown', e => {
    const wheel = e.target.dataset.wheel;
    grip = wheel === undefined ? null : { i: +wheel, y: e.clientY };
    dragging = e.target.type === 'range' || Boolean(grip);
  });
  addEventListener('pointermove', e => {
    if (!grip) return;
    const steps = Math.trunc((grip.y - e.clientY) / 30);
    if (!steps || !$('breakers')) return;
    turnWheel(grip.i, steps % 6);
    grip.y -= steps * 30;
  });
  addEventListener('pointerup', () => { dragging = false; grip = null; });
  addEventListener('pointercancel', () => { dragging = false; grip = null; });

  $('task').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset, crew = crewOf(state);
    if (d.room) draft.room = +d.room;
    else if (d.turn) return turnWheel(+d.turn, +d.by);
    else if (d.site) draft.site = +d.site;
    else if (d.dial) {
      const [, , , lo, hi, step] = DIALS.find(x => x[0] === d.dial);
      const span = hi - lo + step, v = (draft[d.dial] || 0) + +d.by;
      draft[d.dial] = d.dial === 'heading' ? (v + span) % span : Math.min(hi, Math.max(lo, v));
    } else if ('hint' in d) return act(() => game.hint(crew.stage, crew.hints));
    else if ('send' in d) return send(crew);
    sound('tick');
    const again = b.dataset.dial ? `[data-dial="${d.dial}"][data-by="${d.by}"]` : d.room ? `[data-room="${d.room}"]` : d.site ? `[data-site="${d.site}"]` : null;
    drawTask(crew);
    if (again) $('task').querySelector(again).focus({ preventScroll: true });
  });

  function send(crew) {
    const n = crew.stage, s = mission.stages[n];
    if (n === 0) {
      const ok = draft.room === s.answer, name = Mission.ROOMS[draft.room];
      draft = {};
      return act(() => game.answer(0, ok, ok ? `found it: the ${name}.` : `tried the ${name}. It was fine.`));
    }
    if (n === 1) {
      const right = draft.order.filter((g, i) => g === s.order[i]).length;
      const names = draft.order.map(g => Mission.GLYPHS[g]).join(', ');
      return act(() => game.answer(1, right === 6, right === 6 ? 'threw the breakers. The lights are back.' : `tried ${names}. ${right} of 6 in the right place.`));
    }
    if (n === 2) {
      const good = DIALS.filter(([k]) => (draft[k] || 0) === s[k]).map(x => x[1].toLowerCase());
      const tried = `${draft.heading || 0}°, ${draft.burn || 0} seconds, ${draft.angle || 0}°`;
      return act(() => game.answer(2, good.length === 3, good.length === 3 ? 'set the course. Earth is dead ahead.' : `tried ${tried}. ${good.length ? `Correct so far: ${good.join(' and ')}.` : 'None of the three is right.'}`));
    }
    return act(() => game.vote(draft.site));
  }

  async function act(fn) {
    if (sending) return;
    sending = true;
    try { await fn(); } catch (e) { $('gameErr').textContent = e.message; }
    sending = false;
  }

  $('sayForm').onsubmit = e => {
    e.preventDefault();
    const text = $('sayText').value.trim();
    if (!text) return;
    act(async () => { await game.say(text); $('sayText').value = ''; $('log').scrollTop = $('log').scrollHeight; });
  };
  $('mine').onclick = e => {
    const b = e.target.closest('[data-ask]');
    if (!b) return;
    const seat = +b.dataset.ask, name = state.players[seat].name;
    const card = Mission.deal(mission.stages[crewOf(state).stage].cards, active(), seat).find(c => !state.log.some(l => l.name === name && l.body === spoken(c.text)));
    sound('tick');
    if (card) game.botSay(seat, spoken(card.text));
    $('log').scrollTop = $('log').scrollHeight;
  };
  $('crewList').onclick = e => {
    const b = e.target.closest('[data-away]');
    if (b) act(() => game.away(+b.dataset.away, Boolean(b.dataset.to)));
  };

  // ---------- Endings ----------
  function drawEnd(crew) {
    const how = result(crew), inc = mission.incident, late = crew.finished === null;
    Sound.stop();
    if ($('end').hidden) $('toast').hidden = true;
    if ($('end').hidden) sound(how === 'lost' ? 'lost' : 'home');
    put('endArt', Art.panel(how));
    const landing = mission.stages[3];
    const solved = state.log.filter(l => l.kind === 'right').map(l => `<li><b>${esc(l.name)}</b> ${esc(l.body)}</li>`).join('');
    const safeSite = Mission.SITES[landing.quality.indexOf('safe')];
    put('endText', `<h2>${late ? 'Out of air' : OUTCOME[how]}</h2><p style="margin:10px 0 18px;font-size:19px">${late ? 'The air ran out before you could land. You take to the lifeboat and leave the ship behind. A rescue crew finds you nine hours later, with plenty to discuss.' : inc.endings[how]}</p>
      <div class="facts"><div><b>${late ? '0:00' : clock(state.minutes * 60 - crew.finished - crew.penalty)}</b>air left</div><div><b>${crew.misses}</b>wrong ${crew.misses === 1 ? 'answer' : 'answers'}</div><div><b>${late ? 'None' : Mission.SITES[crew.choice]}</b>landing site</div></div>
      <ul class="why">${!late && how !== 'safe' ? `<li>The safe site was ${safeSite}. ${inc.damage}</li>` : ''}${solved}</ul>`);
    $('endRace').hidden = state.race.filter(c => c.size).length < 2;
    put('endTrack', track(state.race));
    $('endHome').textContent = hosting ? 'Go to the dashboard' : game.live ? 'Leave this crew' : trying ? 'Back to all games' : 'Back to the start';
    show('end');
    if (!game.live) Backend.practice.clear();
  }
  $('endHome').onclick = () => { if (hosting) swap(false); else leave(); };

  // ---------- Host ----------
  const numbers = (lo, hi, on) => Array.from({ length: hi - lo + 1 }, (_, i) => `<option${lo + i === on ? ' selected' : ''}>${lo + i}</option>`).join('');
  $('sortSize').innerHTML = numbers(2, 10, 8);
  $('pickCount').innerHTML = numbers(1, 40, 8);
  function drawSorting() {
    const people = state.roster.length, size = +$('sortSize').value, sorted = state.mode !== 'hall';
    const crews = Math.min(Math.ceil(people / size), Math.max(1, Math.floor(people / 2)));
    const small = Math.floor(people / crews), big = Math.ceil(people / crews);
    $('sortHead').textContent = sorted ? 'Change the crews' : 'Split everyone into crews';
    $('sortGo').textContent = sorted ? 'Shuffle again' : 'Split into crews';
    $('sortGo').className = sorted ? '' : 'go';
    $('sortGo').disabled = !people;
    $('sortNote').textContent = !people ? 'People appear here as they join.' : `${people} ${people === 1 ? 'person makes' : 'people make'} ${crews} ${crews === 1 ? 'crew' : 'crews'} of ${small === big ? big : `${small} or ${big}`}.${sorted ? ' Shuffling clears the crew names.' : ''}`;
    keep('moveWho', state.roster.filter(p => p.crew).map(p => `<option value="${p.crew}-${p.seat}">${esc(p.name)} (Crew ${p.crew})</option>`).join(''));
    const from = parseInt($('moveWho').value, 10);
    keep('moveTo', state.race.filter(c => c.number !== from).map(c => `<option value="${c.number}"${c.size > 9 ? ' disabled' : ''}>${c.number} (${c.size} people)</option>`).join(''));
  }
  // Refresh a list of choices without losing the one that is picked.
  function keep(id, html) {
    const v = $(id).value;
    put(id, html);
    if (v && $(id).querySelector(`[value="${v}"]`)) $(id).value = v;
  }
  async function asHost(fn) {
    $('hostMsg').textContent = '';
    try { await fn(); } catch (e) { $('hostMsg').textContent = e.message; }
  }
  $('sortSize').onchange = $('moveWho').onchange = () => drawSorting();
  $('sortForm').onsubmit = e => { e.preventDefault(); asHost(() => game.split(+$('sortSize').value)); };
  $('pickGo').onclick = () => asHost(() => game.openRooms(+$('pickCount').value));
  $('moveForm').onsubmit = e => {
    e.preventDefault();
    const [from, seat] = $('moveWho').value.split('-').map(Number);
    asHost(() => game.move(from, seat, +$('moveTo').value));
  };

  function drawHost() {
    const begun = state.elapsed !== null, crewed = state.race.filter(c => c.size);
    const done = begun && crewed.every(isOver), order = begun ? ranked(crewed) : state.race;
    const seat = store.get('rte-seat');
    $('hostCode').textContent = state.code;
    $('hostLink').textContent = game.sample ? 'Your invite link appears here' : `${new URL('./', location.href).href}#join-${state.code}`;
    $('hostHead').textContent = done ? 'Everyone is down' : begun ? 'The mission is under way' : 'Your room is open';
    put('hostGuide', done ? (!crewed.length ? '<p>Nobody joined this mission.</p>' : result(order[0]) === 'lost' ? '<h2>No ship made it home</h2><p>Every crew is safe in a lifeboat.</p>'
      : `<h2>${esc(crewName(order[0]))} ${order[0].name && /[^s]s$/.test(order[0].name) ? 'win' : 'wins'}</h2><p>Safe landings come first, then rough ones. Ties go to the fastest time, including penalties.</p>`)
      : begun ? '<h3>Share this screen when crews come back</h3><p>The race below updates by itself.</p>'
      : state.mode === 'hall' ? '<h3>Get everyone in</h3><p>Paste the link into the meeting chat. Everyone joins this one room with just their name.</p>'
      : state.mode === 'pick' ? '<h3>People are finding their crews</h3><p>Each person taps the number of their breakout room, then the crew chooses a name.</p>'
      : `<h3>Send crews to their rooms</h3><ol><li>In Teams, create ${state.race.length} breakout ${state.race.length === 1 ? 'room' : 'rooms'} and let people choose their own room.</li><li>Open the rooms. Each person’s screen shows which number to join.</li><li>Crews pick a name there. They show as ready below.</li></ol>`);
    $('sortForm').hidden = $('moveForm').hidden = begun;
    if (!begun) { drawSorting(); $('moveForm').hidden = !crewed.length || state.race.length < 2; }
    $('hostStart').hidden = begun;
    $('hostStart').disabled = !crewed.length;
    $('playForm').hidden = Boolean(game.sample || seat || done);
    $('sampleNote').hidden = !game.sample;
    const count = how => crewed.filter(c => isOver(c) && result(c) === how).length;
    put('tally', begun ? [[crewed.filter(c => !isOver(c)).length, 'still flying'], [count('safe'), 'home safe'], [count('rough'), 'rough landing'], [count('lost'), 'ship lost']].map(([n, t]) => `<span><b>${n}</b>${t}</span>`).join('')
      : `<span><b>${state.roster.length}</b>people aboard</span>${state.race.length ? `<span><b>${crewed.filter(c => c.name).length}</b>of ${state.race.length} crews ready</span>` : ''}${state.waiting && state.race.length ? `<span><b>${state.waiting}</b>not in a crew yet</span>` : ''}`);
    const names = n => state.roster.filter(p => p.crew === n).map(p => esc(p.name)).join(', ');
    $('raceHead').textContent = begun ? 'The race home' : 'Who’s aboard';
    $('sampleNote').textContent = begun ? 'This is a sample race with made-up crews, running 20 times faster than real life.' : 'This is a sample with 80 made-up people. Split them into crews, then start the race.';
    if (!begun && !state.race.length) put('hostTrack', `<p style="max-width:none">${names(0)}</p>`); else
    put('hostTrack', order.map((c, i) => {
      const ends = c.finished === null ? c.splits : c.splits.concat(c.finished);
      const parts = ['Damage', 'Power', 'Course', 'Landing'].map((t, k) => `<span>${t}<b>${k < ends.length ? clock(ends[k] - (ends[k - 1] || 0)) : k === c.stage && begun && !isOver(c) ? 'Working' : '–'}</b></span>`).join('');
      const over = begun && isOver(c), how = over && result(c);
      return `<div class="team${seat && seat.crew === c.number ? ' me' : ''}"><span class="rank">${begun ? i + 1 : ''}</span><div><h3>${esc(crewName(c))}</h3><small>${c.name ? `Crew ${c.number}, ` : ''}${c.size} ${c.size === 1 ? 'person' : 'people'}</small></div>
        ${begun ? `<div class="go4"><div class="bar"><i style="width:${c.stage * 25}%"></i></div><div class="parts">${parts}</div></div>` : `<div class="go4">${names(c.number)}</div>`}
        <div class="state">${!begun ? (!c.size ? 'Empty' : c.name ? '<b class="safe">Ready</b>' : 'Choosing a name') : over ? `<b class="${how}">${OUTCOME[how]}</b><small>${c.finished === null ? 'Ran out of air' : `${clock(c.finished + c.penalty)} with penalties`}</small>` : `<b>${clock(airLeft(c))}</b> air left`}
        ${begun ? `<small>${c.misses} wrong, ${c.hints_used} ${c.hints_used === 1 ? 'hint' : 'hints'}</small>` : ''}</div></div>`;
    }).join(''));
    show('host');
  }
  $('hostStart').onclick = () => asHost(() => game.start());
  // A host who also plays can move between the dashboard and their crew.
  let kept = null; // puzzle work in progress while the host looks at the dashboard
  function drawHosting() {
    $('toDash').hidden = $('toCrew').hidden = !(hosting && store.get('rte-seat'));
    $('homeNote').textContent = !game || game.sample ? '' : hosting ? 'Your room stays open' : game.live ? '' : 'Going home ends this game';
    $('toDash').setAttribute('aria-pressed', Boolean(game && game.host));
    $('toCrew').setAttribute('aria-pressed', Boolean(game && !game.host));
  }
  function swap(toCrew) {
    const seat = store.get('rte-seat');
    if (!game || game.host !== toCrew || !seat) return;
    if (!game.host) kept = { draft, stage: drawnStage };
    Sound.stop();
    game.stop();
    enter(toCrew ? Backend.live(seat.code, seat.me) : Backend.live(seat.code, null));
    if (toCrew && kept) { draft = kept.draft; drawnStage = kept.stage; }
  }
  // Home is on every screen. A solo game is wiped. A host's room and a player's seat are kept, unless the player's mission is over.
  $('goHome').onclick = () => {
    Sound.stop();
    if (game && game.live && !hosting && !$('end').hidden) store.del('rte-seat');
    if (game) game.stop();
    Backend.practice.clear();
  };
  // Coming back with the browser's Forward button must not bring a wiped game back.
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  $('toDash').onclick = () => swap(false);
  $('toCrew').onclick = () => swap(true);
  $('playForm').onsubmit = async e => {
    e.preventDefault();
    const code = game.code;
    try {
      const me = await Backend.rpc('rte_join', { p_code: code, p_name: $('playName').value });
      store.set('rte-seat', { code, me });
      kept = null;
      swap(true);
    } catch (err) { $('hostMsg').textContent = err.message; }
  };
  document.querySelectorAll('.nameForm').forEach(f => {
    f.onsubmit = e => {
      e.preventDefault();
      const box = f.querySelector('input');
      act(async () => { await game.name(box.value); box.value = ''; box.blur(); });
    };
  });
  $('sampleGo').onclick = () => enter(Backend.sample());
  let closing = false;
  $('hostAgain').onclick = async () => {
    if (!closing && state && !game.sample && state.race.some(c => c.size && !(state.elapsed !== null && isOver(c)))) {
      closing = true; $('hostAgain').textContent = 'Crews are still in this room. Press again to close'; return;
    }
    const code = game.live && game.code;
    if (code) try { await Backend.rpc('rte_close', { p_code: code }, true); } catch (e) { $('hostMsg').textContent = e.message; return; }
    leave();
  };

  // ---------- Coming and going ----------
  function enter(backend, resumed) {
    game = backend; state = null; mission = null; drawnStage = -1; lastLog = 0; draft = {}; airLevel = null; $('loss').hidden = true;
    storySeen = resumed || (game.live && store.get(`rte-story-${game.code}`) === true);
    drawHosting();
    game.watch(receive);
  }
  // Someone trying the game alone goes back to the shelf, and any real room they are in is left as it was.
  let trying = false;
  function leave() {
    Sound.stop();
    if (game) game.stop();
    if (trying) { location.href = './'; return; }
    game = null; state = null; mission = null; closing = false; hosting = false; kept = null;
    $('hostAgain').textContent = 'Close this room';
    store.del('rte-seat'); store.del('rte-host');
    drawHosting();
    home();
  }
  function unfinished() {
    const saved = Backend.practice.saved();
    return saved && saved.start && saved.crew && saved.crew.finished === null && (Date.now() - saved.start) / 1000 + saved.crew.penalty < saved.minutes * 60 ? saved : null;
  }
  function home() {
    $('practiceBack').hidden = !unfinished();
    if (Backend.ready) drawLogin();
    show('home');
  }

  // ---------- Oxygen monitor ----------
  const LEVELS = [
    [.5, '', 'steady', null],
    [.25, 'thin', 'getting thin', 'Half your oxygen is gone.'],
    [.1, 'low', 'low', 'Only a quarter of your oxygen left.'],
    [0, 'low', 'critical', 'Oxygen critical. Decide now!']
  ];
  let airLevel = null, lastPenalty = 0, lastBeep = 0;
  function drawAir(crew, share) {
    const level = LEVELS.findIndex(l => share > l[0]);
    $('air').firstElementChild.style.width = `${share * 100}%`;
    $('needle').style.transform = `rotate(${share * 180 - 90}deg)`;
    $('airState').textContent = `${Math.ceil(share * 100)}%, ${LEVELS[level][2]}`;
    $('bar').className = LEVELS[level][1];
    $('game').classList.toggle('critical', level === 3);
    if (airLevel !== null && level > airLevel) { toast(LEVELS[level][3], 'wrong'); sound('air'); }
    if (airLevel !== null && crew.penalty > lastPenalty) {
      const loss = $('loss');
      loss.hidden = true; void loss.offsetWidth;
      loss.textContent = `−${crew.penalty - lastPenalty} seconds`; loss.hidden = false;
    }
    airLevel = level; lastPenalty = crew.penalty;
    if (level === 3 && Date.now() - lastBeep > 1900) { lastBeep = Date.now(); sound('beep'); }
  }

  // The clock runs between updates.
  function tick() {
    if (!game || !state || state.elapsed === null || !$('story').hidden) return;
    if (game.host) return drawHost();
    if (!game.crew) return;
    const crew = crewOf(state);
    if (isOver(crew)) { if ($('end').hidden || state.race.length > 1) drawEnd(crew); return; }
    const left = airLeft(crew);
    $('clock').textContent = clock(left);
    drawAir(crew, left / (state.minutes * 60));
  }
  setInterval(tick, 500);

  $('joinForm').onsubmit = async e => {
    e.preventDefault();
    const code = $('joinCode').value.trim().toUpperCase();
    $('joinErr').textContent = '';
    try {
      const me = await Backend.rpc('rte_join', { p_code: code, p_name: $('joinName').value });
      store.set('rte-seat', { code, me });
      enter(Backend.live(code, me));
    } catch (err) { $('joinErr').textContent = err.message; }
  };
  // ---------- Organizer login ----------
  // Logging in happens on the front page. The browser remembers it here.
  function drawLogin() {
    const on = Boolean(Backend.login.email);
    $('loginAsk').hidden = on;
    $('hostForm').hidden = !on;
    $('hostBack').hidden = true;
    $('hostWho').textContent = Backend.login.name || Backend.login.email || '';
    if (on) findRoom();
  }
  // An organizer can pick up their open room again, even on another computer.
  async function findRoom() {
    try {
      const code = await Backend.rpc('rte_my_room', {}, true);
      $('hostBack').hidden = !code;
      $('hostBack').textContent = `Go back to room ${code}`;
      $('hostBack').onclick = () => openRoom(code);
    } catch (err) {
      if (!Backend.login.email) drawLogin();
      $('hostErr').textContent = err.message;
    }
  }
  function openRoom(code) {
    const seat = store.get('rte-seat');
    if (seat && seat.code !== code) store.del('rte-seat');
    hosting = true;
    store.set('rte-host', { code });
    enter(Backend.live(code, null));
  }
  async function hostStep(form, fn) {
    const button = form.querySelector('.go');
    $('hostErr').textContent = ''; $('hostNote').textContent = '';
    button.disabled = true;
    try { await fn(); } catch (err) { $('hostErr').textContent = err.message; }
    button.disabled = false;
  }
  $('logout').onclick = async () => { await Backend.login.stop(); $('hostErr').textContent = ''; $('hostNote').textContent = ''; drawLogin(); };
  $('hostForm').onsubmit = e => {
    e.preventDefault();
    hostStep(e.target, async () => {
      const room = await Backend.rpc('rte_create', { p_minutes: +$('hostMinutes').value }, true);
      store.del('rte-seat');
      openRoom(room.code);
    });
  };
  $('practiceGo').onclick = () => { Backend.practice.clear(); enter(Backend.practice()); };
  $('practiceBack').onclick = () => { enter(Backend.practice(Backend.practice.saved()), true); };

  // ---------- First load ----------
  // The video file is added separately. Without it, the space closes up.
  $('film').querySelector('source').onerror = () => { $('watch').hidden = true; };
  $('heroArt').innerHTML = Art.hero();
  $('gauge').innerHTML = Art.gauge;
  $('howList').innerHTML = [
    ['breach', 'Something goes wrong. It could be a rock, a fire or a solar storm.'],
    ['face', 'Everyone sees different clues on their own screen. The only way through is to talk.'],
    ['cruise', 'Find the damage, restart the power and set a course before the air runs out.'],
    ['safe', 'Choose where to land. You get one try, and there are three ways it can end.']
  ].map(([p, t]) => `<li>${Art.panel(p, 2)}<p>${t}</p></li>`).join('');
  document.querySelectorAll('[data-off]').forEach(el => { el.hidden = Backend.ready; });
  $('practiceBox').classList.toggle('first', !Backend.ready);
  if (!Backend.ready) for (const f of ['joinForm', 'hostForm']) $(f).querySelectorAll('input,select,button').forEach(el => { el.disabled = true; });
  const invited = location.hash.match(/^#join-([a-z]{5})$/i);
  if (invited) $('joinCode').value = invited[1].toUpperCase();

  const seat = store.get('rte-seat'), host = store.get('rte-host');
  const wanted = invited && invited[1].toUpperCase();
  const reopen = location.hash.match(/^#room-([a-z]{5})$/i);
  if (/^#try(ing)?$/.test(location.hash)) {
    // #try is always a new mission. Reloading the page part way through carries on with the same one.
    const saved = location.hash === '#trying' ? unfinished() : null;
    trying = true;
    history.replaceState(null, '', '#trying');
    if (saved) enter(Backend.practice(saved), true);
    else { Backend.practice.clear(); enter(Backend.practice()); game.begin(); }   // no lobby: straight into the story
  } else if (Backend.ready && Backend.login.email && reopen) openRoom(reopen[1].toUpperCase());
  else if (Backend.ready && Backend.login.email && host && (!wanted || wanted === host.code)) openRoom(host.code);
  else if (Backend.ready && seat && (!wanted || wanted === seat.code)) enter(Backend.live(seat.code, seat.me));
  else { home(); if (location.hash === '#host') $('hostBox').scrollIntoView(); }
}
