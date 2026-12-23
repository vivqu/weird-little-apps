// The explore page's markup as a pure function of its data and state. The page runs it once at build time (the rest
// state: every app, newest created first, which is what a reader without JS gets) and again in the browser after every
// pick, so the two can't drift. No DOM, no imports: it is bundled into the page's script.

export interface XApp {
  id: string;
  /** name, tagline, "by …", the meta line, the lowercased text search looks through */
  n: string; t: string; by: string; meta: string; hay: string;
  /** created as a sortable number (YYYYMMDD, zeros where unknown) */
  dk: number;
  img?: string;
  tall?: boolean;
  /** the option ids this app sits under, per facet */
  f: Record<string, string[]>;
}
export interface XOpt { k: string; label: string; total: number; x?: string; y?: string; d?: string; here?: boolean }
export interface XData { apps: XApp[]; opts: Record<string, XOpt[]> }
export interface XState { sel: Record<string, string[]>; q: string; sort: string; open: string | null; sortOpen: boolean; all: boolean }

/** facets in chip / heading order */
export const FACETS = [['created', 'created'], ['runs', 'runs on'], ['about', 'about'], ['made', 'made with'], ['where', 'where']] as const;
/** the widgets, and the phone's buttons, in page order */
const TABS = [['where', 'where'], ['runs', 'runs on'], ['created', 'created'], ['about', 'about'], ['made', 'made with']] as const;
export const SORTS = [['made', 'newest created'], ['old', 'oldest created'], ['az', 'a to z']] as const;
/** rows drawn before "show all": keeps a very long list from being rebuilt on every keystroke */
const CAP = 150;
export const REST: XState = { sel: {}, q: '', sort: 'made', open: null, sortOpen: false, all: false };

const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function view(data: XData, state: XState) {
  const { apps, opts } = data;
  const picked = (f: string) => state.sel[f] ?? [];
  const lab = (f: string, k: string) => opts[f].find((o) => o.k === k)?.label ?? k;
  const q = state.q.trim().toLowerCase();
  const raw = state.q.trim();
  // counts are over the apps the search leaves, so a card shows what a pick would give
  const pool = apps.filter((a) => !q || a.hay.includes(q));
  const by: Record<string, (XOpt & { n: number; pct: number; attrs: string })[]> = {};
  for (const [f] of FACETS) {
    const max = Math.max(1, ...opts[f].map((o) => o.total));
    by[f] = opts[f].map((o) => {
      const n = pool.filter((a) => a.f[f].includes(o.k)).length;
      const on = picked(f).includes(o.k);
      return { ...o, n, pct: Math.round((n / max) * 100), attrs: `type="button" data-f="${f}" data-k="${esc(o.k)}" aria-pressed="${on}" class="${n || on ? '' : 'xzero '}` };
    });
  }
  const card = (label: string, body: string) => `<section class="xcard"><h2>${label}</h2>${body}</section>`;
  const check = (o: (typeof by)[string][number]) => `<button ${o.attrs}xrow"><span class="xdot${o.here ? ' dash' : ''}" aria-hidden="true"></span><span class="xpl">${esc(o.label)}</span><span class="xn">${o.n}</span></button>`;
  const bar = (o: (typeof by)[string][number]) => `<button ${o.attrs}xrow"><span class="xrl">${esc(o.label)}</span><span class="xtrack" aria-hidden="true"><span class="xfill" style="width:${o.pct}%"></span></span><span class="xn">${o.n}</span></button>`;

  const tabs = TABS.map(([f, label]) => `<button type="button" class="xtab" data-open="${f}" aria-expanded="${state.open === f}">${label}<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></button>`).join('');
  const widgets =
    `<section class="xmapsheet"><div class="xmapink"><div class="xmappaper"><div class="xmaptop"><h2>where</h2></div><div class="xmap"><img src="/world.svg" alt="outline map of the world" width="1000" height="443">` +
    by.where.filter((o) => o.x).map((o) => `<button ${o.attrs}${o.here ? 'here ' : ''}xpin" aria-label="${esc(o.label)}, ${o.n} apps" style="left:${o.x};top:${o.y};width:${o.d};height:${o.d}">${o.n}</button>`).join('') +
    `</div><div class="xplaces">${by.where.map(check).join('')}</div></div></div></section>` +
    card('runs on', by.runs.map(bar).join('')) +
    card('created', `<div class="xyears">${by.created.map((o) => `<button ${o.attrs}xcol"><span class="xcn">${o.n}</span><span class="xstack" aria-hidden="true"><span class="xfill" style="height:${o.pct}%"></span></span><span class="xyl">${esc(o.label)}</span></button>`).join('')}</div>`) +
    card('about', by.about.map(bar).join('')) +
    card('made with', by.made.map(bar).join(''));

  const results = apps.filter((a) => (!q || a.hay.includes(q)) && FACETS.every(([f]) => !picked(f).length || a.f[f].some((v) => picked(f).includes(v))));
  results.sort(state.sort === 'az' ? (a, b) => a.n.localeCompare(b.n) : state.sort === 'old' ? (a, b) => a.dk - b.dk : (a, b) => b.dk - a.dk);
  const picks = FACETS.flatMap(([f, label]) => picked(f).map((k) => ({ f, k, label: `${label}: ${lab(f, k)}`, short: lab(f, k) })));
  const heading = (raw ? `“${raw}”${picks.length ? ' in ' : ''}` : '') + (picks.length ? picks.map((p) => p.short).join(' · ') : raw ? '' : 'all apps');
  const count = `${results.length} of ${apps.length} apps`;
  const chips = picks.map((p) => `<button type="button" class="xchip" data-f="${p.f}" data-k="${esc(p.k)}">${esc(p.label)} ×</button>`).join('') + (picks.length ? '<button type="button" class="xlink" data-reset>clear</button>' : '');
  const sortName = SORTS.find((s) => s[0] === state.sort)?.[1] ?? SORTS[0][1];
  const sort =
    `<button type="button" class="xsorttoggle" data-sorttoggle aria-expanded="${state.sortOpen}" aria-controls="xsortopts" aria-label="sort, ${sortName}" title="sort"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M11.5 13.5v-11M9 5l2.5-2.5L14 5"/></svg><span class="xslide xsortcur"><span><b>${sortName}</b></span></span></button>` +
    `<div class="xslide xsortopts" id="xsortopts"${state.sortOpen ? '' : ' inert'}><div>${SORTS.map((s) => `<button type="button" class="xpill" data-sort="${s[0]}" aria-pressed="${state.sort === s[0]}">${s[1].replace(' created', '<span class="xsortw"> created</span>')}</button>`).join('')}</div></div>`;
  const shown = state.all ? results : results.slice(0, CAP);
  const list = results.length
    ? shown.map((a) => `<li><a href="/apps/${a.id}/">${a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy"${a.tall ? ' class="tall"' : ''}>` : '<span class="ximg" aria-hidden="true"></span>'}<span><b class="xname">${esc(a.n)}</b><span class="xtag">${esc(a.t)}</span><span class="xwho">${esc(a.by)}</span><span class="xwho">${esc(a.meta)}</span></span></a></li>`).join('') +
      (shown.length < results.length ? `<li class="xmore">and ${results.length - shown.length} more. <button type="button" class="xlink" data-all>show them all</button></li>` : '')
    : `<li class="xblank"><svg viewBox="0 0 96 70" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="34" cy="30" r="22"/><path d="M50 47l19 18" stroke-width="5"/><path d="M27 24c0-9 14-9 14-1 0 6-7 6-7 12M34 42v.5"/><path d="M76 12l8-6M80 24h10M74 36l9 5" stroke-width="2"/></svg><p class="xblank-big">came up empty.</p><p>no app matches ${raw ? `“${esc(raw)}”` : ''}${raw && picks.length ? ' in ' : ''}${esc(picks.map((p) => p.short).join(' · '))}.</p><p>${raw && picks.length ? `<button type="button" class="xlink" data-f="${picks[0].f}" data-k="${esc(picks[0].k)}">look for “${esc(raw)}” everywhere</button> or ` : ''}<button type="button" class="xlink" data-reset>start over</button></p></li>`;
  return { tabs, widgets, heading, count, chips, sort, list, open: String(TABS.findIndex((t) => t[0] === state.open) + 1) };
}
