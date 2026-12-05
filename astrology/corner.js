/* Astrology Corner: today's sky, all 12 signs, and a personal chart.
   Needs astronomy.min.js, chart.js (window.CHART) and sky-data.js (window.SKY_DATA). */
(() => {
  const A = window.Astronomy, C = window.CHART, D = window.SKY_DATA;
  const KEY = 'oll_astro_chart_v1';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const norm = x => ((x % 360) + 360) % 360;
  const GLYPH = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'].map(g => g + '︎');
  const DATES = ['Mar 21 – Apr 19','Apr 20 – May 20','May 21 – Jun 20','Jun 21 – Jul 22','Jul 23 – Aug 22','Aug 23 – Sep 22','Sep 23 – Oct 22','Oct 23 – Nov 21','Nov 22 – Dec 21','Dec 22 – Jan 19','Jan 20 – Feb 18','Feb 19 – Mar 20'];
  const ord = n => n + (['th','st','nd','rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
  const fmtDay = d => d.toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'});
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch(e) { return null; } };
  const store = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch(e) {} };

  /* ---------- today's sky ---------- */
  const now = new Date();
  const moonLon = norm(A.EclipticGeoMoon(now).lon), sunLon = norm(A.SunPosition(now).elon);
  const moonIdx = Math.floor(moonLon / 30), sunIdx = Math.floor(sunLon / 30);
  const ang = A.MoonPhase(now), phaseIdx = Math.floor(((ang + 22.5) % 360) / 45);
  const frac = A.Illumination('Moon', now).phase_fraction;
  const nextNew = A.SearchMoonPhase(0, now, 40), nextFull = A.SearchMoonPhase(180, now, 40);
  const [gate, gline] = C.hdGate(sunLon);
  const MOON = C.SIGNS[moonIdx], SUN = C.SIGNS[sunIdx], PH = D.phase[phaseIdx], MS = D.moonSign[MOON];

  function moonSVG(f, waxing){
    const r = 46, k = Math.abs(1 - 2 * f) * r, lit = '#f3ede4', dark = '#2a2724';
    const right = waxing; // waxing: lit on the right (northern hemisphere view)
    const s1 = right ? 1 : 0; // outer semicircle sweep
    const bulge = f < 0.5 ? (right ? 0 : 1) : (right ? 1 : 0);
    const path = `M 0 ${-r} A ${r} ${r} 0 0 ${s1} 0 ${r} A ${k.toFixed(2)} ${r} 0 0 ${bulge} 0 ${-r} Z`;
    return `<svg viewBox="-50 -50 100 100" width="92" height="92" aria-hidden="true"><circle r="${r}" fill="${dark}"/><path d="${path}" fill="${lit}"/><circle r="${r}" fill="none" stroke="rgba(255,255,255,.25)"/></svg>`;
  }

  $('sky').innerHTML = `
    <div class="sky-moon">${moonSVG(frac, ang < 180)}</div>
    <div class="sky-main">
      <p class="eyebrow">${now.toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric'})}</p>
      <h2>Moon in ${MOON} <span class="g">${GLYPH[moonIdx]}</span></h2>
      <p class="sub">${PH.name} · ${Math.round(frac * 100)}% lit · Sun in ${SUN}</p>
      <p><strong>Energy:</strong> ${esc(MS.energy)}.</p>
      <p><strong>Focus:</strong> ${esc(MS.focus)}</p>
      <p class="muted">${esc(PH.note)}</p>
    </div>
    <div class="sky-side">
      <div><span class="eyebrow">Next new moon</span><b>${fmtDay(nextNew.date)}</b></div>
      <div><span class="eyebrow">Next full moon</span><b>${fmtDay(nextFull.date)}</b></div>
      <div><span class="eyebrow">Human Design gate</span><b>Gate ${gate} · ${esc(C.GATE[gate])}</b><small>Line ${gline}, the theme everyone feels today</small></div>
    </div>`;

  /* ---------- all 12 signs ---------- */
  function signRead(i){
    const h = (moonIdx - i + 12) % 12, hs = (sunIdx - i + 12) % 12;
    return {h, hs, text: D.houseFocus[h]};
  }
  $('signs').innerHTML = C.SIGNS.map((s, i) => { const r = signRead(i);
    return `<article class="sign" id="sign-${s.toLowerCase()}"><div class="sign-h"><span class="g">${GLYPH[i]}</span><div><h3>${s}</h3><small>${DATES[i]}</small></div></div>
      <p class="tag">Moon in your ${ord(r.h + 1)} house · ${esc(C.HOUSE[r.h])}</p><p>${esc(r.text)}</p></article>`; }).join('');

  /* ---------- your chart ---------- */
  let picked = null;
  function renderMine(){
    const b = load();
    if (!b || !b.sun) { $('mine').innerHTML = ''; $('form-wrap').hidden = false; $('form-title').textContent = 'Find your chart'; return; }
    $('form-wrap').hidden = true;
    const base = C.SIGNS.indexOf(b.rising || b.sun), h = (moonIdx - base + 12) % 12, hd = b.hd;
    const T = hd && C.TYPE[hd.type];
    $('mine').innerHTML = `
      <div class="mine-head"><div><p class="eyebrow">Your chart${b.placeName ? ' · born in ' + esc(b.placeName) : ''}</p>
        <h2>${esc(b.sun)} Sun · ${esc(b.moon)} Moon${b.rising ? ' · ' + esc(b.rising) + ' rising' : ''}</h2></div>
        <button class="link" id="edit">Edit</button></div>
      <div class="mine-grid">
        <div class="card dark"><p class="eyebrow">Today, for you</p>
          <p class="big">The Moon is in your ${ord(h + 1)} house${b.rising ? '' : ' (counted from your Sun)'}.</p>
          <p>${esc(C.HOUSE[h][0].toUpperCase() + C.HOUSE[h].slice(1))}. ${esc(D.houseFocus[h])}</p>
          ${MOON === b.moon ? '<p>The Moon is back in your own Moon sign today, so feelings run close to the surface. Go gently.</p>' : ''}
          ${MOON === b.sun ? '<p>The Moon is passing over your Sun sign. A good day to be seen.</p>' : ''}
          ${hd && (hd.gates || []).includes(gate) ? `<p>Today's Gate ${gate} is one of your own gates, so its theme may feel personal.</p>` : ''}
        </div>
        <div class="card"><p class="eyebrow">Your big three</p>
          <p><strong>Sun in ${esc(b.sun)}:</strong> ${esc(C.SIGN_CORE[b.sun])}. Your core self.</p>
          <p><strong>Moon in ${esc(b.moon)}${b.moonApprox ? ' (approximate)' : ''}:</strong> ${esc(C.SIGN_CORE[b.moon])}. How you feel and what comforts you.</p>
          ${b.rising ? `<p><strong>${esc(b.rising)} rising:</strong> ${esc(C.SIGN_CORE[b.rising])}. How you meet the world.</p>` : '<p class="muted">Add your birth time and city to find your rising sign.</p>'}
        </div>
        ${hd ? `<div class="card"><p class="eyebrow">Your Human Design</p>
          <p><strong>${esc(hd.type)}</strong> · ${esc(hd.auth)} authority · ${esc(hd.profile)} profile</p>
          <p><strong>Strategy:</strong> ${esc(T.strategy)}. ${esc(T.note)}</p>
          <p><strong>Decide by:</strong> ${esc(C.AUTH[hd.auth])}</p>
          <p class="muted">Signature: ${esc(T.sig)}. Not-self signal: ${esc(T.notSelf)}.</p></div>`
        : '<div class="card"><p class="eyebrow">Your Human Design</p><p class="muted">Add your birth time to see your type, strategy and authority.</p></div>'}
      </div>`;
    $('edit').onclick = () => { fillForm(b); $('form-wrap').hidden = false; $('form-title').textContent = 'Edit your birth details'; $('b-date').focus(); };
    const el = document.getElementById('sign-' + (b.rising || b.sun).toLowerCase()); if (el) el.classList.add('yours');
  }
  function fillForm(b){ $('b-date').value = b.date || ''; $('b-time').value = b.time || ''; $('b-city').value = b.placeName || b.city || ''; picked = b.lat != null ? {lat:b.lat, lon:b.lon, tz:b.tz, placeName:b.placeName} : null; $('b-msg').textContent = b.placeName ? '📍 ' + b.placeName : ''; }

  /* city autocomplete */
  (() => { const inp = $('b-city'), list = $('b-list'), msg = $('b-msg'); let tmr = 0, seq = 0, items = [], hi = -1;
    const close = () => { list.hidden = true; inp.setAttribute('aria-expanded', 'false'); hi = -1; };
    const choose = it => { picked = it; inp.value = it.placeName; msg.textContent = '📍 ' + it.placeName; close(); };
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
  })();

  $('chart-form').addEventListener('submit', async e => {
    e.preventDefault();
    const date = $('b-date').value, time = $('b-time').value, city = $('b-city').value.trim(), msg = $('b-msg');
    if (!date) { msg.textContent = 'Add your birth date to start.'; $('b-date').focus(); return; }
    const nb = {date, time, city};
    try {
      msg.textContent = 'Reading your sky…';
      if (city) { if (picked) Object.assign(nb, picked);
        else { const g = await C.geocode(city); if (!g) { msg.textContent = 'Couldn’t find that city. Pick one from the list as you type.'; return; } Object.assign(nb, g); } }
      Object.assign(nb, C.compute(A, nb)); store(nb); renderMine();
      $('mine').scrollIntoView({behavior:'smooth', block:'start'});
    } catch(err) { msg.textContent = 'Something went wrong. Check your connection and try again.'; }
  });
  $('forget').addEventListener('click', () => { store(null); fillForm({}); renderMine(); });
  renderMine();
})();
