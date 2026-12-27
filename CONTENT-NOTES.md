# Content rules for this site

Standing rules agreed with Cainan. Any Claude session working on this project
should follow these without needing to be told again.

- **No em dashes (—) or en dashes (–) anywhere in site content.** Use a comma,
  a full stop, a colon, or rewrite the sentence instead. Hyphens in compound
  words (e.g. "well-known") are fine, this is only about dash punctuation
  used as a pause.
- **No yellow (#FFB20F) on the website.** Yellow is social-media-only, per the
  brand book. Site palette is red (#A30000), black, white, and greys only.
- Use "Private Functions" consistently (not "Functions + Events" or
  "Functions" as the old site mixed).
- Fonts: Anybody (headings), Figtree (body/buttons), Reenie Beanie (accent/
  handwritten lines). All free Google Fonts.
- Design direction (as of 2026-12-27): blending freshman.tv (full-bleed dark
  cinematic hero, huge bold wordmark, bracketed handwritten tagline, minimal
  chrome, dotted section separators) with outline.global (dark theme, bold
  condensed all-caps headlines, red pill buttons with arrow icons, grayscale
  photography, centred logo in header, slim red announcement bar up top).
  Rejected: the hand-circled keyword accent on headline text (tried, user
  did not like it, removed).
- Header: centred CAINAN wordmark logo (images/logo/cainan-white.svg) with
  nav split either side (left: Weddings, Private Functions, Original Music;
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
  for weddings, private functions and original music."
- Homepage service cards now use real photos (images/homepage/), replacing
  the grey placeholder blocks: grayscale by default, full colour on hover
  (matches the outline.global-inspired grayscale photography direction).
  Files: gold-coast-wedding-musician-live-looping-porch.jpg (Weddings),
  cainan-corporate-event-live-music-gold-coast.jpg (Private Functions, shot
  at the Swishcon26 conference), cainan-original-music-artist-cameron-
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
- Pages still to build: weddings.html, private-functions.html,
  original-music.html, song-list.html, gigs.html. All are already linked
  from nav/footer so will 404 until built.
