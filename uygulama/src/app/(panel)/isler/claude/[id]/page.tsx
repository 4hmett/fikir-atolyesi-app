import { notFound, redirect } from "next/navigation";
import { girisGerekli } from "@/lib/auth";
import { calisanGorev, gorevGetir, konusmaGetir } from "@/lib/claude-gorev";
import { goreceZaman } from "@/lib/zaman";
import { Sayfa } from "@/components/apple/Sayfa";
import { KonusmaAkisi } from "@/components/KonusmaAkisi";
import { SonaKaydir, YanitKutusu } from "@/components/ClaudeKonusma";

export const metadata = { title: "Claude ile Konuşma" };

export default async function ClaudeKonusmasi({ params }: { params: Promise<{ id: string }> }) {
  const k = await girisGerekli();
  const { id } = await params;
  const g = gorevGetir(k.id, Number(id));
  if (!g) notFound();
  // Yanıt mesajının adresi açılırsa konuşmanın başına git.
  if (g.konusma_id) redirect(`/isler/claude/${g.konusma_id}`);
  // Fikre özel sohbetler fikrin Sohbet sekmesinde açılır.
  if (g.fikir_id) redirect(`/fikirler/${g.fikir_id}/sohbet?k=${g.id}`);

  const mesajlar = konusmaGetir(k.id, g.id);
  const calisan = calisanGorev(k.id);
  const calisiyor = !!calisan && mesajlar.some((m) => m.id === calisan.id);
  const devamEdilebilir = mesajlar.some((m) => m.oturum_id);
  const son = mesajlar[mesajlar.length - 1];

  return (
    <Sayfa
      baslik="Claude ile Konuşma"
      altBaslik={`${g.tetikleyen === "otomatik" ? "Otomatik başladı" : "Sen başlattın"} · ${goreceZaman(g.baslangic)}`}
      geri={{ href: "/isler?durum=tamam", etiket: "İş Sırası" }}
      dar
    >
      <SonaKaydir anahtar={`${son.id}-${son.durum}`} />
      <KonusmaAkisi mesajlar={mesajlar} calisan={calisiyor ? calisan : null} />

      <YanitKutusu konusmaId={g.id} calisiyor={calisiyor} devamEdilebilir={devamEdilebilir} />
    </Sayfa>
  );
}
