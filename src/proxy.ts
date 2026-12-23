import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isKelola = path.startsWith("/kelola");
  const isLoginPage = path === "/kelola/login";

  if (isKelola && !isLoginPage && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/kelola/login";
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginPage && user) {
    const berandaUrl = request.nextUrl.clone();
    berandaUrl.pathname = "/kelola";
    return NextResponse.redirect(berandaUrl);
  }

  return response;
}

export const config = {
  matcher: ["/kelola/:path*"],
};