import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";
import type { Database } from "./database.types";

/** Supabase for code that runs in the browser. Every call returns the same client. */
export const createClient = () => createBrowserClient<Database>(SUPABASE_URL, SUPABASE_KEY);
