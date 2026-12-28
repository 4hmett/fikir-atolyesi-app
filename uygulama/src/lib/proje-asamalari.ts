/** "Projeye başla" akışının aşamaları (sunucu ve tarayıcı tarafında ortak). */
export const PROJE_ASAMA_ADLARI = [
  { id: "sorular", ad: "Sorular", aciklama: "Eksik bilgiler sana sorulur" },
  { id: "plan", ad: "Plan", aciklama: "İçerik, yapı ve ilerleyiş" },
  { id: "prototip", ad: "Prototip", aciklama: "Küçük çaplı çalışan örnek" },
  { id: "gelistirme", ad: "Geliştirme", aciklama: "Kısım kısım projeyi çıkarma" },
] as const;
