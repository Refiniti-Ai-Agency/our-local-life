// Earneroo — calendar link proxy.
// Fetches a family's private Google / iCloud / Outlook calendar feed (.ics)
// so the app can read it in the browser. Nothing is stored or logged.
const { onRequest } = require("firebase-functions/v2/https");

const ALLOWED = [
  /^calendar\.google\.com$/,
  /^(p\d+-)?caldav\.icloud\.com$/,
  /^p\d+-calendars\.icloud\.com$/,
  /^outlook\.office365\.com$/,
  /^outlook\.live\.com$/,
];
const MAX_BYTES = 2 * 1024 * 1024;

exports.icsProxy = onRequest(
  { region: "us-central1", memory: "256MiB", timeoutSeconds: 45, maxInstances: 5 },
  async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    res.set("Referrer-Policy", "no-referrer");
    if (req.method !== "GET") return res.status(405).send("GET only");
    let raw = String(req.query.url || "").trim();
    if (!raw) return res.status(400).send("Missing calendar link");
    raw = raw.replace(/^webcals?:\/\//i, "https://");
    let u;
    try { u = new URL(raw); } catch { return res.status(400).send("That doesn't look like a link"); }
    if (u.protocol !== "https:" || !ALLOWED.some((r) => r.test(u.hostname))) {
      return res.status(400).send("Use a Google, iPhone (iCloud) or Outlook calendar link");
    }
    try {
      // Browser-style headers: Google rate-limits (429) bare server requests far more often.
      const HEADERS = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        "Accept": "text/calendar, text/plain;q=0.9, */*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
      };
      const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
      let r;
      for (let attempt = 0; attempt < 3; attempt++) {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 12000);
        r = await fetch(u.toString(), { redirect: "follow", signal: ctrl.signal, headers: HEADERS });
        clearTimeout(t);
        if (r.status !== 429 && r.status !== 503) break;
        // Back off and retry: honor Retry-After (capped), else 1s then 2.5s.
        const ra = Number(r.headers.get("retry-after"));
        await sleep(Math.min(isFinite(ra) && ra > 0 ? ra * 1000 : attempt ? 2500 : 1000, 3000));
      }
      if (r.status === 429 || r.status === 503) return res.status(503).send("The calendar is busy right now. It will try again automatically.");
      if (!r.ok) return res.status(502).send("The calendar said no (" + r.status + "). Check the link.");
      const finalHost = new URL(r.url).hostname;
      if (!ALLOWED.some((x) => x.test(finalHost)) && !/\.(googleusercontent|google|icloud|apple)\.com$/.test(finalHost)) {
        return res.status(400).send("Unexpected redirect");
      }
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_BYTES) return res.status(413).send("Calendar is too big");
      const text = buf.toString("utf8");
      if (!text.includes("BEGIN:VCALENDAR")) return res.status(422).send("That link isn't a calendar feed");
      res.set("Content-Type", "text/calendar; charset=utf-8");
      return res.status(200).send(text);
    } catch (e) {
      return res.status(504).send("Couldn't reach the calendar. Try again.");
    }
  }
);

// Astrology Corner (see astro.js)
const astro = require("./astro");
exports.astroToday = astro.astroToday;
exports.astroAsk = astro.astroAsk;
exports.astroSync = astro.astroSync;
exports.astroDaily = astro.astroDaily;
