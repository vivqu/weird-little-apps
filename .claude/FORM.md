# suggestion box

`/suggest/`: a form where a visitor suggests an app. Submissions go to a Google Sheet via an Apps
Script web app. A suggestion is a lead; the curator writes the entry.

**Why Apps Script.** Free, no submission cap, officially supported, our own HTML on the page, no
Google script loaded. Rejected: Google Forms (branded or iframe), Tally (same), Formspree (50/mo),
Web3Forms (250/mo, no Sheet), Astro Actions (needs a server adapter; GitHub Pages is static).

## Google side (curator, once)

1. New Sheet at https://sheets.new, name `wla suggestions`. Leave empty.
2. Extensions → Apps Script. Replace `Code.gs` with the script below. Save.
3. Optional: set `NOTIFY` to your email.
4. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone. Authorize
   (Advanced → Go to project → Allow).
5. Copy the `/exec` URL into `src/content/site.yaml` as `suggest.endpoint`. (Done 2026-10-25.)
6. Test, then delete the row:

   ```sh
   curl -sL '<exec url>' -d url=https://example.com -d note=test -d format=json
   # no -X POST: Apps Script answers with a 302 and curl must follow it as a GET, which -X would override
   # {"ok":true}; a "suggestions" tab appears with a header row and one row
   ```

Columns: `when`, then `FIELDS` in order, then `published`, which the script never writes. `stamp` was added to
`FIELDS` on 2026-12-25: the header row is only written to an empty sheet, so on the live sheet insert a `stamp`
column by hand between `ref` and `published` before deploying the new version, or the stamp lands under `published`. The
curator fills it with the `/apps/<id>/` url once an entry is live.

Script edits are not live until Deploy → Manage deployments → edit → New version → Deploy.
The URL does not change.

### `Code.gs`

```js
const SHEET = 'suggestions';
const NOTIFY = '';   // email for an alert per row, or ''
const FIELDS = ['url', 'note', 'links', 'maker', 'from', 'contact', 'ref', 'stamp'];
const MAX = 2000;
const SITE = 'https://weirdlittleapps.com/';

function doPost(e) {
  const p = (e && e.parameter) || {};
  const json = p.format === 'json';
  if (p.website) return reply(true, json);
  if (!String(p.url || '').trim()) return reply(false, json, 'url is required');

  const row = [new Date(), ...FIELDS.map((f) => String(p[f] || '').trim().slice(0, MAX))];
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActive();
    const sheet = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
    if (sheet.getLastRow() === 0) sheet.appendRow(['when', ...FIELDS, 'published']);
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  if (NOTIFY) MailApp.sendEmail(NOTIFY, 'wla suggestion', FIELDS.map((f, i) => `${f}: ${row[i + 1]}`).join('\n'));
  return reply(true, json);
}

function doGet() { return reply(true, false); }

function reply(ok, json, error) {
  if (json) {
    return ContentService.createTextOutput(JSON.stringify(error ? { ok, error } : { ok }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  // no-JS fallback page after a plain form post
  const line = ok ? 'got it. thank you.' : `that didn't go through: ${error}`;
  return HtmlService.createHtmlOutput(
    `<!doctype html><meta charset="utf-8"><title>weird little apps</title>` +
    `<body style="font:16px/1.5 ui-monospace,monospace;padding:2rem;color:#2b2d6b;background:#d3f0f1">` +
    `<p>${line}</p><p><a href="${SITE}" target="_top">back</a></p>`
  );
}
```

## Site side (agent)

Design record: the clickable prototype at https://claude.ai/artifact/R9HW1cV82R9CT7UdjDtWEe (private
Artifact, version 19, ~26 rounds of comments; form, sent and error states). The page was ported from it on
2026-10-25: `src/pages/suggest.astro`, `src/components/Stamp.astro`, the `suggest:` section of
`src/styles/site.css`. Change the page, not the prototype.

- `src/pages/suggest.astro`, linked from the footer and about page. Copy in `site.yaml`
  (`suggest.*`). A static page always builds; without `suggest.endpoint` it says the box isn't out
  yet and nothing links to it.
- Styled as a postcard (ink outline, hard shadow, askew), per CLAUDE.md → Style direction.
- Fields, only `url` required: `url` (`type="url"`), `note` (textarea: what's weird about it or
  what impressed you), `links` (textarea: a launch post, a writeup), `maker` (checkbox: i made it),
  `from` (name or handle), `contact` (a way to reach you or a site to credit), `ref` hidden, filled
  from `?ref=`. No uploads, no tags (the curator derives tags from `links`). The stamp the visitor picks is
  posted as `stamp` (`star`, `squiggle`, `heart` or `sun`; the star when none was picked, blank without JS), so
  the entry's postcard can carry the same one.
- The card: heading and two notes on the left, "post card", the stamp corner and the address lines
  on the right at a fixed height; a sheet of four stamps beside the card (above it under 68rem); on
  phones the heading, then the address half, then the notes. Sent: the card locks as filled in with
  blank lines dropped, a red postmark over the stamp, "back to the apps" in place of the button, and
  the second sentence of the thanks depends on whether `contact` was given.
- `<form method="post" action={endpoint}>` works without JS (lands on the script's fallback
  page). Inline JS: intercept submit, append `format=json`, `fetch` with the `FormData` body,
  on `ok` replace the form with a thank-you; on failure show the error and keep the form.
- Verify: `npm run build`, `node scripts/screenshot.mjs /suggest` and `--mobile`, one real
  submission.
- Schema: an optional `submitted:` block in `index.yaml` (`by`, `sent_note`, `stamp`; originally a lone `submitted_by`), drawn as a postcard on the museum card.
- Docs: CLAUDE.md "Keep it small" and PLAN.md gain the client-JS exception; PLAN.md routes table
  gains `/suggest/`; `src/content/README.md` documents `suggest.*` and `submitted`; `site.yaml`
  `next` updated.

## Gotchas

- CORS: Apps Script redirects the POST to `script.googleusercontent.com`, which sends
  `Access-Control-Allow-Origin: *`. Only simple requests work: `FormData` or url-encoded body,
  no custom headers, no `application/json` (no OPTIONS handler).
- "Anyone" means anyone can post. The Sheet's own sharing is unchanged.
- Quotas: ~20k web-app calls/day, 100 `MailApp` mails/day on a personal account. Rows still
  land when mail is exhausted.

## About page

Ported 2026-10-25 from version 16 of the Artifact at https://claude.ai/artifact/VrGyPwG7zSZ5tkSDVLc9MH
(the design record; sixteen rounds of comments). Two objects, both in `src/pages/about.astro` with their CSS
in the about section of `src/styles/site.css`:

- **The way to the box**: a small postcard tucked under the window's right edge, on the title bar's deeper
  peach, "post card" from its left edge with its first letter under the window, a yellow sun stamp, the
  divider and three address rules; "suggest an app" in mono above it with an arrow pointing down. Links to
  `/suggest/`; rendered only when `suggest.endpoint` is set. On phones it pokes out under the window's corner
  with the label beneath, and the sticky note moves down to make room.
- **The maker's credit**: a rubber stamp at the foot of the page, about thirteen rems under the note (ten on
  phones), "made by vivian" over "vivqu.com" in the muted ink, pressed a little askew, linking to `by.url`.
  The first name is `by.short` in `site.yaml`; the second line is the url's host.

- **The way to the feed** (added 2026-11-22, from the Artifact at https://claude.ai/artifact/CDkQY6mycdvxahosEgy2ob,
  the RSS design record; ten rounds of comments): an 88×31 web button, "rss feed" beside the orange rss mark, in the
  blank space above the postcard's "suggest an app" label, beside the window's upper right, leaning +3° against the
  note's -2° and the stamp's -4°, no label (the button explains itself). On phones it sits centred under the note
  with even air above and below, then the stamp. Links to `/feed.xml`. Tried and moved on the way: a round sticker
  on the window's corner, the button under the window's left edge with a pointer label, centred in the blank space
  left of the note, to the right of the note below the postcard, resting on the postcard.

The site footer reads "est. 2026 · about · suggest an app · rss"; the maker credit lives only on the about page.
Tried and rejected on the way: a second footer, a row in the status block, a signature on the sticky note, a
calling card, a label strip, a status bar, a colophon, index cards, a second window, footnotes (on a dashed
divider and on four kinds of paper), a receipt, a playbill, a hang tag, a shop sign. A section for method and
fine print is not needed now; add it when there is something to say.
