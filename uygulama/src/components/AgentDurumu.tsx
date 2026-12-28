import type { AgentCalismasi } from "@/lib/zeka";
import { Cark, Rozet } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";

/** Agent'ın anlık durumu: çalışıyor / hazır / son çalışma hatalı. */
export function AgentDurumRozeti({ calisiyor, son }: { calisiyor: boolean; son: AgentCalismasi | null }) {
  if (calisiyor)
    return (
      <Rozet renk="blue">
        <Cark boyut={11} /> Çalışıyor
      </Rozet>
    );
  if (son?.durum === "hata")
    return (
      <Rozet renk="red">
        <Ikon ad="uyari" boyut={11} kalinlik={2} /> Son çalışma hatalı
      </Rozet>
    );
  return (
    <Rozet renk="green" nokta>
      Hazır
    </Rozet>
  );
}

export function CalismaDurumSimgesi({ durum }: { durum: AgentCalismasi["durum"] }) {
  if (durum === "calisiyor")
    return (
      <span className="grid size-7 flex-none place-items-center rounded-full bg-blue/12 text-blue">
        <Cark boyut={14} />
      </span>
    );
  if (durum === "hata")
    return (
      <span className="grid size-7 flex-none place-items-center rounded-full bg-red/12 text-red">
        <Ikon ad="uyari" boyut={15} kalinlik={1.9} />
      </span>
    );
  return (
    <span className="grid size-7 flex-none place-items-center rounded-full bg-green/14 text-green">
      <Ikon ad="onay" boyut={15} kalinlik={2.4} />
    </span>
  );
}
