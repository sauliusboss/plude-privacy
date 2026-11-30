// Privacy notice and terms of use for the test version. Draft: a lawyer checks both before a public launch.
import { Lang } from './i18n';
import { localize } from './localize';

type Sec = { h: string; p: string };

export const PRIVACY: Record<Lang, Sec[]> = localize<Record<Lang, Sec[]>>({
  lt: [
    { h: 'Kas atsakingas', p: 'Programėlę „Plūdė“ kuria UAB Nordsupply. Kontaktai: pasiulymai@nordsupply.eu.' },
    { h: 'Kas lieka telefone', p: 'Leidimai, tavo vietos, laimikiai, gyliai ir visos nuotraukos saugomi tik tavo telefone ir niekur nesiunčiami.' },
    { h: 'Kas siunčiama į serverį', p: 'Kad kiti žvejai matytų pranešimus, į serverį siunčiama: pranešimo tipas, vieta, laikas ir telkinys; tavo balsai („dar yra“ / „nebėra“) ir žymos apie netinkamus įrašus; jei pats įjungi matomumą prie vandens – tavo vieta. Esi atpažįstamas tik atsitiktiniu programėlės numeriu: be vardo, el. pašto ar telefono numerio. Serveris – Supabase, duomenys laikomi ES (Airijoje). Pranešimai ištrinami po 3 dienų, matomumo vieta – po 1 valandos. Plūdė+ žemėlapio sluoksniams 30 dienų laikomi tik nuasmeninti patrulių ir kibimo taškai (tipas, vieta apvalinta iki ~1 km, diena, be jokio numerio). Ledo istorijai 200 dienų laikomi tik nuasmeninti ledo storio įrašai (telkinys, storio intervalas, diena, balsų skaičius, be jokio numerio). Jei įjungi įspėjimus į telefoną, serveryje laikomas telefono pranešimų raktas, apytikslė vieta (~1 km), kur paskutinį kartą atidarei programėlę, ir įspėjimų nustatymai; jie ištrinami, kai įspėjimus išjungi arba po 60 dienų nenaudojimo. Įspėjimus į telefoną pristato Google Firebase Cloud Messaging. Jei programėlė užlūžta ir tu pats paspaudi „Siųsti“, serveriui išsiunčiamas klaidos aprašas (programėlės versija, telefono modelis, Android versija, techninė klaidos vieta); jis laikomas 90 dienų.' },
    { h: 'Vieta', p: 'GPS naudojamas tavo vietai žemėlapyje rodyti, pranešimams pažymėti (iki 1 km nuo tavęs) ir nustatyti, ar esi prie vandens. Vietos istorija nesaugoma.' },
    { h: 'Matomumas', p: 'Kiti tave mato tik jei pats tai įjungi ir tik kai esi prie vandens. Atidarius programėlę visada esi nematomas. Vardas nerodomas.' },
    { h: 'Reklama', p: 'Programėlėje rodoma Google (AdMob) reklamos juosta ekrano apačioje visuose ekranuose, išskyrus žemėlapį ir kalbos pasirinkimą. Prieš rodant reklamą klausiame sutikimo per Google sutikimo langą; asmenintą reklamą rodome tik jei sutinki. Google gali naudoti telefono reklamos ID ir IP adresą. Kol sutikimo paklausti nepavyko, reklama nerodoma. Sutikimą gali pakeisti programėlės nustatymuose.' },
    { h: 'Kitos paslaugos', p: 'Žemėlapio vaizdai gaunami iš OpenFreeMap, jūros gyliai – iš EMODnet, orai – iš MET Norway (siunčiamos tik vandens telkinio koordinatės), ežerų gyliai – iš GitHub Pages. Plūdė+ prenumerata mokama per Google Play: Plūdė negauna tavo kortelės ar banko duomenų, o telefonas tik paklausia Google Play, ar prenumerata aktyvi (tai nesiunčiama į mūsų serverį). Šios paslaugos mato tavo IP adresą kaip ir bet kuri svetainė. Vandens telkinių sąrašas – © OpenStreetMap bendraautoriai (ODbL), įrašytas programėlėje, todėl paieška nieko nesiunčia.' },
    { h: 'Tavo teisės', p: 'Pagal BDAR gali sužinoti, kokie duomenys tvarkomi, juos ištaisyti ar ištrinti. Mygtukas „Ištrinti visus mano duomenis“ skiltyje „Mano telkiniai“ ištrina viską telefone ir tavo pranešimus bei vietą serveryje; dėl likusių balsų rašyk pasiulymai@nordsupply.eu. Skundus nagrinėja Valstybinė duomenų apsaugos inspekcija.' },
    { h: 'Vaikai', p: 'Jaunesniems nei 14 metų reikia tėvų sutikimo.' },
  ],
  en: [
    { h: 'Who is responsible', p: 'The Plūdė app is made by UAB Nordsupply. Contact: pasiulymai@nordsupply.eu.' },
    { h: 'What stays on your phone', p: 'Permits, your spots, catches, depths and all photos are stored on your phone only and are never sent anywhere.' },
    { h: 'What is sent to the server', p: 'So that other anglers see reports, the server receives: the report type, place, time and water body; your votes ("still there" / "gone") and flags on bad posts; and, only if you switch visibility on at the water, your position. You are known only by a random app number: no name, email or phone number. The server is Supabase, with data kept in the EU (Ireland). Reports are deleted after 3 days, visibility positions after 1 hour. For the Plūdė+ map layers only anonymous patrol and bite points (type, place rounded to ~1 km, day, no number) are kept for 30 days. For the ice history only anonymous ice thickness entries (water body, thickness band, day, vote count, no number) are kept for 200 days. If you switch on alerts on your phone, the server keeps your phone notification key, an approximate place (~1 km) where you last opened the app, and your alert settings; they are deleted when you switch alerts off or after 60 days without use. Phone alerts are delivered by Google Firebase Cloud Messaging. If the app crashes and you press “Send”, an error report (app version, phone model, Android version, technical place of the error) is sent to the server and kept for 90 days.' },
    { h: 'Location', p: 'GPS is used to show you on the map, to place reports (up to 1 km from you) and to tell whether you are at the water. No location history is kept.' },
    { h: 'Visibility', p: 'Others see you only if you switch it on and only while you are at the water. The app always starts hidden. No name is shown.' },
    { h: 'Ads', p: 'The app shows a Google (AdMob) ad strip at the bottom of every screen except the map and the language choice. Before any ad we ask for consent through Google\'s consent form; personalised ads are shown only if you agree. Google may use the phone\'s advertising ID and IP address. Until consent could be asked, no ads are shown. You can change your choice in the app settings.' },
    { h: 'Other services', p: 'Map images come from OpenFreeMap, sea depths from EMODnet, weather from MET Norway (only the water body\'s coordinates are sent), lake depths from GitHub Pages. The Plūdė+ subscription is paid through Google Play: Plūdė never receives your card or bank details, and the phone only asks Google Play whether the subscription is active (this is not sent to our server). Like any website, these services see your IP address. The list of water bodies is © OpenStreetMap contributors (ODbL) and is stored in the app, so searching sends nothing.' },
    { h: 'Your rights', p: 'Under the GDPR you can ask what data is processed, correct it or delete it. “Delete all my data” in My waters deletes everything on the phone and your reports and position on the server; for remaining votes, write to pasiulymai@nordsupply.eu. Complaints go to the State Data Protection Inspectorate.' },
    { h: 'Children', p: 'Under-14s need a parent\'s consent.' },
  ],
});

export const TERMS: Record<Lang, Sec[]> = localize<Record<Lang, Sec[]>>({
  lt: [
    { h: 'Paslauga', p: 'Programėlė „Plūdė“ teikiama „kokia yra“, be garantijų, ir gali keistis. Ji padeda žvejams dalintis informacija, bet neatstoja oficialių šaltinių.' },
    { h: 'Pranešimai', p: 'Pranešimus kuria žvejai, todėl jie gali būti netikslūs. Apie patrulius pranešk tik vietą ir laiką: jokių vardų, nuotraukų ar automobilių numerių. Nepranešk melagingai.' },
    { h: 'Ledas', p: 'Programėlė niekada nesako, kad ledas saugus. Ledo storį visada tikrink pats ir turėk smaigus.' },
    { h: 'Taisyklės', p: 'Taisyklių skiltis – santrauka, ne teisės aktas. Galioja oficialios taisyklės ir konkretaus telkinio sąlygos.' },
    { h: 'Nuotraukos', p: 'Fotografuok tik žuvį, masalą ar sonaro ekraną: be veidų ir automobilių numerių.' },
    { h: 'Teisė', p: 'Taikoma Lietuvos Respublikos teisė.' },
  ],
  en: [
    { h: 'Service', p: 'The Plūdė app is provided "as is", without warranties, and may change. It helps anglers share information but does not replace official sources.' },
    { h: 'Reports', p: 'Reports come from anglers and can be wrong. Report patrols by place and time only: no names, photos or car plates. Do not report falsely.' },
    { h: 'Ice', p: 'The app never says ice is safe. Always check the ice yourself and carry ice spikes.' },
    { h: 'Rules', p: 'The Rules tab is a summary, not the law. The official rules and the water body\'s own conditions apply.' },
    { h: 'Photos', p: 'Photograph only the fish, the bait or the sonar screen: no faces or car plates.' },
    { h: 'Law', p: 'Lithuanian law applies.' },
  ],
});
