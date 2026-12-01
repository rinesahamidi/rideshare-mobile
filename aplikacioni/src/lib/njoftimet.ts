import "server-only";
import { getSql } from "./db";
import { profiliIm } from "./lejet";

export type Njoftimi = {
  id: string;
  kerkesaId: string;
  udhetimiId: string;
  lloji: "pranuar" | "refuzuar";
  shoferi: string;
  createdAt: string;
  readAt: string | null;
};

export type ListaNjoftimeve = {
  njoftimet: Njoftimi[];
  palexuar: number;
  lexuar: string;
};

export type KerkesaDetaje = {
  id: string;
  statusi: "ne_pritje" | "pranuar" | "refuzuar";
  udhetari: string;
  udhetimi: { id: string; nisja: string; destinacioni: string; ora: string; shoferi: string; vende: number };
  njoftimi: { id: string; readAt: string | null } | null;
};

export type GabimNjoftimi = "hyr" | "fushe" | "nuk-ekziston";

export const statusiHttpNjoftimi: Record<GabimNjoftimi, number> = {
  hyr: 401,
  fushe: 400,
  "nuk-ekziston": 404,
};

const ID = /^\d{1,9}$/;

// Vetëm lexim. Marrësi vjen nga sesioni: njoftimet e një udhëtari tjetër nuk kthehen kurrë.
// Kjo rrugë nuk krijon dhe nuk ndryshon njoftime.
export async function lexoNjoftimet(): Promise<ListaNjoftimeve | GabimNjoftimi> {
  const p = await profiliIm();
  if (!p) return "hyr";
  const sql = getSql();
  const rows = await sql`
    SELECT n.id, n.kerkesa_id, n.lloji, n.created_at, n.read_at, k.udhetimi_id,
           COALESCE(s.emri, 'Shoferi') AS shoferi
    FROM njoftimet n
    JOIN kerkesat k ON k.id = n.kerkesa_id
    JOIN udhetimet u ON u.id = k.udhetimi_id
    LEFT JOIN profilet s ON s.github_id = u.shofer_id
    WHERE n.marresi_id = ${p.id}
    ORDER BY n.created_at DESC, n.id DESC
    LIMIT 50`;
  const numri = await sql`
    SELECT count(*)::int AS palexuar FROM njoftimet
    WHERE marresi_id = ${p.id} AND read_at IS NULL`;
  return {
    njoftimet: rows.map((r) => ({
      id: String(r.id),
      kerkesaId: String(r.kerkesa_id),
      udhetimiId: String(r.udhetimi_id),
      lloji: r.lloji as Njoftimi["lloji"],
      shoferi: String(r.shoferi),
      createdAt: new Date(r.created_at).toISOString(),
      readAt: r.read_at ? new Date(r.read_at).toISOString() : null,
    })),
    palexuar: Number(numri[0]?.palexuar ?? 0),
    lexuar: new Date().toISOString(),
  };
}

// Shëno si të lexuar. ID-ja e njoftimit nuk mjafton si autorizim: kushti marresi_id
// lejon vetëm marrësin. COALESCE: leximi i përsëritur nuk e ndryshon kohën e parë.
// Nuk prek kërkesën ose vendet.
export async function shenoLexuar(njoftimiId: string): Promise<ListaNjoftimeve | GabimNjoftimi> {
  const p = await profiliIm();
  if (!p) return "hyr";
  if (!ID.test(njoftimiId)) return "fushe";
  const sql = getSql();
  const rows = await sql`
    UPDATE njoftimet SET read_at = COALESCE(read_at, now())
    WHERE id = ${njoftimiId} AND marresi_id = ${p.id}
    RETURNING id`;
  if (rows.length !== 1) return "nuk-ekziston";
  return lexoNjoftimet();
}

// Detajet e një kërkese. Lejohet vetëm udhëtari i saj ose shoferi pronar i udhëtimit;
// për të tjerët kërkesa "nuk ekziston" (nuk tregojmë që ekziston).
export async function lexoKerkesen(
  kerkesaId: string,
  njoftimiId?: string,
): Promise<KerkesaDetaje | GabimNjoftimi> {
  const p = await profiliIm();
  if (!p) return "hyr";
  if (!ID.test(kerkesaId)) return "fushe";
  const sql = getSql();
  const rows = await sql`
    SELECT k.id, k.statusi, pr.emri AS udhetari,
           u.id AS udhetimi_id, u.nisja, u.destinacioni, u.ora, u.vende,
           COALESCE(s.emri, 'Shoferi') AS shoferi
    FROM kerkesat k
    JOIN udhetimet u ON u.id = k.udhetimi_id
    JOIN profilet pr ON pr.github_id = k.udhetari_id
    LEFT JOIN profilet s ON s.github_id = u.shofer_id
    WHERE k.id = ${kerkesaId} AND (k.udhetari_id = ${p.id} OR u.shofer_id = ${p.id})`;
  const k = rows[0];
  if (!k) return "nuk-ekziston";

  let njoftimi: KerkesaDetaje["njoftimi"] = null;
  if (njoftimiId && ID.test(njoftimiId)) {
    const n = await sql`
      SELECT id, read_at FROM njoftimet
      WHERE id = ${njoftimiId} AND kerkesa_id = ${kerkesaId} AND marresi_id = ${p.id}`;
    if (n[0]) {
      njoftimi = {
        id: String(n[0].id),
        readAt: n[0].read_at ? new Date(n[0].read_at).toISOString() : null,
      };
    }
  }

  return {
    id: String(k.id),
    statusi: k.statusi,
    udhetari: String(k.udhetari),
    udhetimi: {
      id: String(k.udhetimi_id),
      nisja: k.nisja,
      destinacioni: k.destinacioni,
      ora: k.ora,
      shoferi: k.shoferi,
      vende: Number(k.vende),
    },
    njoftimi,
  };
}
