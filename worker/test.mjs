// Quick, local sanity test for the iCal parsing + privacy-filter logic.
// Run with: node worker/test.mjs
import { parseIcs, filterForPublic, nextWeekWindowBrisbane, parseDtValue } from "./index.js";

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

// --- window: should always be a Monday..Sunday 7-day span ---
const win = nextWeekWindowBrisbane();
const startD = new Date(win.start + "T00:00:00Z");
const endD = new Date(win.end + "T00:00:00Z");
const spanDays = Math.round((endD - startD) / 86400000);
check("window span is 6 days apart (7 days inclusive)", spanDays, 6);
check("window start is a Monday", startD.getUTCDay(), 1);
check("window end is a Sunday", endD.getUTCDay(), 0);
console.log(`  (window = ${win.start} .. ${win.end})`);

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
check("title with 'cainan' and no hide-word shows in full", filteredPub, {
  status: "confirmed",
  date: pub.date,
  venue: "Cainan Russell Solo @ The Fitzgerald Bar",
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

// --- a dollar figure in the title or location is always stripped out ---
check("dollar figure stripped from a shown venue title", filterForPublic({
  title: "Cainan Solo - $450",
  date: "2027-01-08",
}), { status: "confirmed", date: "2027-01-08", venue: "Cainan Solo -" });

check("dollar figure stripped from a shown location", filterForPublic({
  title: "Cainan @ The Local",
  location: "$300 deposit paid, 42 Smith St",
  date: "2027-01-09",
}), { status: "confirmed", date: "2027-01-09", venue: "Cainan @ The Local", location: "deposit paid, 42 Smith St" });

// UTC 'Z' time converts correctly to Brisbane (UTC+10): 09:00Z -> 7PM
check("UTC Z 09:00 -> 7PM Brisbane", parseDtValue(`${wedIcs}T090000Z`, []).time, "7PM");

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
