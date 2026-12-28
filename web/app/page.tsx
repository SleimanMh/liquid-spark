import { Suspense } from "react";
import { logOut } from "@/app/login/actions";
import { Dashboard } from "@/components/dashboard";
import { READING_COLUMNS, TRACK_POINTS } from "@/lib/boat";
import { createClient } from "@/lib/supabase/server";

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="message" aria-busy="true">
          Loading the boat...
        </main>
      }
    >
      <Boat />
    </Suspense>
  );
}

async function loadBoat() {
  const supabase = await createClient();
  // The database only returns boats this person is linked to.
  const { data: device, error } = await supabase.from("devices").select("id, name").order("id").limit(1).maybeSingle();
  if (error) throw new Error(`Could not load the boat: ${error.message}`);
  if (!device) return null;

  const { data: readings, error: readingsError } = await supabase
    .from("telemetry")
    .select(READING_COLUMNS)
    .eq("device_id", device.id)
    .order("recorded_at", { ascending: false })
    .limit(TRACK_POINTS);
  if (readingsError) throw new Error(`Could not load the readings: ${readingsError.message}`);

  return { device, initialTrack: readings.reverse(), loadedAt: Date.now() };
}

async function Boat() {
  const boat = await loadBoat();
  if (boat) return <Dashboard {...boat} />;

  return (
    <main className="message">
      <h1>No boat yet</h1>
      <p>Your login works, but it is not linked to a boat. Ask the project owner to add you.</p>
      <form action={logOut}>
        <button className="text-button">Log out</button>
      </form>
    </main>
  );
}
