// "Receptai" – fish recipe book, stored in the app so it works offline at the water.
// Order = popularity: the dishes Lithuanians search for most come first (herring, fried and marinated fish,
// fish soup, salmon, carp, pike), then anglers' classics and dishes for specific catches.
import type { Lang } from './i18n';
import { fishName } from './format';
import { RECIPES_1 } from './recipes1';
import { RECIPES_2 } from './recipes2';

import { localize, Src } from './localize';

type T = Record<Lang, string>;
export type RecipeKind = 'cold' | 'salted' | 'soup' | 'fried' | 'oven' | 'fire' | 'smoked' | 'minced';
export type Recipe = {
  id: string;
  fish: string[]; // fish ids; 'any' = works with most fish
  kind: RecipeKind;
  mins: number;
  serves: number;
  name: T;
  ing: Record<Lang, string[]>;
  steps: Record<Lang, string[]>;
  tip?: T;
  safety?: boolean; // raw, cold-salted or dried fish: show the freezing note
};

export type RecipeSrc = Src<Recipe>;
export const RECIPES: Recipe[] = localize<Recipe[]>([...RECIPES_1, ...RECIPES_2]);

const KINDS_SRC: Src<{ id: RecipeKind; name: T }>[] = [
  { id: 'fried', name: { lt: 'Keptuvėje', en: 'Pan-fried' } },
  { id: 'oven', name: { lt: 'Orkaitėje', en: 'Oven' } },
  { id: 'soup', name: { lt: 'Sriubos', en: 'Soups' } },
  { id: 'fire', name: { lt: 'Prie laužo', en: 'Campfire' } },
  { id: 'smoked', name: { lt: 'Rūkyta', en: 'Smoked' } },
  { id: 'salted', name: { lt: 'Sūdyta, marinuota', en: 'Salted, pickled' } },
  { id: 'cold', name: { lt: 'Šalti patiekalai', en: 'Cold dishes' } },
  { id: 'minced', name: { lt: 'Kotletai', en: 'Fishcakes' } },
];
export const KINDS: { id: RecipeKind; name: T }[] = localize<{ id: RecipeKind; name: T }[]>(KINDS_SRC);

// Fish that appear only in recipes (bought fish, not caught in Lithuanian fresh water).
const RECIPE_FISH: Record<string, T> = localize<Record<string, T>>({
  herring: { lt: 'Silkė', en: 'Herring' },
  mackerel: { lt: 'Skumbrė', en: 'Mackerel' },
  cod: { lt: 'Menkė', en: 'Cod' },
  crayfish: { lt: 'Vėžiai', en: 'Crayfish' },
});

export function recipeFishName(id: string, lang: Lang): string {
  return RECIPE_FISH[id]?.[lang] ?? fishName(id, lang);
}

// Fish shown as filters: the ones with the most recipes first.
export function recipeFish(): string[] {
  const n = new Map<string, number>();
  RECIPES.forEach((r) => r.fish.forEach((f) => f !== 'any' && n.set(f, (n.get(f) ?? 0) + 1)));
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f);
}

// Recipes written for this fish first, then "any fish" ones.
export function recipesFor(fish: string): Recipe[] {
  const exact = RECIPES.filter((r) => r.fish.includes(fish));
  const any = RECIPES.filter((r) => !r.fish.includes(fish) && r.fish.includes('any'));
  return [...exact, ...any];
}

export function countFor(fish: string): number {
  return RECIPES.filter((r) => r.fish.includes(fish)).length;
}

const norm = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function searchRecipes(list: Recipe[], q: string, lang: Lang): Recipe[] {
  const s = norm(q.trim());
  if (!s) return list;
  return list.filter((r) => norm([r.name[lang], ...r.ing[lang], ...r.fish.map((f) => recipeFishName(f, lang))].join(' ')).includes(s));
}

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);
