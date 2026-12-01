# RideShare — Java 11

## Çfarë ndërtova
Kur shoferi e pranon ose e refuzon kerkesen, udhetari merr nje njoftim te ruajtur ne Neon (`njoftimet`). Pergjigjja dhe njoftimi ruhen bashke ne server. Pranimi i perseritur nuk krijon njoftim te dyte. Udhetari sheh 🔔 me numrin e palexuar dhe listen te `/njoftimet`, pa Refresh. "Hap kerkesen" e sheno si te lexuar ne server dhe hap kerkesen e sakte. Njoftimet nuk fshihen.

## Përgatitja e provës
Provat u bene me skript direkt ne Neon, me te njejten SQL qe perdor serveri. Te dhena testuese: udhetimi T11 (Ferizaj → AAB, 2 vende), shoferi "Dritoni (test)", udhetaret "Arta (test)" dhe "Besa (test)". Ne fund u fshine. Udhetimi 2 nuk u prek.

## Provat që bëra
### Prova 1: Rasti 1 · Përgjigjja bëhet njoftim
- Hapat: Arta kerkoi vend (K-3); shoferi pranoi, pastaj pranoi perseri.
- Çfarë prisja: 1 njoftim i palexuar per Arten dhe 1 rekord.
- Çfarë pashë: pranimi i pare: vendet 2 → 1, 1 rekord (N-1, K-3, `read_at` null), Arta 1 e palexuar. Pranimi i dyte nuk ndryshoi asgje: vendet 1, ende 1 rekord. Besa dhe shoferi nuk e marrin N-1 (0 njoftime).

### Prova 2: Rasti 2 · Hapja dhe shënimi si i lexuar
- Hapat: Besa provoi te lexoje N-1 dhe te hape K-3; pastaj Arta e lexoi N-1 dy here.
- Çfarë prisja: vetem Arta mund ta lexoje; numri 0; kerkesa dhe vendet pa ndryshim.
- Çfarë pashë: Besa: 0 rreshta te ndryshuar dhe K-3 nuk i lejohet. Arta: `read_at` u plotesua, te palexuara 0. Leximi i dyte e la `read_at` te njejte. K-3 mbeti "pranuar", vendet 1, N-1 mbeti ne liste.

### Prova 3: Rasti 3 · Rilidhja pa njoftime të dyfishta
- Hapat: shoferi refuzoi kerkesen e Besas (K-4) dy here, pastaj provoi ta pranoje. Besa lexoi listen tri here.
- Çfarë prisja: 1 njoftim refuzimi, vendet pa ndryshim, leximet nuk krijojne rekorde.
- Çfarë pashë: refuzimi i pare ndryshoi 1 rresht, i dyti 0; vendet mbeten 1; pranimi pas refuzimit nuk ndodhi. Tri leximet kthyen 1, 1, 1 njoftim (N-2 refuzuar), ende 1 rekord.
- Kufizimi: pjesa Offline ne DevTools, 🔔 dhe toast-i ne ekran nuk u provuan ne shfletues.

## Ku gjendet puna
`aplikacioni/schema-java11.sql`, `src/lib/njoftimet.ts`, `src/lib/kerkesat.ts`, `src/app/api/njoftimet/`, `src/components/Njoftimet.tsx`, `src/app/njoftimet/page.tsx`, `src/app/kerkesat/[id]/page.tsx`.

## Çfarë mbetet për përmirësim
Te provohet edhe ne shfletues me dy llogari: 🔔, toast-i dhe rasti Offline. Web Push nuk e provova.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)
Claude me ndihmoi me kodin e njoftimeve.

## Pas dorëzimit të parë — përditëso më vonë
Pasi të marrësh përgjigjen, shto linkun e Issue-t, commit-in e kontrolluar dhe çfarë kaloi ose duhet korrigjuar. 2/2 teknikisht nuk provon funksionimin e aplikacionit.
