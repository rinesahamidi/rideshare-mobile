// Java 14: rregullat e pranimit si funksion i pastër (pa databazë, pa sesion),
// që të testohen shpejt me node --test. Serveri e bën të njëjtën gjë në SQL
// (pranimi.ts), ku vendet dhe statusi ndryshojnë në një transaksion.
export type StatusiKerkeses = "ne_pritje" | "pranuar" | "refuzuar";

export type GjendjaPranimit = {
  shoferId: string; // pronari i udhëtimit
  vende: number; // vendet e lira
  statusi: StatusiKerkeses; // statusi i kërkesës
};

export type PergjigjaPranimit = {
  status: 200 | 403 | 409;
  gabim?: "ndaluar" | "plot" | "pergjigjur";
  gjendja: GjendjaPranimit; // gjendja pas veprimit
};

export function llogaritPranimin(g: GjendjaPranimit, veprues: string): PergjigjaPranimit {
  if (g.shoferId !== veprues) return { status: 403, gabim: "ndaluar", gjendja: g };
  if (g.statusi === "pranuar") return { status: 200, gjendja: g }; // përsëritje: pa ndryshim
  if (g.statusi === "refuzuar") return { status: 409, gabim: "pergjigjur", gjendja: g };
  if (g.vende <= 0) return { status: 409, gabim: "plot", gjendja: g };
  return { status: 200, gjendja: { ...g, statusi: "pranuar", vende: g.vende - 1 } };
}
