// Russian and Polish for the content files (rules, closures, recipes, privacy). The sources keep only
// Lithuanian and English; every Russian / Polish text is looked up by its English original in
// tr-ru.json / tr-pl.json. Anything not translated yet falls back to English.
import type { Lang } from './i18n';
import RU from './tr-ru.json';
import PL from './tr-pl.json';

const TABLES: Record<'ru' | 'pl', Record<string, string>> = { ru: RU as Record<string, string>, pl: PL as Record<string, string> };

// The same type with every { lt, en } pair as written in the source files.
export type Src<X> = X extends Record<Lang, infer A>
  ? { lt: A; en: A }
  : X extends readonly (infer E)[]
    ? Src<E>[]
    : X extends object
      ? { [K in keyof X]: Src<X[K]> }
      : X;

function tr(v: unknown, table: Record<string, string>): unknown {
  if (typeof v === 'string') return table[v] ?? v;
  if (Array.isArray(v)) return v.map((x) => tr(x, table));
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = tr(x, table);
    return o;
  }
  return v;
}

function walk(v: unknown): void {
  if (Array.isArray(v)) {
    v.forEach(walk);
    return;
  }
  if (!v || typeof v !== 'object') return;
  const o = v as Record<string, unknown>;
  if ('lt' in o && 'en' in o) {
    if (!('ru' in o)) o.ru = tr(o.en, TABLES.ru);
    if (!('pl' in o)) o.pl = tr(o.en, TABLES.pl);
    return;
  }
  Object.values(o).forEach(walk);
}

// Adds ru and pl to every { lt, en } pair inside (in place) and returns it with the full type.
export function localize<Out>(src: unknown): Out {
  walk(src);
  return src as Out;
}

// Every English text that still needs a Russian / Polish translation (used by scripts/i18n-missing).
export function untranslated(src: unknown, lang: 'ru' | 'pl'): string[] {
  const out = new Set<string>();
  const collect = (v: unknown) => {
    if (typeof v === 'string') {
      if (!(v in TABLES[lang])) out.add(v);
    } else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === 'object') Object.values(v).forEach(collect);
  };
  const find = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(find);
    if (!v || typeof v !== 'object') return;
    const o = v as Record<string, unknown>;
    if ('lt' in o && 'en' in o) return collect(o.en);
    Object.values(o).forEach(find);
  };
  find(src);
  return [...out];
}
