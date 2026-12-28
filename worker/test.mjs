// Quick, local sanity test for the iCal parsing + privacy-filter logic.
// Run with: node worker/test.mjs
import worker, {
  parseIcs,
  filterForPublic,
  nextWeekWindowBrisbane,
  parseDtValue,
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
  handlePublicInstagram,
  handleInstagramOauthCallback,
  refreshInstagramIfNeeded,
  readInstagramToken,
} from "./index.js";

// A tiny in-memory stand-in for the real Cloudflare KV binding, just
// enough to exercise rollPublishedWeeks/readPublished in isolation.
function makeFakeKv(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async put(key, value) {
      store.set(key, value);
    },
    async delete(key) {
      store.delete(key);
    },
    _dump() {
      return Object.fromEntries(store);
    },
  };
}

let failures = 0;
function check(label, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    failures++;
    console.log(`FAIL ${label}\n  got:      ${a}\n  expected: ${e}`);
  } else {
    console.log(`ok   ${label}`);
  }
}

// --- window: should always be a Monday..Sunday 7-day span, "right now" ---
const win = nextWeekWindowBrisbane();
const startD = new Date(win.start + "T00:00:00Z");
const endD = new Date(win.end + "T00:00:00Z");
const spanDays = Math.round((endD - startD) / 86400000);
check("window span is 6 days apart (7 days inclusive)", spanDays, 6);
check("window start is a Monday", startD.getUTCDay(), 1);
check("window end is a Sunday", endD.getUTCDay(), 0);
console.log(`  (window = ${win.start} .. ${win.end})`);

check("WEEK_COUNT is 4 (one month of rolling weeks)", WEEK_COUNT, 4);

// --- the exact scenario Cainan described: today is Monday 28 Dec 2026 ---
// Week 0 must start TODAY, not skip ahead a full week, since today already
// is a Monday - this was the bug being fixed here.
const mondayRef = new Date("2026-12-28T01:00:00Z"); // just after midnight Brisbane
check("week 0 from a Monday reference starts that same day", nextWeekWindowBrisbane(0, mondayRef), {
  start: "2026-12-28",
  end: "2027-01-03",
});
check("week 1 from a Monday reference", nextWeekWindowBrisbane(1, mondayRef), {
  start: "2027-01-04",
  end: "2027-01-10",
});
check("week 2 from a Monday reference", nextWeekWindowBrisbane(2, mondayRef), {
  start: "2027-01-11",
  end: "2027-01-17",
});
check("week 3 (a month out) from a Monday reference", nextWeekWindowBrisbane(3, mondayRef), {
  start: "2027-01-18",
  end: "2027-01-24",
});

// --- a week later: the check-in runs on Sunday 3 Jan 2027. The current
// week (28 Dec - 3 Jan) is about to end, so week 0 must roll forward to
// Monday 4 Jan, and the new far week (a month out) must be 25-31 Jan. ---
const sundayRef = new Date("2027-01-03T01:00:00Z");
check("week 0 from the following Sunday rolls forward to the next Monday", nextWeekWindowBrisbane(0, sundayRef), {
  start: "2027-01-04",
  end: "2027-01-10",
});
check("week 3 from the following Sunday is the new far week Cainan expects", nextWeekWindowBrisbane(3, sundayRef), {
  start: "2027-01-25",
  end: "2027-01-31",
});

// --- addDays helper ---
check("addDays adds across a month boundary", addDays("2026-12-28", 6), "2027-01-03");
check("addDays(0) is a no-op", addDays("2027-01-18", 0), "2027-01-18");

// --- build sample ICS events dated inside that window ---
const toIcsDate = (dateStr) => dateStr.replace(/-/g, "");
const wedDate = new Date(startD);
wedDate.setUTCDate(wedDate.getUTCDate() + 2); // Wednesday of the window
const wedIcs = toIcsDate(wedDate.toISOString().slice(0, 10));

const sampleIcs = `BEGIN:VCALENDAR
BEGIN:VEVENT
UID:1
DTSTART;TZID=Australia/Brisbane:${wedIcs}T190000
SUMMARY:Cainan Russell Solo @ The Fitzgerald Bar
LOCATION:12 Beach Rd\\, Surfers Paradise
END:VEVENT
BEGIN:VEVENT
UID:2
DTSTART:${wedIcs}T090000Z
SUMMARY:Booked
END:VEVENT
BEGIN:VEVENT
UID:3
DTSTART;TZID=Australia/Brisbane:${wedIcs}T200000
SUMMARY:Cainan - Smith Family Wedding
CLASS:PRIVATE
LOCATION:Somewhere private
END:VEVENT
END:VCALENDAR`;

const events = parseIcs(sampleIcs);
check("parsed 3 events", events.length, 3);

const [pub, booked, weddingWithCainan] = events;
check("public event date", pub.date, wedDate.toISOString().slice(0, 10));
check("public event local time (TZID)", pub.time, "7PM");
check("public event location unescaped", pub.location, "12 Beach Rd, Surfers Paradise");

const filteredPub = filterForPublic(pub);
check("title with 'cainan' and no hide-word shows in full, with Cainan's name stripped out of the venue", filteredPub, {
  status: "confirmed",
  date: pub.date,
  venue: "The Fitzgerald Bar",
  time: "7PM",
  location: "12 Beach Rd, Surfers Paradise",
});

check("plain 'Booked' title filters to booked, nothing else", filterForPublic(booked), {
  status: "booked",
  date: booked.date,
});

check("'wedding' keyword hides even though 'cainan' is also in the title", filterForPublic(weddingWithCainan), {
  status: "booked",
  date: weddingWithCainan.date,
});

// --- every "always hide" keyword, each tested on its own ---
const hideWords = ["wedding", "corporate", "christmas party", "private", "anniversary", "engagement", "birthday"];
hideWords.forEach((word) => {
  const fakeEvent = { title: `Some Event (${word})`, date: "2027-01-05" };
  check(`hide-keyword "${word}" forces booked`, filterForPublic(fakeEvent), { status: "booked", date: "2027-01-05" });
});

// --- a title with no name, no hide-word, and no recognised venue word
// defaults to booked (e.g. a venue not yet on the known-venues list) ---
check("unrecognised venue-only title defaults to booked (not yet on the venue list)", filterForPublic({
  title: "Nobbys Beach Holiday Village",
  date: "2027-01-06",
}), { status: "booked", date: "2027-01-06" });

// --- someone else's name alone (no hide-word, no 'cainan', no venue word) also defaults to booked ---
check("a stranger's name alone defaults to booked", filterForPublic({
  title: "Sarah & Tom",
  date: "2027-01-07",
}), { status: "booked", date: "2027-01-07" });

// --- a bare venue name, with no 'cainan', shows in full via the venue-word list ---
check("a bare known-venue title shows in full even without 'cainan'", filterForPublic({
  title: "The Grand Hotel",
  time: "8PM",
  date: "2027-01-10",
}), { status: "confirmed", date: "2027-01-10", venue: "The Grand Hotel", time: "8PM" });

// --- a hide-word still wins even when a venue word is also in the title ---
check("hide-keyword beats a venue word in the same title", filterForPublic({
  title: "Wedding at The Grand Hotel",
  date: "2027-01-11",
}), { status: "booked", date: "2027-01-11" });

// --- a venue rename always overrides whatever the calendar/location
// actually calls the place, however the venue name was reached (here,
// via the location field's first segment) ---
check("applyVenueRename shortens the long name to how Cainan actually refers to it", applyVenueRename("North Burleigh Surf Life Saving Supporters Club"), "North Burleigh Surf Club");
check("applyVenueRename matches case-insensitively", applyVenueRename("north burleigh surf life saving supporters club"), "North Burleigh Surf Club");
check("applyVenueRename leaves an unrelated venue name untouched", applyVenueRename("Local Burleigh"), "Local Burleigh");
check("a renamed venue comes out of the full filter pipeline already shortened", filterForPublic({
  title: "Cainan Russell Solo",
  location: "North Burleigh Surf Life Saving Supporters Club, 293 The Esplanade, Miami QLD 4220, Australia",
  time: "5PM",
  endTime: "8PM",
  date: "2027-01-22",
}), { status: "confirmed", date: "2027-01-22", venue: "North Burleigh Surf Club", time: "5PM-8PM", location: "293 The Esplanade, Miami QLD 4220" });

// --- Cainan's real examples: venue name + time range extraction,
// his own name stripped out entirely, country suffix dropped ---
check('"Local - Cainan" at a venue-first location becomes just the venue, with a time range', filterForPublic({
  title: "Local - Cainan",
  location: "Local Burleigh, 1744 Gold Coast Hwy, Burleigh Heads QLD 4220, Australia",
  time: "4:30PM",
  endTime: "7:30PM",
  date: "2027-01-05",
}), {
  status: "confirmed",
  date: "2027-01-05",
  venue: "Local Burleigh",
  time: "4:30PM-7:30PM",
  location: "1744 Gold Coast Hwy, Burleigh Heads QLD 4220",
});

check('"Cainan Russell Solo @ Middle Green" with a street-only location falls back to the title\'s "@" venue', filterForPublic({
  title: "Cainan Russell Solo @ Middle Green",
  location: "720-768 Middle Rd, Greenbank QLD 4124",
  time: "1PM",
  endTime: "4PM",
  date: "2027-01-06",
}), {
  status: "confirmed",
  date: "2027-01-06",
  venue: "Middle Green",
  time: "1PM-4PM",
  location: "720-768 Middle Rd, Greenbank QLD 4124",
});

check("a venue-first location with no end time just shows the start time, Cainan's name never appears", filterForPublic({
  title: "Cainan Russell Solo@Goldies",
  location: "Goldie's Tavern West End, Merivale St, South Brisbane QLD 4101, Australia",
  time: "4PM",
  date: "2027-01-07",
}), {
  status: "confirmed",
  date: "2027-01-07",
  venue: "Goldie's Tavern West End",
  time: "4PM",
  location: "Merivale St, South Brisbane QLD 4101",
});

// --- a dollar figure anywhere in the title or location is always stripped out ---
check("dollar figure stripped out even after venue extraction falls back to the title", filterForPublic({
  title: "Cainan @ The Local",
  location: "42 Smith St, $300 bond required",
  time: "6PM",
  date: "2027-01-08",
}), { status: "confirmed", date: "2027-01-08", venue: "The Local", time: "6PM", location: "42 Smith St, bond required" });

// --- direct checks on the extraction helpers themselves ---
check('stripCainanName strips the name and leftover punctuation', stripCainanName("Cainan - The Local"), "The Local");
check('extractVenue falls all the way back to the stripped title when there is no location and no "@"', extractVenue({
  title: "Cainan Solo Night",
}), { venue: "Night", venueFromLocation: false });
check("displayLocation leaves an unrelated location untouched when the venue came from the title", displayLocation({
  location: "42 Smith St, Sometown QLD 4000",
}, false), "42 Smith St, Sometown QLD 4000");

// UTC 'Z' time converts correctly to Brisbane (UTC+10): 09:00Z -> 7PM
check("UTC Z 09:00 -> 7PM Brisbane", parseDtValue(`${wedIcs}T090000Z`, []).time, "7PM");

// --- Monday's rollover job: drop finished weeks, add the confirmed one ---
{
  const published = [
    { weekOf: "2026-12-28", days: [{ status: "booked", date: "2026-12-29" }] }, // about to finish
    { weekOf: "2027-01-04", days: [] },
    { weekOf: "2027-01-11", days: [] },
    { weekOf: "2027-01-18", days: [] },
  ];
  const confirmed = [{ weekOf: "2027-01-25", days: [{ status: "booked", date: "2027-01-26" }] }];
  const kv = makeFakeKv({ published: JSON.stringify(published), confirmed: JSON.stringify(confirmed) });
  const env = { GIGS_KV: kv };

  // "Today" is Monday 4 Jan - the 28 Dec week has now fully finished.
  await rollPublishedWeeks(env, new Date("2027-01-04T01:00:00Z"));

  const result = await readPublished(env);
  check("rollover drops the finished week and appends the confirmed one", result.map((w) => w.weekOf), [
    "2027-01-04",
    "2027-01-11",
    "2027-01-18",
    "2027-01-25",
  ]);
  check("rollover clears the confirmed queue after publishing it", await env.GIGS_KV.get("confirmed"), null);
}

// --- Monday's rollover job when nothing was confirmed that week ---
{
  const published = [
    { weekOf: "2026-12-28", days: [] },
    { weekOf: "2027-01-04", days: [] },
  ];
  const kv = makeFakeKv({ published: JSON.stringify(published) });
  const env = { GIGS_KV: kv };
  await rollPublishedWeeks(env, new Date("2027-01-04T01:00:00Z"));
  const result = await readPublished(env);
  check("with nothing confirmed, the finished week still drops and nothing new is added", result.map((w) => w.weekOf), [
    "2027-01-04",
  ]);
}

// --- a confirmed week that matches an already-published weekOf replaces it, not duplicates it ---
{
  const published = [
    { weekOf: "2027-01-04", days: [{ status: "booked", date: "2027-01-05" }] },
  ];
  const confirmed = [{ weekOf: "2027-01-04", days: [{ status: "confirmed", date: "2027-01-05", venue: "Corrected" }] }];
  const kv = makeFakeKv({ published: JSON.stringify(published), confirmed: JSON.stringify(confirmed) });
  const env = { GIGS_KV: kv };
  await rollPublishedWeeks(env, new Date("2027-01-01T01:00:00Z")); // still mid-week, nothing has finished yet
  const result = await readPublished(env);
  check("re-confirming the same week replaces it rather than duplicating it", result, [
    { weekOf: "2027-01-04", days: [{ status: "confirmed", date: "2027-01-05", venue: "Corrected" }] },
  ]);
}

// --- regression: a leftover non-array "confirmed" value (the old,
// pre-rolling-4-week shape was a single { weekOf, days } object, not an
// array) must never crash a confirm or a rollover - it should just be
// treated as if nothing was queued. This is exactly what broke the real
// site: a POST to /api/gigs/confirm came back "existing.filter is not a
// function" because of stale data left over from before the rebuild. ---
{
  const kv = makeFakeKv({ confirmed: JSON.stringify({ weekOf: "2026-12-07", days: [] }) });
  const env = { GIGS_KV: kv };
  const result = await readConfirmed(env);
  check("readConfirmed treats a leftover non-array value as empty, not a crash", result, []);
}

{
  const kv = makeFakeKv({ confirmed: JSON.stringify({ weekOf: "2026-12-07", days: [] }) });
  const env = { GIGS_KV: kv };
  const request = {
    json: async () => ({ weeks: [{ weekOf: "2027-01-25", days: [{ status: "booked", date: "2027-01-26" }] }] }),
  };
  const response = await handleConfirm(request, env);
  const body = await response.json();
  check("confirming against a leftover non-array 'confirmed' value succeeds instead of erroring", body.ok, true);
  check("the new week is queued correctly despite the stale leftover data", body.queued, [
    { weekOf: "2027-01-25", days: [{ status: "booked", date: "2027-01-26" }] },
  ]);
}

{
  const published = [{ weekOf: "2026-12-28", days: [] }];
  // Leftover non-array junk in "confirmed" from before the rebuild.
  const kv = makeFakeKv({
    published: JSON.stringify(published),
    confirmed: JSON.stringify({ weekOf: "2026-12-07", days: [] }),
  });
  const env = { GIGS_KV: kv };
  // Nothing should throw, and since nothing *valid* was confirmed, the
  // still-current published week should simply be carried forward.
  await rollPublishedWeeks(env, new Date("2026-12-28T01:00:00Z"));
  const result = await readPublished(env);
  check("rollover survives a leftover non-array 'confirmed' value without crashing", result.map((w) => w.weekOf), [
    "2026-12-28",
  ]);
}

// --- /api/gigs/publish-now: forces the Monday rollover immediately,
// instead of waiting for the Worker's own 1am cron - needed on a
// bootstrap, or any time something's been confirmed and shouldn't have
// to sit in the queue for up to a week before it's actually visible. ---
{
  const published = [{ weekOf: "2026-12-28", days: [] }];
  const confirmed = [{ weekOf: "2027-01-25", days: [{ status: "booked", date: "2027-01-26" }] }];
  const kv = makeFakeKv({ published: JSON.stringify(published), confirmed: JSON.stringify(confirmed) });
  const env = { GIGS_KV: kv, ADMIN_TOKEN: "test-token" };

  const unauthed = await worker.fetch(
    new Request("https://example.com/api/gigs/publish-now", { method: "POST" }),
    env
  );
  check("publish-now rejects a request with no admin token", unauthed.status, 401);
  check("publish-now leaves 'published' untouched when rejected", (await readPublished(env)).map((w) => w.weekOf), [
    "2026-12-28",
  ]);

  const authed = await worker.fetch(
    new Request("https://example.com/api/gigs/publish-now", {
      method: "POST",
      headers: { Authorization: "Bearer test-token" },
    }),
    env
  );
  const body = await authed.json();
  check("publish-now succeeds with the right admin token", body.ok, true);
  check("publish-now immediately rolls the confirmed week into 'published'", body.weeks.map((w) => w.weekOf), [
    "2026-12-28",
    "2027-01-25",
  ]);
  check("publish-now actually wrote that to KV, not just the response", (await readPublished(env)).map((w) => w.weekOf), [
    "2026-12-28",
    "2027-01-25",
  ]);
}

// --- Instagram feed ---
{
  const realFetch = global.fetch;

  // A tiny router for fake fetch responses, keyed by a snippet of the URL.
  function stubFetch(routes) {
    global.fetch = async (url) => {
      const key = Object.keys(routes).find((k) => String(url).includes(k));
      if (!key) throw new Error("Unexpected fetch call: " + url);
      const r = routes[key];
      return {
        ok: r.ok !== false,
        json: async () => r.body,
      };
    };
  }

  // No token saved yet -> public endpoint reports not connected, nothing crashes.
  {
    const kv = makeFakeKv({});
    const env = { GIGS_KV: kv };
    const res = await handlePublicInstagram(env);
    const body = await res.json();
    check("public Instagram endpoint with nothing connected yet", body, { connected: false, items: [] });

    const refreshResult = await refreshInstagramIfNeeded(env);
    check("refreshing with no token saved is a safe no-op", refreshResult, { ok: true, connected: false, note: "No Instagram token saved yet." });
  }

  // A fresh (recent) token: media gets fetched, token itself is left alone.
  {
    const kv = makeFakeKv({
      instagram_token: JSON.stringify({ access_token: "tok-1", obtained_at: Date.now(), user_id: "123" }),
    });
    const env = { GIGS_KV: kv };
    stubFetch({
      "graph.instagram.com/me/media": { body: { data: [{ id: "a" }, { id: "b" }] } },
    });
    const result = await refreshInstagramIfNeeded(env);
    check("refresh with a fresh token fetches media", result, { ok: true, connected: true, count: 2 });
    const savedToken = await readInstagramToken(env);
    check("a fresh token is left untouched (not refreshed yet)", savedToken.access_token, "tok-1");
    const res = await handlePublicInstagram(env);
    const body = await res.json();
    check("public endpoint now reports connected with the fetched posts", body, {
      connected: true,
      items: [{ id: "a" }, { id: "b" }],
    });
  }

  // An old (due-for-refresh) token: gets refreshed before fetching media.
  {
    const old = Date.now() - 50 * 24 * 60 * 60 * 1000; // 50 days old
    const kv = makeFakeKv({
      instagram_token: JSON.stringify({ access_token: "tok-old", obtained_at: old, user_id: "123" }),
    });
    const env = { GIGS_KV: kv };
    stubFetch({
      "graph.instagram.com/refresh_access_token": { body: { access_token: "tok-refreshed", expires_in: 5183944 } },
      "graph.instagram.com/me/media": { body: { data: [{ id: "c" }] } },
    });
    await refreshInstagramIfNeeded(env);
    const savedToken = await readInstagramToken(env);
    check("a 50-day-old token gets refreshed", savedToken.access_token, "tok-refreshed");
  }

  // Full OAuth callback: code -> short-lived -> long-lived -> saved, media pulled in immediately.
  {
    const kv = makeFakeKv({});
    const env = { GIGS_KV: kv, INSTAGRAM_APP_ID: "app-id", INSTAGRAM_APP_SECRET: "app-secret" };
    stubFetch({
      "api.instagram.com/oauth/access_token": { body: { access_token: "short-lived", user_id: "123" } },
      "graph.instagram.com/access_token": { body: { access_token: "long-lived", expires_in: 5183944 } },
      "graph.instagram.com/me/media": { body: { data: [{ id: "d" }] } },
    });
    const url = new URL("https://cainan-website.example.com/api/instagram/oauth-callback?code=one-time-code");
    const res = await handleInstagramOauthCallback(url, env);
    check("oauth callback succeeds", res.status, 200);
    const savedToken = await readInstagramToken(env);
    check("oauth callback saves the exchanged long-lived token", savedToken.access_token, "long-lived");
    const publicRes = await handlePublicInstagram(env);
    const publicBody = await publicRes.json();
    check("oauth callback also pulls media in immediately, not just on the next cron", publicBody, {
      connected: true,
      items: [{ id: "d" }],
    });
  }

  // Missing app credentials -> clear error, nothing saved.
  {
    const kv = makeFakeKv({});
    const env = { GIGS_KV: kv }; // no INSTAGRAM_APP_ID / SECRET set
    const url = new URL("https://cainan-website.example.com/api/instagram/oauth-callback?code=abc");
    const res = await handleInstagramOauthCallback(url, env);
    check("oauth callback without app credentials fails clearly instead of crashing", res.status, 400);
  }

  global.fetch = realFetch;
}

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
