// Agent tanımları. İstemci bileşenlerinde de kullanılabilir (server-only YOK).

export type AgentId = "kontrol" | "pazar" | "sistem" | "frontend" | "backend";

export type AgentTanimi = {
  id: AgentId;
  ad: string;
  rol: string;
  aciklama: string;
  renk: "indigo" | "teal" | "green" | "purple" | "orange";
  calismaYeri: "sistem" | "gelistirme";
};

export const AGENTLER: AgentTanimi[] = [
  {
    id: "kontrol",
    ad: "Kontrol",
    rol: "Diğer agent'ları yönetir ve hangi fikir için hangisinin çalışacağına karar verir.",
    aciklama:
      "Yeni bir fikir eklendiğinde pazar araştırmasını başlatır, zamanlanmış araştırmaları yürütür. Fikrin durumuna, adımlarına ve son araştırmasına bakarak sıradaki adım ve karar önerilerini hazırlar.",
    renk: "indigo",
    calismaYeri: "sistem",
  },
  {
    id: "pazar",
    ad: "Pazar Araştırma",
    rol: "Fikri ilgili pazar yerlerinde araştırır; rakipleri, fiyatları, riskleri ve olmazsa olmaz özellikleri çıkarır.",
    aciklama:
      "Hangi pazar yerlerinde araştırma yapacağına fikre bakarak kendisi karar verir ve nedenini yazar. Web araması ile rakiplerin fiyatlarını, riskleri ve kaynakları toplar; sonuçlara göre öneriler bırakır.",
    renk: "teal",
    calismaYeri: "sistem",
  },
  {
    id: "sistem",
    ad: "Sistem Geliştirme",
    rol: "Fikir Atölyesi'nin kendisini geliştirmek için öneriler üretir.",
    aciklama:
      "Gereksinimleri, tasarım belgesini ve mevcut sayfaları inceleyerek sistemin daha kullanışlı ve profesyonel olması için iyileştirme önerileri çıkarır. Önerileri onayına sunar.",
    renk: "green",
    calismaYeri: "sistem",
  },
  {
    id: "frontend",
    ad: "Frontend",
    rol: "Sistemin arayüzünü gerçek kod olarak yazar.",
    aciklama:
      "Claude Code içinde çalışır ve yalnızca Fikir Atölyesi'nin ön yüzünü düzenler. Tasarım belgesine uygun, profesyonel sayfalar ve bileşenler üretir.",
    renk: "purple",
    calismaYeri: "gelistirme",
  },
  {
    id: "backend",
    ad: "Backend",
    rol: "Sistemin arka yüzünü (veritabanı, giriş, agent bağlantıları, zamanlanmış görevler) yazar.",
    aciklama:
      "Claude Code içinde çalışır ve yalnızca Fikir Atölyesi'nin sunucu tarafını düzenler. Veri, yapay zekâ bağlantısı ve zamanlayıcının sorunsuz çalışmasından sorumludur.",
    renk: "orange",
    calismaYeri: "gelistirme",
  },
];

export const AGENT_IDLERI = AGENTLER.map((a) => a.id);

export function agentBul(id: string): AgentTanimi | undefined {
  return AGENTLER.find((a) => a.id === id);
}
