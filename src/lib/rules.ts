// Lithuanian amateur fishing rules (Mėgėjų žvejybos vidaus vandenyse taisyklės), edition in force from 14 May 2026.
// Checked against the official consolidated text from e-TAR (AR_2026-05-14), with point numbers of that text.
// Closed rivers and lakes (annexes 1–7) are in closures.ts.
import { Lang, DICT, fmt, fmtDayMonth } from './i18n';
import { localize, Src } from './localize';

type MD = [number, number]; // [month, day]
type Range = [MD, MD]; // allowed from..to, inclusive
type T = Record<Lang, string>;

export type Species = {
  id: string;
  name: T;
  allowed: Range[] | 'all';
  minCm?: number;
  maxCm?: number;
  perTrip?: number; // pieces per trip; undefined = only the weight limit
  card?: boolean; // needs a separate angler card (limited fishing)
  invasive?: boolean; // invasive species: no season, size or piece limit, not counted in the weight limit
  note?: T;
};

const ALL: 'all' = 'all';

export const RULES_EDITION = '2026-05-14';
export const RULES_CHECKED = '2026-11-26';

const SPECIES_SRC: Src<Species>[] = [
  { id: 'pike', name: { lt: 'Lydeka', en: 'Pike' }, allowed: [[[1, 1], [1, 31]], [[5, 1], [12, 31]]], minCm: 50, maxCm: 80, perTrip: 2,
    note: { lt: 'Draudžiama vasario 1 – balandžio 30 d. (11.1.9). 2 priedo upėse dydžio ribojimas netaikomas (11¹.8). 7 priedo ežeruose – 1 lydeka ir 1 sterkas per žvejybą, ne mažesni kaip 65 cm; žvejojant su sonaru visas lydekas ir sterkus privaloma paleisti.', en: 'Closed 1 Feb – 30 Apr (11.1.9). On Annex 2 rivers the size limit does not apply (11¹.8). In Annex 7 lakes: 1 pike and 1 zander per trip, each at least 65 cm; fishing with a sonar, every pike and zander must be released.' } },
  { id: 'zander', name: { lt: 'Sterkas', en: 'Zander' }, allowed: [[[1, 1], [2, 29]], [[6, 1], [12, 31]]], minCm: 50, maxCm: 65, perTrip: 2,
    note: { lt: 'Draudžiama kovo 1 – gegužės 31 d. (11.1.10). 7 priedo ežeruose – 1 sterkas per žvejybą, ne mažesnis kaip 65 cm; su sonaru – paleisti.', en: 'Closed 1 Mar – 31 May (11.1.10). In Annex 7 lakes: 1 zander per trip, at least 65 cm; with a sonar, release it.' } },
  { id: 'burbot', name: { lt: 'Vėgėlė', en: 'Burbot' }, allowed: [[[2, 1], [12, 14]]], minCm: 45, perTrip: 3,
    note: { lt: 'Draudžiama gruodžio 15 – sausio 31 d. (11.1.15).', en: 'Closed 15 Dec – 31 Jan (11.1.15).' } },
  { id: 'asp', name: { lt: 'Salatis', en: 'Asp' }, allowed: [[[1, 1], [3, 31]], [[5, 16], [12, 31]]], minCm: 55, perTrip: 2,
    note: { lt: 'Draudžiama balandžio 1 – gegužės 15 d. (11.1.11). Ne daugiau kaip 2 dirbtiniai masalai (10.5).', en: 'Closed 1 Apr – 15 May (11.1.11). At most 2 artificial lures (10.5).' } },
  { id: 'grayling', name: { lt: 'Kiršlys', en: 'Grayling' }, allowed: [[[1, 1], [2, 29]], [[5, 16], [12, 31]]], minCm: 30, perTrip: 2,
    note: { lt: 'Draudžiama kovo 1 – gegužės 15 d. (11.1.12). Natūralūs jaukai draudžiami (9.1).', en: 'Closed 1 Mar – 15 May (11.1.12). Natural bait not allowed (9.1).' } },
  { id: 'catfish', name: { lt: 'Šamas', en: 'Catfish' }, allowed: [[[4, 2], [10, 31]]], minCm: 75, perTrip: 1,
    note: { lt: 'Draudžiama lapkričio 1 – balandžio 1 d. (11.1.17).', en: 'Closed 1 Nov – 1 Apr (11.1.17).' } },
  { id: 'barbel', name: { lt: 'Ūsorius', en: 'Barbel' }, allowed: ALL, minCm: 45, perTrip: 2 },
  { id: 'vimba', name: { lt: 'Žiobris', en: 'Vimba' }, allowed: [[[1, 1], [5, 14]], [[6, 16], [12, 31]]],
    note: { lt: 'Draudžiama gegužės 15 – birželio 15 d. (11.1.16).', en: 'Closed 15 May – 15 Jun (11.1.16).' } },
  { id: 'chub', name: { lt: 'Šapalas, meknė', en: 'Chub, ide' }, allowed: ALL, minCm: 30, perTrip: 5 },
  { id: 'tench', name: { lt: 'Lynas', en: 'Tench' }, allowed: ALL, minCm: 25 },
  { id: 'carp', name: { lt: 'Karpis', en: 'Carp' }, allowed: ALL, minCm: 40 },
  { id: 'grassCarp', name: { lt: 'Baltasis amūras', en: 'Grass carp' }, allowed: ALL, minCm: 40 },
  { id: 'bighead', name: { lt: 'Margasis plačiakaktis', en: 'Bighead carp' }, allowed: ALL, minCm: 40 },
  { id: 'bream', name: { lt: 'Karšis', en: 'Bream' }, allowed: ALL,
    note: { lt: 'Nemuno deltos regioninio parko vandenyse (be polderių) draudžiama balandžio 20 – gegužės 20 d. (11.1.19).', en: 'In Nemunas Delta Regional Park waters (not polders) closed 20 Apr – 20 May (11.1.19).' } },
  { id: 'eel', name: { lt: 'Ungurys', en: 'Eel' }, allowed: ALL, perTrip: 3,
    note: { lt: 'Kuršių mariose draudžiama visus metus (11.1.20).', en: 'Banned all year in the Curonian Lagoon (11.1.20).' } },
  { id: 'trout', name: { lt: 'Margasis upėtakis', en: 'Brown trout' }, allowed: [[[1, 1], [9, 30]]], minCm: 30, maxCm: 40, perTrip: 2, card: true,
    note: { lt: 'Visose Lietuvos upėse visi margieji upėtakiai privalo būti paleisti. Išimtis – Merkys aukščiau Ožkelaičių tilto (ribotoji žvejyba): su žvejo mėgėjo kortele galima pasilikti 2 vnt. per žvejybą, 30–40 cm. Spalio 1 – gruodžio 31 d. draudžiama (11.1.13). Natūralūs jaukai draudžiami (9.1).', en: 'In all Lithuanian rivers every brown trout must be released. Exception: the Merkys above the Ožkelaičiai bridge (limited fishing): with an angler card you may keep 2 per trip, 30–40 cm. Closed 1 Oct – 31 Dec (11.1.13). Natural bait not allowed (9.1).' } },
  { id: 'whitefish', name: { lt: 'Sykas', en: 'Whitefish' }, allowed: [[[1, 1], [9, 30]]], card: true,
    note: { lt: 'Draudžiama spalio 1 – gruodžio 31 d. (11.1.14). Reikia žvejo mėgėjo kortelės.', en: 'Closed 1 Oct – 31 Dec (11.1.14). Needs an angler card.' } },
  { id: 'salmon', name: { lt: 'Lašiša, šlakys', en: 'Salmon, sea trout' }, allowed: [[[1, 1], [4, 30]], [[9, 1], [10, 15]]], minCm: 65, perTrip: 1, card: true,
    note: { lt: 'Tik su žvejo mėgėjo kortele. Pasilikti galima tik sausio 1 – balandžio 30 d. (1 vnt., ne mažesnė kaip 65 cm) su tam laikotarpiui galiojančia kortele. Rudenį sugautas lašišas ir šlakius privaloma paleisti; rugsėjo 16 – spalio 15 d. taisyklėse išvardytuose upių ruožuose kortelės reikia bet kokiai žvejybai. Nemuno 6 priedo ruožuose liepos 1 – gruodžio 1 d. draudžiama. Natūralūs jaukai draudžiami (9.1).', en: 'Only with an angler card. You may keep fish only 1 Jan – 30 Apr (1 fish, at least 65 cm) with a card valid for that period. Salmon and sea trout caught in autumn must be released; 16 Sep – 15 Oct a card is needed for any fishing in the river sections listed in the rules. Annex 6 Nemunas sections closed 1 Jul – 1 Dec. Natural bait not allowed (9.1).' } },
  { id: 'smelt', name: { lt: 'Stinta', en: 'Smelt' }, allowed: ALL,
    note: { lt: 'Kiekis neribojamas ir neįskaičiuojamas į svorį. Iki 12 kabliukų. Žvejojant stintas ne nuo ledo, kitas žuvis (išskyrus plekšnes) reikia paleisti (5 p.).', en: 'No limit, not counted in the weight. Up to 12 hooks. Fishing for smelt not from ice, release other fish except flounder (point 5).' } },
  { id: 'lamprey', name: { lt: 'Upinė nėgė', en: 'River lamprey' }, allowed: [[[4, 1], [4, 30]], [[6, 1], [12, 31]]], perTrip: 50, card: true,
    note: { lt: 'Tik su žvejo mėgėjo kortele, pagal jos sąlygas: balandžio mėn. ir birželio–gruodžio mėn., iki 50 vnt. (11.1.21, 11.2.5).', en: 'Only with an angler card, on its conditions: April and June–December, up to 50 (11.1.21, 11.2.5).' } },
  // Other fish: no season, size or piece limit of their own (AAD table: "Other fish – all year").
  { id: 'perch', name: { lt: 'Ešerys', en: 'Perch' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'roach', name: { lt: 'Kuoja', en: 'Roach' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg). Kauno mariose neribojama ir neįskaičiuojama į svorį (nuo 2026-05-14).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon). In Kaunas Reservoir no limit and not counted in the weight (from 2026-05-14).' } },
  { id: 'rudd', name: { lt: 'Raudė', en: 'Rudd' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'crucian', name: { lt: 'Karosas', en: 'Crucian carp' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'silverCrucian', name: { lt: 'Sidabrinis karosas', en: 'Prussian carp' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg). Kauno mariose neribojama ir neįskaičiuojama į svorį (nuo 2026-05-14).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon). In Kaunas Reservoir no limit and not counted in the weight (from 2026-05-14).' } },
  { id: 'silverBream', name: { lt: 'Plakis', en: 'Silver bream' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg). Kauno mariose neribojama ir neįskaičiuojama į svorį (nuo 2026-05-14).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon). In Kaunas Reservoir no limit and not counted in the weight (from 2026-05-14).' } },
  { id: 'ruffe', name: { lt: 'Pūgžlys', en: 'Ruffe' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'dace', name: { lt: 'Strepetys', en: 'Dace' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'bleak', name: { lt: 'Aukšlė', en: 'Bleak' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'gudgeon', name: { lt: 'Gružlys', en: 'Gudgeon' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'sabrefish', name: { lt: 'Ožka', en: 'Sabre carp' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'vendace', name: { lt: 'Seliava', en: 'Vendace' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'rainbowTrout', name: { lt: 'Vaivorykštinis upėtakis', en: 'Rainbow trout' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'flounder', name: { lt: 'Plekšnė', en: 'Flounder' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg). Žvejojant stintas ne nuo ledo, plekšnių paleisti nereikia (5 p.).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon). When fishing for smelt not from ice, flounder need not be released (point 5).' } },
  { id: 'herring', name: { lt: 'Strimelė', en: 'Baltic herring' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  { id: 'garfish', name: { lt: 'Vėjažuvė', en: 'Garfish' }, allowed: ALL,
    note: { lt: 'Žvejoti galima visus metus. Dydis ir kiekis vienetais neriboti – galioja bendras 5 kg per žvejybą limitas (Kuršių mariose – 7 kg).', en: 'Open all year. No size or piece limit – the general 5 kg per trip limit applies (7 kg in the Curonian Lagoon).' } },
  // Invasive species (AAD table): no limits.
  { id: 'roundGoby', name: { lt: 'Juodažiotis grundalas', en: 'Round goby' }, allowed: ALL, invasive: true,
    note: { lt: 'Invazinė rūšis: laikotarpis, dydis ir kiekis neriboti, į bendrą 5 kg limitą neįskaičiuojama (6 p.).', en: 'Invasive species: no season, size or piece limit, not counted in the 5 kg limit (point 6).' } },
  { id: 'rotan', name: { lt: 'Rotanas', en: 'Chinese sleeper' }, allowed: ALL, invasive: true,
    note: { lt: 'Invazinė rūšis: laikotarpis, dydis ir kiekis neriboti, į bendrą 5 kg limitą neįskaičiuojama (6 p.).', en: 'Invasive species: no season, size or piece limit, not counted in the 5 kg limit (point 6).' } },
  { id: 'crayfish', name: { lt: 'Siauražnyplis vėžys', en: 'Narrow-clawed crayfish' }, allowed: [[[7, 16], [10, 14]]], minCm: 10, perTrip: 50,
    note: { lt: 'Draudžiama spalio 15 – liepos 15 d. (11.1.18). Rainuotųjų ir žymėtųjų vėžių kiekis neribojamas.', en: 'Closed 15 Oct – 15 Jul (11.1.18). Spiny-cheek and signal crayfish: no limit.' } },
];
export const SPECIES: Species[] = localize<Species[]>(SPECIES_SRC);

// Banned all year.
const PROTECTED_SRC: Src<T>[] = [
  { lt: 'Skersnukis', en: 'Nase' },
  { lt: 'Vijūnas', en: 'Weatherfish' },
  { lt: 'Jūrinė nėgė', en: 'Sea lamprey' },
  { lt: 'Mažoji nėgė', en: 'Brook lamprey' },
  { lt: 'Nėgių vingiliai', en: 'Lamprey larvae' },
  { lt: 'Aštriašnipis eršketas', en: 'Atlantic sturgeon' },
  { lt: 'Sterlė', en: 'Sterlet' },
  { lt: 'Plačiažnyplis vėžys', en: 'Noble crayfish' },
];
export const PROTECTED: T[] = localize<T[]>(PROTECTED_SRC);

// General rules, with the point of the official text where the summaries give it.
const GENERAL_SRC: Src<{ title: T; text: T }>[] = [
  { title: { lt: 'Kiek galima pasiimti', en: 'How much you may keep' },
    text: { lt: 'Iki 5 kg per žvejybą (Kuršių mariose – 7 kg), neskaičiuojant paskutinės žuvies. Ribojamų rūšių kartu – iki 5 vnt.; invazinės rūšys ir paleistos žuvys neskaičiuojamos, o laikomos tinklelyje – skaičiuojamos (6 p.). Stintos neribojamos. Kauno mariose sidabriniai karosai, kuojos ir plakiai neriboti ir neįskaičiuojami į svorį (nuo 2026-05-14).', en: 'Up to 5 kg per trip (7 kg in the Curonian Lagoon), not counting the last fish. Limited species together: up to 5; invasive species and released fish do not count, fish kept in a keepnet do (point 6). Smelt: no limit. In Kaunas Reservoir, silver crucian carp, roach and silver bream: no limit, not counted (from 2026-05-14).' } },
  { title: { lt: 'Kabliukai ir meškerės', en: 'Hooks and rods' },
    text: { lt: 'Vienam žvejui – iki 4 įrankių, iš jų ne daugiau kaip 2 su žuvele, ir iki 5 vėžių gaudyklių. Iš valties, kuri neįtvirtinta inkaru, – ne daugiau kaip 2 meškerės. Vienu metu iki 6 kabliukų (stintoms ir seliavoms – iki 12); dvigubas ar trigubas kabliukas skaičiuojamas kaip vienas. Žvejojant stintas ar seliavas ne nuo ledo, kitas žuvis (išskyrus plekšnes) reikia paleisti (5 p.).', en: 'Per angler: up to 4 tools, at most 2 of them with a fish as bait, and up to 5 crayfish traps. From a boat that is not anchored, at most 2 rods. Up to 6 hooks at once (12 for smelt and vendace); a double or treble hook counts as one. Fishing for smelt or vendace not from ice, release other fish except flounder (point 5).' } },
  { title: { lt: 'Žuvelė kaip masalas', en: 'Fish as bait' },
    text: { lt: 'Draudžiama sausio 2 – balandžio 30 d., išskyrus Kuršių marias ir žuvies gabalėlį (10.19).', en: 'Banned 2 Jan – 30 Apr, except in the Curonian Lagoon and with a piece of fish (10.19).' } },
  { title: { lt: 'Ant ledo', en: 'On ice' },
    text: { lt: 'Privalomi du lanksčia jungtimi sujungti smaigai išlipti įlūžus (10.8). Draudžiama būti ant pavojingo ledo (9.8). Programėlė niekada nesako, kad ledas saugus.', en: 'Two ice spikes joined by a cord are required (10.8). Being on dangerous ice is banned (9.8). The app never says ice is safe.' } },
  { title: { lt: 'Kur žvejoti negalima', en: 'Where not to fish' },
    text: { lt: 'Arčiau kaip 10 m nuo verslinės žvejybos tinklų (10.6); žuvitakiuose ir 100 m žemiau užtvankų (10.7). Kauno mariose prie Dabintos pusiasalio – balandžio 20 – gegužės 20 d. (10.9). Uždaruose vandenyse ir arčiau kaip 25 m nuo jų negalima turėti paruoštų įrankių (9.6). Visus uždarytus telkinius rasi skiltyje „Dabar draudžiama“.', en: 'Within 10 m of commercial nets (10.6); in fish passes and 100 m below dams (10.7). Kaunas Reservoir by the Dabinta peninsula: 20 Apr – 20 May (10.9). In closed waters and within 25 m of them you may not have tackle ready (9.6). All closed waters are in the "Closed now" section.' } },
  { title: { lt: 'Naktinė žvejyba', en: 'Night fishing' },
    text: { lt: 'Tamsiuoju paros metu draudžiama: Nemune (nuo Gėgės žiočių iki Jurbarko tilto) ir Nevėžyje (nuo žiočių iki Babtų tilto) gruodžio 15 – sausio 31 d. (10.10); Neryje kovo 20 – balandžio 20 d. (10.23); 3 priedo upėse rugsėjo 16 – spalio 15 d. ilgiau nei valandą po saulėlydžio ar anksčiau nei valandą iki saulėtekio (10.16).', en: 'After dark it is banned: on the Nemunas (Gėgė mouth to Jurbarkas bridge) and Nevėžis (mouth to Babtai bridge) 15 Dec – 31 Jan (10.10); on the Neris 20 Mar – 20 Apr (10.23); on Annex 3 rivers 16 Sep – 15 Oct from an hour after sunset to an hour before sunrise (10.16).' } },
  { title: { lt: 'Masalai', en: 'Lures' },
    text: { lt: 'Draudžiami ilgesni kaip 40 cm guminukai. Salačius – ne daugiau kaip 2 dirbtiniais masalais (10.5). Neryje Vilniuje (Žirmūnų–Valakupių tiltai) rugsėjo 16 – gruodžio 31 d. draudžiami dirbtiniai masalai ir žuvelė (10.18), Šventojoje (Dagios žiotys – Kavarsko užtvanka) – spalio 16 – gruodžio 31 d. (10.20).', en: 'Rubber lures longer than 40 cm are banned. Asp: at most 2 artificial lures (10.5). On the Neris in Vilnius (Žirmūnai–Valakupiai bridges) artificial lures and fish bait are banned 16 Sep – 31 Dec (10.18); on the Šventoji (Dagia mouth – Kavarskas dam) 16 Oct – 31 Dec (10.20).' } },
  { title: { lt: 'Leidimai', en: 'Permits' },
    text: { lt: 'Valstybiniuose vandenyse – žvejo mėgėjo bilietas; nuomojamuose – žvejybos leidimas; ribotos žvejybos vandenyse ir rūšims – žvejo mėgėjo kortelė (4.3, 4.4). Su savimi – leidimas ar jo numeris ir asmens dokumentas (20.1). Bilietas: 3 € 2 d., 10 € mėnesiui, 30 € metams.', en: 'State waters: angler ticket; leased waters: fishing permit; limited-fishing waters and species: angler card (4.3, 4.4). Carry the permit or its number and an ID (20.1). Ticket: €3 for 2 days, €10 a month, €30 a year.' } },
  { title: { lt: 'Nemokamai', en: 'Free fishing' },
    text: { lt: 'Visi – vasario 16, kovo 11, liepos 6 ir rugpjūčio 15 d. (kur nėra ribotos žvejybos). Be bilieto gali žvejoti vaikai iki 18 m., pensininkai ir asmenys su negalia, turintys tai patvirtinantį dokumentą.', en: 'Everyone on 16 Feb, 11 Mar, 6 Jul and 15 Aug (where there is no limited fishing). Under-18s, pensioners and people with a disability may fish without a ticket, with a document proving it.' } },
  { title: { lt: 'Tik paleisti', en: 'Catch and release only' },
    text: { lt: 'Visas sugautas žuvis reikia nedelsiant paleisti: Vilnioje, Žeimenoje, Šešupėje Marijampolėje, Žaltyčio ir Amalvo ežeruose – pagal tikslias ribas ir laikotarpius oficialiame tekste (13, 13¹, 13² p.).', en: 'Every fish caught must be released at once: on the Vilnia, Žeimena, the Šešupė in Marijampolė, lakes Žaltytis and Amalvas – see the official text for exact sections and periods (points 13, 13¹, 13²).' } },
  { title: { lt: 'Draudimų datos ir tvenkiniai', en: 'Ban dates and ponds' },
    text: { lt: 'Draudimo pirma ir paskutinė dienos įskaičiuojamos (14 p.). 10.13–10.16 ir 10.22 p. draudimai netaikomi tvenkiniuose, įrašytuose į kadastrą. Privačiuose vandenyse žvejoti galima tik šviesiuoju paros metu (17 p.).', en: 'The first and last day of a ban are included (point 14). The bans in 10.13–10.16 and 10.22 do not apply in ponds listed in the cadastre. In private waters you may fish only in daylight (point 17).' } },
  { title: { lt: 'Tvarka ir žymėtos žuvys', en: 'Litter and tagged fish' },
    text: { lt: 'Nepalik šiukšlių; žvejybos vietoje ir 5 m aplink turi būti tvarkinga (20.2). Sugavus žymėtą žuvį, apie tai reikia pranešti (20.3).', en: 'Leave no litter; the spot and 5 m around it must be clean (20.2). If you catch a tagged fish, report it (20.3).' } },
];
export const GENERAL: { title: T; text: T }[] = localize<{ title: T; text: T }[]>(GENERAL_SRC);

export const RULES_SOURCES = [
  { label: 'e-TAR (oficialus tekstas / official text)', url: 'https://www.e-tar.lt/portal/lt/legalAct/TAR.FEC90E6937D4/asr' },
  { label: 'LRT (bilietai, nemokama žvejyba)', url: 'https://www.lrt.lt/naujienos/laisvalaikis/13/2637142/issiruose-i-zvejyba-nepamirskite-isigyti-leidimo-svarbi-informacija-zvejams' },
];

const key = (m: number, d: number) => m * 100 + d;

export type Status = { kind: 'allowed' | 'ending' | 'banned'; label: string };

// Today's status for one species: allowed, allowed but ending within 30 days, or banned until a date.
export function speciesStatus(sp: Species, lang: Lang, today: Date): Status {
  const t = DICT[lang];
  if (sp.allowed === 'all') return { kind: 'allowed', label: t.allowed };
  const now = key(today.getMonth() + 1, today.getDate());
  const ranges = sp.allowed;
  const inRange = ranges.find(([a, b]) => now >= key(a[0], a[1]) && now <= key(b[0], b[1]));
  if (inRange) {
    const [, end] = inRange;
    // A range ending 31 Dec that continues in another range from 1 Jan never really ends.
    const wraps = end[0] === 12 && end[1] === 31 && ranges.some(([a]) => a[0] === 1 && a[1] === 1);
    if (!wraps) {
      const y = today.getFullYear();
      const lastDay = Math.min(end[1], new Date(y, end[0], 0).getDate()); // 29 Feb becomes 28 Feb in normal years
      const endDate = new Date(y, end[0] - 1, lastDay);
      const days = (endDate.getTime() - today.getTime()) / 86400000;
      if (days <= 30) return { kind: 'ending', label: fmt(t.allowedUntil, { date: fmtDayMonth(lang, end[0], lastDay) }) };
    }
    return { kind: 'allowed', label: t.allowed };
  }
  // Banned now: find the next opening date.
  const starts = ranges.map(([a]) => a).sort((x, y) => key(x[0], x[1]) - key(y[0], y[1]));
  const next = starts.find((s) => key(s[0], s[1]) > now) ?? starts[0];
  return { kind: 'banned', label: fmt(t.bannedUntil, { date: fmtDayMonth(lang, next[0], next[1]) }) };
}

export function speciesFacts(sp: Species, lang: Lang): string {
  const t = DICT[lang];
  const parts: string[] = [];
  if (sp.minCm && sp.maxCm) parts.push(fmt(t.rangeCm, { a: sp.minCm, b: sp.maxCm }));
  else if (sp.minCm) parts.push(fmt(t.fromCm, { n: sp.minCm }));
  if (sp.card) parts.push(t.cardNeeded);
  else if (sp.invasive) parts.push(t.invasiveFree);
  else parts.push(sp.perTrip ? fmt(t.perTrip, { n: sp.perTrip }) : t.weightOnly);
  return parts.join(' · ');
}

export const AAD_RULES_URL = 'https://aad.lrv.lt/en/memos-on-environmental-requirements/fishing/fishing-periods-permitted-quantities-and-sizes-of-fish-etc/';
// ALIS, the official system for amateur fishing tickets and permits.
export const TICKET_URL = 'https://alisas.lt/';
