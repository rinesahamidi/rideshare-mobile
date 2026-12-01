import { lexoNjoftimet, statusiHttpNjoftimi } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";
const pa_cache = { "Cache-Control": "private, no-store", Vary: "Cookie" };

// Leximi periodik i njoftimeve të sesionit. Vetëm GET/lexim: këtu nuk krijohet asnjë njoftim.
export async function GET() {
  try {
    const r = await lexoNjoftimet();
    if (typeof r === "string") return Response.json({ error: r }, { status: statusiHttpNjoftimi[r], headers: pa_cache });
    return Response.json(r, { headers: pa_cache });
  } catch {
    return Response.json({ error: "databaza" }, { status: 503, headers: pa_cache });
  }
}
