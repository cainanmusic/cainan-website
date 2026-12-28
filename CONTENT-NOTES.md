# Content rules for this site

Standing rules agreed with Cainan. Any Claude session working on this project
should follow these without needing to be told again.

- **No em dashes (—) or en dashes (–) anywhere in site content.** Use a comma,
  a full stop, a colon, or rewrite the sentence instead. Hyphens in compound
  words (e.g. "well-known") are fine, this is only about dash punctuation
  used as a pause.
- **No yellow (#FFB20F) on the website.** Yellow is social-media-only, per the
  brand book. Site palette is red, black, white, and greys only.
- **Brand book red values:** primary red `#A30000` (`--color-red` in
  style.css) for all main uses (buttons, links, accents, red announcement
  bar). Hover/secondary red `#7A0000` (`--color-red-bright`) for button
  hovers, link hovers, and anywhere else a secondary shade is needed. Both
  are CSS variables, never hardcode a hex red in markup, if the brand book
  changes either value, update the variable once in style.css and it
  cascades everywhere.
- Page/nav title is "Events" (file: events.html), not "Private Functions".
  Decided 2026-12-27: "Private Functions" (and plain "Functions") reads as
  invite-only bookings and doesn't naturally stretch to cover markets and
  fetes, which are public, not private. "Events" is the broadest natural
  umbrella and matches the old Squarespace site's own URL (/events), which
  already covered corporate functions, Christmas parties, private parties,
  birthdays and engagement parties. This one page is meant to cover all of
  that plus markets and fetes (weddings keep their own separate page). The
  enquiry form's "Event type" dropdown still has a `private-function` option
  labelled "Private Function" alongside "Corporate Function" (see below);
  that's a deliberate, separate decision (lead categorisation, not the page
  title) and was left as-is.
- Fonts: Figtree italic, weight 900, all-caps (all headings: h1/h2/h3/
  .heading), Figtree regular weights (body copy/buttons), Reenie Beanie
  (accent/handwritten lines). All free Google Fonts. Anybody was the
  original heading font but Cainan didn't like it (2026-12-27) and it's
  been dropped from the site entirely (removed from the Google Fonts
  @import too) in favour of Figtree italic 900 for headings, matching
  the body font family for a more unified look. Both are set via the
  --font-heading / --font-body CSS variables, so any future heading
  font change is a one-line swap in style.css.
- Design direction (as of 2026-12-27): blending freshman.tv (full-bleed dark
  cinematic hero, huge bold wordmark, bracketed handwritten tagline, minimal
  chrome, dotted section separators) with outline.global (dark theme, bold
  condensed all-caps headlines, red pill buttons with arrow icons, grayscale
  photography, centred logo in header, slim red announcement bar up top).
  Rejected: the hand-circled keyword accent on headline text (tried, user
  did not like it, removed).
- Header: centred CAINAN wordmark logo (images/logo/cainan-white.svg) with
  nav split either side (left: Weddings, Events, Original Music;
  right: Song List, Gigs + a Contact button). No "Home" nav link since the
  logo click goes home; footer nav still lists Home for completeness.
  Announcement bar above the header links straight to the Original Music
  page ("Listen").
- Real logo files supplied 2026-12-27 to images/logo/ (primary wordmark,
  secondary C-mark, favicon, each in black/white/red). Favicon in use:
  cainan-favicon-red.svg. Doodle set still in progress, to be added later.
- Full client testimonials captured in content/testimonials.md (11 total).
  Homepage shows 3 short pull-quotes (Bryeanne, Bronson & Kirtleigh, Sarah
  & James); the rest are reserved for a fuller reviews section on the
  Weddings page.
- Homepage hero lede and the enquiry form subtext are finalised (blended
  first-person copy; "Quick, easy way to check my availability for your
  date.").
- Footer logo and all footer social icons/pills are red by default (not
  grey), per Cainan's request to echo the red brand colour. Footer logo
  file: images/logo/cainan-secondary-red.svg.
- Footer social links wired to real profiles: Spotify
  (open.spotify.com/artist/2gw14R121ZheLA8KrVCrE0), YouTube
  (youtube.com/@cainanofficial), Apple Music
  (music.apple.com/us/artist/cainan/1695840294). Facebook is still a `#`
  placeholder until the new page (paired with @musicbycainan) is created.
- Quick-enquiry form is wired to Web3Forms (web3forms.com) via a client-side
  fetch to https://api.web3forms.com/submit, with the access key as a
  hidden field and a honeypot field for spam. Free plan: 250
  submissions/month, delivers to one recipient email. Domain restriction is
  a paid-only Web3Forms feature, so the form works the same on the
  cainan-website.cainan-b68.workers.dev test domain as it will once
  cainanmusic.com.au is pointed at it later. Confirmed working with a real
  live test submission 2026-12-27.
- Enquiry form's second dropdown is "Event type" (field name event_type),
  options: Wedding, Private Function, Corporate Function, Other.
- Homepage services section heading is "What I Do" / "Explore what I do
  for weddings, events and original music." The Events card's description
  was broadened (2026-12-27) to "Corporate events, birthdays, Christmas
  parties, markets and fetes" to match the renamed page's fuller scope.
- Homepage service cards now use real photos (images/homepage/), replacing
  the grey placeholder blocks: grayscale by default, full colour on hover
  (matches the outline.global-inspired grayscale photography direction).
  Files: gold-coast-wedding-musician-live-looping-porch.jpg (Weddings),
  cainan-corporate-event-live-music-gold-coast.jpg (Events, shot at the
  Swishcon26 conference), cainan-original-music-artist-cameron-
  whitcomb.jpg (Original Music). All cropped to 4:3, resized to 1200x900,
  compressed, with descriptive alt text and width/height set to avoid
  layout shift.
- Added SEO basics to index.html <head>: canonical link, Open Graph +
  Twitter card tags (currently pointing at the cainan-b68.workers.dev
  preview domain, with a TODO to switch to cainanmusic.com.au at DNS
  cutover), and a LocalBusiness JSON-LD structured data block (name,
  description, image, areaServed, sameAs social links) for richer Google
  search listings.
- Hero accent line is "[ hey, i'm cainan ]" (replaced "the next chapter",
  which didn't make sense with no prior setup).
- contact.html built (first inner page). Reuses the same header/footer and
  the .cta-band/.enquiry-wrap layout as the homepage's quick enquiry
  section, with a new .page-header section (dark, centred, no hero media)
  for inner pages that don't need a full-bleed hero. Left column has
  direct contact details (phone 0448 646 166, from the old Squarespace
  contact page; email), right column has a fuller contact form (adds
  phone + makes the message field required) wired to the same Web3Forms
  access key, with a different hidden "subject" field so enquiries from
  this page are distinguishable in the inbox from the homepage's quick
  form. Same Event type dropdown as the homepage form.
- contact.html page header now uses a real black-and-white photo
  background (images/contact/cainan-live-acoustic-performance-black-white
  .jpg, a live on-stage shot) instead of plain black, with a dark gradient
  overlay for text legibility. A separate 1200x630 crop of the same photo
  (...-social.jpg) is used for the page's own og:image/twitter:image
  social-preview tags, replacing the homepage photo that was there before.
- Form field alignment fix (applies sitewide to .enquiry-form): added
  width: 100% to inputs/selects/textareas (grid items don't reliably
  stretch to fill their column for native form controls across browsers)
  plus a custom dropdown arrow since native <select> styling was removed
  via appearance: none for consistent sizing with text inputs.
- Brand book red values confirmed: primary #A30000 stays the same, hover/
  secondary red changed from an earlier placeholder #D4342E to the brand
  book's #7A0000. Both are CSS variables (--color-red, --color-red-bright)
  so this was a single-line change that cascades everywhere (buttons,
  link hovers, accent text, footer).
- song-list.html built. Structure: page header (plain dark, no photo),
  "Popular Picks" section with four highlight cards (Aisle, Friday Night,
  Chilled Sunday, First Dance songs, pulled from the old Squarespace
  /songlist page), then a "Full Song List" section that is just a short
  intro and a button through to full-song-list.html (a separate page,
  mirroring the old site's "View Full Song List A-Z" link to /by-song-
  name), then a closing CTA back to the contact page. Every song pair
  everywhere on the site (highlight cards and the full list) displays as
  "Title | Artist" using a .song-sep span between the two.
- full-song-list.html built as its own page (not in main nav/footer, only
  reachable via the button on song-list.html, matching how the old site
  only linked to /by-song-name from a button, not the nav). Has its own
  page header, a "Back to Song List" link, then the full A-Z list (295
  songs, pulled from the old /by-song-name page) in a 3-column layout with
  a live client-side search/filter box (vanilla JS, no backend) that
  filters by song or artist as you type, then the same closing "Don't See
  Your Song?" CTA as song-list.html. When migrating the list, fixed
  several typos from the old site where an artist name was spelled
  correctly elsewhere in the same list but wrong in one spot: Ed Sheeran
  ("Ed Sheran" on Collide), Niall Horan ("Nial Horan" on Paper Houses),
  Britney Spears ("Brittany Spears"), Christina Perri ("Christina Perry"
  on Jar Of Hearts), The Weeknd ("The Weekend", two spots), Death Cab for
  Cutie ("Death Cab Cuties"), plus a few clear word-level typos (Wreckage,
  not "Wreakage"; Just Like Heaven, not "Just Live Heaven"; Love In Slow
  Motion, not "Love In Slow Montion"). Worth a skim by Cainan since this
  is his real repertoire data.
- song-list.html is now one continuous dark page, inspired by outline.
  global/academy: a single gradient (.song-list-main, applied to the
  page's <main>) runs from the hero all the way down through "Popular
  Picks", the "Full Song List" link section and the closing "Don't See
  Your Song?" band to the footer, red glow at the very top fading into
  near-black and staying dark the whole way down so there is no white
  block and no hard seam anywhere on the page. Popular Picks cards are
  now translucent dark cards (rgba(255,255,255,0.05) with a faint
  border) instead of light grey, matching the dark theme. No watermark
  text (an earlier ghosted "SONGS" wordmark was tried and removed per
  Cainan's call; if a watermark is wanted later it should be the actual
  CAINAN logo mark, not text, but the current preference is none at
  all). This same .song-list-main / .song-hero treatment was later
  extended to full-song-list.html too (see below); Contact's
  .page-header is the only page still on the original light-header
  pattern.
- Cainan is considering recording cover versions of some setlist songs
  and wants to eventually display them on the song list page somehow.
  Nothing built yet, revisit once he has footage/audio to work with.
- New reusable secondary button style: `.btn-handwritten` (in style.css,
  alongside the other button classes). Text set in Reenie Beanie with a
  thin, hand-drawn SVG underline (a gently wavy stroke with a little
  pen-overshoot flourish at the start) instead of the solid red pill.
  Designed for dark/near-black backgrounds. Currently used once, for the
  "Get In Touch" button on song-list.html's closing CTA band; the
  identical CTA band on full-song-list.html still uses the regular solid
  `.btn-solid` pill (not changed, wasn't asked). Fine to reuse
  `.btn-handwritten` elsewhere later if Cainan likes the look.
- full-song-list.html redesigned (2026-12-27) to match song-list.html's
  dark theme: now uses .song-list-main / .song-hero too, so it's one
  continuous dark gradient from the header all the way through the full
  295-song A-Z list to the footer (no white section anywhere on the
  page). The search box was restyled as a dark rounded pill with a
  magnifying-glass icon (referencing the LSKD site), placeholder text
  "Search Songs...". The live song count and "Back to Song List" link
  were kept, just recoloured for the dark background. Its closing CTA
  was later simplified (same day) from a heading + paragraph + button
  into one line: "Get In Touch to discuss your setlist.", with "Get In
  Touch" as a `.btn-handwritten.btn-handwritten-accent` link (red,
  rather than the usual white) and the rest of the sentence in plain
  white body text. See the `.btn-handwritten` note below for the
  shared underline fix.
- `.btn-handwritten` underline fix (2026-12-27): the squiggle SVG had no
  explicit width/height attributes, so browsers fell back to the default
  replaced-element intrinsic size (300x150) when sizing the flex column,
  stretching the button much wider than the actual text and making the
  underline overhang a long way past "Get In Touch" on both sides.
  Switched the component from a flex column to position:relative +
  inline-block with the underline absolutely positioned beneath the
  text, so the box (and the underline) now hug the text's real width,
  leaving only the small hand-drawn overshoot flourish at the start.
  This is the standard now for every button in this style, present and
  future. Also added a `.btn-handwritten-accent` modifier (red text
  instead of white, sized relative to its surrounding text in em) for
  using the style inline within a sentence, as on full-song-list.html's
  CTA above.
- song-list.html's closing CTA (2026-12-27) changed from stacked/centred
  to a two-column layout (`.cta-split`, in style.css): the "Don't See
  Your Song?" heading and paragraph left-aligned on the left (capped at
  640px so the heading stays on one line), the handwritten "Get In
  Touch" button vertically centred close alongside on the right (not
  pushed to the far edge). Drops back to a single centred stacked
  column under 700px. full-song-list.html's CTA is unaffected (different
  markup, the one-line sentence version).
- Pages still to build: original-music.html, gigs.html. Both are already
  linked from nav/footer so will 404 until built. Gigs is the natural
  home for public performances (markets, fetes, pub gigs) if any content
  doesn't end up folded into events.html instead.
- **Pricing years: use next calendar year, not the current one.** Cainan
  explicitly asked (2026-12-28) for all package/pricing references to say
  "2027" instead of "2026", and for this to apply to all future content
  too, not just events.html. Treat this as a standing rule: when quoting a
  package price, use the year ahead of today's date (i.e. check the date
  and bump it each January), not whatever year it currently is.
- events.html built (2026-12-27/28): completely new page, redesigned from
  scratch per the "Events" rename. Full content/layout history:
  - Uses the same `.song-list-main` / `.song-hero` continuous dark
    gradient treatment as the Song List pages (not Contact's lighter
    `.page-header`), reusing those classes as-is rather than renaming
    them, even though they're now used across 3 pages.
  - Layout takes inspiration from outline.global's agency/academy/talent
    pages (per Cainan's request): hero, an event-types section (photo +
    dashed list), a photo gallery, a "performance videos" section, a
    3-tier pricing section (`.package-grid`, middle "3 Hour Set" card
    highlighted red with a "Most Popular" badge, same trick as Academy's
    middle stat tile), an FAQ accordion with a rotating +/x toggle
    (`<details>`/`<summary>`, no JS needed for the toggle itself), and a
    closing CTA using the existing `.btn-handwritten` button.
  - The old Squarespace /events page's "3 Hour Set" package Inclusions
    text was actually wedding content (aisle song, signing the registry),
    almost certainly a template-reuse bug on the old site. Not copied
    over; rewritten as generic function content instead ("a mix of
    background and upbeat songs to suit the night").
  - The old site's embedded "Check your date" form and its 7-photo
    carousel/2 YouTube videos were not rebuilt as-is: the form would
    duplicate the existing Contact page form, so every CTA on this page
    just links to contact.html instead. The photo/video content was
    later supplanted by Cainan's own `events-images` folder (see below).
  - Photos: Cainan supplied 11 real event photos (camera originals,
    13-21MB each) in a local `events-images` folder. 7 were selected for
    variety (Swishcon26 conference stage, an intimate bar gig with
    string lights, a daytime rooftop set, an outdoor marquee function, a
    moody red-lit close-up, a wide conference-crowd shot, and a stage
    shot with his name on the screen), resized to a 1600px long edge and
    compressed to ~100-220KB JPEGs, saved under `images/events/` with
    descriptive keyword-rich filenames (e.g.
    `cainan-corporate-conference-stage-performance.jpg`) and matching alt
    text for SEO. The page's og:image/twitter:image uses the strongest of
    these (the Swishcon26 stage portrait) instead of the homepage's
    corporate-event photo. A 9th photo (`DSC06951`, a private function
    shot, dressed smart against an exposed brick wall) was added later
    (2026-12-28) as `cainan-private-function-live-music-gold-coast.jpg`,
    bringing the gallery to 8 photos total. 3 of the originally-supplied
    photos are still in the local `events-images` folder, unused, in
    case Cainan wants to swap any in later.
  - Gallery layout: final decision is the Bento Box option (2026-12-28),
    an explicit, hand-placed CSS Grid (`.gallery-grid`, 6 columns x 4
    rows of 160px, each `.gallery-item` given a `.t1`-`.t8` class with
    exact `grid-column`/`grid-row` spans), gapless at exactly 8 photos.
    This was chosen over 3 other options that were built and
    screenshotted for comparison: Clean Even Grid (uniform tiles),
    Featured + Grid (two hero tiles + a strip), and Masonry Columns
    (CSS `columns`, native aspect ratios, but can leave a trailing gap
    at odd photo counts). If the photo count ever changes again, the
    `.t1`-`.t8` grid areas need to be re-planned by hand to stay gapless
    (they don't auto-reflow); re-use the same approach (explicit
    grid-column/grid-row spans summing to exactly fill every row of the
    grid) rather than switching back to `grid-auto-flow: dense`, which
    is what caused the original dead-space complaint. No captions/text
    overlays on the photos, Cainan explicitly didn't want them.
  - Gallery lightbox: click (or Enter/Space) any gallery photo to open a
    full-screen, full-colour lightbox with prev/next arrows, a counter
    ("3 / 8"), Escape to close, arrow-key navigation, and click-outside
    to close. Vanilla JS, no library, consistent with the rest of the
    site. Hover-to-colour on the grid thumbnails themselves (grayscale to
    full colour) reuses the same pattern as the homepage service cards.
  - Performance videos section ("See Me In Action"): 3 placeholder
    slots (diagonal-stripe placeholder, same visual language as
    `.media-placeholder` elsewhere) in a horizontal 16:9 aspect ratio
    (confirmed final, 2026-12-28, since Cainan is filming the covers on
    a camera, not vertically on a phone). Swap each `.video-placeholder`
    for a real `<video>`/embed once footage is supplied; keep the 16:9
    box unless he switches to filming vertically later.
  - Pricing: 3 packages, 2 Hour Set ($550), 3 Hour Set ($750, "Most
    Popular"), Full Event up to 5 hours ($1,100). See the pricing-year
    rule above for which year to quote.
  - Package cards redesigned (2026-12-28), inspired by outline.global/academy's
    pricing-style cards: the whole `.package-card` is clickable (role="button",
    keyboard accessible), scales up slightly on hover
    (`transform: scale()`), and clicking anywhere on a card smooth-scrolls
    to the quick-enquiry form below and pre-selects that package in the
    form's dropdown (data-package attribute on each card, read by JS,
    matched against the form's `<select name="package">` option values:
    `2-hour` / `3-hour` / `full-event`).
    The middle "3 Hour Set" card ends up only a touch taller than the
    other two, but this is no longer done with a transform scale (several
    scale values were tried, from 1.06/1.095 down to 1.025/1.06, and all
    read as too big once Cainan compared them against a size he marked up
    by hand on a screenshot). `.package-card.featured` now sits at
    `transform: scale(1)` (only growing on hover, to `scale(1.06)`) and
    the size difference comes entirely from its own padding and content:
    it has one more bullet point than the other two cards (which makes it
    naturally taller even with identical padding), and its padding was
    then tightened below the other cards' (`22px 26px` vs `32px 28px`,
    plus a smaller gap between bullet points and a smaller margin under
    the description) specifically to claw back most of that natural
    height difference, landing on "just a touch bigger" rather than
    "clearly bigger". If this ever needs revisiting, don't reach for the
    transform scale again, adjust the featured card's own padding/spacing
    instead, that's the lever that actually controls its size now.
    The featured card lives inside its own `.package-featured-wrap` div
    together with its handwritten callout as a *sibling*, not a child, of
    the card. This decoupling is deliberate: it lets the card keep a
    normal centered transform-origin, so its hover-scale grows evenly in
    all directions rather than dragging the callout out of position, and
    `.package-grid` has `align-items: center` so the three cards (of
    different natural heights) line up on their vertical centre, letting
    the featured card overhang its neighbours evenly top and bottom
    (matching the outline.global reference) rather than only downward.
    The old white "Most Popular" pill badge was replaced with a Reenie
    Beanie handwritten `.package-callout`: on desktop, white text ("Most
    Popular", tilted) sitting above a white hand-drawn curved SVG arrow
    that dips down and touches the top of the card (same spirit as
    outline.global's "coming soon" annotation, which also uses a
    text-above-arrow layout). It needs real vertical clearance above the
    card to avoid overlapping the section-intro paragraph above
    (`.package-grid`'s `margin-top: 96px` exists for this, confirmed via
    bounding-box checks, don't shrink it without re-checking for overlap).
    On mobile (`≤900px`, single-column stack) there's no room for the
    arrow's clearance between stacked cards, so the callout instead sits
    directly on top of the card itself, like a stamp: top-right corner,
    tilted text only, arrow hidden (`display:none`), no extra margin
    needed above the card any more now that nothing floats above it.
    Colour is white in both cases (not the brand red) so it reads clearly
    against both the dark section background and the red card.
  - Quick enquiry form (`#eventEnquiry`, 2026-12-28): a new Web3Forms form
    at the very bottom of the page, same account/access key as the
    homepage's "Check My Date" form, replacing the old simple closing CTA
    button. Fields: name, email, event date, package (dropdown, pre-filled
    by clicking a package card above, see above), message. The generic
    "Enquire Now" button under the package grid and the page's closing CTA
    both now point to `#eventEnquiry` (smooth scroll, `scroll-behavior:
    smooth` is set globally) instead of linking out to contact.html. The
    hero's own "Enquire Now" button still links to contact.html, that
    wasn't changed. If Cainan ever wants this page's enquiries to land in a
    different inbox or with a different subject line, edit the hidden
    `subject`/`access_key` fields on this form only, the homepage form is
    separate.
  - events.html is considered feature-complete and was pushed live
    2026-12-28 (hero, event types, 8-photo bento gallery with lightbox,
    3 video placeholders, 3 pricing packages with click-to-enquire, a
    package-aware quick enquiry form, 7-question FAQ).
  - The "which areas do you cover" FAQ answer now also lists Northern NSW,
    alongside Gold Coast, Brisbane, the Sunshine Coast and Toowoomba
    (2026-12-28).
- weddings.html built (2026-12-28/29): completely new page, deliberately
  light themed to fit the wedding feel, unlike every other page so far.
  - Architectural note: the site's actual base theme (body default) is
    light, not dark. events.html/song-list.html wrap themselves in a
    dark gradient wrapper to override it. The homepage never does this,
    it's light overall with just a dark `.hero` and a dark
    `.testimonials` band. weddings.html follows the homepage's pattern
    rather than inventing a new one: light throughout except the hero
    and testimonials.
  - Shared dark-themed components (`.package-card`, `.faq-item`,
    `.event-split`, `.gallery-grid`) have colours hardcoded for dark
    pages, so weddings.html layers its own light overrides on top,
    scoped under new wrapper classes: `.wedding-split`, `.wedding-
    packages`, `.wedding-faq`, `.wedding-testimonials`, plus new
    `.venues-section` / `.venue-chips` chip components (not used
    elsewhere yet).
  - Hero heading: originally drafted as a brand-voice line ("Live Music
    For Your Wedding Day"), then changed back to Cainan's original
    Squarespace H1, "GOLD COAST WEDDING MUSICIAN", once he pointed out
    it's a deliberate SEO phrase (location + service, exact match to
    the old page, which also had "Wedding Musician Gold Coast and
    Brisbane" in its browser title). The tab title was updated to match
    ("Gold Coast Wedding Musician | CAINAN", was "Weddings | CAINAN").
    The handwritten accent line above the H1 carries the brand-voice
    phrase instead: "[ live music for your wedding day ]".
  - Packages: the 3 package cards (ported from the old Squarespace page,
    2027 pricing: Ceremony Or Canapes $660, Ceremony & Canapes $1,100
    "most popular", Full Day Wedding incl. DJ $2,500) each lead with a
    real photo (new `.package-photo` block, `aspect-ratio: 16/10`, a
    small rounded number chip bottom-left over the photo), echoing the
    thumbnail-card treatment on outline.global's academy page. This
    needed the card's own padding moved onto an inner `.package-card-
    body` div so the photo can bleed flush to the card's top edge. A
    portrait-oriented source photo placed in this landscape photo slot
    needs an explicit `object-position` (e.g. `center 15%`) or the
    default centred crop cuts the top of the subject's head off, this
    bit Cainan's first choice of photo for the "Ceremony Or Canapes"
    card (see below) and should be checked any time a package photo is
    swapped for a portrait-oriented source.
  - Package photos, after two rounds of swaps per Cainan's feedback:
    01 Ceremony Or Canapes = cainan-wedding-musician-window-portrait.jpg
    (`object-position: center 15%`), 02 Ceremony & Canapes =
    cainan-wedding-reception-garden-acoustic.jpg (also used as gallery
    t3, no special positioning needed), 03 Full Day Wedding = the new
    cainan-gold-coast-wedding-dj-spinitdjs.jpg Cainan supplied
    specifically for this card (`object-position: center 20%`, only
    680x1020 source resolution, smaller than the rest of the page's
    photos since it came from a phone screenshot/export, keep an eye on
    sharpness if it's ever displayed larger).
  - Found and fixed a real pre-existing bug while swapping these photos:
    the portrait used in the "a little about me" intro section was
    filed and captioned as `cainan-wedding-musician-sunset-portrait.jpg`
    / "silhouetted against the sunset", but the photo itself is an
    indoor window portrait, not a sunset shot at all (looks like a
    mix-up during the original batch photo processing). Renamed the
    file to `cainan-wedding-musician-window-portrait.jpg` and corrected
    both places its alt text appeared (intro section + its reuse as the
    package 01 photo). No other page/file referenced the old filename.
  - "Most Popular" callout: on this (light) page it reads in brand red
    rather than the white used on events.html's dark page, since it
    floats over a light background here, not a dark one (white on
    mobile still, where it sits directly on top of the always-red
    featured card like a stamp). Once the featured card started leading
    with a photo too, the mobile stamp sits over that photo rather than
    the flat red card, so it got the same white-text-with-shadow
    treatment as hero text over a photo, for guaranteed legibility
    against any photo.
  - Hero photo text contrast: added a reusable `.accent.accent-on-photo`
    modifier (white + soft shadow) for hero accent text sitting over a
    photo with warm/light tones that make the brand red hard to read.
    Used on this page's hero; apply to any future hero accent that has
    the same problem instead of inventing something new.
  - Testimonials: redesigned as a staggered multi-column masonry wall
    (new `.wedding-testimonials` class, CSS `column-count` rather than
    grid, cards use `break-inside: avoid`) with small red star ratings
    per card, referencing the feedback-wall section on outline.global's
    academy page. Scoped so the homepage's own `.testimonial-card` grid
    is untouched. Expanded from a 6-quote excerpt set to all 9 wedding
    testimonials in `content/testimonials.md`, full-length rather than
    trimmed, per that file's own note that this page should eventually
    show more/all of them.
  - Google reviews: Cainan has a Google Business profile but very few
    reviews so far (he's planning to build this up through 2027), so we
    deliberately did not add an "Excellent ★★★★★ read our reviews"
    banner like outline.global's Trustpilot one, a low count there could
    undercut the testimonial wall rather than add to it. Revisit once
    he's got more reviews; a Google Maps `?cid=` link approach was tried
    but didn't resolve cleanly in testing, get a working link from
    Cainan directly when this comes up again.
  - Venues section ported from the old Squarespace page as grouped
    chip lists (Gold Coast / Brisbane / Scenic Rim / Further Afield).
  - FAQ: 7 questions ported from the old Squarespace page (closed by
    default, same accordion pattern as events.html).
  - Quick enquiry form (`#weddingEnquiry`), same Web3Forms account/key as
    every other page's form, hidden `subject` field reads "New Weddings
    page enquiry from cainanmusic.com.au" so Cainan can tell pages apart.
    Package dropdown pre-fills when a package card above is clicked,
    same interaction as events.html.
  - weddings.html is considered feature-complete and was pushed live
    2026-12-29.
  - Packages section revision (2026-12-29): intro paragraph no longer
    leads with pricing/travel exclusions (was reading as negative);
    each package's pricing note now reads "Starting price for 2027
    packages[, includes DJ]." instead of "2027 packages start from this
    price"; the line under the grid now reads "Package prices exclude
    travel costs, where applicable." (moved from a song-learning
    disclaimer, which already lives in the about section's closing
    note, so nothing was lost). "Spin It DJs" in the Full Day package's
    pill is now a real link to spinitdjs.com/weddings.html, opens in a
    new tab (`target="_blank" rel="noopener"`); the package-card click
    handler (jumps to the enquiry form) has an `e.target.closest('a')`
    guard so clicking the link doesn't also fire that behaviour. All
    three package cards are now equal height regardless of how many
    pills each has (`.package-grid` uses `align-items: stretch`,
    `.package-featured-wrap` and `.package-card.featured` use flex so
    the middle card fills the stretched row height; `.package-pills`
    already had `flex:1`, which pushes price/note to the same baseline
    across all three cards).
  - Bullet marker (2026-12-29): the plain red "+" character bullet on
    `.package-pills li` was replaced with a small hand-drawn red
    "play"-triangle icon (SVG via a `background-image` data URI on
    `::before`, white stroke variant on the red "featured" card), same
    footprint as the old "+". This is now the site's standard list
    marker going forward - reuse this `::before` pattern (just swap the
    stroke color in the data URI) for any future bulleted list instead
    of a text-character bullet.
  - Reviews "Show All" collapse (2026-12-29): modelled on outline.global's
    academy page reviews section, which keeps every review in the HTML
    from the start (good for SEO) and just clips it visually with a
    fixed-height, overflow-hidden wrapper until a button removes the
    limit - not pagination or lazy-loading. Outline manually split their
    reviews into fixed columns so they could control exactly where the
    cut falls; our masonry wall auto-balances columns instead (so new
    reviews can still just be slotted in as another `.testimonial-card`,
    no manual column bookkeeping needed), so the cut can't be a
    hard-coded pixel value. Instead `#testimonialCollapse` wraps
    `.testimonial-grid`, the Lysiane card carries `id="testimonialFold"`,
    and a script (near the end of the page, by the other wedding-page
    JS) measures the real rendered height down to the bottom of that
    card on load/resize and sets `max-height` to match, so the fold stays
    accurate across breakpoints and column counts. A ~36px bottom fade
    (not a hard line like outline's) covers the rare case where a
    shorter column gets clipped mid-card at some screen width - keep
    this fade short; making it taller eats into the Lysiane card itself
    rather than just the overflow below it. "Show All Reviews" is a
    `.btn-handwritten` button (first real usage of that existing,
    previously-unused component); note a plain `<button>` needs its
    native chrome reset (background/border/padding) since that class
    was designed for an `<a>`. Clicking it sets `max-height` to the full
    `scrollHeight`, then to `none` after the transition so late-loading
    content can't get re-clipped.
  - If/when new wedding reviews come in: just add another
    `.testimonial-card` anywhere in `.testimonial-grid` (before or after
    the Lysiane/`#testimonialFold` card) - the collapse height
    recalculates on load automatically, nothing else to update.
