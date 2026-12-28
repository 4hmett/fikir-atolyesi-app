"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { githubGonder, projeyeBasla } from "@/app/actions/proje";
import { Dugme, DugmeBaglanti } from "@/components/apple/Dugme";
import { Cark } from "@/components/apple/Gostergeler";
import { Ikon } from "@/components/apple/Ikon";
import { ProjeAsamalari } from "@/components/ProjeAsamalari";

/**
 * "Projeye başla" kartı. Başlamamışsa düğme Claude'u soru → plan → prototip akışıyla başlatır;
 * başlamışsa aşamaları gösterir ve proje sohbetine götürür.
 */
export function ProjeKarti({
  fikirId,
  konusmaId,
  asama,
  klasor,
  claudeMesgul,
}: {
  fikirId: number;
  konusmaId: number | null;
  asama: string | null;
  klasor: string | null;
  claudeMesgul: boolean;
}) {
  const router = useRouter();
  const [d, eylem, bekliyor] = useActionState(projeyeBasla, undefined);
  useEffect(() => {
    if (d?.degerler?.id) router.push(`/fikirler/${fikirId}/sohbet?k=${d.degerler.id}`);
  }, [d, router, fikirId]);

  return (
    <div className="rounded-[12px] bg-surface p-5 shadow-kart">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-[10px] bg-blue/12 text-blue">
          <Ikon ad="oynat" boyut={20} kalinlik={1.8} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{konusmaId ? "Proje" : "Projeye başla"}</h2>
          <p className="text-[13px] text-label-secondary">Sorular → plan → prototip → geliştirme</p>
        </div>
      </div>

      {konusmaId ? (
        <>
          <div className="mt-4">
            <ProjeAsamalari asama={asama} kompakt />
          </div>
          <DugmeBaglanti
            href={`/fikirler/${fikirId}/sohbet?k=${konusmaId}`}
            tur="dolu"
            boyut="orta"
            genis
            className="mt-4"
          >
            Projeye devam et
          </DugmeBaglanti>
        </>
      ) : (
        <form action={eylem}>
          <input type="hidden" name="fikir_id" value={fikirId} />
          <p className="mt-3 text-[13px] leading-relaxed text-label-secondary">
            Claude önce eksik bilgileri sana sorar, sonra içeriği, yapıyı ve ilerleyişi anlatan bir plan çıkarır. Sen
            onaylamadan prototipe geçmez; prototipten sonra senin değişikliklerinle kısım kısım devam eder.
          </p>
          <label htmlFor={`proje-not-${fikirId}`} className="sr-only">
            Ek bilgi
          </label>
          <textarea
            id={`proje-not-${fikirId}`}
            name="komut"
            rows={2}
            maxLength={2000}
            placeholder="İstersen başlamadan önce ek bilgi yaz (isteğe bağlı)"
            className="mt-3 w-full resize-none rounded-[10px] bg-fill/60 px-3 py-2 text-[14px] leading-snug outline-none placeholder:text-label-tertiary focus:bg-fill"
          />
          <Dugme type="submit" tur="dolu" boyut="orta" genis className="mt-3" disabled={bekliyor || claudeMesgul}>
            {bekliyor ? <Cark boyut={15} /> : null}
            {bekliyor ? "Başlatılıyor" : "Projeye başla"}
          </Dugme>
          <p className="mt-2 text-center text-[12px] text-label-tertiary">
            {claudeMesgul
              ? "Claude şu an başka bir işte; bitince başlatabilirsin."
              : klasor
                ? "Dosyalar bu fikrin klasörüne yazılır."
                : "Masaüstü\\PROJELER altında bu fikir için bir klasör açılır."}
          </p>
          {d?.hata && (
            <p role="alert" className="mt-2 text-[13px] text-ink-red">
              {d.hata}
            </p>
          )}
        </form>
      )}
    </div>
  );
}

/** "GitHub'a gönder" → ilk seferde gizli depo açar; sonra aynı depoyu "Güncelle". */
export function GitHubKarti({
  fikirId,
  repo,
  sonGonderim,
  klasorVar,
}: {
  fikirId: number;
  repo: string | null;
  sonGonderim: string | null;
  klasorVar: boolean;
}) {
  const router = useRouter();
  const [d, eylem, bekliyor] = useActionState(githubGonder, undefined);
  useEffect(() => {
    if (d?.tamam) router.refresh();
  }, [d, router]);

  return (
    <form action={eylem} className="rounded-[12px] bg-surface p-4 shadow-kart">
      <input type="hidden" name="fikir_id" value={fikirId} />
      <div className="flex items-center gap-3">
        <span className="grid size-10 flex-none place-items-center rounded-[10px] bg-label text-surface" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">GitHub</p>
          {repo ? (
            <Link
              href={`https://github.com/${repo}`}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-[13px] text-blue hover:underline"
            >
              {repo} · gizli
            </Link>
          ) : (
            <p className="truncate text-[13px] text-label-secondary">Henüz gönderilmedi</p>
          )}
        </div>
      </div>
      <Dugme type="submit" tur={repo ? "tonlu" : "dolu"} boyut="orta" genis className="mt-3" disabled={bekliyor || !klasorVar}>
        {bekliyor ? <Cark boyut={15} /> : <Ikon ad={repo ? "yenile" : "disBaglanti"} boyut={16} kalinlik={1.9} />}
        {bekliyor ? "Gönderiliyor" : repo ? "GitHub'ı güncelle" : "GitHub'a gönder"}
      </Dugme>
      <p className="mt-2 text-center text-[12px] text-label-tertiary">
        {!klasorVar
          ? "Önce bir proje klasörü bağla ya da Projeye başla."
          : repo
            ? `Aynı depo güncellenir${sonGonderim ? ` · son gönderim ${sonGonderim}` : ""}`
            : "Klasör gizli (private) bir depo olarak gönderilir."}
      </p>
      {d?.hata && (
        <p role="alert" className="mt-2 text-[13px] text-ink-red">
          {d.hata}
        </p>
      )}
      {d?.tamam && !bekliyor && (
        <p role="status" className="mt-2 text-[13px] text-ink-green">
          {d.tamam}
        </p>
      )}
    </form>
  );
}
