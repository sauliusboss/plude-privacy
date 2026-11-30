// Waters and river sections where amateur fishing is banned for a period, from the official rules
// (Mėgėjų žvejybos vidaus vandenyse taisyklės, consolidated edition from 2026-05-14, annexes 1–7 and point 10).
// Place descriptions are kept in Lithuanian, word for word, because they are legal place names.
import { Lang } from './i18n';
import { ANNEX2_RIVERS } from './annex2';
import { localize, Src } from './localize';

type MD = [number, number];
type T = Record<Lang, string>;

export type Closure = {
  id: string;
  title: T;
  from?: MD; // inclusive; undefined = all year
  to?: MD; // inclusive
  point: string; // point or annex of the official rules
  what: T; // what exactly is banned
  items: string[];
  waters?: string[]; // ids in data.ts WATERS this touches
};

const CLOSURES_SRC: Src<Closure>[] = [
  {
    id: 'a1',
    title: { lt: 'Draudžiama visus metus', en: 'Closed all year' },
    point: '10.11, 1 priedas',
    what: { lt: 'Mėgėjų žvejyba uždrausta.', en: 'Amateur fishing is banned.' },
    items: [
      'Jūra nuo Tauragės miesto vandenvietės užtvankos iki Tauragės Versmės gimnazijos ir 500 m žemyn nuo Balskų užtvankos',
      'Nemunas nuo Kauno HE užtvankos iki 500 m žemiau Kauno HE užtvankos',
      'Šventoji nuo tilto kelyje Kavarskas–Kurkliai iki Kavarsko užtvankos ir nuo tilto Anykščiuose A. Vienuolio g. iki Anykščių užtvankos',
      'Krokų lankos botaninis–zoologinis draustinis',
      'Kuršių marios tarp Atmatos ir Skirvytės upių mažesniu kaip 1 km atstumu nuo kranto ir Kniaupo įlanka',
      'Valstybiniuose gamtiniuose rezervatuose, biosferos rezervatų ir valstybinių parkų gamtiniuose rezervatuose esantys vandens telkiniai, jei juose neorganizuota limituota žvejyba',
      'Valstybiniai akvakultūros tvenkiniai',
      'Žuvinto ežeras (13².1)',
    ],
    waters: ['nemunas', 'kursiu'],
  },
  {
    id: 'a2',
    title: { lt: 'Upės, uždarytos spalio 1 – gruodžio 31 d.', en: 'Rivers closed 1 Oct – 31 Dec' },
    from: [10, 1],
    to: [12, 31],
    point: '10.13, 2 priedas',
    what: { lt: 'Mėgėjų žvejyba uždrausta. Lydekų dydžio ribojimas šiose upėse netaikomas (11¹.8).', en: 'Amateur fishing is banned. The pike size limit does not apply on these rivers (11¹.8).' },
    items: ANNEX2_RIVERS,
  },
  {
    id: 'a4',
    title: { lt: 'Upių ruožai, uždaryti spalio 16 – gruodžio 31 d.', en: 'River sections closed 16 Oct – 31 Dec' },
    from: [10, 16],
    to: [12, 31],
    point: '10.15, 4 priedas',
    what: { lt: 'Mėgėjų žvejyba uždrausta.', en: 'Amateur fishing is banned.' },
    items: [
      'Neris: nuo kelio Nr. 262 tilto iki Žirmūnų tilto Vilniuje',
      'Neris: nuo Valakupių tilto iki geležinkelio Vilnius–Ignalina tilto',
      'Neris: nuo Buivydžių pėsčiųjų tilto iki Baluošos žiočių',
      'Šventoji: nuo žiočių iki Dagios žiočių ir nuo Kavarsko užtvankos iki Anykščių užtvankos, išskyrus Kavarsko tvenkinį',
      'Siesartis: nuo žiočių iki Želvos–Balninkų tilto',
      'Širvinta: nuo žiočių iki Liukonių tilto',
      'Dubysa: nuo žiočių iki Kražantės žiočių',
      'Jūra: nuo žiočių iki Balskų užtvankos',
      'Minija: nuo Lankupių iki Salanto žiočių',
      'Veiviržas: nuo žiočių iki kelio Veiviržėnai–Švėkšna tilto',
      'Šventoji (pajūrio): nuo Kopų g. pėsčiųjų tilto iki Luknės žiočių',
      'Akmena–Danė: nuo Liepų gatvės tęsinio tilto iki Kretingos malūno patvankos',
    ],
    waters: ['neris'],
  },
  {
    id: 'a6',
    title: { lt: 'Nemuno vietos, uždarytos liepos 1 – gruodžio 1 d.', en: 'Nemunas spots closed 1 Jul – 1 Dec' },
    from: [7, 1],
    to: [12, 1],
    point: '10.17, 6 priedas',
    what: { lt: 'Mėgėjų žvejyba uždrausta.', en: 'Amateur fishing is banned.' },
    items: [
      'Nemunas: Jūros upės žiotyse ir 100 m žemiau palei dešinįjį krantą',
      'Nemunas: 150 m aukščiau Dubysos upės žiočių iki Meškupio žiočių',
      'Nemunas: nuo Piliakalnio upelio žiočių iki Upesnio žiočių',
      'Nemunas: Nevėžio upės žiotyse ir 100 m žemiau palei dešinįjį krantą',
    ],
    waters: ['nemunas'],
  },
  {
    id: 'a5',
    title: { lt: 'Upių vietos, uždarytos rugsėjo 16 – spalio 15 d.', en: 'River spots closed 16 Sep – 15 Oct' },
    from: [9, 16],
    to: [10, 15],
    point: '10.12, 5 priedas',
    what: { lt: 'Mėgėjų žvejyba uždrausta.', en: 'Amateur fishing is banned.' },
    items: [
      'Neris: nuo Žirmūnų tilto iki Karaliaus Mindaugo tilto',
      'Neris: Bezdonės upės žiotyse ir 100 m žemyn ir aukštyn',
      'Neris: Bražuolės upės žiotyse ir 100 m žemyn',
      'Neris: Musės upės žiotyse ir 200 m žemyn ir aukštyn',
      'Neris: nuo Šventosios upės žiočių iki 100 m žemiau Lokio upės žiočių',
      'Neris: Veržuvos upės žiotyse ir 100 m žemyn ir aukštyn',
      'Neris: Vokės upės žiotyse ir 100 m žemyn ir aukštyn',
      'Neris: nuo geležinkelio Vilnius–Ignalina tilto iki 500 m žemiau Žeimenos žiočių',
      'Šventoji: Siesarties upės žiotyse 500 m žemyn (iki salos) ir 100 m aukštyn',
      'Šventoji: Širvintos upės žiotyse ir 100 m žemyn ir aukštyn',
      'Šventoji: Žuvintės upės žiotyse ir 100 m žemyn',
      'Jūra: Ežeruonos upės žiotyse ir 100 m žemyn',
      'Jūra: Šešuvio upės žiotyse ir 100 m žemyn',
      'Minija: Agluonos upės žiotyse ir 100 m žemyn',
      'Minija: Salanto upės žiotyse ir 100 m žemyn',
      'Minija: Veiviržo upės žiotyse ir 500 m žemyn ir 100 m aukštyn',
    ],
    waters: ['neris'],
  },
  {
    id: 'a3',
    title: { lt: 'Upių ruožai rugsėjo 16 – spalio 15 d.: tik su kortele', en: 'River sections 16 Sep – 15 Oct: card only' },
    from: [9, 16],
    to: [10, 15],
    point: '10.14, 10.16, 3 priedas',
    what: {
      lt: 'Žvejoti galima tik su žvejo mėgėjo kortele ar nemokamos žvejybos teise; draudžiama žvejoti nuo valandos po saulėlydžio iki valandos prieš saulėtekį. Vilnioje ir Žeimenoje nuo spalio 1 d. žvejyba draudžiama.',
      en: 'Fishing only with an angler card or a free-fishing right; no fishing from an hour after sunset to an hour before sunrise. On the Vilnia and Žeimena fishing is banned from 1 October.',
    },
    items: [
      'Neris: nuo Jonavos J. Ralio g. tilto iki Karaliaus Mindaugo tilto Vilniuje ir nuo Valakupių tilto iki Lietuvos ir Baltarusijos valstybinės sienos',
      'Žeimena: nuo žiočių iki Lakajos žiočių',
      'Vilnia: nuo žiočių iki Kenos žiočių',
      'Šventoji: nuo žiočių iki Dagios žiočių ir nuo Kavarsko užtvankos iki tilto Anykščiuose A. Vienuolio g., išskyrus Kavarsko tvenkinį',
      'Siesartis: nuo žiočių iki Želvos–Balninkų tilto',
      'Širvinta: nuo žiočių iki Liukonių tilto',
      'Dubysa: nuo žiočių iki Kražantės žiočių',
      'Jūra: nuo žiočių iki Tauragės Versmės gimnazijos',
      'Minija: nuo Lankupių iki Salanto žiočių',
      'Veiviržas: nuo žiočių iki geležinkelio Klaipėda–Šilutė tilto',
      'Akmena–Danė: nuo Liepų gatvės tęsinio tilto iki Kretingos malūno patvankos',
      'Šventoji (pajūrio): nuo žiočių iki Laukžemės malūno užtvankos',
    ],
    waters: ['neris'],
  },
  {
    id: 'p1018',
    title: { lt: 'Neris Vilniuje: be dirbtinių masalų ir žuvelės', en: 'Neris in Vilnius: no artificial lures or fish bait' },
    from: [9, 16],
    to: [12, 31],
    point: '10.18',
    what: { lt: 'Draudžiama žvejoti naudojant dirbtinius masalus ar žuvelę.', en: 'Fishing with artificial lures or fish bait is banned.' },
    items: ['Neris: nuo Žirmūnų tilto iki Valakupių tilto Vilniuje'],
    waters: ['neris'],
  },
  {
    id: 'p1020',
    title: { lt: 'Šventoji: be dirbtinių masalų ir žuvelės', en: 'Šventoji: no artificial lures or fish bait' },
    from: [10, 16],
    to: [12, 31],
    point: '10.20',
    what: { lt: 'Draudžiama žvejoti naudojant dirbtinius masalus ar žuvelę.', en: 'Fishing with artificial lures or fish bait is banned.' },
    items: ['Šventoji: nuo Dagios žiočių iki Kavarsko užtvankos'],
  },
  {
    id: 'p1010',
    title: { lt: 'Nemunas ir Nevėžis: naktį draudžiama', en: 'Nemunas and Nevėžis: no fishing at night' },
    from: [12, 15],
    to: [1, 31],
    point: '10.10',
    what: { lt: 'Draudžiama žvejoti nuo saulės laidos iki patekėjimo.', en: 'No fishing from sunset to sunrise.' },
    items: ['Nemunas: nuo Gėgės upės žiočių iki Jurbarko tilto', 'Nevėžis: nuo žiočių iki Babtų tilto'],
    waters: ['nemunas'],
  },
  {
    id: 'p1023',
    title: { lt: 'Neris: naktį draudžiama', en: 'Neris: no fishing at night' },
    from: [3, 20],
    to: [4, 20],
    point: '10.23',
    what: { lt: 'Draudžiama žvejoti nuo saulės laidos iki patekėjimo.', en: 'No fishing from sunset to sunrise.' },
    items: ['Neris (visa)'],
    waters: ['neris'],
  },
  {
    id: 'p109',
    title: { lt: 'Kauno marios prie Dabintos', en: 'Kaunas Reservoir by Dabinta' },
    from: [4, 20],
    to: [5, 20],
    point: '10.9',
    what: { lt: 'Mėgėjų žvejyba uždrausta.', en: 'Amateur fishing is banned.' },
    items: ['400 m zona apie Dabintos pusiasalį Kauno mariose'],
    waters: ['kauno'],
  },
  {
    id: 'p1024',
    title: { lt: 'Rokantiškių tvenkinys: vienas vienšakis kabliukas', en: 'Rokantiškės pond: one single hook' },
    from: [10, 1],
    to: [4, 30],
    point: '10.24',
    what: { lt: 'Draudžiama naudoti daugiau kaip vieną vienšakį kabliuką.', en: 'More than one single hook is banned.' },
    items: ['Rokantiškių tvenkinys'],
  },
];
export const CLOSURES: Closure[] = localize<Closure[]>(CLOSURES_SRC);

// Point 14: bans include their first and last day. A period may run over New Year (e.g. 15 Dec – 31 Jan).
export function isActive(c: Closure, d: Date): boolean {
  if (!c.from || !c.to) return true;
  const k = (m: number, day: number) => m * 100 + day;
  const now = k(d.getMonth() + 1, d.getDate());
  const a = k(c.from[0], c.from[1]);
  const b = k(c.to[0], c.to[1]);
  return a <= b ? now >= a && now <= b : now >= a || now <= b;
}

export function closuresFor(waterId: string, d: Date): Closure[] {
  return CLOSURES.filter((c) => c.waters?.includes(waterId) && isActive(c, d));
}

export const norm = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Search all closure lists by a river or lake name.
export function searchClosures(q: string): { c: Closure; item: string }[] {
  const n = norm(q.trim());
  if (n.length < 2) return [];
  const out: { c: Closure; item: string }[] = [];
  for (const c of CLOSURES) for (const item of c.items) if (norm(item).includes(n)) out.push({ c, item });
  return out;
}

// Annex 7: lakes fished to improve their ecological state (point 6 and annex 7).
export const ANNEX7 = localize<{ rules: T; lakes: string[] }>({
  rules: {
    lt: 'Karpines žuvis (išskyrus Biržulio ež.) žvejoti galima nemokamai ir neribotai, išskyrus lynus. Plėšriąsias žuvis – tik dirbtiniais masalais, vienam žvejui ne daugiau kaip 1 įrankis. Per žvejybą galima pasiimti vieną lydeką ir vieną sterką, ne mažesnius nei 65 cm. Jei žvejojama naudojant (turint) sonarą, visas sugautas lydekas ir sterkus privaloma nedelsiant paleisti.',
    en: 'Carp-family fish (not in Lake Biržulis) may be fished free and without limit, except tench. Predators only on artificial lures, at most 1 rod per angler. Per trip you may keep one pike and one zander, each at least 65 cm. If you fish with (or carry) a sonar, every pike and zander caught must be released at once.',
  } as unknown as T,
  lakes: [
    'Alovė (Alytaus r.)',
    'Antakmenių ež. (Trakų r.)',
    'Biržulis (Telšių r.) – iš valčių draudžiama nuo navigacijos sezono pradžios iki liepos 31 d.',
    'Dviragis (Rokiškio r.)',
    'Gėlių ež. (Molėtų r.)',
    'Ilgės (Elektrėnų, Kaišiadorių r.) – draudžiama balandžio 1 – rugpjūčio 1 d.',
    'Ilmėdas (Molėtų r.)',
    'Imbradas (Zarasų r.)',
    'Kalvių (Kaišiadorių r.)',
    'Kampuolis (Švenčionių r.)',
    'Kaviškis (Lazdijų r.)',
    'Kiaunas (Ignalinos r.)',
    'Kiementas (Molėtų r.)',
    'Mūšėjus (Anykščių r.)',
    'Lūkstas (Telšių r.)',
    'Mosėdžio I tv. (Skuodo r.)',
    'Neveiglas (Alytaus r.)',
    'Paršežeris (Šilalės r.)',
    'Prapuntas (Lazdijų r.)',
    'Riešė (Vilniaus r.) – draudžiama gaudyti baltuosius plačiakakčius',
    'Savistas (Varėnos r.)',
    'Simno ež. (Alytaus r.)',
    'Širvys (Vilniaus r.)',
    'Šventas (Švenčionių r.) – draudžiama gaudyti baltuosius plačiakakčius',
    'Veisiejis (Lazdijų r.) – Niedaus ornitologiniame draustinyje draudžiama balandžio 1 – rugpjūčio 1 d.',
    'Zapsys (Lazdijų r.)',
    'Žiezdrelis (Utenos r.)',
  ],
});

export const ETAR_URL = 'https://www.e-tar.lt/portal/lt/legalAct/TAR.FEC90E6937D4/asr';
