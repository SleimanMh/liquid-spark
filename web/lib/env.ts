function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is missing. Copy .env.example to .env.local and fill it in.`);
  return value;
}

// Written out in full because Next.js replaces these names when it builds the browser code.
export const SUPABASE_URL = required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_KEY = required(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
