/* Our Local Life · Astrology Corner app */
(() => {
  const A = window.Astronomy, C = window.CHART, D = window.SKY_DATA;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const norm = x => ((x % 360) + 360) % 360;
  const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Phoenix';
  const ymd = d => new Intl.DateTimeFormat('en-CA', {timeZone: TZ}).format(d);
  const GLYPH = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'].map(g => g + '︎');
  const DATES = ['Mar 21 – Apr 19','Apr 20 – May 20','May 21 – Jun 20','Jun 21 – Jul 22','Jul 23 – Aug 22','Aug 23 – Sep 22','Sep 23 – Oct 22','Oct 23 – Nov 21','Nov 22 – Dec 21','Dec 22 – Jan 19','Jan 20 – Feb 18','Feb 19 – Mar 20'];
  const ord = n => n + (['th','st','nd','rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
  const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2800); };

  /* ---------- Firebase (same project as Earneroo) ---------- */
  firebase.initializeApp({
    apiKey: 'AIzaSyDS-634s5DCw1o4LFRAgdIpEA4fefk4oek',
    authDomain: 'our-local-life.firebaseapp.com',
    projectId: 'our-local-life',
    appId: '1:783207379558:web:b16da455d33274973533a7',
    messagingSenderId: '783207379558',
  });
  const auth = firebase.auth(), db = firebase.firestore(), fns = firebase.app().functions('us-central1');
  let USER = null, P = null, TAB = 'today', DAY = ymd(new Date()), READ = {}, CAT = 'Self';

  /* ---------- the sky right now ---------- */
  const now = new Date();
  const moonLon = norm(A.EclipticGeoMoon(now).lon), sunLon = norm(A.SunPosition(now).elon);
  const moonIdx = Math.floor(moonLon / 30), sunIdx = Math.floor(sunLon / 30);
  const ang = A.MoonPhase(now), PH = D.phase[Math.floor(((ang + 22.5) % 360) / 45)];
  const frac = A.Illumination('Moon', now).phase_fraction;
  const [GATE] = C.hdGate(sunLon);
  const nextNew = A.SearchMoonPhase(0, now, 40).date, nextFull = A.SearchMoonPhase(180, now, 40).date;
  const fmtDay = d => d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
  function moonSVG(f, waxing, size = 84){
    const r = 46, k = Math.abs(1 - 2 * f) * r, s1 = waxing ? 1 : 0, bulge = f < 0.5 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);
    return `<svg viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true"><circle r="${r}" fill="#262321"/><path d="M 0 ${-r} A ${r} ${r} 0 0 ${s1} 0 ${r} A ${k.toFixed(2)} ${r} 0 0 ${bulge} 0 ${-r} Z" fill="#f3ede4"/></svg>`;
  }
  const skyBlock = () => `<div class="sky">${moonSVG(frac, ang < 180)}<div><span class="lab">${now.toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric'})}</span>
      <h2>Moon in ${C.SIGNS[moonIdx]}</h2><p class="muted" style="margin:4px 0 0">${PH.name} · ${Math.round(frac * 100)}% lit · Sun in ${C.SIGNS[sunIdx]}</p></div></div>
    <div class="facts"><div><span class="lab">New moon</span><b>${fmtDay(nextNew)}</b></div><div><span class="lab">Full moon</span><b>${fmtDay(nextFull)}</b></div><div><span class="lab">HD gate</span><b>${GATE} · ${esc(C.GATE[GATE])}</b></div></div>`;

  /* ---------- views ---------- */
  function render(){
    $('bar-acct').textContent = USER ? (P && P.name ? P.name.split(' ')[0] : 'Account') : 'Sign in';
    $('tabs').hidden = !(USER && P && P.birth);
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === TAB));
    if (!USER) return publicView();
    if (!P || !P.birth || !P.birth.date) return onboarding(1);
    ({today: todayView, chart: chartView, ask: askView, settings: settingsView})[TAB]();
    window.scrollTo(0, 0);
  }

  function publicView(){
    $('app').innerHTML = `<div class="wrap">
      <section class="hero"><span class="lab">Free from Our Local Life</span><h1>Your chart, every day.</h1>
        <p>A daily reading written from your exact birth chart and today's sky, with your Human Design and an inspiration from your faith. In your inbox each morning if you like.</p>
        <button class="btn" data-signup>Get my daily reading</button> <button class="link" data-signin style="margin-left:14px">I have an account</button></section>
      ${skyBlock()}
      <section style="padding:34px 0 10px"><span class="lab">All 12 signs · today</span><h2 style="font-size:28px;font-weight:400;margin-bottom:6px">${esc(D.moonSign[C.SIGNS[moonIdx]].focus)}</h2>
        <div class="signs">${C.SIGNS.map((s, i) => { const h = (moonIdx - i + 12) % 12; return `<div class="sign"><h3><span class="g">${GLYPH[i]}</span> ${s}</h3><small>${DATES[i]}</small><p>${esc(D.houseFocus[h])}</p></div>`; }).join('')}</div></section>
      <section style="text-align:center;padding:40px 0"><h2 style="font-size:30px;font-weight:400;margin-bottom:16px">Read your own sky, not just your sign.</h2><button class="btn" data-signup>Start free</button></section>
      <p class="fine">For reflection and fun, not prediction. Your own faith, values and choices lead.</p></div>`;
  }

  /* ---------- sign up / sign in (Earneroo flow) ---------- */
  function authSheet(mode){
    sheet(`<span class="lab">Astrology Corner</span><h2>${mode === 'up' ? 'Create your free account' : 'Welcome back'}</h2>
      <p class="muted">${mode === 'up' ? 'Your account keeps your chart, readings and email settings in one place.' : 'Sign in to see today’s reading.'}</p>
      <button class="btn full ghost" id="g-in" style="margin-top:12px">Continue with Google</button>
      <div class="or">or with email</div>
      ${mode === 'up' ? '<label class="f" for="a-name">First name</label><input type="text" id="a-name" autocomplete="given-name" maxlength="40">' : ''}
      <label class="f" for="a-mail">Email</label><input type="email" id="a-mail" autocomplete="email">
      <label class="f" for="a-pass">Password</label><input type="password" id="a-pass" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" placeholder="6+ characters">
      <button class="btn full" id="a-go" style="margin-top:18px">${mode === 'up' ? 'Create account' : 'Sign in'}</button>
      <p style="text-align:center;margin-top:14px"><button class="link" id="a-switch">${mode === 'up' ? 'I already have an account' : 'Create a free account'}</button>${mode === 'up' ? '' : ' · <button class="link" id="a-reset">Forgot password?</button>'}</p>`);
    $('g-in').onclick = google;
    $('a-switch').onclick = () => authSheet(mode === 'up' ? 'in' : 'up');
    if ($('a-reset')) $('a-reset').onclick = async () => { const e = $('a-mail').value.trim(); if (!e) return toast('Type your email first.'); try { await auth.sendPasswordResetEmail(e); toast('Check your email for a reset link.'); } catch(x) { toast(msg(x)); } };
    $('a-go').onclick = async () => {
      const e = $('a-mail').value.trim(), p = $('a-pass').value;
      try { $('a-go').disabled = true;
        if (mode === 'up') { const n = ($('a-name').value || '').trim(); draft.name = n; const c = await auth.createUserWithEmailAndPassword(e, p); if (n) c.user.updateProfile({displayName: n}).catch(() => {}); }
        else await auth.signInWithEmailAndPassword(e, p);
        closeSheet();
      } catch(x) { toast(msg(x)); $('a-go').disabled = false; }
    };
  }
  async function google(){
    const pr = new firebase.auth.GoogleAuthProvider();
    try { await auth.signInWithPopup(pr); closeSheet(); }
    catch(e) { if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') auth.signInWithRedirect(pr); else if (e.code !== 'auth/popup-closed-by-user') toast(msg(e)); }
  }
  const msg = e => ({'auth/invalid-credential':'That email and password don’t match.','auth/wrong-password':'That email and password don’t match.','auth/user-not-found':'No account with that email yet.','auth/email-already-in-use':'You already have an account. Sign in instead.','auth/weak-password':'Use at least 6 characters.','auth/invalid-email':'Check the email address.','auth/missing-password':'Add a password.'})[e.code] || 'Something went wrong. Try again.';

  const voiceChips = v => [['man','Man'],['woman','Woman'],['','Skip']].map(([k,l]) => `<button class="chip" data-voice="${k}" aria-pressed="${(v || '') === k}">${l}</button>`).join('');
  const wireVoice = () => document.querySelectorAll('[data-voice]').forEach(b => b.onclick = () => document.querySelectorAll('[data-voice]').forEach(x => x.setAttribute('aria-pressed', x === b)));
  const readVoice = () => { const b = document.querySelector('[data-voice][aria-pressed="true"]'); return b ? b.dataset.voice : ''; };
  /* ---------- onboarding: birth → faith → emails ---------- */
  let draft = {};
  function onboarding(step){
    $('app').innerHTML = `<div class="wrap" style="padding-top:30px"><div class="steps"><i class="on"></i><i class="${step > 1 ? 'on' : ''}"></i><i class="${step > 2 ? 'on' : ''}"></i></div><div id="ob"></div></div>`;
    const ob = $('ob');
    if (step === 1) {
      const b = (P && P.birth) || draft.birth || {};
      ob.innerHTML = `<span class="lab">Step 1 of 3</span><h1 style="font-size:34px;font-weight:400">When and where were you born?</h1>
        <p class="muted" style="margin-top:8px">Your exact time and city make the reading yours: your rising sign, your houses and your Human Design.</p>
        ${birthFields(b)}<button class="btn full" id="ob-next" style="margin-top:22px">Next</button>`;
      wireCity(b);
      $('ob-next').onclick = async () => { const nb = await readBirth(); if (!nb) return; draft.birth = nb.birth; draft.chart = nb.chart; onboarding(2); };
    }
    if (step === 2) {
      draft.faiths = draft.faiths || (P && P.faiths) || [];
      ob.innerHTML = `<span class="lab">Step 2 of 3</span><h1 style="font-size:34px;font-weight:400">Add an inspiration from your faith?</h1>
        <p class="muted" style="margin-top:8px">Each day we add one line from the traditions you pick. Tap one or several, or skip.</p>
        <div class="chips" id="faiths" style="margin-top:16px">${faithChips(draft.faiths)}</div>
        <button class="btn full" id="ob-next" style="margin-top:22px">Next</button><p style="text-align:center;margin-top:12px"><button class="link" id="ob-back">Back</button></p>`;
      wireFaiths(draft.faiths);
      $('ob-next').onclick = () => onboarding(3);
      $('ob-back').onclick = () => onboarding(1);
    }
    if (step === 3) {
      ob.innerHTML = `<span class="lab">Step 3 of 3</span><h1 style="font-size:34px;font-weight:400">How should we reach you?</h1>
        <label class="f" for="ob-name">First name</label><input type="text" id="ob-name" maxlength="40" value="${esc((P && P.name) || draft.name || USER.displayName || '')}">
        <span class="lab" style="margin-top:20px">Write my readings for a</span><div class="chips">${voiceChips((P && P.voice) || '')}</div><p class="muted" style="font-size:13px;margin-top:6px">Shapes how we talk about relationships and what you need. Optional.</p>
        <div style="margin-top:18px"><label class="switch"><span><b>Daily reading by email</b><br><span class="muted" style="font-size:14px">Your personal reading each morning around 6:30.</span></span><input type="checkbox" id="ob-daily" checked></label>
        <label class="switch"><span><b>Our Local Life newsletter</b><br><span class="muted" style="font-size:14px">Local stories and new features, now and then.</span></span><input type="checkbox" id="ob-news" checked></label></div>
        <p class="muted" style="font-size:13px">Emails go to ${esc(USER.email || '')}. Turn them off anytime in Settings.</p>
        <button class="btn full" id="ob-done" style="margin-top:12px">See my reading</button><p style="text-align:center;margin-top:12px"><button class="link" id="ob-back">Back</button></p>`;
      wireVoice();
      $('ob-back').onclick = () => onboarding(2);
      $('ob-done').onclick = async () => {
        $('ob-done').disabled = true;
        const doc = {name: $('ob-name').value.trim().slice(0, 40), email: USER.email || '', birth: draft.birth, chart: draft.chart, faiths: draft.faiths || [],
          dailyEmail: $('ob-daily').checked, newsletter: $('ob-news').checked, voice: readVoice(), tz: TZ, updatedAt: Date.now()};
        if (!P) doc.createdAt = Date.now();
        try { await db.doc('astro_users/' + USER.uid).set(doc, {merge: true}); P = Object.assign(P || {}, doc); TAB = 'today'; render(); }
        catch(e) { console.warn(e); toast('Couldn’t save. Try again.'); $('ob-done').disabled = false; }
      };
    }
  }
  const faithChips = sel => Object.entries(window.FAITHS).map(([id, [name]]) => `<button class="chip" data-fa="${id}" aria-pressed="${sel.includes(id)}">${name}</button>`).join('');
  function wireFaiths(sel){
    $('faiths').onclick = e => { const b = e.target.closest('[data-fa]'); if (!b) return; const id = b.dataset.fa;
      let a = sel.filter(x => x !== 'all'); if (id === 'all') a = sel.includes('all') ? [] : ['all']; else a = a.includes(id) ? a.filter(x => x !== id) : [...a, id];
      sel.length = 0; a.forEach(x => sel.push(x)); $('faiths').innerHTML = faithChips(sel); };
  }
  const birthFields = b => `<label class="f" for="b-date">Birth date</label><input type="date" id="b-date" value="${esc(b.date || '')}">
    <label class="f" for="b-time">Birth time</label><input type="time" id="b-time" value="${esc(b.time || '')}">
    <p class="muted" style="font-size:13px;margin:6px 0 0">Not sure? Check your birth certificate or ask family. Without it you still get your Sun and Moon.</p>
    <label class="f" for="b-city">City you were born in</label><div class="ac"><input type="text" id="b-city" value="${esc(b.placeName || '')}" placeholder="Start typing a city" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="b-list"><ul class="ac-list" id="b-list" role="listbox" hidden></ul></div>
    <p class="muted" id="b-msg" role="status" style="font-size:13px;margin-top:6px"></p>`;
  let picked = null;
  function wireCity(b){
    picked = b.lat != null ? {lat: b.lat, lon: b.lon, tz: b.tz, placeName: b.placeName} : null;
    const inp = $('b-city'), list = $('b-list'), m = $('b-msg'); let tmr = 0, seq = 0, items = [], hi = -1;
    const close = () => { list.hidden = true; inp.setAttribute('aria-expanded', 'false'); hi = -1; };
    const choose = it => { picked = it; inp.value = it.placeName; m.textContent = '📍 ' + it.placeName; close(); };
    const draw = () => { list.innerHTML = items.length ? items.map((it, i) => `<li role="option" data-i="${i}" class="${i === hi ? 'on' : ''}"><strong>${esc(it.name)}</strong><span>${esc(it.sub)}</span></li>`).join('') : '<li class="none">No matches yet. Try adding the state or country.</li>'; list.hidden = false; inp.setAttribute('aria-expanded', 'true'); };
    inp.addEventListener('input', () => { picked = null; clearTimeout(tmr); const q = inp.value.trim(); if (q.length < 2) return close();
      tmr = setTimeout(async () => { const my = ++seq; try { const r = await C.search(q); if (my !== seq) return; items = r; hi = -1; draw(); } catch(e) { close(); } }, 250); });
    inp.addEventListener('keydown', e => { if (list.hidden || !items.length) return;
      if (e.key === 'ArrowDown') { hi = (hi + 1) % items.length; draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { hi = (hi - 1 + items.length) % items.length; draw(); e.preventDefault(); }
      else if (e.key === 'Enter') { choose(items[hi < 0 ? 0 : hi]); e.preventDefault(); }
      else if (e.key === 'Escape') close(); });
    list.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); choose(items[+li.dataset.i]); } });
    inp.addEventListener('blur', () => setTimeout(close, 150));
  }
  async function readBirth(){
    const date = $('b-date').value, time = $('b-time').value, city = $('b-city').value.trim(), m = $('b-msg');
    if (!date) { m.textContent = 'Add your birth date.'; $('b-date').focus(); return null; }
    const birth = {date, time, city};
    if (city) { if (picked) Object.assign(birth, {lat: picked.lat, lon: picked.lon, tz: picked.tz, placeName: picked.placeName}); else { m.textContent = 'Finding that city…'; const g = await C.geocode(city).catch(() => null); if (!g) { m.textContent = 'Pick your city from the list as you type.'; return null; } Object.assign(birth, g); } }
    const c = C.compute(A, birth);
    return {birth, chart: {sun: c.sun, moon: c.moon, rising: c.rising || '', hd: c.hd ? {type: c.hd.type, auth: c.hd.auth, profile: c.hd.profile, gates: c.hd.gates, centers: c.hd.centers} : null, moonApprox: !!c.moonApprox}};
  }

  /* ---------- reading cache: instant repeat opens, quiet prefetch of nearby days ---------- */
  const ckey = d => `astro5:${USER && USER.uid}:${d}:${(P && P.voice) || ''}:${(P && P.updatedAt) || 0}`;
  const cacheGet = d => { try { const x = JSON.parse(localStorage.getItem(ckey(d)) || 'null'); return x && x.source === 'ai' ? x : null; } catch(e) { return null; } };
  const cacheSet = (d, r) => { try { if (r && r.source === 'ai') localStorage.setItem(ckey(d), JSON.stringify(r)); } catch(e) {} };
  const inflight = {};
  function getReading(d){ if (!inflight[d]) inflight[d] = fns.httpsCallable('astroToday')({date: d}).then(r => { cacheSet(d, r.data); return r.data; }).finally(() => { delete inflight[d]; }); return inflight[d]; }
  function prefetch(){ [1, -1].forEach(o => { const x = new Date(); x.setDate(x.getDate() + o); const d = ymd(x); if (!READ[d] && !cacheGet(d)) getReading(d).then(r => { READ[d] = r; }).catch(() => {}); }); }
  /* ---------- Today ---------- */
  function weekStrip(){
    const days = [-2, -1, 0, 1, 2].map(o => { const d = new Date(); d.setDate(d.getDate() + o); return d; });
    return `<div class="week">${days.map(d => { const k = ymd(d), isT = k === ymd(new Date());
      return `<button data-day="${k}" class="${k === DAY ? 'on' : ''}">${isT ? 'Today' : d.toLocaleDateString(undefined, {weekday: 'short'})}<i>${d.getDate()}</i></button>`; }).join('')}</div>`;
  }
  async function todayView(){
    $('app').innerHTML = `<div class="wrap">${weekStrip()}<div id="rd"><div class="today-head"><div class="skel" style="width:40%"></div><div class="skel" style="height:34px;width:85%"></div><div class="skel"></div><div class="skel" style="width:70%"></div></div></div></div>`;
    try {
      const want = DAY;
      if (!READ[want]) { const c = cacheGet(want); if (c) { READ[want] = c; } }
      if (READ[want]) { if (TAB === 'today' && DAY === want) drawReading(READ[want]); }
      else { READ[want] = await getReading(want); if (TAB === 'today' && DAY === want) drawReading(READ[want]); }
      prefetch();
    } catch(e) { console.warn(e); $('rd').innerHTML = `<div class="today-head"><h1>Your reading is on its way.</h1><p class="muted" style="margin-top:12px">${esc(e.message || 'Try again in a moment.')}</p><button class="btn ghost" id="retry" style="margin-top:14px">Try again</button></div>`; $('retry').onclick = todayView; }
  }
  function drawReading(r){
    const c = P.chart || {}, hd = c.hd;
    const f = r.faith;
    $('rd').innerHTML = `<div class="today-head"><span class="lab">${new Date(DAY + 'T12:00:00').toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric'})} · Moon in ${esc(r.sky.moon)}</span><h1>${esc(r.headline)}</h1><p class="you">${esc(r.you)}</p></div>
      <section class="intent"><span class="lab">Daily Reflection</span><q id="intent-line"></q><p class="intent-act" id="intent-act"></p><div class="intent-row"><button class="share-btn" id="share-day" type="button">↗ Share it</button><button class="link" id="intent-next" type="button">Show another</button></div></section>
      ${(r.cards || []).map(k => `<section class="card"><span class="lab tag ${esc(k.tag)}"><span class="dot"></span>${esc(k.area)} · ${esc(k.tag)}</span><h2>${esc(k.title)}</h2><p class="body">${esc(k.body)}</p>${k.details ? `<details class="details"><summary>Details</summary><p>${esc(k.details)}</p></details>` : ''}</section>`).join('')}
      <section class="earth"><span class="lab">How this plays out on Earth</span><h2>${esc(r.focus || '')}</h2><ul class="ticks">${(r.onEarth || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <span class="lab" style="margin-top:26px">Try this</span><div class="try">${(r.tryThis || []).map(t => `<div><b>${esc(t.kind)}</b><span>${esc(t.title)}</span></div>`).join('')}</div></section>
      ${f ? `<section class="card faith"><span class="lab">${esc(f.tradition)} · today's inspiration</span><q>${f.verbatim ? '“' : ''}${esc(f.text)}${f.verbatim ? '”' : ''}</q><p class="muted" style="font-size:14px">${esc(f.src)}${f.verbatim ? '' : ' · in plain words'}</p><p><b>Focus:</b> ${esc(f.focus)}</p></section>` : ''}
      <section class="card"><span class="lab">Human Design · Gate ${esc(r.sky.gate)}</span><h2>${esc(r.sky.gateName)}</h2>
        <p class="body">${hd ? `As a ${esc(hd.type)}, ${esc(C.TYPE[hd.type].strategy.toLowerCase())}. ${esc(C.AUTH[hd.auth])}` : 'Add your birth time in Settings to see your type, strategy and authority.'}</p></section>
      <div class="useful"><span class="lab" style="margin:0">Was this useful?</span><button data-useful="1" aria-label="Yes">👍</button><button data-useful="0" aria-label="No">👎</button></div>
      <p class="fine">${r.source === 'ai' ? 'Written for you from your chart and today’s sky.' : 'From our daily library while personal readings warm up.'} For reflection, not prediction.</p>`;
    const lines = (Array.isArray(r.share) && r.share.length && typeof r.share[0] === 'object') ? r.share : [{reflect: r.lesson || 'What would today look like if I trusted myself?', act: 'Today I take one small step.'}]; let li = 0;
    const showLine = () => { const l = lines[li % lines.length]; $('intent-line').textContent = l.reflect; $('intent-act').textContent = l.act; $('intent-next').hidden = lines.length < 2; };
    showLine(); $('intent-next').onclick = () => { li++; showLine(); };
    $('share-day').onclick = () => shareDay(r, lines[li % lines.length]);
  }

  /* ---------- share: one tap makes a story-sized image and opens the share sheet ---------- */
  function wrap(ctx, text, maxW){ const words = String(text || '').split(/\s+/), lines = []; let line = '';
    words.forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }); if (line) lines.push(line); return lines; }
  async function shareCard(item){
    try { await document.fonts.load('400 80px Lora'); await document.fonts.load('italic 400 80px Lora'); await document.fonts.load('600 30px Inter'); } catch(e) {}
    const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#111111'; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W * .5, H * .42, 60, W * .5, H * .42, 900); g.addColorStop(0, 'rgba(222,217,213,.12)'); g.addColorStop(1, 'rgba(222,217,213,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const pad = 110; x.textBaseline = 'top'; x.textAlign = 'center';
    x.fillStyle = '#a79d93'; x.font = '600 28px Inter'; x.letterSpacing = '6px';
    x.fillText(new Date(DAY + 'T12:00:00').toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric'}).toUpperCase(), W / 2, 330);
    x.letterSpacing = '0px'; x.fillStyle = '#f3ede4'; x.font = 'italic 400 92px Lora';
    const L = wrap(x, item.reflect, W - pad * 2).slice(0, 6), lh = 112; let y = H * .40 - (L.length * lh) / 2;
    L.forEach(l => { x.fillText(l, W / 2, y); y += lh; });
    x.fillStyle = '#DED9D5'; x.fillRect(W / 2 - 40, y + 46, 80, 2);
    x.fillStyle = '#DED9D5'; x.font = '500 52px Inter'; y += 110; wrap(x, item.act, W - pad * 2).slice(0, 3).forEach(l => { x.fillText(l, W / 2, y); y += 68; });
    x.fillStyle = '#DED9D5'; x.font = '600 34px Lora'; x.letterSpacing = '8px'; x.fillText('OUR LOCAL LIFE', W / 2, H - 420);
    x.letterSpacing = '0px'; x.fillStyle = '#a79d93'; x.font = '400 32px Inter'; x.fillText('Daily Reflection · ourlocallife.com/astrology', W / 2, H - 350);
    return new Promise(res => c.toBlob(res, 'image/png'));
  }
  async function shareDay(r, line){
    const b = $('share-day'); b.disabled = true; b.textContent = 'Making it…';
    try {
      const blob = await shareCard(line), file = new File([blob], `my-reflection-${DAY}.png`, {type: 'image/png'});
      const url = 'https://ourlocallife.com/astrology?utm_source=share&utm_medium=social&utm_campaign=daily_line';
      try { gtag('event', 'share_line'); } catch(e) {}
      if (navigator.canShare && navigator.canShare({files: [file]})) { await navigator.share({files: [file], text: `${line.reflect} ${line.act} ${url}`}); }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); toast('Saved. Post it anywhere.'); }
    } catch(e) { if (e && e.name !== 'AbortError') toast('Couldn’t make it. Try again.'); }
    b.disabled = false; b.textContent = '↗ Share it';
  }

  /* ---------- You: traits to confirm + life cycles ---------- */
  let YSUB = 'who';
  const until = d => { const days = Math.round((d - Date.now()) / 864e5); return days < 60 ? [days, days === 1 ? 'day' : 'days'] : [Math.round(days / 30.4), 'months']; };
  const mdy = d => d.toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
  function chartView(){
    const b = P.birth, c = P.chart || {}, t = zonedToUTC(b.date, b.time || '12:00', b.tz || TZ), timed = !!(b.time && b.lat != null);
    const votes = P.traitVotes || {};
    const missing = timed ? '' : `<section class="note"><b>Add your birth time for the full picture.</b><p>Without it we can’t see your rising sign, your houses or your Human Design type, and your Moon may be a sign off. Check your birth certificate or ask family.</p><button class="btn ghost" id="y-time">Add birth time</button></section>`;
    let body;
    if (YSUB === 'who') {
      const T = window.YOU.traits(A, t, b);
      body = `<p class="muted y-intro">Drawn from your exact chart, not just your sign. Tell us what fits.</p>` + T.map(x => `<section class="card trait"><span class="lab">${esc(x.label)}</span><h2>${esc(x.title)}</h2><p class="body">${esc(x.body)}</p>
        <div class="vote"><span>Sounds like you?</span><button data-vote="${esc(x.id)}" data-v="1" aria-pressed="${votes[x.id] === 1}">Yes</button><button data-vote="${esc(x.id)}" data-v="-1" aria-pressed="${votes[x.id] === -1}">Not really</button></div></section>`).join('');
    } else {
      const {now, next} = window.YOU.cycles(A, t, b);
      const card = (x, isNow) => { const [n, u] = until(isNow ? x.end : x.start);
        return `<section class="card cycle"><div class="cnum"><b>${n}</b><span>${isNow ? u + ' left' : u + ' away'}</span></div><div><span class="lab">${esc(x.label)}</span><h2>${esc(x.title)}</h2><p class="body">${esc(x.body)}</p><p class="muted dates">${mdy(x.start)} – ${mdy(x.end)}${x.peak > Date.now() ? ' · strongest ' + fmtDay(x.peak) : ''}</p></div></section>`; };
      body = `<p class="muted y-intro">The slow planets move over your birth chart for months at a time. These are the seasons you’re in.</p>
        <span class="lab" style="margin-top:8px">Now</span>${now.length ? now.map(x => card(x, true)).join('') : '<p class="muted">A quiet stretch. No major cycles right now.</p>'}
        ${next.length ? `<span class="lab" style="margin-top:26px">Coming up</span>${next.map(x => card(x, false)).join('')}` : ''}`;
    }
    const hd = c.hd, L = {Sun: A.SunPosition(t).elon, Moon: A.EclipticGeoMoon(t).lon};
    ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'].forEach(x => L[x] = A.Ecliptic(A.GeoVector(A.Body[x], t, true)).elon);
    const ri = c.rising ? C.SIGNS.indexOf(c.rising) : -1;
    const rows = Object.entries(L).map(([k, l]) => { const s = Math.floor(norm(l) / 30); return `<tr><td>${k}</td><td>${C.SIGNS[s]} ${Math.floor(norm(l) % 30)}°</td><td>${ri >= 0 && timed ? ord((s - ri + 12) % 12 + 1) + ' house' : ''}</td></tr>`; }).join('');
    $('app').innerHTML = `<div class="wrap" style="padding-top:26px"><span class="lab">${esc(P.name || 'You')}</span>
      <div class="big3"><div><span class="lab">Sun</span><b>${esc(c.sun)}</b></div><div><span class="lab">Moon</span><b>${esc(c.moon)}</b></div><div><span class="lab">Rising</span><b>${esc(c.rising || '—')}</b></div></div>
      ${missing}
      <div class="seg" role="tablist"><button data-ysub="who" class="${YSUB === 'who' ? 'on' : ''}">Who you are</button><button data-ysub="cycles" class="${YSUB === 'cycles' ? 'on' : ''}">Your seasons</button></div>
      ${body}
      <details class="details fullchart"><summary>Full chart${hd ? ' & Human Design' : ''}</summary><table class="planets">${rows}</table>
        ${hd ? `<p class="body" style="margin-top:16px"><b>${esc(hd.type)} · ${esc(hd.profile)}.</b> ${esc(C.TYPE[hd.type].strategy)}. ${esc(C.AUTH[hd.auth])}</p>` : ''}</details>
      <p class="fine">Western astrology, calculated from your exact birth moment. Whole-sign houses. For reflection, not prediction.</p></div>`;
    if ($('y-time')) $('y-time').onclick = () => { TAB = 'settings'; render(); setTimeout(() => $('s-birth') && $('s-birth').click(), 0); };
  }
  function zonedToUTC(date, time, tz){
    const [y, m, d] = date.split('-').map(Number), [h, mi] = (time || '12:00').split(':').map(Number); let g = Date.UTC(y, m - 1, d, h, mi);
    for (let i = 0; i < 3; i++) { const p = new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'}).formatToParts(new Date(g)).reduce((a, x) => (a[x.type] = x.value, a), {});
      g += Date.UTC(y, m - 1, d, h, mi) - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute); }
    return new Date(g);
  }

  /* ---------- Ask ---------- */
  const QS = {
    Self: ['What am I avoiding right now?', 'Where am I being too hard on myself?', 'What do I need more of this week?', 'How do I rest without guilt?', 'What is my next brave step?', 'What pattern keeps repeating for me?'],
    Love: ['What am I really looking for?', 'How do I show love best?', 'Should I say how I feel?', 'Why do I keep choosing the same type?', 'How do I set a kind boundary?', 'What does my partner need from me?'],
    Work: ['Am I using my real strengths?', 'Is now a good time to ask for more?', 'How do I finish what I started?', 'What kind of work fits my design?', 'Should I start something new?', 'How do I stop overworking?'],
    Social: ['Who should I reach out to?', 'Am I saying yes too often?', 'How do I make new friends here?', 'How do I handle a tense conversation?', 'Where do I belong?', 'Should I host something?'],
  };
  async function askView(){
    $('app').innerHTML = `<div class="wrap" style="padding-top:22px"><span class="lab">Ask the stars · 5 questions a day</span>
      <div class="cats">${Object.keys(QS).map(k => `<button data-cat="${k}" class="${k === CAT ? 'on' : ''}">${k}</button>`).join('')}</div>
      <ul class="qs">${QS[CAT].map(q => `<li><button data-q="${esc(q)}">${esc(q)}</button></li>`).join('')}</ul>
      <div class="askbar"><input type="text" id="ask-in" maxlength="300" placeholder="Ask anything…"><button class="btn" id="ask-go">Ask</button></div>
      <div id="answers"></div></div>`;
    $('ask-go').onclick = () => ask($('ask-in').value);
    $('ask-in').onkeydown = e => { if (e.key === 'Enter') ask($('ask-in').value); };
    try { const s = await db.collection('astro_users/' + USER.uid + '/asked').orderBy('at', 'desc').limit(10).get();
      $('answers').innerHTML = s.docs.map(d => ansHTML(d.data().q, d.data().a, d.data().t)).join(''); } catch(e) {}
  }
  const ansHTML = (q, a, t) => `<div class="answer"><span class="q">${esc(q)}</span><p>${esc(a)}</p>${t ? `<p class="muted" style="font-size:15px"><b>Try:</b> ${esc(t)}</p>` : ''}</div>`;
  async function ask(q){
    q = (q || '').trim(); if (q.length < 3) return toast('Type a question first.');
    $('ask-go').disabled = true; $('answers').insertAdjacentHTML('afterbegin', `<div class="answer" id="pending"><span class="q">${esc(q)}</span><div class="skel"></div><div class="skel" style="width:70%"></div></div>`);
    try { const r = (await fns.httpsCallable('astroAsk')({question: q})).data; $('pending').outerHTML = ansHTML(q, r.answer, r.try); $('ask-in').value = ''; toast(`${r.left} question${r.left === 1 ? '' : 's'} left today`); }
    catch(e) { $('pending').remove(); toast(e.message || 'Couldn’t ask right now.'); }
    $('ask-go').disabled = false;
  }

  /* ---------- Settings ---------- */
  function settingsView(){
    const sel = (P.faiths || []).slice();
    $('app').innerHTML = `<div class="wrap" style="padding-top:26px" id="settings"><span class="lab">Settings</span><h1 style="font-size:34px;font-weight:400">${esc(P.name || 'You')}</h1><p class="muted">${esc(USER.email || '')}</p>
      <section class="card"><span class="lab">Email</span>
        <label class="switch"><span><b>Daily reading by email</b><br><span class="muted" style="font-size:14px">Each morning around 6:30.</span></span><input type="checkbox" id="s-daily" ${P.dailyEmail ? 'checked' : ''}></label>
        <label class="switch"><span><b>Our Local Life newsletter</b></span><input type="checkbox" id="s-news" ${P.newsletter ? 'checked' : ''}></label></section>
      <section class="card"><span class="lab">Your faith inspiration · tap one or several</span><div class="chips" id="faiths">${faithChips(sel)}</div></section>
      <section class="card"><span class="lab">Birth details</span><p>${esc(P.birth.date)}${P.birth.time ? ' · ' + esc(P.birth.time) : ''}${P.birth.placeName ? ' · ' + esc(P.birth.placeName) : ''}</p><button class="btn ghost" id="s-birth">Edit birth details</button></section>
      <section class="card"><label class="f" for="s-name" style="margin-top:0">First name</label><input type="text" id="s-name" maxlength="40" value="${esc(P.name || '')}"><span class="lab" style="margin-top:18px">Write my readings for a</span><div class="chips">${voiceChips(P.voice)}</div></section>
      <button class="btn full" id="s-save">Save changes</button>
      <section class="card" style="margin-top:26px"><button class="btn ghost" id="s-out">Sign out</button> <button class="link" id="s-del" style="margin-left:12px">Delete my account</button></section>
      <p class="fine">Our Local Life keeps your birth details and readings private to your account. <a href="/privacy.html">Privacy</a></p></div>`;
    wireFaiths(sel); wireVoice();
    $('s-save').onclick = async () => { const d = {dailyEmail: $('s-daily').checked, newsletter: $('s-news').checked, faiths: sel, name: $('s-name').value.trim().slice(0, 40), voice: readVoice(), updatedAt: Date.now(), tz: TZ};
      try { await db.doc('astro_users/' + USER.uid).set(d, {merge: true}); Object.assign(P, d); READ = {}; toast('Saved'); } catch(e) { toast('Couldn’t save. Try again.'); } };
    $('s-birth').onclick = () => { sheet(`<h2>Birth details</h2>${birthFields(P.birth)}<button class="btn full" id="sb-save" style="margin-top:18px">Save</button>`); wireCity(P.birth);
      $('sb-save').onclick = async () => { const nb = await readBirth(); if (!nb) return; try { await db.doc('astro_users/' + USER.uid).set({birth: nb.birth, chart: nb.chart, updatedAt: Date.now()}, {merge: true}); Object.assign(P, nb); READ = {}; closeSheet(); toast(`${nb.chart.sun} Sun · ${nb.chart.moon} Moon${nb.chart.rising ? ' · ' + nb.chart.rising + ' rising' : ''}`); render(); } catch(e) { toast('Couldn’t save.'); } }; };
    $('s-out').onclick = () => auth.signOut();
    $('s-del').onclick = () => { sheet(`<h2>Delete your account?</h2><p class="muted">This removes your chart, readings and email settings. It can’t be undone.</p><button class="btn full" id="del-yes" style="margin-top:14px">Delete everything</button>`);
      $('del-yes').onclick = async () => { try { await db.doc('astro_users/' + USER.uid).delete(); await USER.delete(); closeSheet(); toast('Your account was deleted.'); } catch(e) { toast(e.code === 'auth/requires-recent-login' ? 'Please sign out, sign back in, then try again.' : 'Couldn’t delete right now.'); } }; };
  }

  /* ---------- sheet + events ---------- */
  function sheet(html){ $('sheet-body').innerHTML = html; $('sheet').hidden = false; }
  function closeSheet(){ $('sheet').hidden = true; }
  $('sheet-x').onclick = closeSheet;
  $('sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  $('bar-acct').onclick = () => { if (!USER) return authSheet('in'); if (P && P.birth) { TAB = 'settings'; render(); } };
  document.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-signup')) return authSheet('up');
    if (t.hasAttribute('data-signin')) return authSheet('in');
    if (t.dataset.tab) { TAB = t.dataset.tab; return render(); }
    if (t.dataset.day) { DAY = t.dataset.day; return todayView(); }
    if (t.dataset.cat) { CAT = t.dataset.cat; return askView(); }
    if (t.dataset.q) { $('ask-in').value = t.dataset.q; return ask(t.dataset.q); }
    if (t.dataset.ysub) { YSUB = t.dataset.ysub; return chartView(); }
    if (t.dataset.vote) { const id = t.dataset.vote, v = +t.dataset.v, cur = (P.traitVotes || {})[id], nv = cur === v ? 0 : v;
      P.traitVotes = Object.assign({}, P.traitVotes, {[id]: nv}); document.querySelectorAll(`[data-vote="${id}"]`).forEach(x => x.setAttribute('aria-pressed', nv !== 0 && +x.dataset.v === nv));
      db.doc('astro_users/' + USER.uid).set({traitVotes: P.traitVotes, updatedAt: Date.now()}, {merge: true}).catch(() => toast('Couldn’t save that.')); return; }
    if (t.dataset.useful) { document.querySelectorAll('[data-useful]').forEach(b => b.setAttribute('aria-pressed', b === t)); db.collection('astro_feedback').add({uid: USER.uid, date: DAY, useful: t.dataset.useful === '1', at: Date.now()}).catch(() => {}); toast('Thank you'); }
  });

  auth.getRedirectResult().catch(e => toast(msg(e)));
  auth.onAuthStateChanged(async u => {
    USER = u; P = null; READ = {};
    if (u) { try { const s = await db.doc('astro_users/' + u.uid).get(); P = s.exists ? s.data() : null; } catch(e) { console.warn(e); } }
    if (location.hash === '#settings' && P && P.birth) TAB = 'settings';
    render();
  });
  publicView();
})();
