import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";
import type { Database } from "./database.types";

/** Supabase for pages and actions on the server, acting as the logged-in user. */
export async function createClient() {
  await io(); // the login check reads the clock, which Next.js only allows at request time
  const store = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        try {
          for (const { name, value, options } of items) store.set(name, value, options);
        } catch {
          // Pages cannot write cookies. proxy.ts has already refreshed the login.
        }
      },
    },
  });
}
