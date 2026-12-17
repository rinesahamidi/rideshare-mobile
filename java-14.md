# RideShare — Java 14

## Çfarë ndërtova
Shtova teste per pranimin: `aplikacioni/tests/pranim.test.mjs` dhe skriptin `npm test`. Rregullat e pranimit i nxora si funksion te vecante `src/lib/pranimi-llogaritja.ts`, kurse `statusiHttp` e zhvendosa te `pranimi.ts` qe testi te perdor te njejtat kode si serveri.

## Prova 1 — Testet dhe ndërtimi
Komanda: `npm test`. Commit-i baze: `ce0771d` + ndryshimet lokale. Rezultati: 9/9 kaluan. `npm run build` kaloi pa gabime.

| Rasti | Gjendja dhe veprimi | Pritshmëria | Rezultati real pas rileximit | Niveli i provës |
| --- | --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | U7 me 1 vend, K2 ne pritje, Dritoni pranon | 200, pranuar, 0 vende | 200, pranuar, 0 vende | funksion + SQL ne Neon |
| 2 · Vendi i fundit është zënë | Dritoni pranon K1, pastaj K2 | 409, K2 ne pritje, 0 vende | 409, ne pritje, 0 vende | funksion + SQL ne Neon |
| 3 · Shoferi tjetër nuk ka leje | Beni (U9) pranon K2 te U7 | 403, ne pritje, 1 vend | 403, ne pritje, 1 vend | funksion + SQL ne Neon |

Ne databaze perdora te dhena fiktive `J14-` qe fshihen ne fund. Nuk eshte databaze e vecuar, por nuk prek udhetimet 1, 2, 3. Sesionin nuk e testova, shoferi i jepet funksionit direkt.

Gabimi i perkohshem: te `llogaritPranimin` i lashe vendet pa ndryshuar. Rasti 1 dhe 2 deshtuan (pritej 0, doli 1), rasti 3 kaloi. Pjesa me databaze kaloi sepse SQL nuk u ndryshua. E ktheva dhe ritestimi dha prape 9/9.

Kontrolli ishte manual (`npm test` + `npm run build`). Projekti nuk ka CI.

## Prova 2 — Demonstrimi publik
Adresa: https://rideshare-mobile-sooty.vercel.app (hapet, 200). Versioni i ri nuk eshte publikuar ende sepse nuk kam bere commit/push. Proven ne telefon me dy sesione nuk e bera ende.

## Prova 3 — Udhëzimet në README
`README.md` ne rrenje: aplikacioni ne `aplikacioni/`, `npm ci`, `npm run dev`, `npm run build`, `npm test`. Variablat: `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`.

## Kufizimet dhe hapi i ardhshëm
Nuk kam verifikuar publikimin e ketij versioni dhe proven ne telefon me Arten dhe Dritonin. Pas push-it do ta krahasoj commit-in ne Vercel me ate te testuar dhe do ta provoj me dy sesione.

## Përdorimi i AI
Claude me ndihmoi meraportin. Testet, gabimin e perkohshem dhe build-in i kontrollova vete.
