// The front door: log in, create an account, join with a code, pick a game.
{
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const login = Backend.login;

  // ---------- Which form shows ----------
  function tab(name) {
    $('loginForm').hidden = name !== 'in';
    $('newForm').hidden = name !== 'new';
    $('passForm').hidden = name !== 'pass';
    document.querySelector('.tabs').hidden = name === 'pass';
    $('tabIn').setAttribute('aria-selected', name === 'in');
    $('tabNew').setAttribute('aria-selected', name === 'new');
    $('err').textContent = ''; $('note').textContent = '';
  }
  $('tabIn').onclick = () => tab('in');
  $('tabNew').onclick = () => tab('new');

  // ---------- Signed in or not ----------
  // Every game's page starts a solo game for anyone who arrives with #try.
  // Someone who went home in the middle of a real game can get back to their crew.
  async function seated() {
    let seat = null;
    try { seat = JSON.parse(localStorage.getItem('rte-seat')); } catch (e) { /* no seat saved */ }
    if (!seat || !seat.code || !Backend.ready) return;
    try {
      const game = await pageFor(seat.code);
      $('openText').textContent = `You’re still in room ${seat.code}`; $('openGo').textContent = 'Back to your crew'; $('openGo').href = `${game}#join-${seat.code}`; $('open').hidden = false;
    } catch (e) { /* that room has closed */ }
  }
  async function draw() {
    const on = Boolean(login.email);
    $('door').hidden = on; $('hello').hidden = !on; $('open').hidden = true;
    $('helloName').textContent = login.name ? `Welcome, ${login.name}` : 'Welcome';
    $('pick').textContent = on ? 'What are you hosting today?' : 'Pick a game';
    $('games').innerHTML = GAMES.map(g => `<article class="game"><div class="pic">${g.art()}</div><div class="in"><h3>${esc(g.title)}</h3><p>${esc(g.about)}</p><ul>${g.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      <div style="display:flex;flex-wrap:wrap;gap:12px 14px"><a class="btn${on ? '' : ' go'}" href="${esc(g.page)}#try" style="order:${on ? 1 : 0}">Try the game</a>${on ? `<a class="btn go" href="${esc(g.page)}#host">Host ${esc(g.title)}</a>` : ''}<button type="button" class="${on ? 'plain' : ''}" data-film="${esc(g.id)}" style="order:2">See how it works</button></div>
      <p>Try it on your own, with two crewmates played by the computer. No account or room code needed.</p></div></article>`).join('')
      + '<div class="game next"><h3>More games are on the way</h3><p>New stories will appear on this shelf.</p></div>';
    if (!on) return seated();
    try {
      const code = await Backend.rpc('rte_my_room', {}, true);
      const game = code && await pageFor(code);
      if (game) { $('openText').textContent = `Your room ${code} is still open`; $('openGo').textContent = 'Go to your room'; $('openGo').href = `${game}#room-${code}`; $('open').hidden = false; }
      else await seated();
    } catch (e) { if (!login.email) { draw(); $('err').textContent = e.message; } }
  }

  // ---------- Videos ----------
  // "See how it works" opens that game's short video over the page.
  $('games').onclick = e => {
    const b = e.target.closest('[data-film]'), g = b && GAMES.find(x => x.id === b.dataset.film), v = $('showFilm');
    if (!g) return;
    $('film').pause();
    $('showName').textContent = g.title + (VOICE_CREDIT && ` (${VOICE_CREDIT})`); $('showErr').textContent = ''; $('showTry').href = `${g.page}#try`;
    v.setAttribute('aria-label', `How ${g.title} works, a short video with captions`);
    v.poster = `${g.film}.jpg`; v.src = `${g.film}.mp4`;
    $('show').showModal();
    v.play().catch(() => { /* the browser wants a press on Play first */ });
  };
  $('showFilm').onerror = () => { if ($('show').open) $('showErr').textContent = 'The video didn’t load. Check your connection and try again.'; };
  $('showClose').onclick = () => $('show').close();
  $('show').onclick = e => { if (e.target === $('show')) $('show').close(); };
  $('show').onclose = () => { const v = $('showFilm'); v.pause(); v.removeAttribute('src'); v.load(); };

  // ---------- Room codes ----------
  async function pageFor(code) {
    const id = await Backend.rpc('rte_find', { p_code: code });
    const game = GAMES.find(g => g.id === id);
    if (!game) throw new Error('That room is for a game this page doesn’t have. Reload and try again.');
    return game.page;
  }
  async function join(code, errorAt) {
    errorAt.textContent = '';
    try { location.href = `${await pageFor(code)}#join-${code}`; } catch (e) { errorAt.textContent = e.message; }
  }
  $('codeForm').onsubmit = e => { e.preventDefault(); join($('code').value.trim().toUpperCase(), $('codeErr')); };
  $('codeForm2').onsubmit = async e => {
    e.preventDefault();
    const box = $('code2');
    box.setCustomValidity('');
    try { const code = box.value.trim().toUpperCase(); location.href = `${await pageFor(code)}#join-${code}`; }
    catch (err) { box.setCustomValidity(err.message); box.reportValidity(); }
  };
  $('code2').oninput = () => $('code2').setCustomValidity('');

  // ---------- Accounts ----------
  function form(id, work) {
    $(id).onsubmit = async e => {
      e.preventDefault();
      const button = e.target.querySelector('.go');
      $('err').textContent = ''; $('note').textContent = '';
      button.disabled = true;
      try { await work(); } catch (err) { $('err').textContent = err.message; }
      button.disabled = false;
    };
  }
  form('loginForm', async () => {
    await login.start($('email').value.trim(), $('pass').value);
    $('pass').value = '';
    draw(); scrollTo(0, 0);
  });
  form('newForm', async () => {
    const email = $('newEmail').value.trim();
    const ready = await login.create($('newName').value.trim(), email, $('newPass').value);
    $('newPass').value = '';
    if (ready) { draw(); scrollTo(0, 0); return; }
    tab('in');
    $('email').value = email;
    $('note').textContent = `Almost there. Open the link we sent to ${email}, then log in.`;
  });
  form('passForm', async () => {
    await login.password($('setPass').value);
    $('setPass').value = '';
    tab('in'); draw();
  });
  $('forgot').onclick = async () => {
    if (!$('email').reportValidity()) return;
    $('err').textContent = ''; $('note').textContent = '';
    try { await login.forgot($('email').value.trim()); $('note').textContent = 'If that email has an account, a reset link is on its way.'; }
    catch (e) { $('err').textContent = e.message; }
  };
  $('logout').onclick = async () => { await login.stop(); tab('in'); draw(); };

  // ---------- First load ----------
  // Solo games are never kept once someone is back here, however they got here.
  // Show or hide a password. It goes back to dots when the form is sent.
  function show(button, on) {
    $(button.dataset.show).type = on ? 'text' : 'password';
    button.textContent = on ? 'Hide' : 'Show';
    button.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
  }
  document.querySelectorAll('[data-show]').forEach(button => {
    button.onclick = () => show(button, $(button.dataset.show).type === 'password');
    button.closest('form').addEventListener('submit', () => show(button, false));
  });
  addEventListener('pageshow', () => Backend.practice.clear());
  // The video file is added separately. Without it, the space closes up.
  if (VOICE_CREDIT) $('watch').querySelector('h2').insertAdjacentHTML('beforeend', `<small style="display:block;font:600 16px/1.5 'Shantell Sans',sans-serif;margin-top:8px">${VOICE_CREDIT}</small>`);
  $('film').querySelector('source').onerror = () => { $('watch').hidden = true; };
  $('doorArt').innerHTML = HeistArt.planning();
  const invited = location.hash.match(/^#join-([a-z]{5})$/i);
  const arrived = Backend.ready ? login.arrived() : null;
  tab('in');
  if (!Backend.ready) {
    document.querySelectorAll('#cards input,#cards .go,#forgot').forEach(el => { el.disabled = true; });
    $('note').textContent = 'This is a preview. Accounts and room codes work on the live site.';
  }
  if (arrived && arrived.choose) tab('pass');
  if (arrived && arrived.error) $('err').textContent = arrived.error;
  if (arrived && !arrived.choose && !arrived.error) login.who().then(draw, draw);
  else if (arrived && arrived.choose) { draw(); $('door').hidden = false; $('hello').hidden = true; }
  else draw();
  if (invited && Backend.ready) { $('code').value = invited[1].toUpperCase(); join($('code').value, $('codeErr')); }
}
