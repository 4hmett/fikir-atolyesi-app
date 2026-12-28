// SQLite "YYYY-MM-DD HH:MM:SS" (UTC) zamanları için görüntüleme yardımcıları.

export function sqlTarih(s: string): Date {
  return new Date(s.replace(" ", "T") + (s.endsWith("Z") || s.includes("+") ? "" : "Z"));
}

function ayniGun(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Bugün", "Dün" ya da "2 Aralık Çarşamba". */
export function gunEtiketi(d: Date): string {
  const bugun = new Date();
  const dun = new Date(Date.now() - 864e5);
  if (ayniGun(d, bugun)) return "Bugün";
  if (ayniGun(d, dun)) return "Dün";
  return d.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    weekday: "long",
    year: d.getFullYear() === bugun.getFullYear() ? undefined : "numeric",
  });
}

export function saatEtiketi(d: Date): string {
  return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

export function kisaTarih(s: string): string {
  return sqlTarih(s).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

export function uzunTarih(s: string): string {
  const d = sqlTarih(s);
  return `${d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}, ${saatEtiketi(d)}`;
}

/** İki zaman arasındaki süre: "42 sn", "3 dk", "1 sa 5 dk". */
export function sure(bas: string, bit: string | null): string | null {
  if (!bit) return null;
  const s = Math.max(0, Math.round((sqlTarih(bit).getTime() - sqlTarih(bas).getTime()) / 1000));
  if (s < 60) return `${s} sn`;
  const dk = Math.round(s / 60);
  if (dk < 60) return `${dk} dk`;
  return `${Math.floor(dk / 60)} sa ${dk % 60} dk`;
}

export function bugununTarihi(): string {
  return new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
}
