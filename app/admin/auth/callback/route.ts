import { NextResponse } from "next/server";
import { authConfigured, supabaseAuthClient } from "@/lib/admin/auth";

/**
 * Magic-link landing: swaps the one-time code for a session cookie. If that fails (most
 * often: the link was opened in a different browser from the one that asked for it, or
 * it has expired or been used), the sign-in page explains.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!authConfigured() || !code) return NextResponse.redirect(new URL("/admin/login?error=link", url.origin));
  const { error } = await (await supabaseAuthClient()).auth.exchangeCodeForSession(code);
  if (error) {
    console.error(`Admin sign-in failed: ${error.message}`);
    return NextResponse.redirect(new URL("/admin/login?error=link", url.origin));
  }
  return NextResponse.redirect(new URL("/admin", url.origin));
}
