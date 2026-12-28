// SQLite "YYYY-MM-DD HH:MM:SS" (UTC) biçimindeki zamanı okunur hale getirir.
export function goreceZaman(sqlZaman: string): string {
  const t = new Date(sqlZaman.replace(" ", "T") + (sqlZaman.endsWith("Z") ? "" : "Z")).getTime();
  const fark = (Date.now() - t) / 1000;
  if (fark < 60) return "az önce";
  if (fark < 3600) return `${Math.floor(fark / 60)} dk önce`;
  if (fark < 86400) return `${Math.floor(fark / 3600)} saat önce`;
  if (fark < 86400 * 7) return `${Math.floor(fark / 86400)} gün önce`;
  return new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}
