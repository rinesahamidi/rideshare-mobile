"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export type Njoftimi = {
  id: string;
  kerkesaId: string;
  udhetimiId: string;
  lloji: "pranuar" | "refuzuar";
  shoferi: string;
  createdAt: string;
  readAt: string | null;
};
type Lista = { njoftimet: Njoftimi[]; palexuar: number; lexuar: string };

type Konteksti = {
  lista: Lista | null;
  offline: boolean;
  hyr: boolean;
  neHapje: string | null;
  gabimHapjeje: { id: string; mesazh: string } | null;
  hap: (n: Njoftimi) => Promise<void>;
};

const NjoftimetCtx = createContext<Konteksti | null>(null);
export const useNjoftimet = () => useContext(NjoftimetCtx);

const INTERVALI = 5000;

export function tekstiNjoftimit(n: Njoftimi) {
  return `${n.shoferi} e ${n.lloji === "refuzuar" ? "refuzoi" : "pranoi"} kërkesën`;
}

// Lexon njoftimet e sesionit çdo 5 sekonda (si leximi periodik i javës 10).
// - Leximi i parë (hapja ose Refresh) është vetëm historia: asnjë toast.
// - Toast-i shfaqet vetëm për një ID të re, një herë gjatë sesionit të hapur.
// - Numri i palexuar ndryshon vetëm pas përgjigjes së serverit.
export function NjoftimetProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [lista, setLista] = useState<Lista | null>(null);
  const [offline, setOffline] = useState(false);
  const [hyr, setHyr] = useState(false);
  const [toast, setToast] = useState<Njoftimi | null>(null);
  const [neHapje, setNeHapje] = useState<string | null>(null);
  const [gabimHapjeje, setGabimHapjeje] = useState<{ id: string; mesazh: string } | null>(null);

  const njohura = useRef<Set<string> | null>(null); // null = ende pa leximin e parë
  const dukeLexuar = useRef(false);
  const numeruesi = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const aktiv = useRef(true);
  const ndalur = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prano = useCallback((l: Lista) => {
    if (njohura.current === null) {
      // Historia fillestare: i njohim të gjitha, pa alarme.
      njohura.current = new Set(l.njoftimet.map((n) => n.id));
    } else {
      const te_reja = l.njoftimet.filter((n) => !njohura.current!.has(n.id));
      for (const n of te_reja) njohura.current.add(n.id);
      const eReja = te_reja.find((n) => !n.readAt);
      if (eReja) {
        setToast(eReja);
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 6000);
      }
    }
    setLista(l);
  }, []);

  useEffect(() => {
    aktiv.current = true;
    async function lexo() {
      if (dukeLexuar.current || !aktiv.current || ndalur.current) return;
      dukeLexuar.current = true;
      const nr = ++numeruesi.current;
      try {
        const res = await fetch("/api/njoftimet", { cache: "no-store" });
        if (res.status === 401) {
          // Pa sesion: asnjë njoftim. Hyrja/dalja ringarkon faqen dhe e nis përsëri.
          ndalur.current = true;
          setHyr(true);
          setLista(null);
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Lista;
        if (nr !== numeruesi.current) return; // një veprim më i ri e ka zëvendësuar
        prano(data);
        setOffline(false);
      } catch {
        if (nr === numeruesi.current) setOffline(true); // lista e fundit mbetet
      } finally {
        dukeLexuar.current = false;
        if (timer.current) clearTimeout(timer.current);
        if (aktiv.current && !ndalur.current) timer.current = setTimeout(() => void lexo(), INTERVALI);
      }
    }
    void lexo();
    // Pas rikthimit të rrjetit lexo menjëherë, pa pritur intervalin.
    const neRikthim = () => void lexo();
    window.addEventListener("online", neRikthim);
    return () => {
      aktiv.current = false;
      if (timer.current) clearTimeout(timer.current);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      window.removeEventListener("online", neRikthim);
    };
  }, [prano]);

  const hap = useCallback(async (n: Njoftimi) => {
    if (neHapje) return;
    setNeHapje(n.id);
    setGabimHapjeje(null);
    const nr = ++numeruesi.current; // leximi periodik që pret nuk e mbishkruan rezultatin
    try {
      const res = await fetch(`/api/njoftimet/${encodeURIComponent(n.id)}/lexuar`, {
        method: "POST",
        cache: "no-store",
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as Lista;
      if (nr === numeruesi.current) prano(data); // numri ulet vetëm tani, pas konfirmimit
      if (toast?.id === n.id) setToast(null);
      router.push(`/kerkesat/${n.kerkesaId}?njoftimi=${n.id}`);
    } catch {
      // Mos pretendo sukses: njoftimi mbetet i palexuar dhe ofrohet provë tjetër.
      setGabimHapjeje({ id: n.id, mesazh: "Leximi nuk u ruajt në server. Provo përsëri." });
    } finally {
      setNeHapje(null);
    }
  }, [neHapje, prano, router, toast]);

  const palexuar = lista?.palexuar ?? 0;

  return (
    <NjoftimetCtx.Provider value={{ lista, offline, hyr, neHapje, gabimHapjeje, hap }}>
      {!hyr && (
        <Link
          href="/njoftimet"
          className="njoftimet-zilja"
          aria-label={`Njoftimet: ${palexuar} të palexuara`}
          data-testid="bell"
        >
          🔔 <span data-testid="unread-count">{palexuar}</span>
        </Link>
      )}
      {toast && (
        <div role="status" className="njoftimet-toast" data-testid="toast">
          <span>{tekstiNjoftimit(toast)} · K-{toast.kerkesaId}</span>
          <button onClick={() => void hap(toast)} disabled={neHapje !== null}>Hap</button>
          <button onClick={() => setToast(null)} aria-label="Mbyll">×</button>
        </div>
      )}
      {children}
    </NjoftimetCtx.Provider>
  );
}

// Lista e njoftimeve (historia). Njoftimet e lexuara mbeten; asgjë nuk fshihet.
export function ListaNjoftimeve() {
  const ctx = useNjoftimet();
  if (!ctx) return null;
  const { lista, offline, hyr, neHapje, gabimHapjeje, hap } = ctx;

  if (hyr) return <p><Link href="/panel">Hyr</Link> për të parë njoftimet.</p>;
  if (!lista) {
    return <p role={offline ? "alert" : "status"}>{offline ? "Po rilidhemi…" : "Po lexohen njoftimet nga serveri…"}</p>;
  }

  return (
    <section className="sync-card" data-offline={offline}>
      <p className="sync-etiketa">NJOFTIMET · {lista.palexuar} TË PALEXUARA</p>
      {lista.njoftimet.length === 0 ? (
        <div className="sync-kutia"><p>🔔 Ende pa njoftime</p></div>
      ) : (
        <ul className="njoftimet-lista">
          {lista.njoftimet.map((n) => (
            <li key={n.id} className="sync-kutia kerkesa" data-lexuar={Boolean(n.readAt)} data-testid="notification">
              <p className="sync-etiketa">N-{n.id} · {n.readAt ? "I LEXUAR" : "I PALEXUAR"}</p>
              <p className="sync-statusi" data-statusi={n.lloji}>{tekstiNjoftimit(n)}</p>
              <p><small>Kërkesa K-{n.kerkesaId} · udhëtimi {n.udhetimiId} · {new Date(n.createdAt).toLocaleString("sq-AL")}</small></p>
              <button className="sync-buton" disabled={neHapje !== null || offline} onClick={() => void hap(n)}>
                {neHapje === n.id ? "Po hapet…" : `Hap kërkesën K-${n.kerkesaId}`}
              </button>
              {gabimHapjeje?.id === n.id && <p role="alert" className="sync-gjendja offline">{gabimHapjeje.mesazh}</p>}
            </li>
          ))}
        </ul>
      )}
      {offline ? (
        <p role="alert" className="sync-gjendja offline">Pa lidhje · pamja e fundit<br /><small>Rilexohet pas rikthimit të rrjetit</small></p>
      ) : (
        <p className="sync-gjendja">Gjendja u lexua nga serveri<br /><small>Përditësim automatik çdo 5 sekonda</small></p>
      )}
    </section>
  );
}
