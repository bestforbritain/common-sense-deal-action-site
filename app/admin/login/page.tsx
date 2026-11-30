import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { authConfigured, getAdmin } from "@/lib/admin/auth";
import { LoginForm } from "./LoginForm";
import styles from "../admin.module.css";

export const metadata: Metadata = { title: "Admin sign-in | Common Sense Deal", robots: { index: false } };
export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await getAdmin()) redirect("/admin");
  const failed = (await searchParams).error === "link";
  return (
    <div className={styles.page}>
      <h1>Admin sign-in</h1>
      {authConfigured() ? (
        <>
          {failed && (
            <p role="alert" className={styles.flag}>
              That sign-in link didn’t work. Links work once, for an hour, and only in the browser you asked for them in. Ask for a new link below and open it in this browser.
            </p>
          )}
          <p>Enter your Best for Britain email address. If it’s on the staff list, we’ll email you a sign-in link.</p>
          <LoginForm />
        </>
      ) : (
        <p>Admin sign-in isn’t set up yet. It needs SUPABASE_URL, SUPABASE_ANON_KEY and ADMIN_EMAILS.</p>
      )}
    </div>
  );
}
