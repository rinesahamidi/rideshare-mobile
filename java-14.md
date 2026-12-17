# RideShare — Java 14

## Çfarë ndërtova
Shtova teste per pranimin: `aplikacioni/tests/pranim.test.mjs` dhe skriptin `npm test`. Rregullat e pranimit i nxora si funksion te vecante `src/lib/pranimi-llogaritja.ts`, kurse `statusiHttp` e zhvendosa te `pranimi.ts` qe testi te perdor te njejtat kode si serveri.

## Prova 1 — Testet dhe ndërtimi
Komanda: `npm test`. Commit-i i testuar: `eae20eb`. Rezultati: 9/9 kaluan. `npm run build` kaloi pa gabime.

| Rasti | Gjendja dhe veprimi | Pritshmëria | Rezultati real pas rileximit | Niveli i provës |
| --- | --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | U7 me 1 vend, K2 ne pritje, Dritoni pranon | 200, pranuar, 0 vende | 200, pranuar, 0 vende | funksion + SQL ne Neon |
| 2 · Vendi i fundit është zënë | Dritoni pranon K1, pastaj K2 | 409, K2 ne pritje, 0 vende | 409, ne pritje, 0 vende | funksion + SQL ne Neon |
| 3 · Shoferi tjetër nuk ka leje | Beni (U9) pranon K2 te U7 | 403, ne pritje, 1 vend | 403, ne pritje, 1 vend | funksion + SQL ne Neon |

Ne databaze perdora te dhena fiktive `J14-` qe fshihen ne fund. Nuk eshte databaze e vecuar, por nuk prek udhetimet 1, 2, 3. Sesionin nuk e testova, shoferi i jepet funksionit direkt.

Gabimi i perkohshem: te `llogaritPranimin` i lashe vendet pa ndryshuar. Rasti 1 dhe 2 deshtuan (pritej 0, doli 1), rasti 3 kaloi. Pjesa me databaze kaloi sepse SQL nuk u ndryshua. E ktheva dhe ritestimi dha prape 9/9.

Kontrolli ishte manual (`npm test` + `npm run build`). Projekti nuk ka GitHub Actions, vetem kontrollin e Vercel ne GitHub.

## Prova 2 — Demonstrimi publik
Adresa: https://rideshare-mobile-sooty.vercel.app (hapet, 200). Commit-i i publikuar: `eae20eb`, i njejti qe kaloi testet. Ne GitHub del ✓ (Vercel: Deployment has completed).
Prova me dy sesione (17.12.2026, 13:47): ne kompjuter, Chrome normal (`rinesahamidi`, shofer) dhe Chrome Incognito (`rinesahamidi7-hub`, udhetar), ne `localhost:3000/udhetimi/2/kerkesa`. Udhetari kerkoi vend (K-34), shoferi e pranoi. Pas rifreskimit te dy sesionet treguan "U pranua" dhe 0 vende te lira, udhetarit i doli njoftimi. Ne databaze: K-34 `pranuar`, 0 vende, 1 njoftim.

## Prova 3 — Udhëzimet në README
`README.md` ne rrenje: aplikacioni ne `aplikacioni/`, `npm ci`, `npm run dev`, `npm run build`, `npm test`. Variablat: `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`.

## Kufizimet dhe hapi i ardhshëm
Proven me dy sesione e bera ne localhost ne kompjuter, jo ne telefon me adresen e Vercel. Hapi tjeter: ta perseris ne telefon me adresen publike. Kerkesa e pare (K-33) mbeti ne pritje te udhetimi 1, sepse ai udhetim i perket shoferit demo dhe une nuk kam leje ta pranoj.

## Përdorimi i AI
Claude me ndihmoi me raportin. Testet, gabimin e perkohshem dhe build-in i kontrollova vete.
