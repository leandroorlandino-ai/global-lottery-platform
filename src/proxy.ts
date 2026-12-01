import { NextResponse, type NextRequest } from "next/server";

/**
 * Demonstração protegida por senha (HTTP Basic). Funciona em qualquer plano da
 * Vercel. Sem DEMO_USER e DEMO_PASSWORD configurados, o site publicado fica
 * fechado: falha fechada, nunca aberta.
 */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function noIndex(response: NextResponse): NextResponse {
  response.headers.set("x-robots-tag", "noindex, nofollow");
  return response;
}

export function proxy(request: NextRequest) {
  const user = process.env.DEMO_USER;
  const password = process.env.DEMO_PASSWORD;

  if (!user || !password) {
    if (process.env.NODE_ENV !== "production") return noIndex(NextResponse.next());
    return noIndex(
      new NextResponse(
        "Demonstração protegida: configure DEMO_USER e DEMO_PASSWORD nas variáveis de ambiente da Vercel.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
      ),
    );
  }

  const header = request.headers.get("authorization") ?? "";
  if (header.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice(6));
      const separator = decoded.indexOf(":");
      if (
        separator >= 0 &&
        safeEqual(decoded.slice(0, separator), user) &&
        safeEqual(decoded.slice(separator + 1), password)
      ) {
        return noIndex(NextResponse.next());
      }
    } catch {
      // Cabeçalho malformado: trata como sem login.
    }
  }

  return noIndex(
    new NextResponse("Acesso restrito à demonstração.", {
      status: 401,
      headers: {
        "www-authenticate": 'Basic realm="Global Lottery demo", charset="UTF-8"',
        "content-type": "text/plain; charset=utf-8",
      },
    }),
  );
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
