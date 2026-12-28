import type { BaslatmaSonucu } from "./claude-gorev";

/** Claude başlatma sonucunun kullanıcıya gösterilecek metni. */
export function baslatmaMesaji(s: BaslatmaSonucu): { hata?: string; tamam?: string } {
  switch (s.durum) {
    case "basladi":
      return { tamam: "Claude çalışmaya başladı." };
    case "zaten-calisiyor":
      return { hata: "Claude şu an başka bir görevde. Bitmesini bekle ya da durdur." };
    case "is-yok":
      return { hata: "Sırada bekleyen iş yok." };
    case "claude-yok":
      return { hata: "Bu bilgisayarda Claude Code bulunamadı. Claude masaüstü uygulamasının kurulu olduğundan emin ol." };
    case "ucret-riski":
      return { hata: `${s.neden} Ayarlar → Claude Bağlantısı'ndan kontrol et.` };
  }
}
