import Link from "next/link";
import { ListaNjoftimeve } from "@/components/Njoftimet";

export const dynamic = "force-dynamic";

// Java 11: historia e njoftimeve personale. Të dhënat vijnë nga NjoftimetProvider
// (layout), që lexon /api/njoftimet për sesionin aktual.
export default function Njoftimet() {
  return (
    <main>
      <Link href="/">← Kthehu te lista</Link>
      <h1>RideShare · Njoftimet</h1>
      <ListaNjoftimeve />
    </main>
  );
}
