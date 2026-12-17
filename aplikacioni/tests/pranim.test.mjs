// Java 14 · tri rastet e pranimit.
// Nisja (nga aplikacioni/):  npm test   ose   node --env-file-if-exists=.env.local --test tests/pranim.test.mjs
//
// Çdo rast provohet në dy nivele:
//  - "llogaritja": funksioni i pastër llogaritPranimin (të dhëna të simuluara, pa databazë);
//  - "databaza":  pranoNeDatabaze, i njëjti SQL që përdor serveri, në Neon me të dhëna
//    fiktive J14-* që fshihen në fund. Anashkalohet nëse mungon DATABASE_URL (p.sh. në CI).
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { neon } from "@neondatabase/serverless";
import { llogaritPranimin } from "../src/lib/pranimi-llogaritja.ts";
import { pranoNeDatabaze, statusiHttp } from "../src/lib/pranimi.ts";

const DRITONI = "J14-DRITONI";
const BENI = "J14-BENI";
const ARTA = "J14-ARTA";
const LIRA = "J14-LIRA";
const U7 = "J14-U7";
const U9 = "J14-U9";

const url = process.env.DATABASE_URL;
const pa_db = url ? false : "mungon DATABASE_URL";
const sql = url ? neon(url) : null;

// Kodi HTTP që do kthente route-i /api/kerkesat për këtë rezultat.
const kodi = (r) => (r.ok ? 200 : statusiHttp[r.gabim]);

async function pastro() {
  await sql`DELETE FROM udhetimet WHERE id IN (${U7}, ${U9})`; // kerkesat/njoftimet me CASCADE
  await sql`DELETE FROM profilet WHERE github_id IN (${DRITONI}, ${BENI}, ${ARTA}, ${LIRA})`;
}

// U7 (Dritoni) me `vende` vende; K2 e Artës në pritje; opsionalisht K1 e Lirës në pritje.
async function pergatitU7(vende, meK1 = false) {
  await pastro();
  await sql`INSERT INTO profilet (github_id, emri, roli) VALUES
    (${DRITONI}, 'Dritoni (test)', 'shofer'), (${BENI}, 'Beni (test)', 'shofer'),
    (${ARTA}, 'Arta (test)', 'udhetar'), (${LIRA}, 'Lira (test)', 'udhetar')`;
  await sql`INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id) VALUES
    (${U7}, 'Gjilan', 'AAB', '08:00', 'Test', ${vende}, ${DRITONI}),
    (${U9}, 'Gjilan', 'AAB', '09:00', 'Test', 1, ${BENI})`;
  const k1 = meK1
    ? String((await sql`INSERT INTO kerkesat (udhetimi_id, udhetari_id) VALUES (${U7}, ${LIRA}) RETURNING id`)[0].id)
    : null;
  const k2 = String((await sql`INSERT INTO kerkesat (udhetimi_id, udhetari_id) VALUES (${U7}, ${ARTA}) RETURNING id`)[0].id);
  return { k1, k2 };
}

// Rileximi nga databaza pas veprimit.
async function rilexo(kId) {
  const r = await sql`SELECT k.statusi, u.vende FROM kerkesat k JOIN udhetimet u ON u.id = k.udhetimi_id
    WHERE k.id = ${kId}`;
  return { statusi: r[0].statusi, vende: Number(r[0].vende) };
}

if (sql) {
  before(pastro);
  after(async () => {
    await pastro();
    const n = await sql`SELECT count(*)::int AS n FROM udhetimet WHERE id LIKE 'J14-%'`;
    assert.equal(n[0].n, 0, "të dhënat J14- duhej të fshiheshin");
  });
}

test("Rasti 1 · pranimi i vlefshëm konsumon një vend", async (t) => {
  await t.test("llogaritja", () => {
    const r = llogaritPranimin({ shoferId: DRITONI, vende: 1, statusi: "ne_pritje" }, DRITONI);
    assert.equal(r.status, 200);
    assert.equal(r.gjendja.statusi, "pranuar");
    assert.equal(r.gjendja.vende, 0);
  });
  await t.test("databaza", { skip: pa_db }, async () => {
    const { k2 } = await pergatitU7(1);
    const r = await pranoNeDatabaze(sql, k2, DRITONI);
    assert.equal(kodi(r), 200);
    assert.deepEqual(await rilexo(k2), { statusi: "pranuar", vende: 0 });
  });
});

test("Rasti 2 · vendi i fundit është zënë → 409", async (t) => {
  await t.test("llogaritja", () => {
    // Dritoni pranoi K1, U7 mbeti me 0 vende; tani provon K2.
    const pasK1 = llogaritPranimin({ shoferId: DRITONI, vende: 1, statusi: "ne_pritje" }, DRITONI);
    assert.equal(pasK1.gjendja.vende, 0);
    const r = llogaritPranimin({ shoferId: DRITONI, vende: pasK1.gjendja.vende, statusi: "ne_pritje" }, DRITONI);
    assert.equal(r.status, 409);
    assert.equal(r.gjendja.statusi, "ne_pritje");
    assert.equal(r.gjendja.vende, 0);
  });
  await t.test("databaza", { skip: pa_db }, async () => {
    const { k1, k2 } = await pergatitU7(1, true);
    assert.equal(kodi(await pranoNeDatabaze(sql, k1, DRITONI)), 200);
    const r = await pranoNeDatabaze(sql, k2, DRITONI);
    assert.equal(kodi(r), 409);
    assert.deepEqual(await rilexo(k2), { statusi: "ne_pritje", vende: 0 });
  });
});

test("Rasti 3 · shoferi tjetër (Beni, U9) nuk ka leje → 403", async (t) => {
  await t.test("llogaritja", () => {
    const r = llogaritPranimin({ shoferId: DRITONI, vende: 1, statusi: "ne_pritje" }, BENI);
    assert.equal(r.status, 403);
    assert.equal(r.gjendja.statusi, "ne_pritje");
    assert.equal(r.gjendja.vende, 1);
  });
  await t.test("databaza", { skip: pa_db }, async () => {
    const { k2 } = await pergatitU7(1);
    const r = await pranoNeDatabaze(sql, k2, BENI);
    assert.equal(kodi(r), 403);
    assert.deepEqual(await rilexo(k2), { statusi: "ne_pritje", vende: 1 });
  });
});
