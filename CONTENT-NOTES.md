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
  cainanmusic.com.au is pointed at it later.
