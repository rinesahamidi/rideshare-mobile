import { shenoLexuar, statusiHttpNjoftimi } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";
const pa_cache = { "Cache-Control": "private, no-store", Vary: "Cookie" };

// POST → shëno njoftimin si të lexuar për përdoruesin e sesionit. Kthen listën e re.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const r = await shenoLexuar(id);
    if (typeof r === "string") return Response.json({ error: r }, { status: statusiHttpNjoftimi[r], headers: pa_cache });
    return Response.json(r, { headers: pa_cache });
  } catch {
    return Response.json({ error: "databaza" }, { status: 503, headers: pa_cache });
  }
}
