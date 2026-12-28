import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Runs before every page: keeps the login fresh and sends visitors to the right place. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items, headers) {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
      },
    },
  });

  // getClaims checks the login's signature. getSession would trust the cookie as it is.
  const { data } = await supabase.auth.getClaims();
  const loggedIn = Boolean(data?.claims);
  const onLogin = request.nextUrl.pathname === "/login";
  if (loggedIn !== onLogin) return response;

  const redirect = NextResponse.redirect(new URL(loggedIn ? "/" : "/login", request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Everything except the app's own static files.
  matcher: ["/((?!_next/static|_next/image|icons/|sw\\.js|manifest\\.webmanifest|offline\\.html).*)"],
};
