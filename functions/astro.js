// Our Local Life — Astrology Corner server.
// Daily AI readings from each person's chart, "Ask", HighLevel contact sync and the morning email.
// Keys live in Firestore at _private/keys (fields: anthropic, highlevel, highlevelLocation),
// which no app user can read. Without keys, readings fall back to the built-in library and emails wait.
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const A = require("./lib/astronomy.js");
const C = require("./lib/chart.js");
const D = require("./lib/sky-data.js");
const { FAITH_SRC, FAITHS, FAITH_LABEL } = require("./lib/faiths.js");

if (!admin.apps.length) admin.initializeApp();
const db = () => admin.firestore();
const REGION = "us-central1";
const MODEL = "claude-haiku-5-5";
const APP_URL = "https://ourlocallife.com/astrology";
const FROM = "Our Local Life <hello@ourlocal.life>";

let keyCache = null, keyAt = 0;
async function keys() {
  if (keyCache && Date.now() - keyAt < 5 * 60e3) return keyCache;
  const s = await db().doc("_private/keys").get();
  keyCache = s.exists ? s.data() : {}; keyAt = Date.now();
  return keyCache;
}

/* ---------- chart math ---------- */
const BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const norm = (x) => ((x % 360) + 360) % 360;
function lons(t) {
  const out = {};
  for (const b of BODIES) {
    if (b === "Sun") out[b] = norm(A.SunPosition(t).elon);
    else if (b === "Moon") out[b] = norm(A.EclipticGeoMoon(t).lon);
    else out[b] = norm(A.Ecliptic(A.GeoVector(A.Body[b], t, true)).elon);
  }
  return out;
}
const sign = (l) => C.SIGNS[Math.floor(norm(l) / 30)];
const deg = (l) => Math.floor(norm(l) % 30);
function zonedToUTC(date, time, tz) {
  const [y, m, d] = date.split("-").map(Number), [h, mi] = (time || "12:00").split(":").map(Number);
  let g = Date.UTC(y, m - 1, d, h, mi);
  for (let i = 0; i < 3; i++) {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(g)).reduce((a, x) => ((a[x.type] = x.value), a), {});
    g += Date.UTC(y, m - 1, d, h, mi) - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
  }
  return new Date(g);
}
const todayIn = (tz) => new Intl.DateTimeFormat("en-CA", { timeZone: tz || "America/Phoenix" }).format(new Date());
const ASPECTS = [["conjunct", 0], ["opposite", 180], ["square", 90], ["trine", 120], ["sextile", 60]];

function context(p, dateStr) {
  const b = p.birth || {};
  const tz = b.tz || p.tz || "America/Phoenix";
  const natalT = zonedToUTC(b.date, b.time || "12:00", tz);
  const natal = lons(natalT);
  const nowT = zonedToUTC(dateStr, "12:00", p.tz || tz);
  const sky = lons(nowT);
  const risingIdx = p.chart && p.chart.rising ? C.SIGNS.indexOf(p.chart.rising) : C.SIGNS.indexOf(sign(natal.Sun));
  const house = (l) => ((Math.floor(norm(l) / 30) - risingIdx + 12) % 12) + 1;
  const hits = [];
  for (const tb of ["Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"]) {
    for (const nb of BODIES) {
      const sep = Math.abs(((sky[tb] - natal[nb] + 540) % 360) - 180);
      for (const [name, a] of ASPECTS) {
        const orb = Math.abs(sep - a), max = tb === "Moon" ? 5 : 2.5;
        if (orb <= max) hits.push({ transit: tb, aspect: name, natal: nb, orb: +orb.toFixed(1) });
      }
    }
  }
  hits.sort((x, y) => x.orb - y.orb);
  const ang = A.MoonPhase(nowT);
  return {
    date: dateStr,
    natal: BODIES.map((x) => ({ body: x, sign: sign(natal[x]), degree: deg(natal[x]), house: b.time ? house(natal[x]) : null })),
    rising: p.chart && p.chart.rising || null,
    sky: BODIES.map((x) => ({ body: x, sign: sign(sky[x]), house: house(sky[x]) })),
    moonPhase: D.phase[Math.floor(((ang + 22.5) % 360) / 45)].name,
    today: hits.filter((h) => ["Moon", "Sun", "Mercury", "Venus", "Mars"].includes(h.transit)).slice(0, 6),
    season: hits.filter((h) => ["Jupiter", "Saturn"].includes(h.transit)).slice(0, 2),
    moonHouseToday: house(sky.Moon), moonHouseTopic: C.HOUSE[house(sky.Moon) - 1],
    hd: p.chart && p.chart.hd ? { type: p.chart.hd.type, authority: p.chart.hd.auth, profile: p.chart.hd.profile } : null,
    gate: C.hdGate(sky.Sun)[0],
  };
}

/* ---------- faith line (quoted from the library, never written by AI) ---------- */
function faithPool(p) {
  const sel = Array.isArray(p.faiths) && p.faiths.length ? p.faiths : ["all"];
  const srcs = sel.includes("all") ? FAITHS.all[1] : [...new Set(sel.flatMap((x) => (FAITHS[x] || FAITHS.all)[1]))];
  const pool = []; srcs.forEach((k) => (FAITH_SRC[k] || []).forEach((q) => pool.push({ ...q, tradition: FAITH_LABEL[k] })));
  return pool;
}
function faithLine(p, dateStr) {
  const pool = faithPool(p);
  const n = Math.floor(Date.parse(dateStr + "T12:00:00Z") / 864e5);
  return pool.length ? pool[n % pool.length] : null;
}

/* ---------- writing ---------- */
const SYSTEM = `You write the daily astrology reading for Our Local Life's Astrology Corner, in the spirit of Co-Star: short, direct, a little poetic, psychologically sharp, warm and never cruel.
Rules: reflection, not prediction or fate. No medical, legal or financial advice. Nothing about death, illness, pregnancy or disasters. Do not quote scripture or religious texts and do not contradict the reader's faith; astrology is offered as one lens for self-reflection. Plain everyday words, no jargon without explaining it. Base everything on the chart data you are given; do not invent placements.
Return only valid JSON, no markdown.`;

async function claude(k, system, user, max = 4000) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": k, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: max, system, messages: [{ role: "user", content: user }] }),
  });
  if (!r.ok) throw new Error("anthropic " + r.status + " " + (await r.text()).slice(0, 200));
  const j = await r.json();
  const txt = (j.content || []).filter((c) => c.type === "text").map((c) => c.text || "").join("").trim();
  const a = txt.indexOf("{"), b = txt.lastIndexOf("}");
  try { return JSON.parse(a >= 0 && b > a ? txt.slice(a, b + 1) : txt); }
  catch (e) { throw new Error(`bad JSON from model (stop: ${j.stop_reason}, ${txt.length} chars)`); }
}

function libraryReading(p, ctx) {
  const moon = ctx.sky.find((x) => x.body === "Moon"), sun = ctx.sky.find((x) => x.body === "Sun");
  const h = moon.house - 1, ms = D.moonSign[moon.sign];
  const areas = [["Self", (h + 0) % 12], ["Love", 6], ["Work", 9], ["Social", 10]];
  return {
    headline: ms.focus.split(".")[0],
    you: `The Moon is in ${moon.sign}, moving through your ${moon.house}${["th","st","nd","rd"][moon.house % 10 > 3 || [11,12,13].includes(moon.house) ? 0 : moon.house % 10]} house: ${C.HOUSE[h]}. ${D.houseFocus[h]}`,
    cards: areas.map(([area, hh], i) => ({ area, tag: ["Power", "Pressure", "Power", "Trouble"][(i + h) % 4], title: area === "Self" ? ms.energy.split(",")[0] : C.HOUSE[hh].split(",")[0].replace(/^./, (c) => c.toUpperCase()), body: D.houseFocus[hh], details: `Today's Moon in ${moon.sign} and Sun in ${sun.sign}.` })),
    onEarth: [ms.energy.toLowerCase(), "saying the simple true thing", "one task finished before noon", "an early night"],
    tryThis: [{ kind: "Do", title: D.houseFocus[h].split(".")[0] }, { kind: "Read", title: "something that has nothing to do with work" }, { kind: "Visit", title: "a place in your neighborhood you keep meaning to try" }],
    lesson: "What would today look like if you trusted yourself a little more?",
    focus: ms.focus,
    source: "library",
  };
}

const VOICE = {
  man: "The reader is a man. Where it fits naturally (one or two touches, not every line), speak to masculine needs and communication: feeling respected and trusted, purpose and direction, room to think before talking, protecting and providing, showing care through action. Never stereotype him or tell him what men can't do.",
  woman: "The reader is a woman. Where it fits naturally (one or two touches, not every line), speak to feminine needs and communication: feeling heard and understood, emotional safety, connection and being cherished, intuition, receiving as well as giving. Never stereotype her or tell her what women can't do.",
};
const voiceLine = (p) => VOICE[p && p.voice] || "";

async function reading(uid, dateStr, force) {
  const ref = db().doc(`astro_users/${uid}`);
  const day = ref.collection("days").doc(dateStr);
  const pv = ((await ref.get()).data() || {}).voice || "";
  if (!force) { const s = await day.get(); if (s.exists && s.data().source === "ai" && s.data().v === 5 && (s.data().voice || "") === (pv || "")) return s.data(); }
  const p = (await ref.get()).data();
  if (!p || !p.birth || !p.birth.date) throw new HttpsError("failed-precondition", "Add your birth details first.");
  const ctx = context(p, dateStr);
  const k = await keys();
  const prevDate = new Date(Date.parse(dateStr + "T12:00:00Z") - 864e5).toISOString().slice(0, 10);
  const prev = (await ref.collection("days").doc(prevDate).get()).data();
  const pool = faithPool(p);
  const quoteList = pool.map((q, i) => `${i}) ${q.text}`).join("\n");
  const avoid = prev && prev.source === "ai" ? `Yesterday's headline was "${String(prev.headline || "").replace(/"/g, "'")}" and it led with ${String(prev.lead || "the slow season").replace(/"/g, "'")}. Today must feel clearly different: a different lead, different card titles, different wording.` : "";
  let out;
  if (k.anthropic) {
    try {
      out = await claude(k.anthropic, SYSTEM, `Reader: ${p.name || "friend"}. Date: ${dateStr}.
Chart data (JSON): ${JSON.stringify(ctx)}
How to build it: "today" lists the fast transits that change day to day; "season" lists slow transits that last for months.
LEAD with the tightest "today" transit, or if "today" is empty, with the Moon moving through house ${ctx.moonHouseToday} (${ctx.moonHouseTopic}). Never make the headline or the opening about a "season" transit; mention the season in at most one short clause. Each of the 4 cards must draw on a different transit or house, and the card titles must not repeat each other. ${avoid}
${voiceLine(p)}
Quotes from this reader's chosen traditions (scripture, Stoic and wisdom sayings), numbered:
${quoteList}
Write today's reading as JSON with exactly these keys:
{"headline": "max 9 words, specific to today", "lead": "the transit or Moon house you led with, e.g. Moon square natal Mars", "you": "2-3 sentences on today for this person, naming today's lead in plain words",
 "cards": [4 objects, one each for area "Self","Love","Work","Social": {"area","tag": "Power"|"Pressure"|"Trouble","title": "1-3 words","body": "2-3 sentences","details": "1-2 sentences naming the planets involved in plain words"}],
 "onEarth": ["4 short lowercase phrases of how this shows up in everyday life"],
 "tryThis": [3 objects {"kind": "Read"|"Watch"|"Listen"|"Visit"|"Do","title": "a specific, real, widely known suggestion"}],
 "lesson": "one reflective question", "focus": "one sentence", "quote": "the number of the quote above that best fits today's reading and reflection${prev && prev.quoteIdx != null ? ` (not number ${prev.quoteIdx}, used yesterday)` : ""}",
 "share": [3 objects {"reflect": "a short inner reflection in first person, 6-14 words, honest and a little vulnerable, the kind of truth that makes someone pause", "act": "one small, concrete action they will take today because of it, starting with 'Today I', 4-10 words"}; grounded in today's reading but with NO astrology words (no planets, signs, transits, Moon, stars); warm and real, never cheesy or preachy. Example: {"reflect": "I don't have to win every conversation to be heard.", "act": "Today I listen first."}]}`);
      out.source = "ai";
    } catch (e) { console.warn("ai reading failed", e.message); }
  }
  if (!out) out = libraryReading(p, ctx);
  if (!Array.isArray(out.share) || !out.share.length || typeof out.share[0] !== "object") out.share = [{ reflect: "I don't have to carry everything at once.", act: "Today I do one thing well." }, { reflect: "The people around me matter more than my to-do list.", act: "Today I check on a neighbor." }, { reflect: "I keep waiting to feel ready.", act: "Today I start anyway." }];
  const qi = parseInt(out.quote, 10);
  out.faith = Number.isInteger(qi) && pool[qi] ? pool[qi] : faithLine(p, dateStr);
  out.quoteIdx = Number.isInteger(qi) && pool[qi] ? qi : null; delete out.quote;
  out.sky = { moon: ctx.sky.find((x) => x.body === "Moon").sign, sun: ctx.sky.find((x) => x.body === "Sun").sign, phase: ctx.moonPhase, gate: ctx.gate, gateName: C.GATE[ctx.gate] };
  out.date = dateStr; out.at = Date.now(); out.v = 5; out.voice = pv;
  await day.set(out);
  return out;
}

exports.astroToday = onCall({ region: REGION, timeoutSeconds: 60, maxInstances: 10, invoker: "public", cors: true }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  const date = String((req.data && req.data.date) || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpsError("invalid-argument", "Bad date.");
  const diff = Math.abs(Date.parse(date) - Date.now()) / 864e5;
  if (diff > 4) throw new HttpsError("invalid-argument", "Readings are available for a few days around today.");
  db().doc(`astro_users/${req.auth.uid}`).set({ lastSeen: Date.now() }, { merge: true }).catch(() => {});
  return reading(req.auth.uid, date, false);
});

const ASK_LIMIT = 5;
exports.astroAsk = onCall({ region: REGION, timeoutSeconds: 60, maxInstances: 10, invoker: "public", cors: true }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  const q = String((req.data && req.data.question) || "").trim().slice(0, 300);
  if (q.length < 3) throw new HttpsError("invalid-argument", "Ask a question.");
  const uid = req.auth.uid, ref = db().doc(`astro_users/${uid}`);
  const p = (await ref.get()).data();
  if (!p || !p.birth) throw new HttpsError("failed-precondition", "Add your birth details first.");
  const date = todayIn(p.tz);
  const cnt = ref.collection("asks").doc(date);
  const used = ((await cnt.get()).data() || {}).n || 0;
  if (used >= ASK_LIMIT) throw new HttpsError("resource-exhausted", `You've asked ${ASK_LIMIT} questions today. Come back tomorrow.`);
  const k = await keys();
  if (!k.anthropic) throw new HttpsError("unavailable", "Ask is warming up. Check back soon.");
  const ctx = context(p, date);
  let out;
  try { out = await claude(k.anthropic, SYSTEM, `Reader: ${p.name || "friend"}. Chart data (JSON): ${JSON.stringify(ctx)}
${voiceLine(p)}
Their question: "${q.replace(/"/g, "'")}"
Answer as JSON: {"answer": "3-5 sentences, honest and kind, grounded in their chart and today's sky; never tell them what will happen; if the question needs a doctor, lawyer, financial advisor or crisis help, say so gently", "try": "one small thing to do today"}`, 3000); }
  catch (e) { console.error("astroAsk", e.message); throw new HttpsError("unavailable", "The stars are quiet for a moment. Try again in a minute."); }
  await cnt.set({ n: used + 1, at: Date.now() }, { merge: true });
  await ref.collection("asked").add({ q, a: out.answer || "", t: out.try || "", at: Date.now() });
  return { ...out, left: ASK_LIMIT - used - 1 };
});

/* ---------- HighLevel ---------- */
async function hl(path, body, version = "2021-07-28") {
  const k = await keys();
  if (!k.highlevel) return null;
  const r = await fetch("https://services.leadconnectorhq.com" + path, {
    method: "POST", headers: { Authorization: "Bearer " + k.highlevel, Version: version, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`highlevel ${path} ${r.status} ${t.slice(0, 300)}`);
  try { return JSON.parse(t); } catch { return {}; }
}

exports.astroSync = onDocumentWritten({ document: "astro_users/{uid}", region: REGION }, async (ev) => {
  const after = ev.data && ev.data.after && ev.data.after.data();
  if (!after || !after.email) return;
  const before = ev.data.before && ev.data.before.data();
  const keyOf = (x) => x && JSON.stringify([x.email, x.name, x.newsletter, x.dailyEmail, x.faiths, x.chart && x.chart.sun]);
  if (before && keyOf(before) === keyOf(after) && after.hlContactId) return;
  const k = await keys();
  if (!k.highlevel || !k.highlevelLocation) return;
  const tags = ["astrology-corner"];
  if (after.newsletter) tags.push("newsletter");
  if (after.dailyEmail) tags.push("astrology-daily-email");
  if (after.chart && after.chart.sun) tags.push("sun-" + after.chart.sun.toLowerCase());
  try {
    const r = await hl("/contacts/upsert", { locationId: k.highlevelLocation, email: after.email, firstName: after.name || undefined, tags, source: "Our Local Life Astrology Corner" });
    const id = r && (r.contact && r.contact.id);
    if (id && id !== after.hlContactId) await ev.data.after.ref.set({ hlContactId: id }, { merge: true });
  } catch (e) { console.warn(e.message); }
});

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function emailHtml(p, r) {
  const cards = (r.cards || []).map((c) => `<tr><td style="padding:18px 0;border-top:1px solid #2a2724">
    <div style="font:600 11px Helvetica,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#a79d93">${esc(c.area)} · ${esc(c.tag)}</div>
    <div style="font:500 22px Georgia,serif;color:#f3ede4;margin:6px 0 6px">${esc(c.title)}</div>
    <div style="font:16px/1.55 Helvetica,Arial,sans-serif;color:#d8d0c7">${esc(c.body)}</div></td></tr>`).join("");
  const f = r.faith ? `<tr><td style="padding:18px 0;border-top:1px solid #2a2724"><div style="font:600 11px Helvetica,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#a79d93">${esc(r.faith.tradition)} · today's inspiration</div>
    <div style="font:italic 19px/1.4 Georgia,serif;color:#f3ede4;margin:6px 0">${r.faith.verbatim ? "“" : ""}${esc(r.faith.text)}${r.faith.verbatim ? "”" : ""}</div><div style="font:13px Helvetica,Arial,sans-serif;color:#a79d93">${esc(r.faith.src)}${r.faith.verbatim ? "" : " · in plain words"}</div></td></tr>` : "";
  return `<div style="background:#111111;padding:28px 0"><table role="presentation" width="100%" style="max-width:560px;margin:0 auto;padding:0 22px">
  <tr><td><div style="font:600 12px Helvetica,Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#DED9D5">Our Local Life · Astrology Corner</div>
  <div style="font:13px Helvetica,Arial,sans-serif;color:#a79d93;margin-top:4px">Moon in ${esc(r.sky.moon)} · ${esc(r.sky.phase)} · Gate ${esc(r.sky.gate)} ${esc(r.sky.gateName)}</div>
  <div style="font:500 30px/1.15 Georgia,serif;color:#ffffff;margin:18px 0 10px">${esc(r.headline)}</div>
  <div style="font:17px/1.6 Helvetica,Arial,sans-serif;color:#e8e1d9">${esc(r.you)}</div></td></tr>
  ${cards}${f}
  <tr><td style="padding:22px 0;border-top:1px solid #2a2724"><a href="${APP_URL}" style="display:inline-block;background:#DED9D5;color:#111;font:600 14px Helvetica,Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;text-decoration:none;padding:14px 22px;border-radius:10px">See your full day</a></td></tr>
  <tr><td style="font:12px/1.5 Helvetica,Arial,sans-serif;color:#7d756d;padding-bottom:8px">For reflection, not prediction. You're getting this because you turned on daily readings at ourlocallife.com/astrology. <a href="${APP_URL}#settings" style="color:#a79d93">Turn off daily emails</a>.</td></tr>
  </table></div>`;
}

exports.astroDaily = onSchedule({ schedule: "30 6 * * *", timeZone: "America/Phoenix", region: REGION, timeoutSeconds: 540, memory: "512MiB" }, async () => {
  // Every morning: write each person's reading ahead of time (so the app opens instantly), then send the emails.
  const k = await keys();
  const snap = await db().collection("astro_users").get();
  for (const doc of snap.docs) {
    const p = doc.data();
    if (!p.birth || !p.birth.date) continue;
    const recent = p.lastSeen && Date.now() - p.lastSeen < 7 * 864e5;
    if (!recent && !p.dailyEmail) continue; // only write ahead for people who used the app this week or get the email
    const date = todayIn(p.tz);
    try {
      const r = await reading(doc.id, date, false);
      if (!k.highlevel || !p.dailyEmail || !p.email || !p.hlContactId || p.lastEmail === date) continue;
      await hl("/conversations/messages", { type: "Email", contactId: p.hlContactId, emailFrom: FROM, subject: `${r.headline} · your day, ${p.name || "friend"}`, html: emailHtml(p, r) }, "2021-04-15");
      await doc.ref.set({ lastEmail: date }, { merge: true });
    } catch (e) { console.warn("daily", doc.id, e.message); }
  }
});

// Exported for local tests
exports._test = { context, libraryReading, faithLine, emailHtml };
