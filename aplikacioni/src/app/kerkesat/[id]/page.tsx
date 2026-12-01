import Link from "next/link";
import { lexoKerkesen } from "@/lib/njoftimet";

export const dynamic = "force-dynamic";

// Java 11: detajet e kërkesës që hap njoftimi. Serveri kontrollon që kërkesa i
// lejohet përdoruesit (udhëtari i saj ose shoferi pronar). Faqja vetëm lexon.
export default async function KerkesaDetaje({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ njoftimi?: string | string[] }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const njoftimiId = typeof sp.njoftimi === "string" ? sp.njoftimi : undefined;

  let r: Awaited<ReturnType<typeof lexoKerkesen>>;
  try {
    r = await lexoKerkesen(id, njoftimiId);
  } catch {
    return (
      <main>
        <h1>RideShare</h1>
        <p role="alert">Nuk u lidhëm me databazën. Provo përsëri.</p>
        <Link href="/njoftimet">← Kthehu te njoftimet</Link>
      </main>
    );
  }

  if (typeof r === "string") {
    return (
      <main>
        <h1>RideShare</h1>
        <p role="alert">
          {r === "hyr" ? <><Link href="/panel">Hyr</Link> për ta parë kërkesën.</> : "Kërkesa nuk u gjet ose nuk të lejohet."}
        </p>
        <Link href="/njoftimet">← Kthehu te njoftimet</Link>
      </main>
    );
  }

  const u = r.udhetimi;
  return (
    <main>
      <h1>RideShare</h1>
      <section className="sync-card" data-testid="request-details">
        <p className="sync-etiketa">DETAJET · K-{r.id}</p>
        <div className="sync-kutia kerkesa">
          <p className="sync-etiketa">KËRKESA K-{r.id} · UDHËTIMI {u.id}</p>
          <p className="sync-nisja">Kërkesa e {r.udhetari}</p>
          <p>{u.nisja.toUpperCase()} → {u.destinacioni.toUpperCase()} · {u.ora}</p>
          <p>Shoferi: {u.shoferi}</p>
          <p>Statusi: <strong className="sync-statusi" data-statusi={r.statusi}>{r.statusi === "pranuar" ? "U pranua" : r.statusi === "refuzuar" ? "U refuzua" : "Në pritje"}</strong></p>
          <p>Vende të lira: <strong data-testid="seats">{u.vende}</strong></p>
        </div>
        {r.njoftimi?.readAt && (
          <p role="status" className="sync-gjendja">Njoftimi N-{r.njoftimi.id} u shënua si i lexuar.</p>
        )}
        <Link href="/njoftimet">← Kthehu te njoftimet</Link>
        <Link href={`/udhetimi/${u.id}/kerkesa`}>Hap udhëtimin {u.id}</Link>
      </section>
    </main>
  );
}
