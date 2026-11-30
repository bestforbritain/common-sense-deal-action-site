import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps admin sign-in sessions fresh on /admin.
 *
 * Also rescues sign-in links that land on the home page: if Supabase doesn't recognise
 * the link's return address (Authentication → URL Configuration → Redirect URLs), it
 * sends people to the project's Site URL with the one-time code, i.e. "/?code=…".
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/" && searchParams.has("code")) {
    const callback = request.nextUrl.clone();
    callback.pathname = "/admin/auth/callback";
    return NextResponse.redirect(callback);
  }
  if (pathname === "/") return NextResponse.next();

  let response = NextResponse.next({ request });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return response;

  const supabase = createServerClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = { matcher: ["/", "/admin/:path*"] };
