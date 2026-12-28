import { Iskelet } from "./Yuzeyler";

type Tur = "izgara" | "liste" | "detay" | "grup" | "rapor" | "kartlar" | "zaman" | "sheet" | "ayarlar";

function ListeBlok({ satir = 6 }: { satir?: number }) {
  return (
    <div className="overflow-hidden rounded-[12px] bg-surface shadow-kart">
      {Array.from({ length: satir }, (_, i) => (
        <div key={i} className="flex items-center gap-3 pl-4">
          <Iskelet className="size-8 rounded-full" />
          <div className={`flex flex-1 flex-col gap-1.5 py-3 pr-4 ${i ? "hairline-t" : ""}`}>
            <Iskelet className="h-3.5 w-2/5" />
            <Iskelet className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Sayfa yüklenirken gösterilen gri iskelet. */
export function SayfaIskeleti({ tur = "liste", geri, sekmeler }: { tur?: Tur; geri?: boolean; sekmeler?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Yükleniyor">
      <div className="masaustu-arac">
        <div className="masaustu-arac-ic mx-auto flex h-[52px] max-w-[1120px] items-center px-4 sm:px-8">
          {geri && <Iskelet className="h-4 w-20" />}
        </div>
      </div>
      <div className={`mx-auto w-full px-4 pb-16 sm:px-8 ${tur === "sheet" || tur === "grup" ? "max-w-[760px]" : "max-w-[1120px]"}`}>
        <div className="pt-1 pb-6">
          <Iskelet className="h-9 w-64 max-w-full rounded-[10px]" />
          <Iskelet className="mt-3 h-4 w-80 max-w-full" />
        </div>
        {sekmeler && <Iskelet className="mb-6 h-8 w-full max-w-[420px] rounded-[9px]" />}

        {tur === "izgara" && (
          <div className="grid auto-rows-[172px] grid-cols-2 gap-4 md:grid-cols-4">
            <Iskelet className="col-span-2 row-span-2 rounded-[20px]" />
            <Iskelet className="rounded-[20px]" />
            <Iskelet className="rounded-[20px]" />
            <Iskelet className="col-span-2 rounded-[20px]" />
            <Iskelet className="col-span-2 rounded-[20px]" />
            <Iskelet className="col-span-2 rounded-[20px]" />
          </div>
        )}
        {tur === "liste" && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-3">
              <Iskelet className="h-8 w-40 rounded-[9px]" />
              <Iskelet className="h-8 flex-1 rounded-[9px]" />
            </div>
            <ListeBlok />
          </div>
        )}
        {tur === "kartlar" && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Iskelet key={i} className="h-48 rounded-[20px]" />
            ))}
          </div>
        )}
        {tur === "detay" && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex flex-col gap-6">
              <Iskelet className="h-36 rounded-[12px]" />
              <ListeBlok satir={5} />
            </div>
            <div className="flex flex-col gap-6">
              <Iskelet className="h-56 rounded-[12px]" />
              <Iskelet className="h-40 rounded-[12px]" />
            </div>
          </div>
        )}
        {tur === "rapor" && (
          <div className="flex flex-col gap-8">
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
              <Iskelet className="h-44 rounded-[20px]" />
              <Iskelet className="h-44 rounded-[20px]" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Iskelet className="h-32 rounded-[12px]" />
              <Iskelet className="h-32 rounded-[12px]" />
              <Iskelet className="h-32 rounded-[12px]" />
            </div>
            <Iskelet className="h-64 rounded-[12px]" />
          </div>
        )}
        {tur === "zaman" && (
          <div className="flex flex-col gap-6">
            <Iskelet className="h-3 w-24" />
            <ListeBlok satir={4} />
            <Iskelet className="h-3 w-24" />
            <ListeBlok satir={3} />
          </div>
        )}
        {tur === "ayarlar" && (
          <div className="2xl:grid 2xl:grid-cols-[248px_minmax(0,760px)] 2xl:items-start 2xl:gap-12">
            <div className="hidden 2xl:block">
              <ListeBlok satir={4} />
            </div>
            <div className="flex max-w-[760px] flex-col gap-8">
              <Iskelet className="h-24 rounded-[12px]" />
              <ListeBlok satir={2} />
              <ListeBlok satir={4} />
            </div>
          </div>
        )}
        {(tur === "grup" || tur === "sheet") && (
          <div className="flex flex-col gap-8">
            <ListeBlok satir={2} />
            <ListeBlok satir={4} />
            <ListeBlok satir={3} />
          </div>
        )}
      </div>
    </div>
  );
}
