# RideShare · Java 13

## Pika e nisjes

- Faqja dhe skenari fiktiv: lista e udhetimeve `http://localhost:3000/`, te dhena fiktive nga Neon (udhetimet 1, 2, 3).
- Pajisja ose emulimi, gjerësia, shfletuesi dhe versioni: Lighthouse 13.8 · Mobile (Moto G Power, 412 px), Chrome 158 headless.
- Mënyra e nisjes, profili i rrjetit dhe gjendja e cache-it: `npm run build` + `npm run start`, Slow 4G (simulated), profil i ri pa cache dhe pa service worker.
- Problemi që pashë dhe çfarë parashikova: CLS ishte 0 (s'ka figure), ndaj mata LCP. Elementi LCP eshte `<h1>`. Faqja nuk dergon asgje derisa Neon te pergjigjet (TTFB ~500 ms), keshtu edhe titulli del vone. Parashikova qe me streaming titulli del me heret.

## Matjet

Përdor të njëjtën metrikë me të njëjtën njësi dhe kushtet e mësipërme.

| Versioni | Commit | Metrika / njësia | Matja 1 | Matja 2 | Matja 3 | Mediana |
| --- | --- | --- | --- | --- | --- | --- |
| Para | d29dd14 | LCP (s) | 0,76 | 0,61 | 0,62 | **0,62** |
| Pas | 4178b2d | LCP (s) | 0,82 | 0,77 | 0,77 | **0,77** |

LCP i vezhguar (pa simulim) nga te njejtat raporte: Para 0,69 · 0,85 · 0,89 → **0,85 s**, Pas 0,24 · 0,25 · 0,28 → **0,25 s**.

## Ndryshimi

- Çfarë ndryshova dhe në cilin skedar: `aplikacioni/src/app/page.tsx`. Titulli dhe teksti lart dergohen menjehere, kurse lista e udhetimeve u fut ne `<Suspense>` dhe vjen kur Neon pergjigjet.
- Çfarë tregojnë matjet dhe çfarë mund të ketë ndikuar në to: Ne shfletues titulli tani del rreth 3 here me shpejt (0,85 → 0,25 s), sepse nuk pret databazen. Por LCP i simuluar i Lighthouse nuk u permiresua (0,62 → 0,77 s), sepse simulimi e llogarit dokumentin deri ne fund te stream-it. Ndikon edhe shpejtesia e Neon (TTFB luhatet 460–550 ms). Dy matjet e para qe i bera me dore ne DevTools dhane 2,0 s, por per krahasim i bera te 6 matjet me Lighthouse CLI me te njejtat cilesime.
- Lidhja e provës ose e pamjes pa të dhëna personale: `java-13-raporte/para-lighthouse.html` dhe `java-13-raporte/pas-lighthouse.html`.

## Rasti 1 · Lista mbërrin më shpejt

- Filtri që provova dhe detajet që u hapën: Faqja kryesore nuk ka filter. Lista shfaqi udhetimet 1, 2, 3 dhe detajet e udhetimit 1 u hapen pa gabim (200).

## Rasti 2 · Pamja mbetet e qëndrueshme

- Pamja në telefon dhe çfarë ndodhi me butonin gjatë ngarkimit: S'ka figure, CLS = 0 para dhe pas. Gjate ngarkimit del "Po ngarkohen udhetimet…" dhe pastaj lista, nen tekstin lart, keshtu qe asgje mbi te nuk leviz.

## Rasti 3 · Optimizimi ruan saktësinë

- Kërkesa fiktive dhe numri i vendeve para/pas pranimit: Me `npm run prova:java12` (te dhena J12-): pranimi 2 → 1 vend, perseritja e njejtes kerkese nuk i uli vendet perseri. Te vendi i fundit, ne 10 raunde me dy pranime njekohesisht, gjithmone u pranua vetem 1 dhe vendet mbeten 0.
- Çfarë ndodhi kur riprovova veprimin dhe kur hapa një llogari tjetër: Udhetari dhe shoferi tjeter morren "ndaluar", pa sesion `401`. Te gjitha provat kaluan dhe te dhenat J12- u fshine.
- Çfarë dështoi ose mbeti pa provuar: Asgje nuk deshtoi. Proven me dy llogari ne shfletues dhe njoftimin ne ekran nuk e bera kete here, vetem me skript.

## Dorëzimi

- Lidhja e Issue-t, pasi ta hapësh: https://github.com/arbenl/arbenl-mobile-assignments-2026-2027/issues/1264
- Çfarë korrigjova, nëse kërkoi korrigjim kontrolli:

## Ndihma nga AI (Artificial Intelligence – inteligjence artificiale)
Claude me ndihmoi me ndryshimin ne `page.tsx`.
