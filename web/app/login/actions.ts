"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { email: string; error: string };

export async function logIn(_previous: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === "invalid_credentials") return { email, error: "Wrong email or password." };
  if (error?.code === "email_not_confirmed") return { email, error: "This account is not confirmed yet." };
  if (error) return { email, error: "Could not log in. Please try again in a moment." };

  redirect("/");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
