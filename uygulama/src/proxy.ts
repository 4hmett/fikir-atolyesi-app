import { NextResponse, type NextRequest } from "next/server";

// Oturum çerezi olmayan her isteği giriş sayfasına yönlendirir.
// Çerezin geçerliliği sayfalarda veritabanından ayrıca kontrol edilir.
export function proxy(req: NextRequest) {
  if (!req.cookies.get("fa_oturum")) {
    return NextResponse.redirect(new URL("/giris", req.url));
  }
  return NextResponse.next();
}

export const config = {
  // /api yolları kendi giriş kontrolünü yapar ve 401 döner (yönlendirme yerine).
  matcher: ["/((?!giris|api|_next/static|_next/image|favicon.ico).*)"],
};
