import { DICT, Key, Lang, fmt } from './i18n';
import { EXTRA_FISH, ICE_BANDS, ICE_BANDS_LANG, Report } from './data';
import { SPECIES } from './rules';
import { waterById } from './store';

type Ctx = { langOrLt: Lang; t: (k: Key, v?: Record<string, string | number>) => string };

export function fishName(id: string, lang: Lang): string {
  const sp = SPECIES.find((x) => x.id === id);
  if (sp) return sp.name[lang];
  return EXTRA_FISH[id]?.[lang] ?? id;
}

export function iceBandLabel(band: string, lang: Lang): string {
  const i = ICE_BANDS.indexOf(band);
  return lang !== 'lt' && i >= 0 ? ICE_BANDS_LANG[lang][i] : band;
}

export function reportTitle(r: Report, { t, langOrLt }: Ctx): string {
  if (r.type === 'patrol') return t('patrol');
  if (r.type === 'ice') return `${t('ice')}: ${iceBandLabel(r.detail ?? '', langOrLt)} cm`;
  if (r.type === 'hazard') return `${t('hazard')}: ${(r.detail ? DICT[langOrLt][r.detail as Key] : '').toLowerCase()}`;
  return `${t('bite')}: ${fishName(r.detail ?? '', langOrLt).toLowerCase()}`;
}

export function reportPlace(r: Report, { t }: Ctx): string {
  const w = waterById(r.waterId);
  return r.placeKey ? `${w.name}, ${t(r.placeKey)}` : w.name;
}

export function agoText(ms: number, { t }: Ctx): string {
  const m = Math.floor(ms / 60000);
  if (m < 1) return t('justNow');
  if (m < 60) return t('minAgo', { m });
  return t('hAgo', { h: Math.floor(m / 60) });
}

export { fmt };

// What happened after "Still there" / "Gone", in plain words.
export function voteMessage(r: Report, v: 'yes' | 'no', t: (k: Key, vars?: Record<string, string | number>) => string): string {
  if (v === 'yes') return r.type === 'patrol' ? t('votePatrolYes') : r.type === 'ice' ? t('voteIceYes') : t('voteYes');
  return r.no + 1 - r.yes >= 2 ? t('voteGoneHidden') : t('voteGone');
}
