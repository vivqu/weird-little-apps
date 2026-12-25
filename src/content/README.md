# Content

Everything the site shows lives here. The build validates each file against `src/content.config.ts`
and fails, naming the file and field, if something is off.

```
src/content/
  site.yaml            site-wide copy and status (see the comments in the file)
  apps/<id>/
    index.yaml         one app; the folder name is its url: /apps/<id>/
    screenshot-1.jpg   up to four screenshots, jpg / png / gif
```

## `apps/<id>/index.yaml`

Required:

- `name`: the app's name, as its maker writes it
- `hidden: true`: not reviewed yet. Left out of the build (and of the counts and accession pages), except on the dev server or a local `WLA_SHOW_HIDDEN=1 npm run build`; CI builds never include it. Accession numbers are assigned over all entries, so unhiding doesn't renumber anything
- `tagline`: one lowercase sentence, 140 characters or fewer, no trailing period. Hand-written by the curator; agents don't touch it
  - shown on the index; the most important field
  - voice: the curator's label. Explain what the thing is and does, plainly, with a hint of amusement; distil it from the maker's own words where you can. No jokes at the app's expense, no hype
- `url`: where the visit button goes, tagged `?ref=weirdlittleapps` on the way out so the maker can see the traffic (store links are not tagged). A link to another app store among `links` (the same app on Google Play, say) becomes a second button next to it rather than an "also" link; with two buttons the labels shorten to "website" / "app store" / "play store"
  - the live site, store page, repo, or a video
  - the button's label follows the host: `apps.apple.com` → "open in App Store ↗", `play.google.com` → "open in Google Play ↗", `github.com` → "view on GitHub ↗", `chromewebstore.google.com` → "open in Chrome Web Store ↗", anything else → "visit ↗"
  - the index tile's title bar shows this url's domain
- `form_factor`: one of `web` `ios` `android` `mac` `windows` `cli` `extension` `bot` `hardware` `other`, or a list of them
  - primary first: `form_factor: [web, ios]`
  - anything that runs in a browser tab is `web`
- `by`: the maker, or a list of makers
  - a name, or `{ name, url }` to link it
- `why`: the curator's note, 1–3 sentences, first person: why it was collected. Hand-written by the curator; agents don't touch it
  - shown on a sticky note on the detail page
  - voice: the curator off duty. Punchy, opinionated, a little snarky; the reaction, not the explanation. This is where the personality goes
  - a phrase can link out, markdown-style: `my [reading habit](https://example.com/post)`. One link at most; the note is a sticky, not a bibliography
- `collected`: when it was added, as a UTC timestamp: `2026-09-20T14:30:00Z`
  - sets the index order (newest first; same-day ties by id) and the accession number
  - a bare date (`2026-09-20`) still validates but sorts as midnight, so entries added the same day fall back to the id order
  - don't backdate once published

Optional:

- `created`: when the app was made, if known
  - a year `2024`, a month `2024-06`, or a date `2024-06-01`
  - shown as "2024", "jun 2024" or "1 jun 2024"; "date unknown" when absent
- `curator`: defaults to Vivian Qu; omit
- `submitted`: an app that came in through the suggestion box, when the sender wasn't the curator. Puts a postmarked postcard on the museum label's corner (the note on two ruled lines, "from <name>" beside it, linking to `/suggest/`) and a "sent in by … through the suggestion box" line in the feed
  - `by`: who sent it, a name or `{ name, url }` (the name is not linked on the card; a `url` is kept for the record)
  - `sent_note`: the words on the card's two ruled lines, about 14 characters each (wrapped for you, or use line breaks); "from the suggestion box" when left out
  - `stamp`: the stamp the sender picked (the sheet's `stamp` column): `star`, `squiggle`, `heart` or `sun`; sun when left out
- `price`: what it costs, written as shown: `$2.99`, `£1.49`
  - changes the visit button: `$2.99 on the App Store ↗`, `$2.99 on Google Play ↗`; for any other url, `visit · $2.99 ↗`
  - omit when free
- `about`: the one subject the explore page files it under: an id from `explore.about` in `site.yaml` (`maps`, `books`, `music`, `art`, `outdoors`, `play`, `tools`, `odds`)
  - a new subject is a new `{ id, label }` line there; the build rejects an id that isn't listed
- `place`: the place the app is about (not where it was made), as an id from `explore.places` in `site.yaml` (`usa`, `nyc`, `uk`; `here` for an app that works from wherever you are)
  - omit when it isn't about a place; a new place is a new line there with its `x` / `y` on the map
- `tags`: lowercase slugs for filtering later: `[vibe-coded, cursor, claude, claude-opus-4-5, next-js]`
  - dashes between words, no spaces or capitals; the build rejects anything else
  - keep them high-level: `vibe-coded` when the maker says so, the agent (`cursor`), the model family (`claude`, `gemini`) plus the exact model when the writeup names one (`claude-opus-4-5`, `gemini-3-pro`, dots as dashes), and the one main framework (`next-js`, `react-native`, `swift`)
  - what it was built with, or a theme. The explore page's "made with" card reads the agent and model-family tags (`claude`, `codex` / `gpt`, `cursor`, `gemini`); the rest are shown nowhere yet
- `links`: secondary links, shown as "also: label ↗ · label ↗"
  - for open source: `- { label: source code, url: https://github.com/someone/app }`
  - a bare url (labelled from its hostname; `x.com` → "twitter") or `{ label, url }`
- `quotes`: the maker's own words, a list of `{ text, url, by, date }`
  - copy the text exactly; `url` is where it came from, and is optional: leave it out for words the maker sent directly (the "source" link is dropped)
  - for line breaks write it as a block (`text: |`); each line becomes its own paragraph
  - `by` defaults to the first maker; `date` is optional
  - `embed: true` shows the post itself instead of the text, for a Threads, X or Bluesky post url; the text stays as the fallback when the provider's script doesn't load, and on viewports under 616px, where the cards don't fit. This is the site's one third-party script, loaded only on that page. A Bluesky url must be the DID form, `https://bsky.app/profile/did:plc:…/post/…` (the build says so otherwise): `embed.bsky.app/oembed?url=<the post>` returns it, and bsky.app opens it like the handle form. For a YouTube video url it shows the player instead (a plain iframe, no script, at every width); the text becomes the player's accessible title
  - `media: true` with `embed: true`: the post carries a picture or video, so the page reserves the taller card height while it loads (an X post whose text ends in its `pic.twitter.com` link gets it without the flag)
  - `post`: another quote, nested, when the maker's words lead into someone else's post ("inspired by this:"). It is shown inside the maker's blockquote, between the words and the maker's credit line, as the embedded card when it has `embed: true`; as text (no script, or under 616px) it is a skeleton of that card, a white box with a periwinkle outline, an avatar circle, the `by` name and the host as the link to the post, the words, then the date. The feed skips a quote with a `post`, since its words don't stand alone
- `recs`: where other people recommended or wrote about the app, shown as a list under the maker's words
  - `{ title, url, by, date }`; `by` and `date` are optional. A bare url is titled from its hostname
- `screenshots`: up to four, each with:
  - `image`: `./screenshot-1.jpg`, relative to this file
  - `alt`: what is visible, for someone who can't see it (required)
  - `caption`: a few lowercase words, shown under the frame
  - `taken`: when it was captured
  - `bare: true`: the image already contains a rendered phone, so it's shown bare rather than inside a drawn one
    - store marketing images often do; `node scripts/bezel.mjs <images>` tells you
  - `panel: true`: a store marketing panel (headline over a device on a full-bleed colour); shown with a thin border, no drawn phone
  - `fold: true`: a capture of a foldable's open inner screen (the iPhone Duo's is about 1:1.45); shown as a half-open tin, lid up and base flat, cut at the exact middle of the image. `fold: closed`: a capture of its cover display (the same shape, one half of the inner screen); shown as the shut slab. `fold: book`: the open screen held on its side, a landscape capture (about 1.42:1) with the hinge running top to bottom; shown half open like a book, cut down the exact middle of the image. `fold: flat`: the open screen laid flat (portrait, like `fold: true`, for an app that draws one picture across the fold); shown as one flat body, not bent. Written, never derived: open, closed and an iPad portrait all share the shape
  - the first screenshot is the cover on the index; an app without any gets a "no picture yet" card
  - phone-shaped (taller than 1.6:1) is detected from the image; `bare` and `panel` only matter on those; a `fold` capture is neither a window nor a phone, whatever its shape
  - capture rules and sizes: `UPLOAD.md` at the repo root

Derived, never written: index position, accession number (`2026.0012`: year collected, then order
within that year), the title-bar domain, the visit button's label, link labels, phone vs browser framing (a foldable's is
the one framing that is written, as `fold`).

Example:

```yaml
name: Pocket Metronome
tagline: a metronome that fits in a browser tab
url: https://example.com/pocket-metronome
form_factor: [web, ios]
by:
  - name: Example Maker
    url: https://example.com
why: i keep this open in a tab whenever i practice. it does one thing and has no settings.
collected: 2026-09-20T14:30:00Z

created: 2024
links:
  - { label: source code, url: https://github.com/example/pocket-metronome }
  - { label: newsletter, url: https://example.com/news }
quotes:
  - text: "<exact words, copied from the source>"
    url: https://example.com/post
    date: 2024-06-01
recs:
  - { title: Pocket Metronome, url: https://example.org/blog/pocket-metronome, by: A Blogger, date: 2024-07-02 }
screenshots:
  - image: ./screenshot-1.jpg
    alt: a large tempo dial set to 96 bpm above a single start button
    caption: the whole app
    taken: 2026-09-20
```

The simplest valid entry is the seven required fields with `by: someone` and `form_factor: web`.

## `site.yaml`

- `name`: the site name, used in page titles
- `subtitle`: the line under the wordmark on every page
- `established`: the year in "est. 2026"
- `by`: who made the site, `{ name, url, short }`; the about page's rubber stamp reads "made by `short`" (or `name`) over the url's host, and links to the url
- `lede`: the one-line description on the about page
- `description`: the default meta description
- `post`: the post the site grew out of ("read the post" on the about page)
- `motto`: the about page's sticky note
- `status`: the about page's status line
  - `{apps}` becomes "43 apps", linked to the index
- `next`: the about page's next line; optional
- `suggest`: the suggestion box at `/suggest/` (see `.claude/FORM.md`); optional. Without it, or without `endpoint`, the page says the box isn't out yet and nothing links to it
  - `endpoint`: the Apps Script web app's `/exec` url the postcard posts to
  - `invite`: the line under the heading
  - `thanks`: the first sentence of the sent card's line
  - `reach` / `noreach`: its second sentence, depending on whether the sender left a way to reach them
- `stats`: the counting pixel (see `.claude/ANALYTICS.md`); optional
  - `goatcounter`: the GoatCounter site, `https://<code>.goatcounter.com`. Page views and visit-button clicks are counted with a 1×1 image, no script. Without it nothing is sent. Only production builds include the pixel (CI, or `WLA_STATS=1 npm run build`)
