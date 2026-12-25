# Adding or updating an app

One entry in `src/content/apps/<id>/`. Step 1 is the creator's; 2-8 are the agent's, in order. Fields: `src/content/README.md`.
Screenshot rules: `UPLOAD.md`. The user commits. **Never edit `tagline` or `why`**: they are hand-curated. Only the creator
changes them.

**Skeleton first.** For a new entry, before any research, write a minimal `index.yaml` so the creator can start adding
screenshots and writing `tagline` / `why` while the agent works: `name`, `hidden: true`, `tagline: TODO`, `url`,
`form_factor`, `by`, `why: TODO`, `collected` (the exact current time as a UTC timestamp, from `date -u +%Y-%m-%dT%H:%M:%SZ`,
e.g. `2026-11-27T20:58:15Z`: the real minute, never a bare date or a round hour, so entries started the same day keep the
order they were started instead of falling back to the id), plus `created` and `links` when they're already known from the
first look (the App Store lookup, the home page), and a placeholder `screenshots:` block for the creator to fill in:

```yaml
screenshots:
  - image: ./toadd.jpg
    alt: example photo
    caption: start here
    taken: <today>
```

Everything after that is a targeted edit. The creator starts editing the file the moment the skeleton lands, so after
writing it the agent only ever appends or edits one field at a time, never touches the `screenshots:` block until step 2,
and re-reads immediately before each write.

**Never rewrite `index.yaml` from memory.** The creator edits `tagline` and `why` while the agent is researching, so a copy
read at the start of the session is stale by the time the research is done. Re-read the file immediately before every
write, and make targeted edits (Edit tool, one field at a time) rather than writing the whole file back from a heredoc
or a Write call. Every line the task doesn't add stays byte-for-byte as it is in the working tree.

**From the suggestion box.** An app that came in through `/suggest/` (a row in the curator's sheet; columns in
`.claude/FORM.md`) carries that on its entry. The agent can't read the sheet: it uses only what the creator pastes or says
when asking for the entry, and adds each of these at skeleton time when it was given, leaving out whatever wasn't:

All three go in one `submitted:` block:

```yaml
submitted:
  by: { name: Jane Doe, url: https://jane.example/ }
  sent_note: from the suggestion box
  stamp: heart
```

- `by`: the sheet's `from` and `contact` (a url only; an email address is private and never goes in the entry). The detail
  page then shows a postmarked postcard "from <name>" on the label's corner, and the feed says "sent in … through the
  suggestion box". When the creator says it was suggested but gives no sender, ask who rather than assuming it was the maker.
- `stamp`: the sheet's `stamp` column (`star`, `squiggle`, `heart` or `sun`), the stamp the sender picked, drawn on the
  postcard. Not given (rows from before 2026-12-25 have none): write `sun`, the default.
- `sent_note`: the words on the postcard's two ruled lines, about 14 characters each. Write the default, `from the
  suggestion box`, unless the creator gives other words, so the line is there for them to edit.
- The sheet's `note` (why the sender likes it, or the maker's explanation): when the sender is the maker (`is maker: yes`),
  it goes in verbatim as a `quote` with no `url`. From anyone else it is a lead for the research, not a quote.
- The sheet's `links`: leads for step 3 (`links`, `recs`), checked like any other.

Report which of these were set and from what, and check the postcard on the detail page in step 5 (desktop and
`--mobile`: the note fits its two rules, the name fits beside the divider).

## 1. Screenshots (creator, unless they ask)

- **The agent doesn't take or download screenshots unless the user asks for it.** No `capture.mjs`, no App Store / Google
  Play images on the agent's own initiative: the creator adds every screenshot file to the entry folder themselves. When
  they do ask ("take the landing shot"), `node scripts/capture.mjs <id>` matches a hand capture's shape. The agent leaves `screenshots:` for whatever is already in the folder, and
  writes the entry without it when the folder is empty (the build logs it, which is fine).
- Hand captures: Retina MacBook browser content area (3024x~1720). `capture.mjs` produces the same shape (1512x860 at 2x),
  so mixing the two is fine.
- Same dimensions within an app. The first landscape capture sizes the frame; others within 5% share it exactly, anything
  further off is letterboxed inside it.
- Raw phone screens get the drawn phone automatically. `panel: true` only for store marketing images; `bare: true` only when
  the image contains a rendered device (`node scripts/bezel.mjs <images>`).
- Index tile is 1512:860; a capture of another shape is cropped from the top left.

## 2. Compress and describe (agent)

Read every image first.

- `node scripts/shrink.mjs src/content/apps/<id>`: PNG/JPEG → JPEG at 1512 wide (phone-shaped: 804), originals deleted,
  `index.yaml` repointed. Target ~150 KB. `--bg '#hex'` for dark apps. Pixel art / dense maps: `--quality 72`, accept ~250 KB.
- Filenames say what the image shows (`landing`, `floppies`), not `screenshot-N`.
- `alt`: one lowercase sentence per image, distinct, naming the headline, main object and one or two specifics. Rewrite when
  the image changes.
- `caption`: a few lowercase words. Must match the image (retake centred on New York ≠ "from london").
- `taken`: capture date. Files added today are dated today.
- `collected`: already set at skeleton time to the exact moment the entry was started; leave it. Unreviewed imports carry a
  placeholder date; replace it with a timestamp (a bare date sorts as midnight and same-day ties fall back to the id). A
  published entry keeps its date.
- Drop flags that no longer apply.

## 3. Research the museum card (agent)

Fill `links`, `quotes`, `recs`:

- Maker's writeup → `links: writeup` + 1-3 verbatim sentences as a `quote` (keep curly quotes; use `text: |-` when the text
  has a colon; blank line = paragraph break).
- Source → `links: source code`. Successor / fork → `a similar project` / `a fork`. Blog label page → `all the blog posts`.
- Launch post on X / Threads / Bluesky, or the maker's YouTube video → `quote` with `embed: true` (text / video title as
  fallback). A Bluesky url must be the DID form (`/profile/did:plc:…/post/…`), which its oEmbed html contains.
  Embeds render blank headless; check in a real browser.
- **The placeholder.** While a post loads, the detail page draws a light card in its place (the quote text inside a
  periwinkle outline) at a guessed height, so the page doesn't jump: 220px for a text-only post, and for one with a
  picture or video 620px on X, 560px on Bluesky, 400px on Threads (its pictures are smaller), with a dashed box where
  the picture will land. The page can't tell which from the url,
  so every embedded post that carries a picture, video or link card needs `media: true` next to `embed: true`; without
  it a tall card grows out of a short slot. Look at the post (the oEmbed html for X ends in a `pic.twitter.com` link
  when there is one; Threads and Bluesky give nothing away, so open the post) and set it per quote. Guessed low on
  purpose: when unsure, leave it off. Text-only posts (a sentence, no attachment) take nothing. YouTube needs nothing
  either: the player is a fixed 16:9 box.
- Coverage → `recs: { title, url, by, date }`, `by` = the outlet only ("The Verge", never "Author for The Verge"). Oldest first; undated ones last. HN threads, press, personal blogs. Skip link-only
  posts. English only: a rec, quote or link in another language is left out, however good the outlet.
- Facts with no field (models used, etc.) go in as a maker's quote, not a new field; tags come last, step 8.

Fetching (WebFetch is blocked for most of these):

- HN: `hacker-news.firebaseio.com/v0/item/<id>.json`; maker comments under `kids`.
- X / YouTube / Bluesky: oEmbed (`publish.twitter.com/oembed?url=`, `youtube.com/oembed?url=&format=json`,
  `embed.bsky.app/oembed?url=`). A maker's Bluesky posts: `public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=<handle>&limit=100`
  (the search endpoint refuses).
- Else `curl -sL -A "Mozilla/5.0 …"` → `og:title`, `article:published_time` / `datePublished`, `name="author"`. READMEs via
  `raw.githubusercontent.com`.
- Reddit, Forbes, Boing Boing, Vercel/Cloudflare-fronted sites refuse: title and date from the URL, flag it in the report.

## 4. Created date (agent)

Skip if `created` is already set. Otherwise, month precision: first commit (GitHub API / `git log --reverse`) → oldest
first-party post (launch post, Show HN, tweet) → oldest coverage. Say which. When the first commit is far ahead of the
launch (a repo opened years before the app was rebuilt and shipped), the launch post wins: the date is when the thing
people can use appeared, not when the folder did.

## 5. Check the frames (agent)

`npm run build && node scripts/screenshot.mjs /apps/<id> --all` (plus `--mobile` once). A hidden entry: `WLA_SHOW_HIDDEN=1 npm run build`
then add `--dist dist-dev`; dist/ stays the production build. `--all` clicks every thumbnail,
saves `…-N.png` per capture and flags `NOT INSIDE THE STAGE` / `OFF-CENTRE`. Read the PNGs: nothing cropped, phone narrow and
centred, wider capture letterboxed. Check the index tile once (`node scripts/screenshot.mjs /`).

## 6. File it on the explore page (agent)

Two optional lines put the app on `/explore/` (fields: `src/content/README.md`; the lists live under `explore:` in
`src/content/site.yaml`):

- `about: <id>`: the one subject it is filed under, from `explore.about`. Pick the closest; if none fits, say so in the
  report and leave the line out, don't invent an id (the build rejects it). A new subject is the creator's call.
- `place: <id>`: only when the app is about a place (not where it was made), from `explore.places`; `here` when it works
  from wherever the reader is. Omit otherwise. A place that isn't listed yet: propose it in the report with its `x` / `y`
  (percent of the map from its top left) and wait for the creator before adding it to `site.yaml`.

Then check the page, every time, even when neither line was added (a new entry changes every count):

```sh
npm run build && node scripts/screenshot.mjs /explore --map && node scripts/screenshot.mjs /explore --mobile --map
```

(`--dist dist-dev` after a `WLA_SHOW_HIDDEN=1` build for a hidden entry.) Read `screenshots/_explore.png`: the new app in the
notepad with its thumbnail (a phone capture as a small slab), its line reading `runs on · subject · month`, the cards'
counts up by one where expected, three cards a row with "made with" full width under them. Read both
`…-map.png` files for: pins overlapping each other or covering a label, a pin grown large enough to hide its coast, the
"wherever you are" marker clear of the first fold, each legend entry inside one panel.

**Always send the creator the map screenshot** (`screenshots/_explore-map.png`, and the phone one if it looks different in
a way that matters) in the hand-back, so they can decide whether the place labels or pin positions need tuning. Say what
changed on it (which pin's count moved, any new place) and anything that looked crowded.

## 7. Before handing back

- Reviewed and ready to publish: remove `hidden: true`. Leave it on anything still unreviewed.

- `git status`: old screenshots deleted, no stray PNGs, nothing outside the entry folder unless the task was code.
- Links resolve (`curl -sI`). `url` is the live app, not the writeup.
- Report sizes before/after, anything guessed (slug titles, dates, the `about` / `place` picked), anything to eyeball in a real browser.
- The explore map screenshot from step 6 is attached or linked. If tags (step 8) change afterwards, the "made with" counts move: rebuild and re-read `/explore` once more.

## 8. Tags (agent, last)

Scan what the entry now links to for `tags` (conventions in `src/content/README.md`): the maker's writeup, a methodology /
about / "how it was built" page (look for one even if nothing links it yet: `/methodology`, `/about`, `/why`, `/faq`), the
README and language stats of the source repo, the launch post, and the page's own markup for the framework.

- Only what a source says. `vibe-coded` needs the maker saying so (an agent wrote it, "vibecoded", "I didn't write a line");
  a model tag needs the model named; a framework tag needs the repo, writeup or markup to show it.
- Keep it high-level: `vibe-coded`, the agent (`cursor`), the model family (`claude`, `gemini`), the exact model when
  named (`claude-opus-4-5`), the one main framework (`next-js`, `swift`). No libraries, no databases, no languages.
- Nothing citable → no `tags` line. Never infer from the maker's other work or the era.
- Found a methodology / about page on the way? Add it to `links` as `how it was built` / `how it works`.
- Report each tag with the sentence or file it came from.
