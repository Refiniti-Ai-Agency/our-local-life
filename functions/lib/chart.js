const window = {};
/* Birth chart + Human Design engine (same method as Earneroo). Needs window.Astronomy. */
window.CHART = (() => {
  const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const SIGN_CORE = {
    Aries:'bold, direct, ready to start', Taurus:'steady, sensual, loyal to what lasts', Gemini:'curious, quick, made for connection',
    Cancer:'protective, tender, rooted in home', Leo:'warm, expressive, big-hearted', Virgo:'thoughtful, helpful, devoted to doing it well',
    Libra:'gracious, fair, drawn to beauty and balance', Scorpio:'deep, loyal, unafraid of the real', Sagittarius:'free, honest, always looking for meaning',
    Capricorn:'grounded, patient, built for the long climb', Aquarius:'original, independent, thinking about the whole', Pisces:'intuitive, compassionate, close to the unseen',
  };
  const HOUSE = ['you and how you show up','money, comfort and what you value','conversations, learning and your daily circle','home, family and your inner world',
    'joy, creativity and play','routines, health and the work in front of you','partnerships and one-on-one connection','intimacy, trust and letting go',
    'big ideas, faith and travel','career, direction and reputation','friends, community and future hopes','rest, reflection and what is hidden'];
  const HDG=[41,19,13,49,30,55,37,63,22,36,25,17,21,51,42,3,27,24,2,23,8,20,16,35,45,12,15,52,39,53,62,56,31,33,7,4,29,59,40,64,47,6,46,18,48,57,32,50,28,44,1,43,14,34,9,5,26,11,10,58,38,54,61,60];
  const HDCH=[[1,8],[2,14],[3,60],[4,63],[5,15],[6,59],[7,31],[9,52],[10,20],[10,34],[10,57],[11,56],[12,22],[13,33],[16,48],[17,62],[18,58],[19,49],[20,34],[20,57],[21,45],[23,43],[24,61],[25,51],[26,44],[27,50],[28,38],[29,46],[30,41],[32,54],[34,57],[35,36],[37,40],[39,55],[42,53],[47,64]];
  const HDC={Head:[64,61,63],Ajna:[47,24,4,17,43,11],Throat:[62,23,56,35,12,45,33,8,31,20,16],G:[1,13,25,46,2,15,10,7],Heart:[21,40,26,51],Sacral:[5,14,29,59,9,3,42,27,34],SP:[6,37,22,36,30,55,49],Spleen:[48,57,44,50,32,28,18],Root:[53,60,52,19,39,41,58,38,54]};
  const GATE = {1:'Self-Expression',2:'Direction',3:'Ordering',4:'Answers',5:'Rhythm',6:'Friction',7:'Leadership',8:'Contribution',9:'Focus',10:'Self-Love',
    11:'Ideas',12:'Caution',13:'Listening',14:'Power Skills',15:'Extremes',16:'Skills',17:'Opinions',18:'Correction',19:'Wanting',20:'The Now',
    21:'Control',22:'Openness',23:'Assimilation',24:'Rationalizing',25:'Spirit of Self',26:'The Trickster',27:'Caring',28:'The Game Player',29:'Perseverance',30:'Feelings',
    31:'Influence',32:'Continuity',33:'Privacy',34:'Power',35:'Change',36:'Crisis',37:'Friendship',38:'The Fighter',39:'Provocation',40:'Aloneness',
    41:'Contraction',42:'Growth',43:'Insight',44:'Alertness',45:'The Gatherer',46:'Love of the Body',47:'Realization',48:'Depth',49:'Principles',50:'Values',
    51:'Shock',52:'Stillness',53:'Beginnings',54:'Drive',55:'Spirit',56:'Stimulation',57:'Intuition',58:'Vitality',59:'Intimacy',60:'Acceptance',
    61:'Mystery',62:'Details',63:'Doubt',64:'Confusion'};
  const TYPE = {
    'Generator':{strategy:'Wait to respond', sig:'satisfaction', notSelf:'frustration', note:'Your energy is steady and renewable when you spend it on what lights you up. Let life bring you something to respond to, then follow your gut.'},
    'Manifesting Generator':{strategy:'Wait to respond, then inform', sig:'satisfaction', notSelf:'frustration and anger', note:'You are fast and multi-passionate. Skipping steps is part of your design. Respond first, then let people know what you are doing.'},
    'Projector':{strategy:'Wait for the invitation', sig:'success', notSelf:'bitterness', note:'You see people and systems clearly. Your guidance lands best when you are invited. Rest is part of your design, not a reward.'},
    'Manifestor':{strategy:'Inform before you act', sig:'peace', notSelf:'anger', note:'You are here to start things. Telling people what you are about to do clears the way and keeps your peace.'},
    'Reflector':{strategy:'Wait a lunar cycle for big decisions', sig:'surprise', notSelf:'disappointment', note:'You mirror your environment. Where you are and who you are with matters more than anything. Give big choices about 28 days.'},
  };
  const AUTH = {
    Emotional:'Wait for clarity. There is no truth in the moment; sleep on it and feel it over time.',
    Sacral:'Trust your gut response in the moment: an “uh-huh” or an “uh-uh.”',
    Splenic:'Listen to your first quiet instinct. It speaks once, softly, in the now.',
    Ego:'Ask what you truly want and what you are willing to commit to.',
    'Self-Projected':'Talk it out with someone you trust and listen to what you hear yourself say.',
    Mental:'Talk it through with trusted people, in places that feel right, then decide.',
    Lunar:'Give it a full Moon cycle and notice how it feels across the month.',
  };
  const LINE = {1:'Investigator',2:'Hermit',3:'Experimenter',4:'Networker',5:'Problem-Solver',6:'Role Model'};
  const PROFILE_NOTE = {1:'you feel safe when you understand the foundation',2:'you need alone time and are “called out” for your natural gifts',3:'you learn by trial and error, and nothing is a failure',4:'your people and friendships open your doors',5:'others project hopes onto you; you are here for practical solutions',6:'you grow into a wise example over time'};

  const norm = x => ((x % 360) + 360) % 360;
  const hdGate = l => { const x = norm(l - 302); return [HDG[Math.floor(x / 5.625)], Math.floor((x % 5.625) / 0.9375) + 1]; };
  function hdLons(A, d){ const t = A.MakeTime(d); const sun = A.SunPosition(t).elon; const node = norm(125.0445 - 0.0529538083 * t.tt);
    const r = {Sun:sun, Earth:norm(sun + 180), Moon:A.EclipticGeoMoon(t).lon, NN:node, SN:norm(node + 180)};
    for (const b of ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']) r[b] = A.Ecliptic(A.GeoVector(A.Body[b], t, true)).elon;
    return r; }
  function hdDesign(A, d){ const target = norm(A.SunPosition(A.MakeTime(d)).elon - 88); let t = new Date(d.getTime() - 88.5 * 864e5);
    for (let i = 0; i < 50; i++){ const diff = ((A.SunPosition(A.MakeTime(t)).elon - target + 540) % 360) - 180; if (Math.abs(diff) < 1e-6) break; t = new Date(t.getTime() - diff / 0.9856 * 864e5); }
    return t; }
  function hdChart(A, birthUTC){
    const P = hdLons(A, birthUTC), D = hdLons(A, hdDesign(A, birthUTC)); const gates = new Set();
    [P, D].forEach(o => Object.values(o).forEach(l => gates.add(hdGate(l)[0])));
    const cof = {}; Object.entries(HDC).forEach(([c, gs]) => gs.forEach(g => cof[g] = c)); const def = new Set(), adj = {};
    HDCH.filter(([a, b]) => gates.has(a) && gates.has(b)).forEach(([a, b]) => { const x = cof[a], y = cof[b]; def.add(x); def.add(y); (adj[x] = adj[x] || new Set()).add(y); (adj[y] = adj[y] || new Set()).add(x); });
    const conn = (x, y) => { const seen = new Set([x]), st = [x]; while (st.length){ const u = st.pop(); if (u === y) return true; (adj[u] || []).forEach(v => { if (!seen.has(v)){ seen.add(v); st.push(v); } }); } return false; };
    const m2t = ['Heart','SP','Root','Sacral'].some(m => def.has(m) && def.has('Throat') && conn(m, 'Throat'));
    const type = !def.size ? 'Reflector' : def.has('Sacral') ? (m2t ? 'Manifesting Generator' : 'Generator') : (m2t ? 'Manifestor' : 'Projector');
    const auth = def.has('SP') ? 'Emotional' : def.has('Sacral') ? 'Sacral' : def.has('Spleen') ? 'Splenic' : def.has('Heart') ? 'Ego' : def.has('G') ? 'Self-Projected' : type === 'Reflector' ? 'Lunar' : 'Mental';
    return {type, auth, profile: hdGate(P.Sun)[1] + '/' + hdGate(D.Sun)[1], gates:[...gates].sort((a,b)=>a-b), centers:[...def]};
  }
  function zonedToUTC(date, time, tz){
    const [y, m, d] = date.split('-').map(Number), [h, mi] = (time || '12:00').split(':').map(Number); let g = Date.UTC(y, m - 1, d, h, mi);
    for (let i = 0; i < 3; i++){ const p = new Intl.DateTimeFormat('en-US', {timeZone:tz, hourCycle:'h23', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'}).formatToParts(new Date(g)).reduce((a, x) => (a[x.type] = x.value, a), {});
      const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute); g += Date.UTC(y, m - 1, d, h, mi) - asUTC; }
    return new Date(g);
  }
  function rising(A, t, lat, lon){ const R = Math.PI / 180, th = norm(A.SiderealTime(t) * 15 + lon) * R, e = 23.4393 * R, f = lat * R;
    const a = norm(Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(f) * Math.sin(e))) / R); return Math.floor(a / 30); }
  const label = m => [m.name, m.admin1, m.country_code === 'US' ? '' : m.country].filter(Boolean).join(', ');
  /* city suggestions as you type */
  async function search(q){
    const parts = q.split(',').map(x => x.trim()).filter(Boolean); if (!parts[0] || parts[0].length < 2) return [];
    const hint = (parts[1] || '').toLowerCase();
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&name=' + encodeURIComponent(parts[0]));
    const j = await r.json(); let L = (j && j.results) || [];
    if (hint) L = L.filter(x => (x.admin1 || '').toLowerCase().startsWith(hint) || (x.admin1_code || '').toLowerCase() === hint || (x.country || '').toLowerCase().startsWith(hint) || (x.country_code || '').toLowerCase() === hint);
    const seen = new Set();
    return L.map(m => ({lat:m.latitude, lon:m.longitude, tz:m.timezone, placeName:label(m), sub:[m.admin1, m.country].filter(Boolean).join(', '), name:m.name}))
      .filter(x => !seen.has(x.placeName) && seen.add(x.placeName)).slice(0, 6);
  }
  async function geocode(raw){
    const parts = raw.split(',').map(x => x.trim()).filter(Boolean), city = parts[0], hint = (parts[1] || '').toLowerCase();
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&name=' + encodeURIComponent(city));
    const j = await r.json(); const L = (j && j.results) || []; if (!L.length) return null;
    const m = L.find(x => hint && ((x.admin1 || '').toLowerCase().startsWith(hint) || (x.admin1_code || '').toLowerCase() === hint || (x.country || '').toLowerCase() === hint || (x.country_code || '').toLowerCase() === hint)) || L[0];
    return {lat:m.latitude, lon:m.longitude, tz:m.timezone, placeName:[m.name, m.admin1, m.country_code === 'US' ? '' : m.country].filter(Boolean).join(', ')};
  }
  /* b = {date, time, lat, lon, tz} */
  function compute(A, b){
    const tz = b.tz || Intl.DateTimeFormat().resolvedOptions().timeZone; const t = zonedToUTC(b.date, b.time || '12:00', tz);
    const sun = SIGNS[Math.floor(norm(A.SunPosition(t).elon) / 30)];
    const moon = SIGNS[Math.floor(norm(A.EclipticGeoMoon(t).lon) / 30)];
    const rise = (b.time && b.lat != null) ? SIGNS[rising(A, t, b.lat, b.lon)] : '';
    const hd = b.time ? hdChart(A, t) : null;
    return {sun, moon, rising:rise, hd, moonApprox: !b.time};
  }
  return {SIGNS, SIGN_CORE, HOUSE, GATE, TYPE, AUTH, LINE, PROFILE_NOTE, hdGate, compute, geocode, search};
})();

module.exports = window.CHART;
