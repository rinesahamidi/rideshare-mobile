import { dergoKerkesen, pranoKerkesen, refuzoKerkesen, statusiHttp } from "@/lib/kerkesat";

export const dynamic = "force-dynamic";
const pa_cache = { "Cache-Control": "private, no-store", Vary: "Cookie" };

// POST { veprimi: "dergo", udhetimiId }  → udhëtari dërgon kërkesën
// POST { veprimi: "prano", kerkesaId }   → shoferi pronar e pranon
// POST { veprimi: "refuzo", kerkesaId }  → shoferi pronar e refuzon
// Identiteti merret gjithmonë nga sesioni. Fushat e tjera (roli, ownerId, vende…)
// injorohen: nuk japin autoritet dhe nuk caktojnë kapacitetin.

// Pranon vetëm string ose numër të plotë; një varg [42] ose objekt nuk bëhet "42".
function idNgaTrupi(v: unknown): string {
  if (typeof v === "string") return v.trim();
  if (typeof v === "number" && Number.isSafeInteger(v)) return String(v);
  return "";
}

export async function POST(request: Request) {
  let trupi: { veprimi?: unknown; udhetimiId?: unknown; kerkesaId?: unknown };
  try {
    trupi = await request.json();
  } catch {
    return Response.json({ error: "fushe" }, { status: 400, headers: pa_cache });
  }
  try {
    const r =
      trupi?.veprimi === "dergo" ? await dergoKerkesen(idNgaTrupi(trupi.udhetimiId))
      : trupi?.veprimi === "prano" ? await pranoKerkesen(idNgaTrupi(trupi.kerkesaId))
      : trupi?.veprimi === "refuzo" ? await refuzoKerkesen(idNgaTrupi(trupi.kerkesaId))
      : "fushe";
    if (typeof r === "string") return Response.json({ error: r }, { status: statusiHttp[r], headers: pa_cache });
    return Response.json(r, { headers: pa_cache });
  } catch {
    return Response.json({ error: "databaza" }, { status: 503, headers: pa_cache });
  }
}
