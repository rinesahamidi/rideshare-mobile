// Java 12 · prova reale në Neon me të njëjtën funksion që përdor serveri.
// Ekzekutimi (nga aplikacioni/):  node --env-file=.env.local scripts/prova-java12.ts
// Opsionale, me serverin lokal ndezur:  $env:PROVA_URL="http://localhost:3000"; node ...
//
// Krijon vetëm të dhëna fiktive me prefiksin J12- dhe i fshin në fund.
// Nuk prek udhëtimet 1, 2, 3 apo llogaritë reale.
import { neon } from "@neondatabase/serverless";
import { pranoNeDatabaze } from "../src/lib/pranimi.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Mungon DATABASE_URL (përdor --env-file=.env.local).");
const sql = neon(url);

const SHOFERI = "J12-DRITONI";
const SHOFERI_TJETER = "J12-SHOFER-TJETER";
const ARTA = "J12-ARTA";
const LIRA = "J12-LIRA";
const UDH_A = "J12-A"; // rasti 1 dhe 2: 2 vende, 1 kërkesë
const UDH_B = "J12-B"; // rasti 3: 1 vend, 2 kërkesa

let deshtime = 0;
function kontrollo(kushti: boolean, pershkrimi: string) {
  console.log(`${kushti ? "  OK  " : "  GABIM"} ${pershkrimi}`);
  if (!kushti) deshtime++;
}

async function vendet(udh: string) {
  const r = (await sql`SELECT vende FROM udhetimet WHERE id = ${udh}`) as { vende: number }[];
  return Number(r[0].vende);
}
async function statusi(k: string) {
  const r = (await sql`SELECT statusi FROM kerkesat WHERE id = ${k}`) as { statusi: string }[];
  return r[0].statusi;
}
async function njoftime(k: string) {
  const r = (await sql`SELECT count(*)::int AS n FROM njoftimet WHERE kerkesa_id = ${k}`) as { n: number }[];
  return r[0].n;
}

async function pastro() {
  // kerkesat dhe njoftimet fshihen me CASCADE.
  await sql`DELETE FROM udhetimet WHERE id IN (${UDH_A}, ${UDH_B})`;
  await sql`DELETE FROM profilet WHERE github_id IN (${SHOFERI}, ${SHOFERI_TJETER}, ${ARTA}, ${LIRA})`;
}

async function pergatit() {
  await pastro();
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES
    (${SHOFERI}, 'Dritoni (test)', 'shofer'),
    (${SHOFERI_TJETER}, 'Shofer tjetër (test)', 'shofer'),
    (${ARTA}, 'Arta (test)', 'udhetar'),
    (${LIRA}, 'Lira (test)', 'udhetar')`;
  await sql`INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id) VALUES
    (${UDH_A}, 'Ferizaj', 'AAB', '08:15', 'Test', 2, ${SHOFERI}),
    (${UDH_B}, 'Ferizaj', 'AAB', '08:15', 'Test', 1, ${SHOFERI})`;
  const a = (await sql`INSERT INTO kerkesat (udhetimi_id, udhetari_id) VALUES (${UDH_A}, ${ARTA}) RETURNING id`) as { id: number }[];
  const b = (await sql`INSERT INTO kerkesat (udhetimi_id, udhetari_id) VALUES
    (${UDH_B}, ${ARTA}), (${UDH_B}, ${LIRA}) RETURNING id`) as { id: number }[];
  return { kA: String(a[0].id), kB1: String(b[0].id), kB2: String(b[1].id) };
}

// Rivendos vetëm udhëtimin fiktiv B: 1 vend, të dyja kërkesat në pritje, pa njoftime.
async function rivendosB(k1: string, k2: string) {
  await sql`DELETE FROM njoftimet WHERE kerkesa_id IN (${k1}, ${k2})`;
  await sql`UPDATE kerkesat SET statusi = 'ne_pritje' WHERE id IN (${k1}, ${k2})`;
  await sql`UPDATE udhetimet SET vende = 1 WHERE id = ${UDH_B}`;
}

async function iMatur(emri: string, fn: () => Promise<unknown>) {
  const nisja = performance.now();
  const r = await fn();
  return { emri, nisja, mbarimi: performance.now(), r };
}

async function main() {
  const { kA, kB1, kB2 } = await pergatit();
  console.log(`Të dhënat: ${UDH_A} (2 vende, K-${kA} e Artës), ${UDH_B} (1 vend, K-${kB1} Arta, K-${kB2} Lira)\n`);

  // ---------- Rasti 2 · serveri refuzon (para pranimit, që vendet të jenë 2) ----------
  console.log("Rasti 2 · Hyrje e pavlefshme dhe përdorues i gabuar");
  for (const keq of ["abc", "-1", "0", "1e3", "42; DROP TABLE kerkesat", "9999999999", ""]) {
    const r = await pranoNeDatabaze(sql, keq, SHOFERI);
    kontrollo(!r.ok && r.gabim === "fushe", `ID "${keq}" → ${JSON.stringify(r)}`);
  }
  const rU = await pranoNeDatabaze(sql, kA, ARTA);
  kontrollo(!rU.ok && rU.gabim === "ndaluar", `Arta (udhëtare) pranon K-${kA} → ${JSON.stringify(rU)}`);
  const rT = await pranoNeDatabaze(sql, kA, SHOFERI_TJETER);
  kontrollo(!rT.ok && rT.gabim === "ndaluar", `Shofer tjetër pranon K-${kA} → ${JSON.stringify(rT)}`);
  const rN = await pranoNeDatabaze(sql, "999999999", SHOFERI);
  kontrollo(!rN.ok && rN.gabim === "nuk-ekziston", `K-999999999 → ${JSON.stringify(rN)}`);
  kontrollo((await vendet(UDH_A)) === 2, `Vendet mbeten 2 (lexuar: ${await vendet(UDH_A)})`);
  kontrollo((await statusi(kA)) === "ne_pritje", `K-${kA} mbetet ne_pritje`);
  kontrollo((await njoftime(kA)) === 0, "Asnjë njoftim i krijuar");

  // ---------- Rasti 1 · pranimi i vlefshëm + përsëritja ----------
  console.log("\nRasti 1 · Pranimi i vlefshëm dhe përsëritja");
  const para = await vendet(UDH_A);
  const r1 = await pranoNeDatabaze(sql, kA, SHOFERI);
  const pas1 = await vendet(UDH_A);
  kontrollo(r1.ok && r1.ndryshoi, `Pranimi i parë K-${kA} → ${JSON.stringify(r1)}`);
  kontrollo(para === 2 && pas1 === 1, `Vendet ${para} → ${pas1}`);
  const r2 = await pranoNeDatabaze(sql, kA, SHOFERI);
  const pas2 = await vendet(UDH_A);
  kontrollo(r2.ok && !r2.ndryshoi, `Përsëritja K-${kA} → ${JSON.stringify(r2)}`);
  kontrollo(pas2 === 1, `Vendet pas përsëritjes: ${pas2}`);
  kontrollo((await statusi(kA)) === "pranuar" && (await njoftime(kA)) === 1, "Statusi pranuar, 1 njoftim");

  // ---------- Rasti 3 · vendi i fundit, dy pranime paralele ----------
  console.log("\nRasti 3 · Vendi i fundit, dy pranime njëkohësisht (Promise.all)");
  const RAUNDE = 5;
  for (const rendi of [[kB1, kB2], [kB2, kB1]]) {
    for (let i = 1; i <= RAUNDE; i++) {
      await rivendosB(kB1, kB2);
      const rez = await Promise.all(
        rendi.map((k) => iMatur(k, () => pranoNeDatabaze(sql, k, SHOFERI))),
      );
      const mbivendosur = rez[0].nisja < rez[1].mbarimi && rez[1].nisja < rez[0].mbarimi;
      const fitues = rez.filter((x) => (x.r as { ok: boolean; ndryshoi?: boolean }).ok
        && (x.r as { ndryshoi?: boolean }).ndryshoi);
      const v = await vendet(UDH_B);
      const st = (await sql`SELECT id, statusi FROM kerkesat WHERE udhetimi_id = ${UDH_B} ORDER BY id`) as
        { id: number; statusi: string }[];
      const pranuar = st.filter((s) => s.statusi === "pranuar").length;
      kontrollo(
        mbivendosur && fitues.length === 1 && pranuar === 1 && v === 0,
        `Rendi K-${rendi[0]},K-${rendi[1]} #${i}: mbivendosur=${mbivendosur}, fitues=K-${fitues.map((f) => f.emri).join(",")}, `
          + `përgjigjet=${rez.map((x) => JSON.stringify(x.r)).join(" | ")}, vende=${v}, `
          + `statuset=${st.map((s) => `K-${s.id}:${s.statusi}`).join(",")}`,
      );
    }
  }

  // ---------- Shtesë: 0 vende, refuzim, CHECK ----------
  console.log("\nShtesë · 0 vende, kërkesë e refuzuar, CHECK (vende >= 0)");
  await rivendosB(kB1, kB2);
  await sql`UPDATE udhetimet SET vende = 0 WHERE id = ${UDH_B}`;
  const r0 = await pranoNeDatabaze(sql, kB1, SHOFERI);
  kontrollo(!r0.ok && r0.gabim === "plot" && (await vendet(UDH_B)) === 0 && (await statusi(kB1)) === "ne_pritje",
    `Me 0 vende K-${kB1} → ${JSON.stringify(r0)}, vende 0, ne_pritje`);
  await sql`UPDATE udhetimet SET vende = 1 WHERE id = ${UDH_B}`;
  await sql`UPDATE kerkesat SET statusi = 'refuzuar' WHERE id = ${kB2}`;
  const rR = await pranoNeDatabaze(sql, kB2, SHOFERI);
  kontrollo(!rR.ok && rR.gabim === "pergjigjur" && (await vendet(UDH_B)) === 1,
    `Kërkesë e refuzuar K-${kB2} → ${JSON.stringify(rR)}, vende 1`);
  try {
    await sql`UPDATE udhetimet SET vende = -1 WHERE id = ${UDH_B}`;
    kontrollo(false, "CHECK duhej ta refuzonte vende = -1");
  } catch (e) {
    kontrollo(/check/i.test(String(e)), `CHECK refuzoi vende = -1 (${(e as Error).message})`);
  }

  // ---------- Opsionale: rruga HTTP pa sesion ----------
  const baza = process.env.PROVA_URL;
  if (baza) {
    console.log(`\nHTTP · ${baza}/api/kerkesat pa sesion, me role/vende të falsifikuara`);
    const v0 = await vendet(UDH_B);
    const res = await fetch(`${baza}/api/kerkesat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ veprimi: "prano", kerkesaId: kB1, roli: "shofer", ownerId: SHOFERI, vende: 99 }),
    });
    const trupi = await res.text();
    kontrollo(res.status === 401 && (await vendet(UDH_B)) === v0 && (await statusi(kB1)) === "ne_pritje",
      `Pa sesion → ${res.status} ${trupi}; vende ${v0}, K-${kB1} ne_pritje`);
    const resV = await fetch(`${baza}/api/kerkesat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ veprimi: "prano", kerkesaId: [kB1] }),
    });
    kontrollo(resV.status === 400 || resV.status === 401, `kerkesaId si varg → ${resV.status} ${await resV.text()}`);
  } else {
    console.log("\n(HTTP pa sesion u anashkalua: vendos PROVA_URL për ta provuar.)");
  }
}

try {
  await main();
} finally {
  await pastro();
  const mbetje = (await sql`SELECT count(*)::int AS n FROM udhetimet WHERE id LIKE 'J12-%'`) as { n: number }[];
  console.log(`\nPastrimi: ${mbetje[0].n} udhëtime J12- mbetën.`);
}
console.log(deshtime === 0 ? "\nTë gjitha provat kaluan." : `\n${deshtime} prova dështuan.`);
process.exitCode = deshtime === 0 ? 0 : 1;
