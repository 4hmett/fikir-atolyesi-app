import "server-only";
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { db } from "./db";
import { kaydet, type Fikir } from "./fikirler";
import { slug } from "./proje";

/**
 * Fikrin proje klasörünü GitHub'a gizli (private) depo olarak gönderir.
 * İlk gönderimde depo oluşturulur ve fikre kaydedilir; sonraki gönderimlerde aynı depo güncellenir
 * (yeni depo açılmaz). Bilgisayardaki `git` ve GitHub CLI (`gh`) oturumu kullanılır; ücretsizdir.
 */

type Cikti = { kod: number; out: string; err: string };

function calistir(komut: string, args: string[], cwd: string, sureMs = 180_000): Promise<Cikti> {
  return new Promise((coz) => {
    execFile(
      komut,
      args,
      {
        cwd,
        timeout: sureMs,
        windowsHide: true,
        maxBuffer: 8 * 1024 * 1024,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GH_PROMPT_DISABLED: "1", GH_NO_UPDATE_NOTIFIER: "1" },
      },
      (e, out, err) => {
        const kod = e ? (typeof (e as { code?: unknown }).code === "number" ? ((e as { code: number }).code) : 1) : 0;
        coz({ kod, out: String(out ?? "").trim(), err: String(err ?? (e ? e.message : "")).trim() });
      },
    );
  });
}

function ghYolu(): string {
  const adaylar = [
    process.env.FIKIR_GH_YOLU,
    "C:\\Program Files\\GitHub CLI\\gh.exe",
    "C:\\Program Files (x86)\\GitHub CLI\\gh.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs", "GitHub CLI", "gh.exe"),
  ].filter(Boolean) as string[];
  return adaylar.find((p) => fs.existsSync(p)) ?? "gh";
}

/** Varsayılan .gitignore: gizli bilgiler ve büyük/üretilen klasörler depoya girmesin. */
const GITIGNORE = `# Fikir Atölyesi tarafından oluşturuldu
node_modules/
.next/
dist/
build/
__pycache__/
*.log
.DS_Store
Thumbs.db
desktop.ini

# Gizli bilgiler
.env
.env.*
!.env.example
!.env.sample
*.pem
*.key
*.p12
*.pfx
*.keystore
*.jks
id_rsa*
id_ed25519*
id_ecdsa*
id_dsa*
.npmrc
.pypirc
.netrc
credentials*.json
service-account*.json
*serviceAccount*.json
secrets.*

# Yerel veritabanları (kişisel veri içerebilir)
*.db
*.db-shm
*.db-wal
*.sqlite
*.sqlite3
`;

/** Gizli bilgi ya da kişisel veri içerebilecek dosyalar (örnek .env dosyaları hariç). */
export const GIZLI_DOSYA =
  /(^|\/)(\.env(\.(?!example$|sample$)[^/]*)?|[^/]*\.(pem|key|p12|pfx|keystore|jks|db|db-shm|db-wal|sqlite|sqlite3)|id_(rsa|ed25519|ecdsa|dsa)[^/]*|\.npmrc|\.pypirc|\.netrc|credentials[^/]*\.json|[^/]*service[-_]?account[^/]*\.json|secrets\.[^/]+)$/i;
const BUYUK_SINIR = 95 * 1024 * 1024; // GitHub tek dosyada 100 MB'ı kabul etmez.

export type GonderimSonucu = { tamam: string; repo: string } | { hata: string };

const yolEsit = (a: string, b: string) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

export async function githubaGonder(f: Fikir, klasor: string): Promise<GonderimSonucu> {
  const gh = ghYolu();
  const git = (args: string[]) => calistir("git", args, klasor);

  // 0) Araçlar ve oturum
  if ((await calistir("git", ["--version"], klasor)).kod !== 0)
    return { hata: "Bu bilgisayarda git bulunamadı. Git for Windows kurulu olmalı." };
  const oturum = await calistir(gh, ["auth", "status"], klasor, 30_000);
  if (oturum.kod !== 0)
    return {
      hata: /ENOENT|not recognized|bulunamad/i.test(oturum.err)
        ? "GitHub CLI (gh) bulunamadı. GitHub CLI kurulu olmalı."
        : "GitHub'a giriş yapılmamış. Bir terminalde “gh auth login” komutuyla giriş yap ve tekrar dene.",
    };

  // 1) Depo: klasör başka bir deponun içindeyse onu göndermeyelim.
  const ust = await git(["rev-parse", "--show-toplevel"]);
  if (ust.kod === 0 && !yolEsit(ust.out, klasor))
    return {
      hata: `Bu klasör başka bir git deposunun içinde (${path.resolve(ust.out)}). Projeyi ayrı bir klasöre taşı ya da o depoyu kullan.`,
    };
  if (ust.kod !== 0) {
    const r = await git(["init", "-b", "main"]);
    if (r.kod !== 0) return { hata: `Git deposu oluşturulamadı: ${r.err.slice(0, 200)}` };
  }
  const gitignore = path.join(klasor, ".gitignore");
  if (!fs.existsSync(gitignore)) fs.writeFileSync(gitignore, GITIGNORE);

  // 2) Kimlik: commit için isim/e-posta yoksa GitHub hesabındaki gizli (noreply) e-posta kullanılır.
  if (!(await git(["config", "user.email"])).out) {
    const u = await calistir(gh, ["api", "user", "--jq", '.id,.login'], klasor, 30_000);
    const [idNo, login] = u.out.split(/\r?\n/);
    if (u.kod !== 0 || !login) return { hata: "GitHub kullanıcı bilgisi alınamadı." };
    await git(["config", "user.name", login]);
    await git(["config", "user.email", `${idNo}+${login}@users.noreply.github.com`]);
  }

  // 3) Değişiklikleri hazırla ve güvenlik kontrolü
  const ekle = await git(["add", "-A"]);
  if (ekle.kod !== 0) return { hata: `Dosyalar eklenemedi: ${ekle.err.slice(0, 300)}` };
  const hazir = (await git(["diff", "--cached", "--name-only", "-z"])).out.split("\0").filter(Boolean);
  // Yalnızca yeni değişiklikler değil, depodaki tüm dosyalar denetlenir (daha önce commit edilmiş .env de gitmesin).
  const izlenen = (await git(["ls-files", "-z"])).out.split("\0").filter(Boolean);
  const gizli = [...new Set([...hazir, ...izlenen])].filter((d) => GIZLI_DOSYA.test(d));
  const buyuk = hazir.filter((d) => {
    try {
      return fs.statSync(path.join(klasor, d)).size > BUYUK_SINIR;
    } catch {
      return false;
    }
  });
  if (gizli.length || buyuk.length) {
    await git(["reset", "-q"]);
    return {
      hata: [
        gizli.length && `Gizli bilgi içerebilecek dosyalar gönderilmedi: ${gizli.slice(0, 5).join(", ")}.`,
        buyuk.length && `GitHub 100 MB'tan büyük dosyaları kabul etmez: ${buyuk.slice(0, 5).join(", ")}.`,
        "Bu dosyaları klasörden çıkar ya da .gitignore dosyasına ekle (daha önce commit edildiyse “git rm --cached <dosya>” ile depodan çıkar), sonra tekrar dene.",
      ]
        .filter(Boolean)
        .join(" "),
    };
  }
  const ilkCommitVar = (await git(["rev-parse", "--verify", "HEAD"])).kod === 0;
  if (hazir.length) {
    const tarih = new Date().toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
    const mesaj = ilkCommitVar ? `Güncelleme (${tarih})` : `İlk sürüm: ${f.baslik}`;
    const c = await git(["commit", "-q", "-m", `${mesaj}\n\nFikir Atölyesi'nden gönderildi.`]);
    if (c.kod !== 0) return { hata: `Commit oluşturulamadı: ${(c.err || c.out).slice(0, 300)}` };
  } else if (!ilkCommitVar) {
    return { hata: "Klasör boş; GitHub'a gönderilecek dosya yok." };
  }

  // 4) Depo: kayıtlı depo varsa ona, yoksa yeni gizli depo oluşturup gönder.
  let repo = f.github_repo;
  const origin = await git(["remote", "get-url", "origin"]);
  if (!repo && origin.kod === 0) {
    const m = /github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/.exec(origin.out);
    if (m) repo = m[1];
  }

  // İlk gönderimde geçmiş de denetlenir: eski bir commit'te kalmış gizli dosya da GitHub'a gider.
  if (!f.github_repo && ilkCommitVar) {
    const gecmis = (await git(["log", "--all", "--name-only", "--format=", "-z"])).out.split(/\0|\r?\n/).filter(Boolean);
    const eski = [...new Set(gecmis.filter((d) => GIZLI_DOSYA.test(d)))];
    if (eski.length)
      return {
        hata: `Bu klasörün git geçmişinde gizli bilgi içerebilecek dosyalar var: ${eski.slice(0, 5).join(", ")}. Geçmişle birlikte GitHub'a gideceği için gönderilmedi. Bu dosyaları geçmişten temizle ya da projeyi yeni bir klasörde başlat.`,
      };
  }

  let gorunurluk: string | null = null;
  if (repo) {
    // Depo herkese açıksa (ör. klasör zaten açık bir depoya bağlıydı) ilk gönderimde reddet; "gizli" deme.
    const v = await calistir(gh, ["repo", "view", repo, "--json", "visibility", "--jq", ".visibility"], klasor, 30_000);
    gorunurluk = v.kod === 0 ? v.out.trim().toUpperCase() : null;
    if (!f.github_repo && gorunurluk !== "PRIVATE")
      return {
        hata:
          gorunurluk === null
            ? `Klasör zaten ${repo} deposuna bağlı ama deponun gizli olup olmadığı doğrulanamadı; güvenlik için gönderilmedi.`
            : `Klasör zaten ${repo} deposuna bağlı ve bu depo gizli değil (${gorunurluk === "PUBLIC" ? "herkese açık" : gorunurluk}). Güvenlik için gönderilmedi; depoyu GitHub'da gizli yap ya da klasörün git bağlantısını kaldır.`,
      };
    if (origin.kod !== 0) await git(["remote", "add", "origin", `https://github.com/${repo}.git`]);
    const it = await git(["push", "-u", "origin", "HEAD"]);
    if (it.kod !== 0) return { hata: `GitHub'a gönderilemedi: ${it.err.slice(-300)}` };
  } else {
    const temel = slug(f.baslik, `fikir-${f.id}`);
    let olustu = false;
    let sonHata = "";
    for (let i = 1; i <= 5 && !olustu; i++) {
      const ad = i === 1 ? temel : `${temel}-${i}`;
      const r = await calistir(
        gh,
        ["repo", "create", ad, "--private", "--source", ".", "--remote", "origin", "--push", "--description", f.baslik.slice(0, 300)],
        klasor,
      );
      if (r.kod === 0) olustu = true;
      else {
        sonHata = r.err;
        if (!/already exists|Name already exists/i.test(r.err)) break;
      }
    }
    if (!olustu) return { hata: `GitHub deposu oluşturulamadı: ${sonHata.slice(-300)}` };
    const v = await calistir(gh, ["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"], klasor, 30_000);
    repo = v.out || null;
    if (!repo) return { hata: "Depo oluşturuldu ama adı okunamadı. Tekrar dene." };
  }

  const ilk = !f.github_repo;
  db.prepare("UPDATE fikirler SET github_repo = ?, github_gonderim = datetime('now') WHERE id = ?").run(repo, f.id);
  const acik = gorunurluk === "PUBLIC";
  kaydet(f.id, ilk ? `Projeyi GitHub'a gönderdi (gizli depo: ${repo})` : `GitHub'daki projeyi güncelledi (${repo})`);
  return {
    repo,
    tamam: ilk
      ? `Proje GitHub'a gizli depo olarak gönderildi: ${repo}`
      : hazir.length
        ? `GitHub güncellendi (${hazir.length} dosya değişikliği).${acik ? " Dikkat: bu depo herkese açık." : ""}`
        : "GitHub zaten güncel; yeni değişiklik yoktu.",
  };
}
