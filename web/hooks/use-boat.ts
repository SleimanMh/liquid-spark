"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  addReading,
  isOpen,
  READING_COLUMNS,
  TRACK_POINTS,
  updateCommand,
  type CommandRow,
  type CommandType,
  type Reading,
  type SentCommand,
} from "@/lib/boat";
import { createClient } from "@/lib/supabase/client";

const SEND_LIMIT = 8000; // ms. A command must never go out long after the tap.

/** The current time, once a second. Starts at the server's time so both render the same page. */
function useNow(initial: number) {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function subscribeToNetwork(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}
const usePhoneOnline = () =>
  useSyncExternalStore(
    subscribeToNetwork,
    () => navigator.onLine,
    () => true,
  );

/** Live readings of one boat, and a way to send it commands. */
export function useBoat(deviceId: string, initialTrack: Reading[], loadedAt: number) {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const [track, setTrack] = useState(initialTrack);
  const [command, setCommand] = useState<SentCommand | null>(null);
  const [connected, setConnected] = useState(false);
  const [connection, setConnection] = useState(0); // raise it to open a new live connection
  const now = useNow(loadedAt);
  const phoneOnline = usePhoneOnline();

  /** Reloads the recent path, which also fills gaps from while the phone was locked. */
  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from("telemetry")
      .select(READING_COLUMNS)
      .eq("device_id", deviceId)
      .order("recorded_at", { ascending: false })
      .limit(TRACK_POINTS);
    if (data) setTrack(data.reverse());
  }, [supabase, deviceId]);

  // Supabase pushes every new reading and every answer from the boat.
  useEffect(() => {
    const filter = `device_id=eq.${deviceId}`;
    let current = true;
    const channel = supabase
      .channel(`${deviceId}-${connection}-${Date.now()}`)
      .on<Reading>(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "telemetry", filter },
        ({ new: reading }) => setTrack((track) => addReading(track, reading)),
      )
      .on<CommandRow>(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "commands", filter },
        ({ new: row }) => setCommand((command) => updateCommand(command, row)),
      )
      .subscribe((status) => {
        if (current) setConnected(status === "SUBSCRIBED");
      });
    return () => {
      current = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, deviceId, connection]);

  // iPhone cuts the live connection when the screen locks or the app is in the background.
  useEffect(() => {
    const reconnect = () => {
      if (document.hidden) return;
      setConnected(false);
      setConnection((n) => n + 1);
      void refresh();
    };
    document.addEventListener("visibilitychange", reconnect);
    window.addEventListener("online", reconnect);
    return () => {
      document.removeEventListener("visibilitychange", reconnect);
      window.removeEventListener("online", reconnect);
    };
  }, [refresh]);

  // Backup in case live updates stop without warning.
  useEffect(() => {
    const timer = setInterval(() => !document.hidden && void refresh(), connected ? 60_000 : 5_000);
    return () => clearInterval(timer);
  }, [connected, refresh]);

  // While a command is open, also ask for its status, in case its live update was missed.
  const openId = isOpen(command) ? command?.id : undefined;
  useEffect(() => {
    if (openId === undefined) return;
    const timer = setInterval(async () => {
      const { data } = await supabase.from("commands").select().eq("id", openId).maybeSingle();
      if (data) setCommand((command) => updateCommand(command, data));
    }, 2000);
    return () => clearInterval(timer);
  }, [supabase, openId]);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login");
    });
    return () => data.subscription.unsubscribe();
  }, [supabase, router]);

  const send = useCallback(
    async (type: CommandType) => {
      const tapped: SentCommand = { type, status: "sending", sentAt: Date.now() };
      setCommand(tapped);

      const limit = AbortSignal.timeout(SEND_LIMIT);
      const tooLate = new Promise<null>((resolve) => limit.addEventListener("abort", () => resolve(null)));
      const sent = supabase
        .from("commands")
        .insert({ device_id: deviceId, type })
        .select()
        .abortSignal(limit)
        .single()
        .then(({ data }) => data);
      const row = navigator.onLine ? await Promise.race([sent, tooLate]) : null;

      // If another tap has replaced this one, leave the newer one on screen.
      setCommand((command) =>
        command !== tapped
          ? command
          : row
            ? { ...tapped, id: row.id, status: "pending" }
            : { ...tapped, status: "unsent" },
      );
    },
    [supabase, deviceId],
  );

  return { track, last: track.at(-1), command, send, now, phoneOnline };
}
