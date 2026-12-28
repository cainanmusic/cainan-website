/**
 * Cainan Music - Gigs calendar Worker
 * ------------------------------------
 * What this does, in plain terms:
 *
 *  - The public site always shows a rolling one-month window: WEEK_COUNT
 *    (4) weeks, starting with the current/upcoming week. Nothing your
 *    calendar contains ever reaches a visitor except what sits in the
 *    "published" slot in KV storage, as that list of weeks.
 *
 *  - Every Sunday at 10am (Gold Coast time) a separate automated check asks
 *    you to confirm whatever NEW week is being added - the one that starts
 *    a month out, not next week, since the nearer weeks were already
 *    confirmed in earlier weeks and just keep rolling forward untouched.
 *    (The one exception is the very first few weeks, before 4 weeks have
 *    ever been published - then it asks about however many are still
 *    missing, to fill the month out initially.) Once confirmed, that new
 *    week is queued in the "confirmed" slot (POST /api/gigs/confirm).
 *
 *  - Every Monday at 1am (Gold Coast time) this Worker's own scheduled job
 *    runs automatically (no human or AI needs to be awake for it):
 *      1. Drops any published week that has now fully finished.
 *      2. Adds in whatever's waiting in "confirmed" (if anything).
 *      3. Clears "confirmed" out.
 *    That's what makes the month slide forward by one week - the week
 *    that just ended disappears, and the newly confirmed week (a month
 *    ahead) appears at the far end - without ever touching weeks that
 *    were already live and still have days left to run.
 *
 *  - GET /api/gigs/draft reads your real calendar (the private "secret
 *    address" feed) and returns one week's gigs (pick which with ?week=N,
 *    counting 0 = the current/upcoming week, 3 = a month out - or an exact
 *    ?from=YYYY-MM-DD for ad hoc testing), already filtered down to only
 *    what's allowed to ever be shown publicly. The Sunday check-in uses
 *    this to build the message it sends you - it never shows you (or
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
 * Cainan's own name must never appear in "venue" - only the venue. So
 * "venue" is NOT simply the calendar title (which almost always has his
 * name in it somewhere); see extractVenue() for the actual rule: prefer
 * the venue name off the front of the location field when there is one,
 * else whatever follows "@" in the title, else the title with his name
 * stripped out as a last resort. "time" is "start-end" when the calendar
 * has an end time, else just the start. "location" is what's left of the
 * location field once the venue name has been taken out of it, with a
 * trailing ", Australia" always dropped too. Any dollar amount is
 * stripped out of all three as a last line of defence, since gig fees
 * must never appear on the public page. Nothing else about any event
 * (description, guests, etc.) is ever read into the output at all -
 * there's no field for it to leak through in.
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
const WEEK_COUNT = 4; // "one month" of rolling display, in weeks.

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    try {
      if (url.pathname === "/api/gigs" && request.method === "GET") {
        return await handlePublicGigs(env);
      }

      if (url.pathname === "/api/gigs/draft" && request.method === "GET") {
        if (!isAuthorized(request, env)) return unauthorized();
        // ?from=YYYY-MM-DD checks one exact week (ad hoc testing).
        // ?week=N checks the week N weeks after the current/upcoming one
        // (0 = upcoming week, WEEK_COUNT-1 = a month out). Defaults to
        // the farthest week, since that's the one the real weekly
        // check-in normally needs.
        const fromOverride = url.searchParams.get("from");
        const weekParam = url.searchParams.get("week");
        return await handleDraft(env, fromOverride, weekParam);
      }

      if (url.pathname === "/api/gigs/confirm" && request.method === "POST") {
        if (!isAuthorized(request, env)) return unauthorized();
        return await handleConfirm(request, env);
      }

      // Confirming only queues data for the Monday 1am Brisbane cron to
      // roll into "published" - fine week to week, but on a bootstrap
      // (or whenever something's been confirmed and shouldn't have to
      // wait for the next Monday), this forces that same rollover to
      // happen right now instead.
      if (url.pathname === "/api/gigs/publish-now" && request.method === "POST") {
        if (!isAuthorized(request, env)) return unauthorized();
        await rollPublishedWeeks(env);
        return jsonResponse({ ok: true, weeks: await readPublished(env) });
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
    ctx.waitUntil(rollPublishedWeeks(env));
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

// The published list is always kept sorted nearest-week-first.
async function readPublished(env) {
  const raw = await env.GIGS_KV.get("published");
  const weeks = raw ? JSON.parse(raw) : [];
  return Array.isArray(weeks) ? weeks : [];
}

// Same defensive shape-guard as readPublished: the "confirmed" key used to
// hold a single { weekOf, days } object (before the rolling 4-week
// rebuild). Anything left over from that older shape, or any other bad
// data, must never crash a confirm or a Monday rollover - just treat it
// as empty.
async function readConfirmed(env) {
  const raw = await env.GIGS_KV.get("confirmed");
  const weeks = raw ? JSON.parse(raw) : [];
  return Array.isArray(weeks) ? weeks : [];
}

async function handlePublicGigs(env) {
  const weeks = await readPublished(env);
  return jsonResponse({ weeks });
}

async function handleDraft(env, fromOverride, weekParam) {
  if (fromOverride && !/^\d{4}-\d{2}-\d{2}$/.test(fromOverride)) {
    return jsonResponse({ error: "from must be YYYY-MM-DD" }, 400);
  }
  let weekOffset = WEEK_COUNT - 1;
  if (weekParam !== null) {
    weekOffset = parseInt(weekParam, 10);
    if (!Number.isInteger(weekOffset) || weekOffset < 0) {
      return jsonResponse({ error: "week must be a whole number >= 0" }, 400);
    }
  }
  const data = await fetchAndFilterWeek(env, fromOverride, weekOffset);
  return jsonResponse(data);
}

async function handleConfirm(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Body must be JSON" }, 400);
  }
  const weeks = Array.isArray(body && body.weeks) ? body.weeks : null;
  if (!weeks || !weeks.every((w) => w && typeof w.weekOf === "string" && Array.isArray(w.days))) {
    return jsonResponse({ error: "Expected { weeks: [ { weekOf, days: [...] }, ... ] }" }, 400);
  }

  // Queue these for Monday's publish, replacing any already-queued week
  // with the same weekOf (so re-confirming / correcting before Monday
  // just overwrites, rather than duplicating).
  const existing = await readConfirmed(env);
  const weekOfs = new Set(weeks.map((w) => w.weekOf));
  const merged = existing.filter((w) => !weekOfs.has(w.weekOf)).concat(weeks);
  merged.sort((a, b) => a.weekOf.localeCompare(b.weekOf));

  await env.GIGS_KV.put("confirmed", JSON.stringify(merged));
  return jsonResponse({ ok: true, queued: merged });
}

// Monday's automatic job: drop any week that's fully finished, add in
// whatever was confirmed, clear the queue. Never touches a week that's
// still current, and never wipes "published" just because nothing new
// was confirmed that week.
async function rollPublishedWeeks(env, referenceDate = new Date()) {
  const today = toDateString(new Date(referenceDate.getTime() + BRISBANE_OFFSET_MINUTES * 60 * 1000));

  const published = await readPublished(env);
  const stillCurrent = published.filter((w) => addDays(w.weekOf, 6) >= today);

  const confirmed = await readConfirmed(env);

  const confirmedWeekOfs = new Set(confirmed.map((w) => w.weekOf));
  const merged = stillCurrent.filter((w) => !confirmedWeekOfs.has(w.weekOf)).concat(confirmed);
  merged.sort((a, b) => a.weekOf.localeCompare(b.weekOf));

  await env.GIGS_KV.put("published", JSON.stringify(merged));
  await env.GIGS_KV.delete("confirmed");
}

// ---------------------------------------------------------------------
// Calendar fetching + iCal parsing + the privacy filter
// ---------------------------------------------------------------------

async function fetchAndFilterWeek(env, fromOverride, weekOffset) {
  if (!env.ICS_URL) {
    throw new Error("ICS_URL secret is not set");
  }
  const res = await fetch(env.ICS_URL);
  if (!res.ok) {
    throw new Error(`Calendar fetch failed: ${res.status}`);
  }
  const text = await res.text();
  const events = parseIcs(text);

  const { start, end } = fromOverride ? sevenDayWindowFrom(fromOverride) : nextWeekWindowBrisbane(weekOffset);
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

// Venue names to always show differently from whatever the calendar/location
// actually says - for whenever the real name is longer or more formal than
// how Cainan actually refers to the place. Matched case-insensitively
// against the extracted venue name; add more of these as they come up.
const VENUE_RENAMES = {
  "north burleigh surf life saving supporters club": "North Burleigh Surf Club",
};

function applyVenueRename(venue) {
  const rename = VENUE_RENAMES[venue.trim().toLowerCase()];
  return rename || venue;
}

// Strips anything that looks like a dollar figure (a gig fee) out of
// text before it's ever allowed into the public output - belt and
// braces, in case a title or location ever has a fee typed into it.
function stripMoney(text) {
  return text
    .replace(/\$\s?\d[\d,]*(\.\d+)?/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Cainan's own name (in whatever form a booking source writes it) must
// never appear on the public page - only the venue. Also mops up filler
// words like "Solo" that are about him, not the venue, in case a title
// ever has to fall back to this as a last resort.
function stripCainanName(text) {
  return text
    .replace(/\bcainan\s+russell\b/gi, "")
    .replace(/\bcainan\b/gi, "")
    .replace(/\bsolo\b/gi, "")
    .replace(/^[\s\-–—@]+|[\s\-–—@]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Works out the venue name to actually show, since the calendar title
// alone is never reliable (it almost always has Cainan's own name in it,
// which must never be shown). Prefers the location field's own venue
// name when there is one - Google Places locations are usually written
// as "Venue Name, street address, suburb ...", so a first segment that
// doesn't start with a street number is almost certainly the venue name,
// and more trustworthy than anything in the title. Falls back to
// whatever follows "@" in the title (a common pattern booking sources
// use, e.g. "Cainan Russell Solo @ Middle Green"), and only as a last
// resort falls back to the title itself with Cainan's name stripped out.
function extractVenue(event) {
  const location = event.location || "";
  const firstLocSegment = location.split(",")[0].trim();
  const looksLikeStreetAddress = /^\d/.test(firstLocSegment);
  if (firstLocSegment && !looksLikeStreetAddress) {
    return { venue: firstLocSegment, venueFromLocation: true };
  }

  const title = event.title || "";
  const atIdx = title.lastIndexOf("@");
  if (atIdx !== -1) {
    const afterAt = title.slice(atIdx + 1).trim();
    if (afterAt) return { venue: afterAt, venueFromLocation: false };
  }

  return { venue: stripCainanName(title), venueFromLocation: false };
}

// The location text to show alongside the venue name: when the venue
// name was lifted off the front of the location field, drop that same
// segment here so it isn't repeated; a trailing ", Australia" is always
// dropped too, since that's redundant for a local audience.
function displayLocation(event, venueFromLocation) {
  let loc = event.location || "";
  if (venueFromLocation) {
    const commaIdx = loc.indexOf(",");
    loc = commaIdx !== -1 ? loc.slice(commaIdx + 1).trim() : "";
  }
  loc = loc.replace(/,?\s*Australia\s*$/i, "").trim();
  return loc;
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

  const { venue, venueFromLocation } = extractVenue(event);
  const location = displayLocation(event, venueFromLocation);

  const out = {
    status: "confirmed",
    date: event.date,
    venue: applyVenueRename(stripMoney(venue)),
  };
  if (event.time) {
    out.time = stripMoney(event.endTime ? `${event.time}-${event.endTime}` : event.time);
  }
  if (location) out.location = stripMoney(location);
  return out;
}

// Returns the Mon..Sun window (YYYY-MM-DD strings, Brisbane calendar dates)
// for the week that starts "weekOffset" weeks after the current week's own
// Monday (0 = the current week - today's own Monday if today IS a Monday,
// otherwise the nearest upcoming one). Accepts an optional reference Date
// (defaulting to right now) so this can be tested deterministically for
// any day of the week.
function nextWeekWindowBrisbane(weekOffset = 0, referenceDate = new Date()) {
  const now = new Date(referenceDate.getTime() + BRISBANE_OFFSET_MINUTES * 60 * 1000);
  const todayIdx = now.getUTCDay(); // 0=Sun..6=Sat, in the shifted "Brisbane" clock
  // Days from today to this week's own Monday: 0 if today already is one,
  // otherwise forward to the next one (never jumps back, never skips a
  // Monday that is today itself).
  const daysToThisMonday = (1 - todayIdx + 7) % 7;
  const monday = new Date(now);
  monday.setUTCDate(monday.getUTCDate() + daysToThisMonday + weekOffset * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(sunday.getUTCDate() + 6);
  return { start: toDateString(monday), end: toDateString(sunday) };
}

function toDateString(d) {
  return d.toISOString().slice(0, 10);
}

// Adds n days to a YYYY-MM-DD string, returning a YYYY-MM-DD string.
function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return toDateString(d);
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
    else if (name === "DTEND") current.dtend = { value, params: paramParts };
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
  if (raw.dtend) {
    const { time } = parseDtValue(raw.dtend.value, raw.dtend.params);
    event.endTime = time;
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
export {
  parseIcs,
  filterForPublic,
  nextWeekWindowBrisbane,
  parseDtValue,
  toEvent,
  addDays,
  WEEK_COUNT,
  readPublished,
  readConfirmed,
  rollPublishedWeeks,
  handleConfirm,
  extractVenue,
  displayLocation,
  stripCainanName,
  applyVenueRename,
};
