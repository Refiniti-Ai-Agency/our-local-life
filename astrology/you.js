/* Our Local Life · Astrology Corner — "You" tab: traits to confirm + long life cycles (transits). Western tropical, whole-sign. */
window.YOU = (() => {
  const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const norm = x => ((x % 360) + 360) % 360, R = Math.PI / 180;
  const sep = (a, b) => { const d = Math.abs(norm(a - b)); return d > 180 ? 360 - d : d; };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  const SIGN = {
    Aries:['Bold & Direct','you move first and figure it out on the way','patience is the muscle you are still building'],
    Taurus:['Steady & Loyal','you build things that last and you do not rattle easily','change can feel like a threat even when it is good for you'],
    Gemini:['Curious & Quick','you connect ideas and people faster than most','your mind can outrun your follow-through'],
    Cancer:['Protective & Tender','you make people feel at home','you can hold on to hurt longer than you let on'],
    Leo:['Warm & Expressive','you light up a room and lift the people in it','you need to feel seen, and it stings when you are not'],
    Virgo:['Thoughtful & Precise','you notice what others miss and quietly fix it','your inner critic is louder than anyone else’s'],
    Libra:['Gracious & Fair','you bring people together and see every side','keeping the peace can cost you your own opinion'],
    Scorpio:['Deep & Intense','you go all the way in and can handle the real stuff','trust takes you a long time, and you remember everything'],
    Sagittarius:['Free & Honest','you chase meaning, adventure and the truth','routine and being boxed in make you restless'],
    Capricorn:['Grounded & Driven','you play the long game and earn your place','you can measure your worth by what you get done'],
    Aquarius:['Original & Independent','you think differently and care about the bigger picture','you can go distant when feelings get close'],
    Pisces:['Intuitive & Compassionate','you feel what others feel and imagine what could be','your boundaries blur and you soak up other people’s moods'],
  };
  const CORE = {Aries:'bold and direct',Taurus:'steady and loyal',Gemini:'curious and quick',Cancer:'protective and tender',Leo:'warm and generous',Virgo:'thoughtful and precise',Libra:'gracious and fair',Scorpio:'deep and all-in',Sagittarius:'free and honest',Capricorn:'patient and serious',Aquarius:'original and independent',Pisces:'intuitive and gentle'};
  const TITLE = {
    Moon:{Aries:'Quick to Feel',Taurus:'Needs Calm',Gemini:'Talks It Out',Cancer:'Home Is Everything',Leo:'Needs to Be Seen',Virgo:'Fixes Things to Feel Okay',Libra:'Needs Harmony',Scorpio:'Feels Everything Deeply',Sagittarius:'Needs the Open Road',Capricorn:'Keeps It Together',Aquarius:'Needs Space',Pisces:'Soaks It All In'},
    Rising:{Aries:'Comes In Hot',Taurus:'Calm Presence',Gemini:'Easy to Talk To',Cancer:'Instantly Warm',Leo:'Owns the Room',Virgo:'Put Together',Libra:'Effortless Charm',Scorpio:'Magnetic Mystery',Sagittarius:'Big Energy',Capricorn:'Quiet Authority',Aquarius:'One of a Kind',Pisces:'Soft Glow'},
    Mercury:{Aries:'Says It Straight',Taurus:'Slow, Sure Thinker',Gemini:'Quick Wit',Cancer:'Thinks With Feeling',Leo:'Born Storyteller',Virgo:'Detail Mind',Libra:'Sees Both Sides',Scorpio:'Reads Between the Lines',Sagittarius:'Big-Picture Thinker',Capricorn:'Strategic Mind',Aquarius:'Thinks Ahead',Pisces:'Dreamy Thinker'},
    Venus:{Aries:'Loves the Chase',Taurus:'Loyal & Sensual',Gemini:'Flirty & Curious',Cancer:'Loves to Nurture',Leo:'Loves Out Loud',Virgo:'Love Is in the Details',Libra:'Romantic at Heart',Scorpio:'All-In Love',Sagittarius:'Adventurous Heart',Capricorn:'Love That Lasts',Aquarius:'Friends First',Pisces:'Soulmate Seeker'},
    Mars:{Aries:'Fearless Starter',Taurus:'Unstoppable Once Moving',Gemini:'Many Irons in the Fire',Cancer:'Fights for Family',Leo:'Leads From the Front',Virgo:'Methodical Doer',Libra:'Wins People Over',Scorpio:'Relentless Focus',Sagittarius:'Restless Pursuer',Capricorn:'Built to Climb',Aquarius:'Rebel With a Plan',Pisces:'Goes With the Flow'},
  };
  const PLACE = {
    Sun:{lab:'who you are', body:s => `${cap(SIGN[s][1])}. ${cap(SIGN[s][2])}.`},
    Moon:{lab:'what you need', body:s => `Underneath it all you are ${CORE[s]}. You feel most like yourself when you can be that without explaining it.`},
    Rising:{lab:'first impression', body:s => `People meet you as ${CORE[s]}. That first read opens doors for you, even before you speak.`},
    Mercury:{lab:'how you think', body:s => `Your mind is ${CORE[s]}. It shows in how you talk, decide and argue.`},
    Venus:{lab:'how you love', body:s => `In love and friendship you are ${CORE[s]}, and you are drawn to people who can match it.`},
    Mars:{lab:'how you go after it', body:s => `When you want something, your drive is ${CORE[s]}.`},
  };
  const AREA = {Sun:'your sense of self', Moon:'your feelings', Mercury:'how you think and speak', Venus:'love and what you value', Mars:'your drive'};
  const ASPECT_LIB = {
    Jupiter:{fusion:['Lucky & Generous','Jupiter widens {a}. Hope comes easily and people feel it.'], flow:['Lucky & Generous','Jupiter supports {a}. Things tend to work out, and you share the wealth.'], tension:['Big Appetite','Jupiter pushes {a} toward more. Generous and hopeful, sometimes past enough.']},
    Saturn:{fusion:['Serious & Earned','Saturn sits on {a}. You grew up early, and it gets easier with age.'], flow:['Steady & Reliable','Saturn steadies {a}. You do the work, and people trust you for it.'], tension:['Hard on Yourself','Saturn presses on {a}. You can feel like you are never quite enough. That pressure is also what built your discipline.']},
    Uranus:{fusion:['Electric & Original','Uranus charges {a}. You do it your own way, often ahead of everyone.'], flow:['Free Spirited','Uranus freshens {a}. You adapt fast and like a little surprise.'], tension:['Restless & Unpredictable','Uranus jolts {a}. You crave freedom, and too much routine makes you bolt.']},
    Neptune:{fusion:['Dreamy & Intuitive','Neptune softens {a}. You sense things before they are said.'], flow:['Imaginative','Neptune inspires {a}. Art, music and faith speak to you.'], tension:['The Idealist','Neptune blurs {a}. You see people as who they could be, not always who they are.']},
    Pluto:{fusion:['Intense & Magnetic','Pluto deepens {a}. People feel your intensity even when you are quiet.'], flow:['Quiet Power','Pluto gives {a} staying power. You can rebuild from anything.'], tension:['All or Nothing','Pluto intensifies {a}. You go deep, and letting go is your hardest lesson.']},
  };
  const NAT = [['conjunction',0,'fusion',8],['opposition',180,'tension',7],['square',90,'tension',7],['trine',120,'flow',6],['sextile',60,'flow',4]];
  const OUTER = ['Jupiter','Saturn','Uranus','Neptune','Pluto'];

  function lons(A, t){
    const L = {Sun: A.SunPosition(t).elon, Moon: A.EclipticGeoMoon(t).lon};
    ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'].forEach(x => L[x] = A.Ecliptic(A.GeoVector(A.Body[x], t, true)).elon);
    return L;
  }
  function angles(A, t, lat, lon){
    const e = 23.4393 * R, ramc = norm(A.SiderealTime(t) * 15 + lon) * R, f = lat * R;
    const asc = norm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(e) + Math.tan(f) * Math.sin(e))) / R);
    const mc = norm(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(e)) / R);
    return {Asc: asc, MC: mc};
  }
  const sign = l => SIGNS[Math.floor(norm(l) / 30)];

  /* ---------- traits ---------- */
  function traits(A, birthUTC, b){
    const L = lons(A, birthUTC), timed = !!(b.time && b.lat != null), out = [];
    const add = (id, label, title, body) => out.push({id, label, title, body});
    add('sun', `Sun in ${sign(L.Sun)} · ${PLACE.Sun.lab}`, SIGN[sign(L.Sun)][0], PLACE.Sun.body(sign(L.Sun)));
    add('moon', `Moon in ${sign(L.Moon)}${timed ? '' : ' (approximate)'} · ${PLACE.Moon.lab}`, TITLE.Moon[sign(L.Moon)], PLACE.Moon.body(sign(L.Moon)));
    if (timed) { const asc = angles(A, birthUTC, b.lat, b.lon).Asc; add('rising', `${sign(asc)} rising · ${PLACE.Rising.lab}`, TITLE.Rising[sign(asc)], PLACE.Rising.body(sign(asc))); }
    ['Mercury','Venus','Mars'].forEach(p => add(p.toLowerCase(), `${p} in ${sign(L[p])} · ${PLACE[p].lab}`, TITLE[p][sign(L[p])], PLACE[p].body(sign(L[p]))));
    const asp = [];
    OUTER.forEach(o => ['Sun','Moon','Mercury','Venus','Mars'].forEach(p => {
      if (p === 'Moon' && !timed) return;
      const d = sep(L[o], L[p]);
      for (const [name, deg, nature, orb] of NAT) { const off = Math.abs(d - deg); if (off <= orb) { asp.push({o, p, name, nature, off}); break; } }
    }));
    const used = new Set(out.map(x => x.title));
    asp.sort((x, y) => x.off - y.off).filter(x => { const t = ASPECT_LIB[x.o][x.nature][0]; if (used.has(t)) return false; used.add(t); return true; }).slice(0, 4).forEach(x => { const [t, body] = ASPECT_LIB[x.o][x.nature];
      add(`${x.o}-${x.name}-${x.p}`.toLowerCase(), `${x.o} ${x.name} ${x.p}`, t, body.replace('{a}', AREA[x.p])); });
    return out;
  }

  /* ---------- life cycles (transits) ---------- */
  const TAREA = {Sun:'who you are and where you are headed', Moon:'home, family and how you feel', Mercury:'how you think, talk and decide', Venus:'love, money and what you value', Mars:'your energy and drive', Asc:'how you show up and take care of your body', MC:'your career and direction', Saturn:'the structure of your life'};
  const TLIB = {
    Jupiter:{fusion:['Doors Opening','Jupiter is expanding {a}. Say yes to what grows you.'], flow:['Easy Wins','Jupiter is backing {a}. Things move with less effort, so use it.'], tension:['Growing Pains','Jupiter is stretching {a}. Watch for too much, too fast.']},
    Saturn:{fusion:['Building Season','Saturn is asking you to rebuild {a} on solid ground. Slow, real progress.'], flow:['Steady Progress','Saturn rewards patient work on {a}. What you build now lasts.'], tension:['Testing Time','Saturn is testing {a}. What is weak shows up so you can fix it.']},
    Uranus:{fusion:['Wake-Up Call','Uranus is shaking up {a}. Expect the unexpected, and more room to be you.'], flow:['Fresh Air','Uranus brings welcome change to {a}. Try the new thing.'], tension:['Sudden Shifts','Uranus is breaking old patterns in {a}. Stay flexible.']},
    Neptune:{fusion:['Dissolving Edges','Neptune is softening {a}. Trust your gut, and double-check the facts.'], flow:['Quiet Inspiration','Neptune brings imagination and compassion to {a}.'], tension:['Fog & Faith','Neptune blurs {a}. Not everything is clear yet, and that is okay.']},
    Pluto:{fusion:['Deep Rebirth','Pluto is transforming {a} from the roots. Something ends so something truer can begin.'], flow:['Quiet Power','Pluto gives you depth and staying power in {a}.'], tension:['Deep Transformation','Pluto is pushing real change in {a}. Let go of what you have outgrown.']},
  };
  const TASP = [['conjunction',0,'fusion'],['opposition',180,'tension'],['square',90,'tension'],['trine',120,'flow']];
  function cycles(A, birthUTC, b, today = new Date()){
    const timed = !!(b.time && b.lat != null), N = lons(A, birthUTC);
    const pts = {Sun: N.Sun, Mercury: N.Mercury, Venus: N.Venus, Mars: N.Mars};
    if (timed) Object.assign(pts, {Moon: N.Moon}, angles(A, birthUTC, b.lat, b.lon));
    const DAY = 864e5, step = 3, start = today.getTime() - 3 * 365 * DAY, end = today.getTime() + 2 * 365 * DAY;
    const samples = []; for (let t = start; t <= end; t += step * DAY) { const d = new Date(t), L = {}; OUTER.forEach(o => L[o] = A.Ecliptic(A.GeoVector(A.Body[o], d, true)).elon); samples.push([t, L]); }
    const found = [];
    OUTER.forEach(o => {
      const orb = (o === 'Neptune' || o === 'Pluto') ? 1.5 : 2;
      const targets = Object.assign({}, pts, o === 'Saturn' ? {Saturn: N.Saturn} : {});
      Object.entries(targets).forEach(([p, nl]) => TASP.forEach(([name, deg, nature]) => {
        if (o === 'Saturn' && p === 'Saturn' && nature === 'flow') return;
        let run = null; const runs = [];
        samples.forEach(([t, L]) => { const off = Math.abs(sep(L[o], nl) - deg);
          if (off <= orb) { if (run && t - run.e <= 90 * DAY) { run.e = t; if (off < run.min) { run.min = off; run.peak = t; } } else { run = {s: t, e: t, min: off, peak: t}; runs.push(run); } } });
        runs.forEach(r => { if (r.e < today.getTime() || r.s > today.getTime() + 548 * DAY) return;
          let [title, body] = TLIB[o][nature];
          if (o === 'Saturn' && p === 'Saturn') { title = name === 'conjunction' ? 'Saturn Return' : 'Life Checkpoint'; body = name === 'conjunction' ? 'Saturn is back where it was when you were born, a once-every-29-years reset of {a}. Grow up the parts of life that are ready.' : 'A checkpoint in your 29-year Saturn cycle. Take stock of {a} and adjust.'; }
          found.push({o, p, name, nature, title, tmpl: body, start: r.s, end: r.e, peak: r.peak}); });
      }));
    });
    /* one card per planet + kind of season: overlapping windows (e.g. Saturn on your Sun, Mercury and rising) merge into one */
    const PN = {Sun:'Sun', Moon:'Moon', Mercury:'Mercury', Venus:'Venus', Mars:'Mars', Asc:'rising', MC:'midheaven', Saturn:'Saturn'};
    const joinList = a => a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    found.sort((a, b) => a.start - b.start);
    const groups = [];
    found.forEach(x => { const g = groups.find(g => g.o === x.o && g.title === x.title && x.start <= g.end + 30 * DAY);
      if (g) { g.items.push(x); g.end = Math.max(g.end, x.end); } else groups.push({o: x.o, title: x.title, tmpl: x.tmpl, start: x.start, end: x.end, items: [x]}); });
    const T = today.getTime();
    groups.forEach(g => { const ps = [...new Set(g.items.map(i => i.p))];
      g.label = g.items.length === 1 ? `${g.o} ${g.items[0].name} your ${PN[g.items[0].p]}` : `${g.o} · your ${joinList(ps.map(p => PN[p]))}`;
      const SHORT = {Sun:'your identity', Moon:'home and feelings', Mercury:'your thinking', Venus:'love and money', Mars:'your drive', Asc:'your health and image', MC:'your career', Saturn:'your life structure'};
      g.body = g.tmpl.replace('{a}', ps.length === 1 ? TAREA[ps[0]] : joinList(ps.map(p => SHORT[p])));
      const fut = g.items.map(i => i.peak).filter(t => t > T).sort((a, b) => a - b);
      g.peak = new Date(fut[0] || g.items[0].peak); g.start = new Date(g.start); g.end = new Date(g.end); g.now = g.start.getTime() <= T; g.count = ps.length; });
    const rank = {Pluto: 0, Neptune: 1, Uranus: 2, Saturn: 3, Jupiter: 4};
    const now = groups.filter(x => x.now).sort((a, b) => rank[a.o] - rank[b.o] || a.end - b.end).slice(0, 4);
    const next = groups.filter(x => !x.now).sort((a, b) => a.start - b.start).slice(0, 4);
    return {now, next, timed};
  }
  return {traits, cycles};
})();
