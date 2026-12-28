import type { ReactNode } from "react";

/**
 * Claude yanıtları için küçük, bağımlılıksız Markdown gösterici.
 * Destek: ## başlık, paragraf, - / 1. liste, | tablo |, > alıntı, --- ayırıcı, **kalın**, *eğik*, `kod`, [bağlantı](https://…).
 * HTML olarak eklenmez (dangerouslySetInnerHTML yok); yalnızca http(s) bağlantıları açılır.
 */

function satirIci(metin: string, anahtar = ""): ReactNode[] {
  const parcalar: ReactNode[] = [];
  const desen = /(\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*([^*\s][^*]*?)\*)/g;
  let son = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = desen.exec(metin))) {
    if (m.index > son) parcalar.push(metin.slice(son, m.index));
    const k = `${anahtar}-${n++}`;
    if (m[2] !== undefined)
      parcalar.push(
        <strong key={k} className="font-semibold text-label">
          {satirIci(m[2], k)}
        </strong>,
      );
    else if (m[3] !== undefined)
      parcalar.push(
        <a key={k} href={m[4]} target="_blank" rel="noreferrer noopener" className="text-blue hover:underline">
          {m[3]}
        </a>,
      );
    else if (m[5] !== undefined)
      parcalar.push(
        <code key={k} className="rounded-[5px] bg-fill px-1 py-0.5 text-[0.92em]">
          {m[5]}
        </code>,
      );
    else parcalar.push(<em key={k}>{m[6]}</em>);
    son = desen.lastIndex;
  }
  if (son < metin.length) parcalar.push(metin.slice(son));
  return parcalar;
}

const hucreler = (satir: string) =>
  satir
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((h) => h.trim());

export function BasitMarkdown({ metin }: { metin: string }) {
  const satirlar = metin.replace(/\r\n/g, "\n").split("\n");
  const bloklar: ReactNode[] = [];
  let i = 0;
  let b = 0;

  while (i < satirlar.length) {
    const s = satirlar[i];
    const t = s.trim();
    if (!t) {
      i++;
      continue;
    }
    const k = `b${b++}`;

    // Yatay ayırıcı
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) {
      bloklar.push(<hr key={k} className="my-5 border-0 hairline-t" />);
      i++;
      continue;
    }

    // Alıntı (> ...): ardışık satırlar tek blok
    if (t.startsWith(">")) {
      const alinti: string[] = [];
      while (i < satirlar.length && satirlar[i].trim().startsWith(">")) {
        alinti.push(satirlar[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      bloklar.push(
        <blockquote
          key={k}
          className="my-4 rounded-r-[10px] border-l-[3px] border-blue/60 bg-blue/[0.06] py-2.5 pr-3.5 pl-3.5 text-label-secondary"
        >
          {satirIci(alinti.filter(Boolean).join(" "), k)}
        </blockquote>,
      );
      continue;
    }

    // Başlık
    const bas = /^(#{1,4})\s+(.*)$/.exec(t);
    if (bas) {
      const seviye = bas[1].length;
      bloklar.push(
        seviye <= 2 ? (
          <h2 key={k} className="mt-6 mb-2 text-[20px] font-semibold tracking-[-0.015em] first:mt-0">
            {satirIci(bas[2], k)}
          </h2>
        ) : (
          <h3 key={k} className="mt-5 mb-1.5 text-[17px] font-semibold first:mt-0">
            {satirIci(bas[2], k)}
          </h3>
        ),
      );
      i++;
      continue;
    }

    // Tablo: | a | b | ardından |---|---|
    if (t.startsWith("|") && i + 1 < satirlar.length && /^\|?\s*:?-{2,}/.test(satirlar[i + 1].trim())) {
      const baslik = hucreler(t);
      i += 2;
      const govde: string[][] = [];
      while (i < satirlar.length && satirlar[i].trim().startsWith("|")) govde.push(hucreler(satirlar[i++]));
      bloklar.push(
        <div key={k} className="my-4 overflow-x-auto rounded-[10px] hairline">
          <table className="w-full min-w-[520px] border-collapse text-left text-[14px] leading-snug">
            <thead className="bg-fill/60">
              <tr>
                {baslik.map((h, j) => (
                  <th
                    key={j}
                    className="px-3 py-2 text-[12px] font-semibold tracking-[0.02em] text-label-secondary uppercase"
                  >
                    {satirIci(h, `${k}h${j}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {govde.map((r, x) => (
                <tr key={x} className="align-top hairline-t even:bg-fill/25">
                  {r.map((h, j) => (
                    <td
                      key={j}
                      className={`px-3 py-2.5 ${j === 0 ? "font-medium text-label" : "text-label-secondary"}`}
                    >
                      {satirIci(h, `${k}${x}-${j}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Liste (madde ya da numaralı)
    const madde = /^([-*•]|\d+[.)])\s+/;
    if (madde.test(t)) {
      const numarali = /^\d/.test(t);
      const ogeler: string[] = [];
      while (i < satirlar.length) {
        const u = satirlar[i].trim();
        if (madde.test(u)) ogeler.push(u.replace(madde, ""));
        else if (u && !/^#|^\|/.test(u) && ogeler.length && /^\s+/.test(satirlar[i]))
          ogeler[ogeler.length - 1] += " " + u; // girintili devam satırı
        else break;
        i++;
      }
      const Etiket = numarali ? "ol" : "ul";
      bloklar.push(
        <Etiket
          key={k}
          className={`my-3 flex flex-col gap-1.5 pl-5 ${numarali ? "list-decimal" : "list-disc"} marker:text-label-tertiary`}
        >
          {ogeler.map((o, j) => (
            <li key={j} className="pl-1">
              {satirIci(o, `${k}${j}`)}
            </li>
          ))}
        </Etiket>,
      );
      continue;
    }

    // Paragraf: boş satıra ya da başka bir bloğa kadar
    const para: string[] = [];
    while (i < satirlar.length) {
      const u = satirlar[i].trim();
      if (
        !u ||
        /^#{1,4}\s/.test(u) ||
        /^([-*•]|\d+[.)])\s+/.test(u) ||
        u.startsWith("|") ||
        u.startsWith(">") ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(u)
      )
        break;
      para.push(u);
      i++;
    }
    bloklar.push(
      <p key={k} className="my-3 first:mt-0">
        {satirIci(para.join(" "), k)}
      </p>,
    );
  }

  return <div className="text-[15px] leading-relaxed text-label">{bloklar}</div>;
}
