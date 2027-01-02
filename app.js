// The engine every game shares: joining, crews, the dashboard, the clock and the endings.
// The game itself (window.Game) brings its own puzzles, words, art and sounds. See earth.js and toast.js.
{
  'use strict';
  const Art = Game.art, W = Game.words;
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const put = (id, html) => { const el = $(id); if (el.shown !== html) { el.shown = html; el.innerHTML = html; } };
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private browsing */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* nothing to remove */ } }
  };
  // A seat or an open room saved by another game on this site is left alone.
  const ours = k => { const v = store.get(k); return v && (v.game || 'return-to-earth') === Game.id ? v : null; };

  let hosting = false;  // this organizer is running the current room
  let game = null;      // the backend for the mission in progress
  let state = null;     // the last state it sent
  let mission = null;   // the mission built from the state's seed
  let receivedAt = 0;   // when it arrived, so the clock can run between updates
  let storySeen = false, page = 0, drawnStage = -1, lastLog = 0, sending = false;
  let draft = {};       // what this player has picked but not sent

  function show(view) {
    const now = $(view);
    if (!now.hidden) return;
    document.querySelectorAll('.view').forEach(v => { v.hidden = v !== now; });
    scrollTo(0, 0);
  }

  // ---------- Sound ----------
  const sound = name => Sound.play(name);
  // A game can have its own sound for a moment: solving stage n, touching its controls, or an ending.
  const cue = (when, which) => (Game.cues && Game.cues[when] && Game.cues[when][which]) || { click: 'tick' }[when];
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
  const OUTCOME = Game.outcome;
  const result = c => c.finished === null ? 'lost' : Game.result(mission, c.choice);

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

  const drawn = text => Game.drawn ? Game.drawn(esc(text)) : esc(text);
  const spoken = text => Game.spoken ? Game.spoken(text) : text;
  // What a puzzle needs to draw and check itself.
  // A clue is known once this player holds it, or it has been put on the board.
  const known = card => Game.deal(mission.stages[crewOf(state).stage].cards, active(), game.seat).includes(card) || state.log.some(l => l.kind === 'say' && l.body === spoken(card.text));
  const puzzle = crew => ({ n: crew.stage, stage: mission.stages[crew.stage], mission, crew, draft, state, live: game.live, esc, active, known, share: text => game.say(text), oops: e => { $('gameErr').textContent = e.message; } });

  // ---------- State arrives ----------
  function receive(next, error) {
    if (error || !next) {
      if (!next && !error) { leave(); $('joinErr').textContent = 'That room has closed. Ask your host for a new code.'; return; }
      $(game.host ? 'hostMsg' : 'gameErr').textContent = error.message;
      return;
    }
    $('gameErr').textContent = ''; $('hostMsg').textContent = '';
    receivedAt = Date.now();
    if (!mission || state.seed !== next.seed) mission = Game.build(next.seed);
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
    const crew = crewOf(state), n = crew ? state.players.length : Math.max(state.waiting || 0, state.players.length);
    const picking = !crew && state.mode === 'pick';
    $('lobbyHead').textContent = !crew ? (picking ? 'Which breakout room are you in?' : W.aboard) : crew.name ? `${crew.name}, ${W.ready}` : game.live ? `You are in Crew ${crew.number}` : 'Meet your crew';
    $('lobbyDo').textContent = picking ? 'Look at the room name in Teams, then tap the same number here.'
      : !crew ? `${n} ${n === 1 ? 'person is' : 'people are'} here. Your host will split everyone into crews soon. Your crew number will appear on this screen.`
      : crew.name ? (!game.live ? 'Your crew has a name. Start when you’re ready.' : state.mode === 'pick' ? 'Your crew has a name. Say hello while you wait.' : `Your crew has a name. Join breakout room ${crew.number} in Teams if you haven’t yet.`)
      : !game.live ? 'With a real team, you would be in your own breakout room now. Choose a crew name together, then start.'
      : state.mode === 'pick' ? 'Say hello, then choose a crew name together.' : `Join breakout room ${crew.number} in Teams. Say hello, then choose a crew name together.`;
    put('lobbyRooms', picking ? state.race.map(c => `<button data-pick="${c.number}" ${c.size > 9 ? 'disabled' : ''}>Room ${c.number}<small>${c.size > 9 ? 'Full' : `${c.size} here`}</small></button>`).join('') : '');
    put('lobbyFolk', picking ? '' : state.players.map(p => `<li>${Art.avatar(p.seat)}${esc(p.name)}</li>`).join('') + (n > state.players.length ? `<li>and ${n - state.players.length} more</li>` : ''));
    $('lobbyFolk').className = `folk${n > 12 ? ' many' : ''}${crew ? ' crewed' : ''}`;
    $('lobbyNaming').hidden = !crew || Boolean(crew.name);
    $('lobbyWait').textContent = crew && game.live ? (crew.name ? `Your host can see that you’re ready and will start the ${W.mission} for everyone. Keep this page open.` : 'Saving a name tells your host that you’re ready.') : '';
    $('lobbyGo').hidden = game.live;
    show('lobby');
  }
  $('lobbyRooms').onclick = e => {
    const b = e.target.closest('[data-pick]');
    if (b) act(() => game.pick(+b.dataset.pick));
  };
  $('suggest').onclick = () => {
    const names = Game.crewNames.filter(x => x !== $('lobbyName').value);
    $('lobbyName').value = names[Math.floor(Math.random() * names.length)];
  };
  $('lobbyGo').onclick = () => game.begin();

  const lastScene = () => (Game.scenes || 3) - 1;
  let played = -1; // the scene whose sound is playing
  // Phones, and some computers, keep a page silent until the first tap. The story then waits behind a start button, so the first scene is heard from its beginning.
  let held = false;
  const starter = document.createElement('button');
  starter.type = 'button'; starter.id = 'storyStart'; starter.className = 'go'; starter.hidden = true; starter.textContent = 'Start the story';
  starter.style.cssText = 'position:absolute;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%);font-size:clamp(20px,5vw,30px);white-space:nowrap';
  $('storyFrame').append(starter);
  function hold(on) {
    held = on; starter.hidden = !on;
    starter.textContent = page ? 'Turn the sound on' : 'Start the story';
    $('storyNext').style.visibility = on ? 'hidden' : '';
  }
  function startStory() {
    hold(false); played = -1; begun = true; drawStory();
  }
  // In a real game the story opens by itself, maybe long after the last tap, and a phone may have gone silent by then. One tap gives it a fresh start.
  const phone = matchMedia('(pointer:coarse)').matches;
  let begun = false;
  starter.onclick = () => { if (phone) Sound.fresh(); startStory(); };
  setInterval(() => {
    if ($('story').hidden || played < 0) return;
    if (!held && Sound.blocked) { Sound.stop(); hold(true); }
    else if (held && begun && !Sound.blocked) startStory();
  }, 300);
  // The credit for the voices: on the story when its opening is spoken, and on the video if this page has one. See games.js.
  if (VOICE_CREDIT) {
    const line = `<small style="display:block;font:600 14px/1.5 'Shantell Sans',sans-serif">${VOICE_CREDIT}</small>`;
    if (GAMES.find(g => g.id === Game.id).spoken) $('storyCap').insertAdjacentHTML('afterend', line.replace('display:block;', 'display:block;color:#fff;margin:8px 14px 0;'));
    const film = document.getElementById('film');
    if (film) film.closest('.page').querySelector('h2').insertAdjacentHTML('beforeend', line);
  }
  function drawStory() {
    if ($('story').hidden) { page = 0; played = -1; begun = !(game.live && phone && !Sound.muted); hold(false); }
    const scene = Game.scene(mission, page);
    if (played !== page) {
      played = page;
      if (begun) Sound.scene(scene.sound); else hold(true);
      const frame = $('storyFrame');
      frame.style.setProperty('--at', scene.at || '0s'); // the picture shakes with the boom
      frame.className = 'frame'; void frame.offsetWidth;
      frame.className = `frame ${scene.move || ['', 'hit', 'alarm'][page]}`;
    }
    put('storyArt', scene.art);
    $('storyShout').hidden = !scene.shout;
    $('storyShout').textContent = scene.shout || '';
    $('storyCap').textContent = scene.caption;
    $('storyNext').textContent = page === lastScene() ? W.begin : 'Next';
    show('story');
  }
  function endStory() {
    storySeen = true; hold(false);
    Sound.stop(); sound('work');
    if (game.live) store.set(`rte-story-${game.code}`, true);
    if (game.begin) game.begin(); else render();
  }
  $('storyNext').onclick = () => { if (page < lastScene()) { page++; drawStory(); } else endStory(); };
  $('storySkip').onclick = endStory;

  // ---------- The mission ----------
  // Crewmates may still be in the opening story at first, so nobody can be marked as dropped out for the first two minutes.
  const LATE = 120;
  // Anyone who was marked as dropped out is back as soon as they use this screen.
  let showingUp = 0;
  function showUp() {
    const me = game && game.live && !game.host && state && state.me && state.elapsed !== null && game.crew && state.players.find(p => p.seat === game.seat);
    if (!me || !me.away || isOver(crewOf(state)) || Date.now() - showingUp < 3000) return;
    showingUp = Date.now();
    game.away(game.seat, false).catch(() => { showingUp = 0; });
  }
  ['click', 'keydown', 'touchend', 'wheel'].forEach(kind => addEventListener(kind, showUp, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showUp(); });
  function drawGame(crew) {
    show('game');
    if (drawnStage !== crew.stage) { drawnStage = crew.stage; draft = {}; scrollTo(0, 0); }
    const fresh = state.log.filter(l => l.id > lastLog);
    if (lastLog || fresh.length < 3) for (const l of fresh) {
      if (l.kind === 'right') { toast('Got it!', 'right'); sound('solved'); }
      if (l.kind === 'wrong') { toast(W.wrong, 'wrong'); sound('wrong'); }
    }
    if (state.log.length) lastLog = state.log[state.log.length - 1].id;
    if (!Game.dragging || $('task').querySelector('h2')?.textContent !== Game.stages[crew.stage]) drawTask(crew);
    drawCards(crew); drawLog();
    $('raceBox').hidden = state.race.filter(c => c.size).length < 2;
    put('raceTrack', track(state.race));
    $('crewBox').hidden = !game.live;
    $('gameNaming').hidden = Boolean(crew.name);
    const early = elapsed() < LATE;
    put('crewList', state.players.map(p => `<li class="${p.away ? 'away' : ''}">${Art.avatar(p.seat)}<span>${esc(p.name)}${p.seat === game.seat ? ' (you)' : ''}${p.away ? '<small style="display:block">Dropped out</small>' : ''}</span>${
      p.away ? `<button class="plain" data-away="${p.seat}" data-to="">Back again</button>` : p.seat === game.seat || early ? '' : `<button class="plain" data-away="${p.seat}" data-to="1">Not here?</button>`}</li>`).join(''));
    tick();
  }

  function drawCards(crew) {
    const stage = mission.stages[crew.stage];
    const card = c => `<div class="card"><small>${esc(c.from)}${c.use ? `, for the <b>${c.use}</b>` : ''}</small>${drawn(c.text)}</div>`;
    const mine = Game.deal(stage.cards, active(), game.seat);
    const bots = game.live ? [] : state.players.filter(p => p.bot && Game.deal(stage.cards, active(), p.seat).some(c => !state.log.some(l => l.name === p.name && l.body === spoken(c.text))));
    put('mine', `<h3>Only you can see this</h3>${mine.length ? '<p>Read it out to your crew.</p>' : `<p>${
      active().includes(game.seat) ? 'You have no clues this time. Keep track of what everyone says.' : 'Your crew marked you as dropped out. Tap anywhere to get your clues back.'}</p>`}
      <div class="cards">${mine.map(card).join('')}</div>${bots.length ? `<p>Ask a crewmate:</p><div class="ask">${bots.map(p => `<button data-ask="${p.seat}">${Art.avatar(p.seat)}Ask ${p.name}</button>`).join('')}</div>` : ''}`);
  }

  // The board starts empty for every puzzle: only what was said since the crew's last solved puzzle.
  // Notes that a puzzle shows in its own way, such as crossed-off rooms, stay off it.
  function board() {
    const solved = state.log.map(l => l.kind).lastIndexOf('right');
    return state.log.slice(solved + 1).filter(l => !(Game.quiet && l.kind === 'say' && Game.quiet(l.body)));
  }
  function drawLog() {
    const lines = board();
    const el = $('log'), atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    put('log', lines.length ? lines.map(l => `<li class="${l.kind}"><b>${esc(l.name)}</b>${l.kind === 'say' ? ':' : ''} ${esc(l.body)}</li>`).join('') : '<li>Ideas and answers appear here with the name of whoever shared them.</li>');
    if (atEnd) el.scrollTop = el.scrollHeight;
  }

  function drawTask(crew) {
    const n = crew.stage, stage = mission.stages[n], p = puzzle(crew);
    const body = Game.task(p);
    const hints = stage.hints.slice(0, crew.hints).map(h => `<p class="hint">Hint: ${drawn(h)}</p>`).join('');
    const more = crew.hints < stage.hints.length ? `<button class="plain" data-hint style="justify-self:start">${W.hint}</button>` : '';
    const focus = document.activeElement && document.activeElement.id;
    put('task', `<h2>${Game.stages[n]}</h2>${body}${hints}${more}`);
    if (Game.drew) Game.drew(p);
    if (focus && focus.startsWith('dial-') && $(focus)) $(focus).focus();
  }
  if (Game.mount) Game.mount($('task'), () => puzzle(crewOf(state)));

  $('task').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset, crew = crewOf(state);
    if ('hint' in d) return act(() => game.hint(crew.stage, crew.hints));
    if ('send' in d) return send(crew);
    if (Game.click(d, puzzle(crew)) === 'drawn') return;
    sound(cue('click', crew.stage));
    // Redraw, then put the keyboard back on the same button.
    const again = Array.from(b.attributes).filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${a.value}"]`).join('');
    drawTask(crew);
    if (again && $('task').querySelector(again)) $('task').querySelector(again).focus({ preventScroll: true });
  });

  function send(crew) {
    const sent = Game.send(puzzle(crew));
    if (sent.clear) draft = {};
    return act(() => 'vote' in sent ? game.vote(sent.vote) : game.answer(crew.stage, sent.ok, sent.body));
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
    const card = Game.deal(mission.stages[crewOf(state).stage].cards, active(), seat).find(c => !state.log.some(l => l.name === name && l.body === spoken(c.text)));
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
    const how = result(crew), late = crew.finished === null;
    Sound.stop();
    if ($('end').hidden) $('toast').hidden = true;
    if ($('end').hidden) sound(cue('end', how) || (how === 'lost' ? 'lost' : 'home'));
    const solved = state.log.filter(l => l.kind === 'right').map(l => `<li><b>${esc(l.name)}</b> ${esc(l.body)}</li>`).join('');
    const end = Game.ending(mission, crew.choice, how, late);
    put('endArt', end.art);
    put('endText', `<h2>${end.title}</h2><p style="margin:10px 0 18px;font-size:19px">${end.text}</p>
      <div class="facts"><div><b>${late ? '0:00' : clock(state.minutes * 60 - crew.finished - crew.penalty)}</b>${W.left}</div><div><b>${crew.misses}</b>wrong ${crew.misses === 1 ? 'answer' : 'answers'}</div><div><b>${end.choice}</b>${W.choice}</div></div>
      <ul class="why">${end.why.map(t => `<li>${t}</li>`).join('')}${solved}</ul>`);
    $('endRace').hidden = state.race.filter(c => c.size).length < 2;
    put('endTrack', track(state.race));
    $('endHome').textContent = hosting ? 'Go to the dashboard' : game.live ? 'Leave this crew' : trying ? 'Back to all games' : 'Back to the start';
    $('endAgain').hidden = game.live;
    show('end');
    if (!game.live) Backend.practice.clear();
  }
  // Playing alone again always brings a different game.
  $('endAgain').onclick = () => { game.stop(); solo(); };
  $('endHome').onclick = () => { if (hosting) swap(false); else leave(); };

  // ---------- Host ----------
  const numbers = (lo, hi, on) => Array.from({ length: hi - lo + 1 }, (_, i) => `<option${lo + i === on ? ' selected' : ''}>${lo + i}</option>`).join('');
  $('sortSize').innerHTML = numbers(2, 10, 8);
  $('pickCount').innerHTML = numbers(1, 50, 8);
  function drawSorting() {
    const people = state.roster.length, size = +$('sortSize').value, sorted = state.mode !== 'hall';
    const crews = Math.min(Math.ceil(people / size), Math.max(1, Math.floor(people / 2)));
    const small = Math.floor(people / crews), big = Math.ceil(people / crews);
    $('sortHead').textContent = sorted ? 'Change the crews' : 'Split everyone into crews';
    $('sortGo').textContent = sorted ? 'Shuffle again' : 'Split into crews';
    $('sortGo').className = sorted ? '' : 'go';
    $('sortGo').disabled = !people;
    $('sortNote').textContent = !people ? 'People appear here as they join.' : `${people} ${people === 1 ? 'person makes' : 'people make'} ${crews} ${crews === 1 ? 'crew' : 'crews'} of ${small === big ? big : `${small} or ${big}`}.${crews > 50 ? ' Teams allows 50 breakout rooms, so choose bigger crews.' : ''}${sorted ? ' Shuffling clears the crew names.' : ''}`;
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
    // Only written when it changes. Writing it again would undo someone's selection while they try to copy it.
    put('hostCode', esc(state.code));
    $('copyCode').hidden = $('copyLink').hidden = Boolean(game.sample);
    put('hostLink', esc(game.sample ? 'Your invite link appears here' : `${new URL('./', location.href).href}#join-${state.code}`));
    $('hostHead').textContent = done ? W.allDone : begun ? W.underWay : 'Your room is open';
    put('hostGuide', done ? (!crewed.length ? `<p>Nobody joined this ${W.mission}.</p>` : result(order[0]) === 'lost' ? W.nobodyWon
      : `<h2>${esc(crewName(order[0]))} ${order[0].name && /[^s]s$/.test(order[0].name) ? 'win' : 'wins'}</h2><p>${W.order}</p>`)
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
    put('tally', begun ? [[crewed.filter(c => !isOver(c)).length, W.playing], ...['safe', 'rough', 'lost'].map(how => [count(how), OUTCOME[how].toLowerCase()])].map(([n, t]) => `<span><b>${n}</b>${t}</span>`).join('')
      : `<span><b>${state.roster.length}</b>${W.people}</span>${state.race.length ? `<span><b>${crewed.filter(c => c.name).length}</b>of ${state.race.length} crews ready</span>` : ''}${state.waiting && state.race.length ? `<span><b>${state.waiting}</b>not in a crew yet</span>` : ''}`);
    const names = n => state.roster.filter(p => p.crew === n).map(p => esc(p.name)).join(', ');
    $('raceHead').textContent = begun ? W.race : W.who;
    $('sampleNote').textContent = begun ? 'This is a sample race with made-up crews, running 20 times faster than real life.' : 'This is a sample with 200 made-up people. Split them into crews, then start the race.';
    if (!begun && !state.race.length) put('hostTrack', `<p style="max-width:none">${names(0)}</p>`); else
    put('hostTrack', order.map((c, i) => {
      const ends = c.finished === null ? c.splits : c.splits.concat(c.finished);
      const parts = Game.parts.map((t, k) => `<span>${t}<b>${k < ends.length ? clock(ends[k] - (ends[k - 1] || 0)) : k === c.stage && begun && !isOver(c) ? 'Working' : '–'}</b></span>`).join('');
      const over = begun && isOver(c), how = over && result(c);
      return `<div class="team${seat && seat.crew === c.number ? ' me' : ''}"><span class="rank">${begun ? i + 1 : ''}</span><div><h3>${esc(crewName(c))}</h3><small>${c.name ? `Crew ${c.number}, ` : ''}${c.size} ${c.size === 1 ? 'person' : 'people'}</small></div>
        ${begun ? `<div class="go4"><div class="bar"><i style="width:${c.stage * 25}%"></i></div><div class="parts">${parts}</div></div>` : `<div class="go4">${names(c.number)}</div>`}
        <div class="state">${!begun ? (!c.size ? 'Empty' : c.name ? '<b class="safe">Ready</b>' : 'Choosing a name') : over ? `<b class="${how}">${OUTCOME[how]}</b><small>${c.finished === null ? W.ranOut : `${clock(c.finished + c.penalty)} with penalties`}</small>` : `<b>${clock(airLeft(c))}</b> ${W.left}`}
        ${begun ? `<small>${c.misses} wrong, ${c.hints_used} ${c.hints_used === 1 ? 'hint' : 'hints'}</small>` : ''}</div></div>`;
    }).join(''));
    show('host');
  }
  async function copy(button, from) {
    const text = $(from).textContent, label = button.dataset.label || (button.dataset.label = button.textContent);
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch (e) {
      // Older browsers, and pages that are not allowed to use the clipboard directly.
      const box = document.createElement('textarea');
      box.value = text; box.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(box); box.select();
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      box.remove(); button.focus();
    }
    if (!ok) { const r = document.createRange(); r.selectNodeContents($(from)); getSelection().removeAllRanges(); getSelection().addRange(r); }
    button.textContent = ok ? 'Copied!' : 'Press Ctrl+C to copy';
    clearTimeout(button.timer); button.timer = setTimeout(() => { button.textContent = label; }, 2200);
  }
  $('copyCode').onclick = e => copy(e.currentTarget, 'hostCode');
  $('copyLink').onclick = e => copy(e.currentTarget, 'hostLink');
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
      store.set('rte-seat', { code, me, game: Game.id });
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
    return saved && saved.game === Game.id && saved.start && saved.crew && saved.crew.finished === null && (Date.now() - saved.start) / 1000 + saved.crew.penalty < saved.minutes * 60 ? saved : null;
  }
  function home() {
    $('practiceBack').hidden = !unfinished();
    if (Backend.ready) drawLogin();
    show('home');
  }

  // ---------- Oxygen monitor ----------
  const LEVELS = Game.levels;
  let airLevel = null, lastPenalty = 0, lastBeep = 0;
  function drawAir(crew, share) {
    const level = LEVELS.findIndex(l => share > l[0]);
    $('air').firstElementChild.style.width = `${share * 100}%`;
    Game.meter(share, airLeft(crew), LEVELS[level][2]);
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
    if (Game.mood && !$('game').hidden) Game.mood();
    drawAir(crew, left / (state.minutes * 60));
  }
  setInterval(tick, 500);

  // A code for another game on this site: go to that game's page instead.
  async function elsewhere(code, how) {
    const id = await Backend.rpc('rte_find', { p_code: code }), other = id !== Game.id && GAMES.find(g => g.id === id);
    if (other) location.href = `${other.page}#${how}-${code}`;
    return Boolean(other);
  }
  $('joinForm').onsubmit = async e => {
    e.preventDefault();
    const code = $('joinCode').value.trim().toUpperCase();
    $('joinErr').textContent = '';
    try {
      if (await elsewhere(code, 'join')) return;
      const me = await Backend.rpc('rte_join', { p_code: code, p_name: $('joinName').value });
      store.set('rte-seat', { code, me, game: Game.id });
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
      $('hostBack').onclick = async () => { if (!await elsewhere(code, 'room')) openRoom(code); };
    } catch (err) {
      if (!Backend.login.email) drawLogin();
      $('hostErr').textContent = err.message;
    }
  }
  function openRoom(code) {
    const seat = store.get('rte-seat');
    if (seat && seat.code !== code) store.del('rte-seat');
    hosting = true;
    store.set('rte-host', { code, game: Game.id });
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
      const room = await Backend.rpc('rte_create', { p_minutes: +$('hostMinutes').value, p_game: Game.id }, true);
      store.del('rte-seat');
      openRoom(room.code);
    });
  };
  // A new solo game, straight into the story.
  function solo() { Backend.practice.clear(); enter(Backend.practice()); game.begin(); }
  $('practiceGo').onclick = () => { Backend.practice.clear(); enter(Backend.practice()); };
  $('practiceBack').onclick = () => { enter(Backend.practice(Backend.practice.saved()), true); };

  // ---------- First load ----------
  // The video file is added separately. Without it, the space closes up.
  if ($('film')) $('film').querySelector('source').onerror = () => { $('watch').hidden = true; };
  $('heroArt').innerHTML = Art.hero();
  $('gauge').innerHTML = Art.gauge;
  $('howList').innerHTML = Game.how.map(([p, t]) => `<li>${Art.panel(p, 2)}<p>${t}</p></li>`).join('');
  document.querySelectorAll('[data-off]').forEach(el => { el.hidden = Backend.ready; });
  $('practiceBox').classList.toggle('first', !Backend.ready);
  if (!Backend.ready) for (const f of ['joinForm', 'hostForm']) $(f).querySelectorAll('input,select,button').forEach(el => { el.disabled = true; });
  const invited = location.hash.match(/^#join-([a-z]{5})$/i);
  if (invited) $('joinCode').value = invited[1].toUpperCase();

  const seat = ours('rte-seat'), host = ours('rte-host');
  const wanted = invited && invited[1].toUpperCase();
  const reopen = location.hash.match(/^#room-([a-z]{5})$/i);
  if (/^#try(ing)?$/.test(location.hash)) {
    // #try is always a new mission. Reloading the page part way through carries on with the same one.
    const saved = location.hash === '#trying' ? unfinished() : null;
    trying = true;
    history.replaceState(null, '', '#trying');
    if (saved) enter(Backend.practice(saved), true);
    else solo();
  } else if (Backend.ready && Backend.login.email && reopen) openRoom(reopen[1].toUpperCase());
  else if (Backend.ready && Backend.login.email && host && (!wanted || wanted === host.code)) openRoom(host.code);
  else if (Backend.ready && seat && (!wanted || wanted === seat.code)) enter(Backend.live(seat.code, seat.me));
  else { home(); if (location.hash === '#host') $('hostBox').scrollIntoView(); }
}
