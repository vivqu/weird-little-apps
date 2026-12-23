// The explore page's data: every app reduced to what the page's script needs, and each facet's options with totals.
// Two facets are written by hand in an entry (`about`, `place`, checked here against the lists in site.yaml); the
// other three are derived: "runs on" from `form_factor`, "created" from `created`, "made with" from `tags`.
import { getImage } from 'astro:assets';
import { getApps, fmtCreated, makers, type App } from './apps';
import { getSite } from './site';
import type { XApp, XData, XOpt } from './explore-view';

const RUNS: Record<string, string> = { ios: 'iphone' }; // every other form factor is labelled as written
/** years before this share one "before …" column */
const FIRST_YEAR = 2024;
// "made with": the agents and model families a maker names in `tags` (the family tag or any exact model under it)
const TOOLS: [string, string, RegExp][] = [
  ['claude', 'claude', /^claude(-|$)/],
  ['codex', 'codex / gpt', /^(codex|gpt)(-|$)/],
  ['cursor', 'cursor', /^cursor$/],
  ['gemini', 'gemini', /^gemini(-|$)/],
];
/** with no tool named: made before this is "no agents", after it "unknown" */
const AGENTS_FROM = 20250100;

function dateKey(c: App['created']) {
  if (c === undefined) return 0;
  if (c instanceof Date) return c.getUTCFullYear() * 10000 + (c.getUTCMonth() + 1) * 100 + c.getUTCDate();
  if (typeof c === 'number') return c * 10000;
  const [y, m] = c.split('-');
  return +y * 10000 + (+m || 0) * 100;
}
/** `created` to the month: a full date reads "sep 2026" in a result row */
const month = (c: App['created']) => (c instanceof Date ? fmtCreated(`${c.getUTCFullYear()}-${String(c.getUTCMonth() + 1).padStart(2, '0')}`) : c === undefined ? '' : fmtCreated(c));

export async function getExplore(): Promise<XData> {
  const [all, site] = await Promise.all([getApps(), getSite()]);
  const { about, places } = site.explore;
  const check = (a: App, field: 'about' | 'place', list: { id: string }[]) => {
    const v = a[field];
    if (v !== undefined && !list.some((o) => o.id === v))
      throw new Error(`src/content/apps/${a.id}/index.yaml: ${field}: "${v}" is not listed under explore.${field === 'about' ? 'about' : 'places'} in src/content/site.yaml (have: ${list.map((o) => o.id).join(', ')})`);
  };
  const lastYear = Math.max(FIRST_YEAR, ...all.map((a) => Math.floor(dateKey(a.created) / 10000)));
  const apps: XApp[] = await Promise.all(
    all.map(async (a) => {
      check(a, 'about', about);
      check(a, 'place', places);
      const dk = dateKey(a.created);
      const year = Math.floor(dk / 10000);
      const tools = TOOLS.filter(([, , re]) => a.tags?.some((t) => re.test(t))).map(([k]) => k);
      const made = tools.length ? tools : [dk && dk < AGENTS_FROM ? 'noagent' : 'unknown'];
      const runs = a.form_factor.map((f) => RUNS[f] ?? f);
      const aboutLabel = about.find((o) => o.id === a.about)?.label;
      const placeLabel = places.find((o) => o.id === a.place)?.label;
      const by = `by ${makers(a)}`;
      const meta = [runs.join(', '), aboutLabel, month(a.created)].filter(Boolean).join(' · ');
      const madeLabels = made.map((k) => TOOLS.find((t) => t[0] === k)?.[1] ?? (k === 'noagent' ? 'no agents' : 'unknown'));
      const shot = a.shots[0];
      const img = shot && (await getImage({ src: shot.image, width: shot.tall ? 96 : 160 })).src;
      return {
        id: a.id, n: a.name, t: a.tagline, by, meta, dk, img, tall: shot?.tall || undefined,
        hay: [a.name, a.tagline, by, meta, ...madeLabels, placeLabel ?? ''].join(' ').toLowerCase(),
        f: { created: year ? [year < FIRST_YEAR ? 'early' : String(year)] : [], runs: a.form_factor, about: a.about ? [a.about] : [], made, where: [a.place ?? 'none'] },
      };
    }),
  );
  const total = (f: string, k: string) => apps.filter((a) => a.f[f].includes(k)).length;
  const forms = [...new Set(all.flatMap((a) => a.form_factor))];
  const opts: Record<string, XOpt[]> = {
    created: [{ k: 'early', label: `before ${FIRST_YEAR}` }, ...Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, i) => ({ k: String(FIRST_YEAR + i), label: String(FIRST_YEAR + i) }))].map((o) => ({ ...o, total: total('created', o.k) })),
    runs: forms.map((k) => ({ k, label: RUNS[k] ?? k, total: total('runs', k) })).sort((a, b) => b.total - a.total),
    about: about.map((o) => ({ k: o.id, label: o.label, total: total('about', o.id) })),
    made: [...TOOLS.map(([k, label]) => ({ k, label })), { k: 'unknown', label: 'unknown' }, { k: 'noagent', label: 'no agents' }].map((o) => ({ ...o, total: total('made', o.k) })),
    where: [
      ...places.map((p) => {
        const n = total('where', p.id);
        // a pin grows a little with its count; the "anywhere" marker is a fixed size in the map's corner (its `left` is set in site.css, tied to the map's fold)
        return p.anywhere ? { k: p.id, label: p.label, total: n, here: true, x: '7%', y: '84%', d: '2.1rem' } : { k: p.id, label: p.label, total: n, ...(p.x !== undefined && p.y !== undefined ? { x: `${p.x}%`, y: `${p.y}%`, d: `${(1.9 + 0.2 * Math.min(n, 6)).toFixed(1)}rem` } : {}) };
      }),
      { k: 'none', label: 'no place', total: total('where', 'none') },
    ],
  };
  return { apps, opts };
}
