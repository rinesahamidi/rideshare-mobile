// Java 12: shkrimi i mbrojtur i pranimit. Ky modul NUK lexon sesionin: shoferId
// i jepet nga kerkesat.ts (që e merr nga sesioni) ose nga skripti i provës.
// E njëjta deklaratë SQL përdoret nga serveri dhe nga scripts/prova-java12.ts.
import type { NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;

// ID-ja e kërkesës është SERIAL: vetëm shifra, pa shenjë, brenda INTEGER.
export const ID_KERKESE = /^[1-9]\d{0,8}$/;

export type RezultatiPranimit =
  | { ok: true; udhetimiId: string; ndryshoi: boolean }
  | { ok: false; gabim: "fushe" | "nuk-ekziston" | "ndaluar" | "plot" | "pergjigjur" };

// Kodi HTTP për çdo gabim (përdoret nga route-t dhe nga testi i Java 14).
export const statusiHttp = {
  hyr: 401,
  fushe: 400,
  "nuk-ekziston": 404,
  ndaluar: 403,
  pronari: 409,
  plot: 409,
  pergjigjur: 409,
} as const satisfies Record<string, number>;

// Statusi dhe vendet ndryshojnë në NJË deklaratë SQL (një transaksion):
// ose ndryshojnë të dyja, ose asnjëra.
// - FOR UPDATE bllokon kërkesën DHE udhëtimin; pranimi i dytë për të njëjtin udhëtim
//   pret, pastaj Postgres rikontrollon kushtet me vlerat e reja (vende = 0 → asgjë).
// - vetëm 'ne_pritje' → 'pranuar': përsëritja nuk ul vendet sërish.
// - vende > 0 në kusht + CHECK (vende >= 0) në tabelë si mbrojtje e fundit.
// - njoftimi (java 11) krijohet vetëm kur pranimi ndodhi realisht.
export async function pranoNeDatabaze(sql: Sql, kerkesaId: string, shoferId: string): Promise<RezultatiPranimit> {
  if (!ID_KERKESE.test(kerkesaId)) return { ok: false, gabim: "fushe" };

  const ndryshuar = (await sql`
    WITH k AS (
      SELECT kk.id, kk.udhetimi_id
      FROM kerkesat kk JOIN udhetimet u ON u.id = kk.udhetimi_id
      WHERE kk.id = ${kerkesaId} AND kk.statusi = 'ne_pritje'
        AND u.shofer_id = ${shoferId} AND u.vende > 0
      FOR UPDATE OF kk, u
    ), vendi AS (
      UPDATE udhetimet SET vende = vende - 1
      WHERE id = (SELECT udhetimi_id FROM k) AND vende > 0
      RETURNING id
    ), pranimi AS (
      UPDATE kerkesat SET statusi = 'pranuar', ndryshuar = now()
      WHERE id = (SELECT id FROM k) AND EXISTS (SELECT 1 FROM vendi)
      RETURNING id, udhetimi_id, udhetari_id
    ), njoftimi AS (
      INSERT INTO njoftimet (marresi_id, kerkesa_id, lloji)
      SELECT udhetari_id, id, 'pranuar' FROM pranimi
      ON CONFLICT (kerkesa_id, lloji) DO NOTHING
    )
    SELECT udhetimi_id FROM pranimi`) as Record<string, unknown>[];
  if (ndryshuar.length === 1) {
    return { ok: true, udhetimiId: String(ndryshuar[0].udhetimi_id), ndryshoi: true };
  }

  // "Asnjë rresht nuk ndryshoi" nuk është sukses automatikisht: gjej arsyen pa shkruar.
  const rows = (await sql`
    SELECT k.udhetimi_id, k.statusi, u.shofer_id
    FROM kerkesat k JOIN udhetimet u ON u.id = k.udhetimi_id
    WHERE k.id = ${kerkesaId}`) as Record<string, unknown>[];
  const r = rows[0];
  if (!r) return { ok: false, gabim: "nuk-ekziston" };
  if (r.shofer_id !== shoferId) return { ok: false, gabim: "ndaluar" };
  // Përsëritja e së njëjtës kërkesë: gjendja nuk ndryshon, vendet nuk ulen.
  if (r.statusi === "pranuar") return { ok: true, udhetimiId: String(r.udhetimi_id), ndryshoi: false };
  if (r.statusi === "refuzuar") return { ok: false, gabim: "pergjigjur" };
  return { ok: false, gabim: "plot" };
}
