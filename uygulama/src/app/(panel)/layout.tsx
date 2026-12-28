import { girisGerekli } from "@/lib/auth";
import { acikIsSayisi, bekleyenOneriSayisi } from "@/lib/zeka";
import { KenarCubugu, SekmeCubugu } from "@/components/apple/Gezinme";
import { HareketsizlikIzleyici } from "@/components/HareketsizlikIzleyici";
import { hareketsizlikSuresiDk } from "@/lib/oturum";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const k = await girisGerekli();
  const bekleyen = bekleyenOneriSayisi(k.id);
  const acikIs = acikIsSayisi(k.id);
  return (
    <div className="min-h-ekran">
      <KenarCubugu ad={k.ad} kullaniciAdi={k.kullanici_adi} bekleyen={bekleyen} acikIs={acikIs} />
      <main className="min-h-ekran pb-[calc(52px+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-[260px]">{children}</main>
      <SekmeCubugu bekleyen={bekleyen} acikIs={acikIs} />
      <HareketsizlikIzleyici sureDk={hareketsizlikSuresiDk(k.id)} />
    </div>
  );
}
