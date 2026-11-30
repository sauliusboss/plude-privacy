// Lists the English texts in the content files that still need a Russian / Polish translation.
// Run: scripts/i18n-missing.sh ru   (prints a JSON list)
import { untranslated } from '../src/lib/localize';
import { SPECIES, PROTECTED, GENERAL } from '../src/lib/rules';
import { CLOSURES, ANNEX7 } from '../src/lib/closures';
import { RECIPES, KINDS } from '../src/lib/recipes';
import { PRIVACY, TERMS } from '../src/lib/legal';
import { EXTRA_FISH, exampleShops } from '../src/lib/data';

const lang = (process.argv[2] ?? 'ru') as 'ru' | 'pl';
const all = [SPECIES, PROTECTED, GENERAL, CLOSURES, ANNEX7, RECIPES, KINDS, PRIVACY, TERMS, EXTRA_FISH, exampleShops({ lat: 55, lng: 24 })];
const list = [...new Set(all.flatMap((x) => untranslated(x, lang)))];
console.log(JSON.stringify(list, null, 0));
