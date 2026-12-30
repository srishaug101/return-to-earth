// Two ways to run a mission, with the same functions:
//   Live     - real crews, stored in Supabase
//   Practice - one player and two scripted crewmates, stored in this browser
(function () {
  'use strict';
  const cfg = window.RTE_CONFIG || {};
  const ready = Boolean(cfg.url && cfg.key);

  const base = String(cfg.url || '').replace(/\/+$/, '');

  // ---------- Organizer login ----------
  // Players never log in. Only hosting calls send the organizer's session.
  const LOGIN = 'rte-login';
  let session = null, renewing = null;
  try { session = JSON.parse(localStorage.getItem(LOGIN)); } catch (e) { /* not logged in */ }
  function keep(data) {
    session = data && data.access_token ? {
      token: data.access_token, refresh: data.refresh_token,
      until: Date.now() + Number(data.expires_in || 3600) * 1000,
      email: data.user ? data.user.email : session && session.email,
      name: data.user ? (data.user.user_metadata || {}).name || '' : session ? session.name : ''
    } : null;
    try {
      if (session) localStorage.setItem(LOGIN, JSON.stringify(session)); else localStorage.removeItem(LOGIN);
    } catch (e) { /* private browsing: the login lasts until the page closes */ }
  }
  async function auth(path, body, method = 'POST', token) {
    let res;
    try {
      res = await fetch(`${base}/auth/v1/${path}`, {
        method, body: body && JSON.stringify(body),
        headers: Object.assign({ apikey: cfg.key, 'Content-Type': 'application/json' }, token ? { Authorization: `Bearer ${token}` } : {})
      });
    } catch (e) {
      throw new Error('Can’t reach the login server. Check your connection and try again.');
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const said = data.msg || data.error_description || data.message || '';
    const error = new Error(/invalid login/i.test(said) ? 'That email and password don’t match.'
      : /already registered/i.test(said) ? 'That email already has an account. Log in instead.'
      : /signups? not allowed|signups? (is|are) disabled/i.test(said) ? 'New accounts aren’t open yet. Ask the site’s owner for one.'
      : /not confirmed/i.test(said) ? 'Confirm your email first. Check your inbox for the link.'
      : /not authorized|email rate limit|sending confirmation/i.test(said) ? 'We couldn’t send the confirmation email. Ask the site’s owner to check the email settings.' : res.status === 429 ? 'Too many tries. Wait a minute, then try again.' : said || 'That didn’t work. Try again.');
    error.status = res.status;
    throw error;
  }
  async function token() {
    if (!session) throw new Error('Log in to host.');
    if (session.until - Date.now() < 60000) {
      renewing = renewing || auth('token?grant_type=refresh_token', { refresh_token: session.refresh }).then(keep, e => {
        if (e.status >= 400 && e.status < 500 && e.status !== 429) { keep(null); throw new Error('Your login has expired. Log in again.'); }
        throw e;
      }).finally(() => { renewing = null; });
      await renewing;
    }
    return session.token;
  }
  const home = () => new URL('./', location.href).href;   // the front door, where emails lead back to
  const login = {
    get email() { return session && session.email; },
    get name() { return session && session.name; },
    // True when the account is ready to use, false when the email has to be confirmed first.
    async create(name, email, password) {
      const data = await auth(`signup?redirect_to=${encodeURIComponent(home())}`, { email, password, data: { name } });
      if (data.access_token) keep(data);
      return Boolean(data.access_token);
    },
    async start(email, password) { keep(await auth('token?grant_type=password', { email, password })); },
    // After an email link: fill in who this is.
    async who() {
      const user = await auth('user', null, 'GET', await token());
      session.email = user.email; session.name = (user.user_metadata || {}).name || '';
      try { localStorage.setItem(LOGIN, JSON.stringify(session)); } catch (e) { /* private browsing */ }
    },
    async stop() {
      const old = session;
      keep(null);
      if (old) await auth('logout?scope=local', null, 'POST', old.token).catch(() => {});
    },
    forgot: email => auth(`recover?redirect_to=${encodeURIComponent(home())}`, { email }),
    // The link in a reset or invitation email comes back with a short session after the #.
    arrived() {
      const back = new URLSearchParams(location.hash.slice(1));
      if (back.get('error_description')) { history.replaceState(null, '', location.pathname); return { error: 'That link has expired or was already used. Ask for a new one.' }; }
      if (!back.get('access_token') || !['recovery', 'invite', 'signup'].includes(back.get('type'))) return null;
      keep(Object.fromEntries(back));
      history.replaceState(null, '', location.pathname);
      return { choose: back.get('type') !== 'signup' };
    },
    async password(password) {
      const user = await auth('user', { password }, 'PUT', await token());
      session.email = user.email;
      session.name = (user.user_metadata || {}).name || '';
      try { localStorage.setItem(LOGIN, JSON.stringify(session)); } catch (e) { /* private browsing */ }
    }
  };

  async function rpc(name, args, hosting) {
    const pass = hosting ? { Authorization: `Bearer ${await token()}` } : {};
    let res;
    try {
      res = await fetch(`${base}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: Object.assign({ apikey: cfg.key, 'Content-Type': 'application/json' }, pass),
        body: JSON.stringify(args)
      });
    } catch (e) {
      throw new Error('Can’t reach the game server. Check your connection and try again.');
    }
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error((data && data.message) || 'The game server refused that. Try again.');
    return data;
  }

  // Realtime only carries a "something changed" nudge. If it is unavailable the
  // game still works, because every screen also checks in every few seconds.
  let library;
  const loadLibrary = () => library || (library = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
    s.onload = () => ok(window.supabase.createClient(cfg.url, cfg.key));
    s.onerror = no;
    document.head.append(s);
  }));

  // me is this player, or null for the host's dashboard.
  function live(code, me) {
    let channel, tuned = 0, timer, busy = false, again = false, stopped = false, listener = () => {};
    // Listen to our own crew only. The crew can change until the mission starts.
    function tune(crew) {
      if (crew === tuned) return;
      tuned = crew;
      if (channel) { channel.unsubscribe(); channel = null; }
      if (crew) loadLibrary().then(client => {
        if (stopped || tuned !== crew) return;
        channel = client.channel(`rte-${code}-${crew}`);
        channel.on('broadcast', { event: 'changed' }, refresh).subscribe();
      }).catch(() => {});
    }
    async function refresh() {
      if (busy) { again = true; return; }
      busy = true;
      try {
        const state = me ? await rpc('rte_view', { p_id: me.id }) : await rpc('rte_state', { p_code: code, p_crew: null });
        if (state && !me && state.elapsed === null) state.roster = await rpc('rte_roster', { p_code: code }, true);
        if (!stopped) {
          if (state && state.me) tune(state.me.crew);
          listener(state, null);
        }
      } catch (e) { if (!stopped) listener(null, e); }
      busy = false;
      if (again) { again = false; refresh(); }
    }
    async function act(name, args) {
      await rpc(name, Object.assign({ p_id: me && me.id }, args));
      if (channel) channel.send({ type: 'broadcast', event: 'changed', payload: {} });
      return refresh();
    }
    async function host(name, args) {
      await rpc(name, Object.assign({ p_code: code }, args), true);
      return refresh();
    }
    return {
      live: true, host: !me, code, crew: null, seat: null,
      watch(fn) { listener = fn; refresh(); timer = setInterval(refresh, me ? 4000 : 2500); },
      stop() { stopped = true; clearInterval(timer); if (channel) channel.unsubscribe(); },
      split: size => host('rte_split', { p_size: size }),
      openRooms: count => host('rte_open_rooms', { p_count: count }),
      move: (from, seat, to) => host('rte_move', { p_from: from, p_seat: seat, p_to: to }),
      start: () => host('rte_start', {}),
      pick: crew => act('rte_pick', { p_crew: crew }),
      say: body => act('rte_say', { p_body: body }),
      answer: (stage, ok, body) => act('rte_answer', { p_stage: stage, p_ok: ok, p_body: body }),
      hint: (stage, seen) => act('rte_hint', { p_stage: stage, p_seen: seen }),
      vote: site => act('rte_vote', { p_site: site }),
      name: name => act('rte_name', { p_name: name }),
      away: (seat, away) => act('rte_away', { p_seat: seat, p_away: away })
    };
  }

  const KEY = 'rte-practice';
  function practice(saved) {
    const s = saved || {
      seed: Math.floor(Math.random() * 4294967295), minutes: 20, start: null, id: 0,
      crew: { number: 1, name: null, splits: [], hints_used: 0, stage: 0, penalty: 0, misses: 0, hints: 0, choice: null, finished: null, size: 3 },
      players: [{ seat: 0, name: 'You' }, { seat: 1, name: 'Reyes', bot: true }, { seat: 2, name: 'Lindqvist', bot: true }],
      log: []
    };
    let listener = () => {};
    const elapsed = () => s.start === null ? null : (Date.now() - s.start) / 1000;
    const flying = () => s.crew.finished === null && elapsed() + s.crew.penalty < s.minutes * 60;
    const log = (name, kind, body) => s.log.push({ id: ++s.id, name, kind, body });
    function changed() {
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private browsing */ }
      listener(JSON.parse(JSON.stringify({
        code: 'PRACTICE', seed: s.seed, minutes: s.minutes, elapsed: elapsed(),
        mode: 'split', waiting: 0, me: { crew: 1, seat: 0 }, race: [s.crew], players: s.players, log: s.log.slice(-60)
      })), null);
    }
    return {
      live: false, code: 'PRACTICE', crew: 1, seat: 0,
      watch(fn) { listener = fn; changed(); },
      stop() { listener = () => {}; },
      begin() { s.start = Date.now(); changed(); },
      name(name) { s.crew.name = name.trim().slice(0, 24) || null; changed(); },
      say(body) { log('You', 'say', body); changed(); },
      botSay(seat, body) { log(s.players[seat].name, 'say', body); changed(); },
      answer(stage, ok, body) {
        if (!flying() || s.crew.stage !== stage) return changed();
        if (ok) { s.crew.stage++; s.crew.hints = 0; } else { s.crew.penalty += 45; s.crew.misses++; }
        log('You', ok ? 'right' : 'wrong', body); changed();
      },
      hint() {
        if (!flying()) return changed();
        s.crew.hints++; s.crew.penalty += 60;
        log('You', 'hint', 'asked for a hint. That cost 1 minute.'); changed();
      },
      vote(site) {
        if (!flying()) return changed();
        s.players[0].vote = site; s.crew.choice = site; s.crew.stage = 4; s.crew.finished = elapsed(); changed();
      },
      away() {}
    };
  }
  practice.saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  practice.clear = () => { try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved */ } };

  // A made-up room of 80 people for trying the host dashboard.
  // Once started, the race runs 20 times faster than real life.
  function sample() {
    const FIRST = ['Ana', 'Ben', 'Chidi', 'Dana', 'Eli', 'Farah', 'Gus', 'Hana', 'Ivan', 'Jo', 'Kofi', 'Lena', 'Mei', 'Noor', 'Omar', 'Priya', 'Quinn', 'Rosa', 'Sven', 'Tia'];
    const people = Array.from({ length: 80 }, (_, i) => `${FIRST[i % 20]} ${'KMRT'[Math.floor(i / 20)]}.`);
    const seed = 3000, quality = Mission.build(seed).stages[3].quality, opened = Date.now();
    let mode = 'hall', crews = [], started = null, sorted = 0, timer, listener = () => {};
    const mix = list => list.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const here = () => people.slice(0, Math.min(80, Math.ceil((Date.now() - opened) / 50)));
    function plan(i) {
      const r = (lo, hi) => Math.round(lo + Math.random() * (hi - lo)), a = r(120, 300), b = a + r(110, 260), c = b + r(150, 330);
      return { splits: [a, b, c], end: i % 7 === 5 ? null : c + r(50, 150), how: ['safe', 'safe', 'rough', 'safe', 'lost', 'lost', 'safe'][i % 7], misses: [r(0, 1), r(0, 2), r(0, 1)], hints: [0, r(0, 1), r(0, 1)] };
    }
    function state() {
      const now = started === null ? null : (Date.now() - started) / 1000 * 20, named = (Date.now() - sorted) / 1100;
      const waiting = mode === 'hall' ? here() : [];
      return {
        code: 'SMPLE', seed, minutes: 20, mode, elapsed: now, waiting: waiting.length, players: [], log: [],
        roster: waiting.map((name, seat) => ({ crew: 0, seat, name })).concat(crews.flatMap((c, i) => c.people.map((name, seat) => ({ crew: i + 1, seat, name })))),
        race: crews.map((c, i) => {
          const p = c.plan, landed = now !== null && p.end !== null && p.end <= now, solved = now === null ? [] : p.splits.filter(s => s <= now), n = landed ? 3 : solved.length;
          const sum = list => list.slice(0, n).reduce((x, y) => x + y, 0), misses = sum(p.misses), hints = sum(p.hints);
          return { number: i + 1, name: named > i + 1 || now !== null ? c.name : null, size: c.people.length, stage: landed ? 4 : solved.length, splits: solved, misses, hints: 0, hints_used: hints,
            penalty: misses * 45 + hints * 60, choice: landed ? quality.indexOf(p.how) : null, finished: landed ? p.end : null };
        })
      };
    }
    const send = () => listener(state(), null);
    function reset(to, count) {
      const names = mix(window.CREW_NAMES);
      mode = to; sorted = Date.now();
      crews = Array.from({ length: count }, (_, i) => ({ name: names[i % names.length], people: [], plan: plan(i) }));
      mix(here()).forEach((p, i) => crews[i % count].people.push(p));
      send();
    }
    return {
      live: false, sample: true, host: true, code: 'SMPLE', crew: null, seat: null,
      watch(fn) { listener = fn; send(); timer = setInterval(send, 400); },
      stop() { clearInterval(timer); },
      split: size => reset('split', Math.ceil(here().length / size)),
      openRooms: count => { if (count * 10 < here().length) throw new Error('Crews hold 10 people, so you need more rooms'); reset('pick', count); },
      move(from, seat, to) {
        if (crews[to - 1].people.length > 9) throw new Error('That crew is full. Crews hold 10 people');
        crews[to - 1].people.push(...crews[from - 1].people.splice(seat, 1)); send();
      },
      start() { started = Date.now(); send(); }
    };
  }

  window.CREW_NAMES = ['The Night Owls', 'Zero Gravity Club', 'Orbit Happens', 'Space Cadets', 'The Loose Screws', 'Meteor Dodgers', 'Snack Module', 'The Spare Parts', 'Moon Shift', 'Cosmic Interns', 'Duct Tape Heroes', 'Last Known Signal', 'Airlock Holmes', 'The Soft Landings', 'Planet of the Snacks', 'Oxygen Optional'];
  window.Backend = { ready, login, rpc, live, practice, sample };
})();
