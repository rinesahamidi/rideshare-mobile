# RideShare — Java 12

## Çfare ndertova
E forcova pranimin nga java 10. Serveri e kontrollon ID-ne e kerkeses (vetem numer pozitiv), e merr perdoruesin nga sesioni dhe pronarin nga udhetimi. Roli, ownerId ose vendet qe vijne nga telefoni nuk merren parasysh. Statusi dhe vendet ndryshojne ne nje deklarate SQL me `FOR UPDATE`, vetem nese kerkesa eshte `ne_pritje` dhe ka `vende > 0`. Kur nuk ndryshon asnje rresht, serveri kthen gabim (403, 404, 409) dhe jo sukses. Pranimi i nje kerkese te refuzuar tani kthen 409. Shtova edhe `CHECK (vende >= 0)`.

## Pergatitja e proves
Provova lokalisht (`npm run dev`) me dy sesione: shoferi "rinesahamidi" ne dritare normale dhe udhetari "rinesahamidi7-hub" ne Incognito. Perdora udhetimin 2 me te dhena fiktive. Per rastin 3 shtova ne Neon nje udhetar te dyte fiktiv, "Lira (test)". Thirrjet e serverit i bera nga Console. Ne fund i fshiva te dhenat e provave dhe i ktheva vendet ne 1.

## Provat qe bera
### Prova 1: Rasti 1 · Pranimi i vlefshem
- Hapat: udhetari kerkoi vend (K-11), shoferi e pranoi me buton. Pastaj e pranova perseri K-11 nga Console.
- Çfare prisja: vendet 2 → 1 dhe perseritja pa ndryshim.
- Çfare pashe: vendet 2 → 1 te te dy ekranet, K-11 "U pranua". Perseritja: `200`, vende 1, statusi `pranuar`. Udhetari mori 🔔 1.

### Prova 2: Rasti 2 · Serveri refuzon
- Hapat: udhetari provoi ta pranoje K-11 nga Console. Shoferi dergoi `kerkesaId: "abc"`.
- Çfare prisja: gabim dhe asnje ndryshim.
- Çfare pashe: udhetari → `403 {error: 'ndaluar'}`, ID e gabuar → `400 {error: 'fushe'}`. Vendet mbeten 1, K-11 mbeti "U pranua".

### Prova 3: Rasti 3 · Vendi i fundit
- Hapat: udhetimi 2 me 1 vend dhe dy kerkesa ne pritje: K-12 (rinesahamidi7-hub) dhe K-13 (Lira test). Si shofer, dy pranime njekohesisht me `Promise.all`. Pastaj ne Neon i ktheva te dyja ne pritje me 1 vend dhe e provova rendin tjeter.
- Çfare prisja: vetem 1 pranim dhe 0 vende.
- Çfare pashe:
  - Rendi K-12, K-13: `[200, 409]`, vende 0, K-12 pranuar, K-13 ne_pritje.
  - Rendi K-13, K-12: `[409, 200]`, vende 0, K-12 pranuar, K-13 ne_pritje.
  - Te Network dy POST `kerkesat` u nisen bashke (200 per 1.05 s, 409 per 1.20 s).
  - Fituesi ishte K-12 ne te dy rendet. Ajo qe niset e para nuk fiton domosdo, por gjithmone pranohet vetem 1.
- Funksioni qe e mbron: `pranoNeDatabaze` te `src/lib/pranimi.ts`. `FOR UPDATE` e bllokon udhetimin, keshtu pranimi i dyte pret. Pastaj kushti `vende > 0` nuk plotesohet me, ndaj asgje nuk ndryshon dhe serveri kthen 409.

### Prova me skript
Me `npm run prova:java12` (te dhena J12- qe fshihen ne fund) provova edhe: 10 raunde gare, pranimin me 0 vende (409), HTTP pa sesion (401) dhe `vende = -1` (e refuzon databaza). Te gjitha kaluan.

## Ku gjendet puna
`aplikacioni/src/lib/pranimi.ts`, `src/lib/kerkesat.ts`, `src/app/api/kerkesat/route.ts`, `schema-java12.sql`, `scripts/prova-java12.ts`.

## Çfare mbetet per permiresim
Gabimin e databazes gjate ruajtjes nuk e simulova. Provat ne shfletues i bera lokalisht, jo ne Vercel.

## Ndihma nga AI (Artificial Intelligence – inteligjence artificiale)
Claude me ndihmoi me hapat e provave ne shfletues.

## Pas dorezimit te pare — perditeso me vone
Pasi te marresh pergjigjen, shto linkun e Issue-t, commit-in e kontrolluar dhe çfare kaloi ose duhet korrigjuar.
