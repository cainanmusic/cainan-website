/**
 * Cainan Music - Gigs calendar Worker
 * ------------------------------------
 * What this does, in plain terms:
 *
 *  - Your public site only ever shows what sits in the "published" slot in
 *    KV storage. Nothing else your calendar contains can reach a visitor.
 *
 *  - Every Sunday at 10am (Gold Coast time) a separate automated check asks
 *    you to confirm next week's gigs. Once you confirm, that confirmed list
 *    is saved into the "confirmed" slot (via POST /api/gigs/confirm below).
 *
 *  - Every Monday at 1am (Gold Coast time) this Worker's own scheduled job
 *    runs automatically (no human or AI needs to be awake for it) and
 *    copies "confirmed" -> "published", then clears "confirmed" out. That
 *    single step is what makes the new week go live and the old week
 *    disappear, at the same moment.
 *
 *  - GET /api/gigs/draft reads your real calendar (the private "secret
 *    address" feed) and returns next week's gigs, already filtered down to
 *    only what's allowed to ever be shown publicly. The Sunday check-in
 *    uses this to build the message it sends you - it never shows you (or
 *    anyone) more than the public rules allow.
 *
 * Privacy rule (the only thing that decides what's shown):
 * Gigs land on this calendar from several different booking sources, so
 * their titles are never consistent and can't be relied on alone - this is
 * a best-guess filter, not a guarantee. The real safety net is the Sunday
 * check-in: nothing this filter decides ever reaches the public site until
 * Cainan has seen the guess and confirmed or corrected it. Checked in this
 * order, per event:
 *   1. Google Calendar visibility is set to Private/Confidential -> BOOKED.
 *   2. Title contains any "always hide" word (see HIDE_KEYWORDS below:
 *      wedding, corporate, christmas party, private, anniversary,
 *      engagement, birthday) -> BOOKED, even if "cainan" or a venue word
 *      also appears.
 *   3. Title contains "cainan", or a known venue word (see VENUE_KEYWORDS:
 *      hotel, tavern, rsl, bar, club, hall, resort, cafe, local), and no
 *      hide word matched -> shown in full.
 *   4. Anything else (an unfamiliar title, an unrecognised venue, someone
 *      else's name with none of the above words) -> BOOKED by default.
 *      This is deliberately the cautious default: an unrecognised title
 *      stays hidden until confirmed, rather than risking a private
 *      client's details showing publicly for a week.
 * A "booked" event is published as: { status: "booked", date } - nothing
 * else. A shown event is published as:
 *   { status: "confirmed", date, time, venue, location }
 * where "venue" is the event's own title and "location" its own location
 * field (left out if not set) - with any dollar amount stripped out of
 * both as a last line of defence, since gig fees must never appear on the
 * public page. Nothing else about any event (description, guests, etc.)
 * is ever read into the output at all - there's no field for it to leak
 * through in.
 *
 * Secrets this Worker needs (set these in the Cloudflare dashboard under
 * Workers & Pages -> cainan-website -> Settings -> Variables and Secrets -
 * never put these in a file that gets pushed to GitHub):
 *   ICS_URL      - the calendar's "Secret address in iCal format"
 *   ADMIN_TOKEN  - a private token only the Sunday check-in task knows;
 *                  protects /api/gigs/draft and /api/gigs/confirm
 *
 * KV binding this Worker needs (Workers & Pages -> cainan-website ->
 * Settings -> Bindings -> KV Namespace), and declared in wrangler.jsonc:
 *   GIGS_KV
 */

const BRISBANE_OFFSET_MINUTES = 10 * 60; // Gold Coast/Brisbane is UTC+10, no daylight saving, all year.

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    try {
      if (url.pathname === "/api/gigs" && request.method === "GET") {
        return await handlePublicGigs(env);
      }

      if (url.pathname === "/api/gigs/draft" && request.method === "GET") {
        if (!isAuthorized(request, env)) return unauthorized();
        // Optional ?from=YYYY-MM-DD lets us check a specific 7-day window
        // while testing, instead of only ever the automatic "next Monday"
        // week the real Sunday check-in uses.
        return await handleDraft(env, url.searchParams.get("from"));
      }

      if (url.pathname === "/api/gigs/confirm" && request.method === "POST") {
        if (!isAuthorized(request, env)) return unauthorized();
        return await handleConfirm(request, env);
      }
    } catch (err) {
      return jsonResponse({ error: "Internal error", detail: String(err && err.message ? err.message : err) }, 500);
    }

    // Anything else (the actual site pages, css, images) is served as a
    // normal static file.
    return env.ASSETS.fetch(request);
  },

  // Runs automatically on Cloudflare's own schedule - no session of any
  // kind needs to be open for this to fire.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(publishConfirmedWeek(env));
  },
};

function isAuthorized(request, env) {
  if (!env.ADMIN_TOKEN) return false;
  const header = request.headers.get("Authorization") || "";
  return header === `Bearer ${env.ADMIN_TOKEN}`;
}

function unauthorized() {
  return jsonResponse({ error: "Unauthorized" }, 401);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

async function handlePublicGigs(env) {
  const raw = await env.GIGS_KV.get("published");
  const data = raw ? JSON.parse(raw) : { weekOf: null, days: [] };
  return jsonResponse(data);
}

async function handleDraft(env, fromOverride) {
  if (fromOverride && !/^\d{4}-\d{2}-\d{2}$/.test(fromOverride)) {
    return jsonResponse({ error: "from must be YYYY-MM-DD" }, 400);
  }
  const data = await fetchAndFilterNextWeek(env, fromOverride);
  return jsonResponse(data);
}

async function handleConfirm(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Body must be JSON" }, 400);
  }
  if (!body || !Array.isArray(body.days) || !body.weekOf) {
    return jsonResponse({ error: "Expected { weekOf, days: [...] }" }, 400);
  }
  await env.GIGS_KV.put("confirmed", JSON.stringify(body));
  return jsonResponse({ ok: true, stored: body });
}

async function publishConfirmedWeek(env) {
  const confirmedRaw = await env.GIGS_KV.get("confirmed");
  if (!confirmedRaw) {
    // Nothing was confirmed this week (e.g. Cainan didn't reply to the
    // Sunday check). We deliberately leave "published" exactly as it is
    // rather than wiping it blank - the site just keeps showing the last
    // confirmed week until a new one is confirmed.
    return;
  }
  await env.GIGS_KV.put("published", confirmedRaw);
  await env.GIGS_KV.delete("confirmed");
}

// ---------------------------------------------------------------------
// Calendar fetching + iCal parsing + the privacy filter
// ---------------------------------------------------------------------

async function fetchAndFilterNextWeek(env, fromOverride) {
  if (!env.ICS_URL) {
    throw new Error("ICS_URL secret is not set");
  }
  const res = await fetch(env.ICS_URL);
  if (!res.ok) {
    throw new Error(`Calendar fetch failed: ${res.status}`);
  }
  const text = await res.text();
  const events = parseIcs(text);

  const { start, end } = fromOverride ? sevenDayWindowFrom(fromOverride) : nextWeekWindowBrisbane();
  const inWindow = events.filter((e) => e.date && e.date >= start && e.date <= end);
  inWindow.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));

  const days = inWindow.map((e) => filterForPublic(e));
  return { weekOf: start, days };
}

// Words that always mean "hide this one", wherever they appear in the
// title, even alongside "cainan" or a known venue word. Keep lowercase.
const HIDE_KEYWORDS = [
  "wedding",
  "corporate",
  "christmas party",
  "private",
  "anniversary",
  "engagement",
  "birthday",
];

// Venue-type words that, on their own (no "cainan" needed), are enough to
// show a gig in full - these cover titles that are just the venue's own
// name, which a hide-word wouldn't catch. Starting list only - new venues
// Cainan plays regularly get added here as they come up at the Sunday
// check, same as everything else this filter gets wrong at first.
const VENUE_KEYWORDS = ["hotel", "tavern", "rsl", "bar", "club", "hall", "resort", "cafe", "local"];

// Strips anything that looks like a dollar figure (a gig fee) out of
// text before it's ever allowed into the public output - belt and
// braces, in case a title or location ever has a fee typed into it.
function stripMoney(text) {
  return text
    .replace(/\$\s?\d[\d,]*(\.\d+)?/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function filterForPublic(event) {
  const title = (event.title || "").toLowerCase();

  const isPrivate =
    event.visibility === "private" ||
    event.visibility === "confidential" ||
    HIDE_KEYWORDS.some((word) => title.includes(word));

  const mentionsCainan = title.includes("cainan");
  const mentionsKnownVenue = VENUE_KEYWORDS.some((word) => title.includes(word));

  // Shown in full when it's a recognised "cainan" gig or a recognised
  // venue name, and nothing hid it; everything else - including an
  // unfamiliar title we've never seen before - defaults to Booked until
  // confirmed on Sunday.
  const showInFull = (mentionsCainan || mentionsKnownVenue) && !isPrivate;

  if (!showInFull) {
    return { status: "booked", date: event.date };
  }

  const out = {
    status: "confirmed",
    date: event.date,
    venue: stripMoney(event.title || ""),
  };
  if (event.time) out.time = event.time;
  if (event.location) out.location = stripMoney(event.location);
  return out;
}

// Returns the Mon..Sun window (YYYY-MM-DD strings, Brisbane calendar dates)
// for "next week" relative to right now.
function nextWeekWindowBrisbane() {
  const now = new Date(Date.now() + BRISBANE_OFFSET_MINUTES * 60 * 1000);
  const todayIdx = now.getUTCDay(); // 0=Sun..6=Sat, in the shifted "Brisbane" clock
  const daysUntilNextMonday = ((8 - todayIdx) % 7) || 7; // always jump forward to a future Monday
  const monday = new Date(now);
  monday.setUTCDate(monday.getUTCDate() + daysUntilNextMonday);
  const sunday = new Date(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  return { start: toDateString(monday), end: toDateString(sunday) };
}

function toDateString(d) {
  return d.toISOString().slice(0, 10);
}

// A plain 7-day window starting on the given YYYY-MM-DD, for testing
// against a specific week on demand (doesn't need to be a Monday).
function sevenDayWindowFrom(startStr) {
  const start = new Date(startStr + "T00:00:00Z");
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return { start: toDateString(start), end: toDateString(end) };
}

// A small, dependency-free parser for the subset of iCalendar that Google
// Calendar's "Secret address in iCal format" feed actually produces.
function parseIcs(text) {
  const unfolded = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, ""); // RFC 5545 line unfolding
  const lines = unfolded.split("\n");

  const events = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current) events.push(toEvent(current));
      current = null;
      continue;
    }
    if (!current) continue;

    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const left = line.slice(0, colonIdx); // e.g. DTSTART;TZID=Australia/Brisbane
    const value = line.slice(colonIdx + 1);
    const [name, ...paramParts] = left.split(";");

    if (name === "SUMMARY") current.title = unescapeIcsText(value);
    else if (name === "LOCATION") current.location = unescapeIcsText(value);
    else if (name === "CLASS") current.visibility = value.toLowerCase();
    else if (name === "DTSTART") current.dtstart = { value, params: paramParts };
  }

  return events;
}

function toEvent(raw) {
  const event = { title: raw.title, location: raw.location, visibility: raw.visibility };
  if (raw.dtstart) {
    const { date, time } = parseDtValue(raw.dtstart.value, raw.dtstart.params);
    event.date = date;
    event.time = time;
  }
  return event;
}

// Handles the three shapes Google actually emits:
//   DTSTART;VALUE=DATE:20270104                (all-day event)
//   DTSTART:20270104T090000Z                    (UTC instant)
//   DTSTART;TZID=Australia/Brisbane:20270104T190000   (local wall time)
function parseDtValue(value, params) {
  const isAllDay = params.some((p) => p === "VALUE=DATE");
  if (isAllDay || !value.includes("T")) {
    return { date: formatDateParts(value.slice(0, 4), value.slice(4, 6), value.slice(6, 8)), time: null };
  }

  const datePart = value.slice(0, 8);
  const timePart = value.slice(9, 15); // HHMMSS
  const isUtc = value.endsWith("Z");

  if (isUtc) {
    const iso = `${formatDateParts(datePart.slice(0, 4), datePart.slice(4, 6), datePart.slice(6, 8))}T${timePart.slice(0, 2)}:${timePart.slice(2, 4)}:${timePart.slice(4, 6)}Z`;
    const d = new Date(new Date(iso).getTime() + BRISBANE_OFFSET_MINUTES * 60 * 1000);
    return { date: toDateString(d), time: formatTime12h(d.getUTCHours(), d.getUTCMinutes()) };
  }

  // TZID case: treat the literal wall-clock time as already local
  // (correct for Australia/Brisbane, which never changes offset).
  const hours = parseInt(timePart.slice(0, 2), 10);
  const minutes = parseInt(timePart.slice(2, 4), 10);
  return {
    date: formatDateParts(datePart.slice(0, 4), datePart.slice(4, 6), datePart.slice(6, 8)),
    time: formatTime12h(hours, minutes),
  };
}

function formatDateParts(y, m, d) {
  return `${y}-${m}-${d}`;
}

function formatTime12h(hours, minutes) {
  const period = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const mm = String(minutes).padStart(2, "0");
  return mm === "00" ? `${h12}${period}` : `${h12}:${mm}${period}`;
}

function unescapeIcsText(value) {
  return value.replace(/\\n/g, " ").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}

// Exported only so this logic can be unit-tested directly with node; the
// Workers runtime only uses the default export above.
export { parseIcs, filterForPublic, nextWeekWindowBrisbane, parseDtValue, toEvent };
